-- ==============================================================================
-- CHATVOZ SAAS - CORE DATABASE SCHEMA (Supabase / PostgreSQL)
-- Fase 1: MVP Vertical (Peluquería Simple) con proyección Multitenant (Fase 2)
-- ==============================================================================

-- 1. EXTENSIONES Y ENUMS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Define los estados estrictos de una reserva para el "Soft-Locking"
CREATE TYPE booking_status AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'NO_SHOW');

-- 2. TABLAS PRINCIPALES

-- Tabla: Negocios (Tenants - Preparado para la Fase 2 Multitenant)
CREATE TABLE businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    timezone VARCHAR(50) DEFAULT 'America/Argentina/Buenos_Aires',
    operating_hours JSONB NOT NULL, -- Ej: {"monday": {"open": "09:00", "close": "18:00"}}
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla: Servicios (Ej: Corte de pelo, Tintura)
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 30,
    price DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla: Clientes (Las personas que llaman)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    phone VARCHAR(50) NOT NULL,
    name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(business_id, phone) -- Un cliente es único por negocio a través de su teléfono
);

-- Tabla: Reservas (El "Core" Determinista)
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id),
    service_id UUID REFERENCES services(id),
    
    -- El Vapi/Retell Call ID. Nos sirve para el Commmit de 2 fases.
    call_session_id VARCHAR(255), 
    
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    status booking_status DEFAULT 'PENDING',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. ÍNDICES Y RESTRICCIONES DE CONCURRENCIA (Atomicidad)

-- Índice para búsquedas ultra rápidas de disponibilidad en un rango de fechas
CREATE INDEX idx_bookings_time_range ON bookings (business_id, start_time, end_time);

-- Índice para encontrar reservas amarradas a una llamada activa (para confirmar o deshacer)
CREATE INDEX idx_bookings_call_session ON bookings (call_session_id);

-- Restricción estricta (Exclusion Constraint) para evitar Overbooking a nivel DB.
-- Requiere la extensión btree_gist. Si btree_gist no está en Supabase, la lógica de 
-- atomicidad se manejará en el Backend con Transacciones `SERIALIZABLE` antes del INSERT.
-- CREATE EXTENSION IF NOT EXISTS btree_gist;
-- ALTER TABLE bookings ADD CONSTRAINT no_overlapping_bookings
--     EXCLUDE USING GIST (
--         business_id WITH =,
--         tsrange(start_time, end_time) WITH &&
--     ) WHERE (status IN ('PENDING', 'CONFIRMED'));

-- ==============================================================================
-- NOTA SOBRE GESTIÓN DE ESTADO (Soft-Lock Expire):
-- El Backend correrá un cron-job o checkeará on-the-fly si status = 'PENDING'
-- y (NOW() - created_at) > 5 minutos, considerándolo un "Hold" caducado del asistente de voz.
-- ==============================================================================
