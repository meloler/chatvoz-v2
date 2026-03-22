import { supabase } from '../services/supabase.js';

// Vapi envía los webhooks con una estructura anidada. 
// Esta función extrae los argumentos reales y el callId del payload.
const getVapiContext = (req) => {
    let args = {};
    let callId = null;
    let toolCallId = null;

    if (req.body.message) {
        if (req.body.message.call && req.body.message.call.id) {
            callId = req.body.message.call.id;
        }

        const toolList = req.body.message.toolWithToolCallList || req.body.message.toolCalls;
        if (toolList && toolList.length > 0) {
            const toolCall = toolList[0].toolCall || toolList[0];
            toolCallId = toolCall.id;
            
            if (toolCall.function && toolCall.function.arguments) {
                let rawArgs = toolCall.function.arguments;
                // Vapi a veces envía los argumentos como string JSON
                args = typeof rawArgs === 'string' ? JSON.parse(rawArgs) : rawArgs;
            }
        }
    } else {
        // Fallback for local testing
        args = req.body;
        callId = req.body.callSessionId;
    }

    return { args, callId, toolCallId };
};

// Formatea la respuesta como Vapi la espera
const formatVapiResponse = (toolCallId, resultObj) => {
    return {
        results: [
            {
                toolCallId: toolCallId,
                result: typeof resultObj === 'string' ? resultObj : JSON.stringify(resultObj)
            }
        ]
    };
};

export const checkAvailability = async (req, res) => {
    try {
        const { args, toolCallId } = getVapiContext(req);
        const { businessId, date, serviceId } = args;
        
        console.log(`[Webhook] Consultando disponibilidad para ${date}`);

        const mockAvailableSlots = [
            { startTime: `${date}T10:00:00Z`, endTime: `${date}T10:30:00Z` },
            { startTime: `${date}T14:00:00Z`, endTime: `${date}T14:30:00Z` },
            { startTime: `${date}T16:00:00Z`, endTime: `${date}T16:30:00Z` }
        ];

        return res.json(formatVapiResponse(toolCallId, {
            success: true,
            availableSlots: mockAvailableSlots,
            message: "Disponibilidad consultada con éxito"
        }));
    } catch (error) {
        console.error("Error en checkAvailability:", error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
};

export const lockSlot = async (req, res) => {
    try {
        const { args, callId, toolCallId } = getVapiContext(req);
        let { businessId, customerPhone, serviceId, startTime, endTime } = args;
        
        // Si el assistant intentó usar la variable fallida "{{call.id}}", o si es local
        const validCallSessionId = callId || args.callSessionId || "dev-session-123";

        businessId = businessId || "550e8400-e29b-41d4-a716-446655440000";
        serviceId = serviceId || "04071850-8b9a-4e1b-b79e-727878347895";
        customerPhone = customerPhone || "unknown";

        console.log(`[Webhook] Bloqueando slot ${startTime} para ${customerPhone} (Call: ${validCallSessionId})`);

        // 1. Asegurar la existencia del cliente (upsert)
        const { data: customer, error: custError } = await supabase
            .from('customers')
            .upsert({ business_id: businessId, phone: customerPhone, name: 'Llamador' }, { onConflict: 'business_id,phone' })
            .select()
            .single();

        if (custError) throw custError;

        // 2. Insertar una reserva "PENDING" (Soft-Lock)
        const { data: booking, error: bookError } = await supabase
            .from('bookings')
            .insert({
                business_id: businessId,
                customer_id: customer.id,
                service_id: serviceId,
                call_session_id: validCallSessionId,
                start_time: startTime,
                end_time: endTime,
                status: 'PENDING'
            }).select().single();

        if (bookError) {
            console.error("Error BD lockSlot:", bookError);
            return res.json(formatVapiResponse(toolCallId, { 
                success: false, 
                message: "No se pudo reservar en Supabase: " + bookError.message 
            }));
        }

        return res.json(formatVapiResponse(toolCallId, {
            success: true,
            bookingId: booking.id,
            message: "Turno pre-reservado con éxito. Pide confirmación verbal final."
        }));
    } catch (error) {
        console.error("Error detallado en lockSlot:", error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
};

export const confirmBooking = async (req, res) => {
    try {
        const { args, callId, toolCallId } = getVapiContext(req);
        // Usar callId de Vapi de forma preferente
        const validCallSessionId = callId || args.callSessionId;
        
        console.log(`[Webhook] Confirmando reserva para session: ${validCallSessionId}`);

        // 3. Convertir el Soft-Lock en reserva definitiva
        const { data, error } = await supabase
            .from('bookings')
            .update({ status: 'CONFIRMED', updated_at: new Date().toISOString() })
            .eq('call_session_id', validCallSessionId)
            .eq('status', 'PENDING')
            .select();

        if (error || data.length === 0) {
            console.error("Error BD confirmBooking:", error || "No row found");
            return res.json(formatVapiResponse(toolCallId, { 
                success: false, 
                message: "No se encontró un Lock activo para esta llamada." 
            }));
        }

        return res.json(formatVapiResponse(toolCallId, {
            success: true,
            booking: data[0],
            message: "Reserva completada exitosamente. Se notificará vía SMS."
        }));
    } catch (error) {
        console.error("Error en confirmBooking:", error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
};
