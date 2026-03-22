# Chatvoz SaaS - Voice AI Conversational System

Conversational AI Voice Agents for SMBs (restaurants, barber shops, clinics, etc.) with a focus on low latency and deterministic booking.

## Tech Stack
-   **Voice Agent Platform:** Vapi / Retell AI
-   **Backend:** Node.js (Express), Supabase (PostgreSQL)
-   **Orchestration:** n8n
-   **Status Monitoring:** Helicone / LangSmith

## Architecture
This project uses a "Deterministic Booking Architecture" where the voice agent acts as an order taker, communicating via webhooks with a backend that manages atomic database locks and confirmation steps to prevent hallucinations and double-booking.

## Project Structure
-   `/backend`: Node.js Express server for deterministic logic and Supabase integration.
-   `/db`: SQL schema for the PostgreSQL database.
-   `/voice_agent`: Configuration and system prompts for the voice platform.
-   `agents.md`: Phase tracking and context manager for AI agents.

## Getting Started
1. Set up your Supabase project using `/db/schema.sql`.
2. Configure `.env` in `/backend` using `.env.example`.
3. Deploy the backend and update the webhook URL in `/voice_agent/vapi_assistant_config.json`.
4. Import the configuration into Vapi/Retell.
