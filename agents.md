# Sistema de Rastreo de Contexto y Progreso (Chatvoz SaaS)

> **PROPÓSITO DE ESTE DOCUMENTO:**
> Este archivo actúa como la "fuente de la verdad" para mantener el contexto técnico, las fases del proyecto y los roles de cada agente a lo largo de las sesiones. **Cualquier cambio de fase, decisión técnica importante o avance debe registrarse aquí antes de terminar una sesión.**

---

## 1. Contexto Global y Stack Seleccionado
- **Producto:** Asistente de Voz para Reservas Telefónicas en PyMEs (SaaS).
- **Core Value:** Baja latencia, "Deterministic Booking" (Cero alucinaciones).
- **Stack Técnico:**
  - **Motor de Voz:** Vapi / Retell AI (Opción C).
  - **Orquestación/Flujos:** n8n.
  - **Backend Determinista:** Node.js (TypeScript) + Supabase (PostgreSQL).
- **Estrategia Git:**
  - Rama `main`: Solo para versiones estables listas para producción. Solo se sube a esta rama bajo petición explícita.
  - Rama `David`: Rama de trabajo para los desarrollos generados por el agente (esta sesión). Todo el avance del MVP en Fase 1 está aquí.
  - Rama `Juan`: Rama de trabajo colaborativa para el otro integrante del equipo.

## 2. Especialistas (Roles de Agentes)

Para asegurar el éxito, el desarrollo se compartimenta en los siguientes "Agentes" (roles lógicos):

1. **Agente Arquitecto / CTO:** 
   - *Misión:* Definir el blueprint, reglas de latencia y asegurar la resiliencia (Mitigación de riesgos).
   - *Estado Actual:* Activo (Fase de Diseño Superada).
2. **Agente Voice & Prompts:**
   - *Misión:* Configurar Vapi/Retell, diseñar el `System Prompt`, definir los esquemas de herramientas (`Tools / Function Calling`) y ajustar el comportamiento humano (interrupciones, delays).
3. **Agente Backend & DB:**
   - *Misión:* Construir el MVP en Node.js, crear la base de datos (PostgreSQL), e implementar el `Soft-Lock` (Commit de 2 pasos) para evitar doble reservas.
4. **Agente Integraciones (n8n):**
   - *Misión:* Conectar el Backend con calendarios externos (Google Calendar), WhatsApp (para el dueño) y pasarelas de alertas.
5. **Agente QA & Observabilidad:**
   - *Misión:* (Post-MVP) Crear scripts para evaluación de latencia y calidad de llamadas usando transcripts.

---

## 3. Estado de Fases y Roadmap

### 🔴 FASE 1: MVP Vertical (1 Tipo de Negocio - Peluquería Simple)
**Estado:** `COMPLETADA` (Backend y Prompts definidos)

**Tareas Actuales (Finalizadas):**
- [x] [Agente DB] Diseñar esquema DB (Supabase) para Clientes, Reservas (Status: Pending/Confirmed/Cancelled), y Disponibilidad. (Implementado en `db/schema.sql`)
- [x] [Agente Backend] Crear las funciones serverless de Lock y Confirm (Webhooks que llamará el LLM). (Implementado en carpeta `backend`)
- [x] [Agente Voz] Crear prompt de "Order Taker" asertivo en Vapi con acceso limitado a funciones. (Implementado en `voice_agent/vapi_assistant_config.json`)

### ⚪ FASE 2: Generalización y Multitenant
**Estado:** `PENDIENTE`
- *(Se activará al completar exitosamente una llamada real en Fase 1, leyendo y escribiendo un turno).*

### ⚪ FASE 3: Producción a Escala, Monitoreo y Reglas
**Estado:** `PENDIENTE`
- *(Escalado SIP, Logs de Helicone/Datadog, Evaluador LLM-as-a-Judge).*

---

## 4. Log de Sesiones y Endpoints (Session History)

*Registra aquí el resumen rápido al terminar cada bloque de trabajo.*

- **2026-03-22 (Sesión Arquitectura):** 
  - **Log:** Se definió la Arquitectura de *Deterministic Booking* para separar IA de Base de Datos estricta. Stack decidido: Vapi + n8n + Node+Supabase. Se creó el Roadmap en 3 Fases y este documento `agents.md` para mantener el hilo conductor del desarrollo.
- **2026-03-22 (Sesión Base de Datos):**
  - **Log:** Como "Agente DB", se escribió `db/schema.sql` definiendo las tablas `businesses`, `services`, `customers` y `bookings`. Se implementó el campo `status` ENUM (PENDING/CONFIRMED) y `call_session_id` para garantizar el bloqueo blando (Soft-Locking) durante la llamada.
- **2026-03-22 (Sesión Backend Node):**
  - **Log:** Como "Agente Backend", se creó la carpeta `backend` configurando una API en Express. Se expusieron las 3 _Tools_ necesarias para Vapi (`check-availability`, `lock-slot`, `confirm-booking`) y se conectó la lógica con el cliente de Supabase garantizando el Commit de dos fases.
- **2026-03-22 (GitHub & README):** 
  - **Log:** Se creó el archivo `.gitignore` y un `README.md` explicativo del sistema. Se realizó el commit inicial y se subió todo el proyecto a la rama `main` en GitHub (`trasteroslp-jpg/chatvoz`). 
- **2026-03-22 (Sesión Conexión Supabase MCP):**
  - **Log:** Se detectó que el proyecto `GMapsPro` no era el correcto. Como "Agente DB", se creó desde cero el nuevo proyecto **`Chatvoz`** (ID: `fvsltvsqeufivajjksvq`) vía MCP. Se aplicó el esquema `db/schema.sql`, se configuró el `.env` del backend con la `SERVICE_ROLE_KEY` y se insertó el primer cliente de prueba (Barbería Premium Madrid).
  - **Siguiente Paso:** Validar que los scripts y servidores conecten correctamente en un test en vivo (Despliegue de DB en Supabase + Lanzar servidor Node + Conectar Vapi UI con nuestro Assistant Config). Tras esto, habilitar el "Agente Integraciones" (n8n).
