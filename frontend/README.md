# AetherSeats — Microservices Ticketing Frontend

Premium React + Vite + TypeScript + Tailwind v4 command center for the High-Concurrency Ticketing Engine.

## Features
- **Service Mesh Probe**: Live health & latency indicators for Gateway (`8080`), Booking (`8081`), Payment (`8082`), and Notification (`8083`).
- **Direct Bypass Toggle**: Switch between Spring Cloud Gateway (`:8080`) and direct Booking Service (`:8081`) during local port-contention debugging.
- **60-Seat Auditorium Grid**: Tier filters (`ALL`, `VIP`, `ORCHESTRA`, `BALCONY`), live selection, and `409 Conflict` seat locking.
- **Idempotency & Saga Controls**: UUID `Idempotency-Key` generator, **Replay Same Key**, **Test 409 Race**, and **Settle :8082**.
- **Distributed Trace Log**: Real-time request/response stream with status codes and latency.

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.
