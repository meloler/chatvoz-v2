import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { checkAvailability, lockSlot, confirmBooking } from './controllers/bookingController.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Main Webhook Routes consumidas por (Vapi / Retell)
app.post('/api/tools/check-availability', checkAvailability);
app.post('/api/tools/lock-slot', lockSlot);
app.post('/api/tools/confirm-booking', confirmBooking);

// Healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Chatvoz Deterministic Backend Runner Activo' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Backend Server escuchando en el puerto ${PORT}`);
});
