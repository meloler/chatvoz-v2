import { supabase } from '../services/supabase.js';

export const checkAvailability = async (req, res) => {
    try {
        const { businessId, date, serviceId } = req.body;
        
        // Aquí conectaremos con la BD real para descontar los turnos ocupados
        // y calcular disponibilidad usando `date-fns`.
        console.log(`[Webhook] Consultando disponibilidad para ${date}`);

        // TODO: Implementar validación real contra db.bookings
        const mockAvailableSlots = [
            { startTime: `${date}T10:00:00Z`, endTime: `${date}T10:30:00Z` },
            { startTime: `${date}T14:00:00Z`, endTime: `${date}T14:30:00Z` }
        ];

        return res.json({
            success: true,
            availableSlots: mockAvailableSlots,
            message: "Disponibilidad consultada con éxito"
        });
    } catch (error) {
        console.error("Error en checkAvailability:", error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
};

export const lockSlot = async (req, res) => {
    try {
        let { callSessionId, businessId, customerPhone, serviceId, startTime, endTime } = req.body;
        
        // Fallbacks hardcoded si llegan undefined
        businessId = businessId || "550e8400-e29b-41d4-a716-446655440000";
        serviceId = serviceId || "04071850-8b9a-4e1b-b79e-727878347895";

        console.log(`[Webhook] Bloqueando slot ${startTime} para ${customerPhone}`);

        // 1. Asegurar la existencia del cliente (upsert)
        const { data: customer, error: custError } = await supabase
            .from('customers')
            .upsert({ business_id: businessId, phone: customerPhone, name: 'Llamador' }, { onConflict: 'business_id,phone' })
            .select()
            .single();

        if(custError) throw custError;

        // 2. Insertar una reserva "PENDING" (Activa el Soft-Lock)
        const { data: booking, error: bookError } = await supabase
            .from('bookings')
            .insert({
                business_id: businessId,
                customer_id: customer.id,
                service_id: serviceId,
                call_session_id: callSessionId,
                start_time: startTime,
                end_time: endTime,
                status: 'PENDING'
            }).select().single();

        if (bookError) {
            return res.status(409).json({ success: false, message: "El horario ya no está disponible (double booking prevenido)." });
        }

        return res.json({
            success: true,
            bookingId: booking.id,
            message: "Turno pre-reservado (Lock activo por 5 minutos)."
        });
    } catch (error) {
        console.error("Error detallado en lockSlot:", error);
        return res.status(500).json({ success: false, error: 'Internal server error', details: error.message || error });
    }
};

export const confirmBooking = async (req, res) => {
    try {
        const { callSessionId } = req.body;
        
        console.log(`[Webhook] Confirmando reserva para session: ${callSessionId}`);

        // 3. Convertir el Soft-Lock en reserva definitiva
        const { data, error } = await supabase
            .from('bookings')
            .update({ status: 'CONFIRMED', updated_at: new Date().toISOString() })
            .eq('call_session_id', callSessionId)
            .eq('status', 'PENDING')
            .select();

        if (error || data.length === 0) {
            return res.status(400).json({ success: false, message: "No se encontró un Lock activo para esta llamada." });
        }

        return res.json({
            success: true,
            booking: data[0],
            message: "Reserva completada exitosamente. Se notificará vía SMS."
        });
    } catch (error) {
        console.error("Error en confirmBooking:", error);
        return res.status(500).json({ success: false, error: 'Internal server error' });
    }
};
