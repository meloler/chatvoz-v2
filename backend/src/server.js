import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { checkAvailability, lockSlot, confirmBooking } from './controllers/bookingController.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// SUPER-LOGGER: Ver cada petición en tiempo real
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] RECIBIDO: ${req.method} ${req.url}`);
    if (Object.keys(req.body).length > 0) {
        console.log(`[Payload]:`, JSON.stringify(req.body, null, 2));
    }
    next();
});

// Main Webhook Routes consumidas por (Vapi / Retell)
app.post('/api/tools/check-availability', checkAvailability);
app.post('/api/tools/lock-slot', lockSlot);
app.post('/api/tools/confirm-booking', confirmBooking);

// Healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Chatvoz Deterministic Backend Runner Activo' });
});

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Backend Server escuchando en el puerto ${PORT}`);
    });
}

export default app;
