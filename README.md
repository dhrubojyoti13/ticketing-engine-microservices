# AetherSeats — High-Concurrency Ticketing Microservices

A multi-service event ticketing platform built with **Java 21**, **Spring Boot**, **PostgreSQL**, **Redis**, **Apache Kafka**, and a **React + TypeScript** checkout and operations console. It focuses on idempotent seat reservations, pessimistic locking, transactional outbox publishing, Saga-style payment settlement, live gateway telemetry, and SVG barcode receipt verification.

> **Current Readiness:** **Demo / Local Testing Ready (Not Production Ready).** All four backend modules compile and can be exercised through the UI, while Redis connectivity (`booking-service` currently reports `DEGRADED`), BOM/CVE remediation, full multi-module dependency verification, and server-side payment signature/webhook hardening remain open.

---

## System Architecture

| Service                | Port          | Primary Responsibility                                                     | Stack                                                   |
| :--------------------- | :------------ | :------------------------------------------------------------------------- | :------------------------------------------------------ |
| `gateway-service`      | `8080`        | Edge routing, CORS, actuator aggregation                                   | Spring Cloud Gateway, Actuator                          |
| `booking-service`      | `8081`        | Seat map, idempotent holds, pessimistic locks, hold expiry, outbox relay   | Spring Boot, Spring Data JPA, Redis, Flyway, PostgreSQL |
| `payment-service`      | `8082`        | Payment intents, confirmation, Saga/Kafka settlement                       | Spring Boot, Kafka, JPA, PostgreSQL                     |
| `notification-service` | `8083`        | Post-settlement ticket/receipt dispatch                                    | Spring Boot, Kafka, Actuator                            |
| `frontend`             | Vite dev/prod | Seat map, idempotency replay & `409` testing, checkout, telemetry, barcode | React, TypeScript, Vite                                 |

- **Storage & Messaging:** PostgreSQL (local setups commonly expose host port `5433` with Flyway migrations in `booking-service`), Redis for distributed seat locks/TTLs, and Kafka fed by a transactional outbox.
- **Idempotency & Concurrency:** `Idempotency-Key` headers on booking holds and payment intents/confirmations, `@Lock(PESSIMISTIC_WRITE)` queries (`findByShowIdAndIdInForUpdate`), and `409 Conflict` handling under contention.
- **Checkout & Receipts:** Hold countdowns (`holdExpiresAt`), settlement polling (`useCheckoutFlow`), provider-agnostic checkout (`GatewayPaymentPanel` with Razorpay + token/mock fallback), and a deterministic SVG barcode (`PaymentBarcode`).

---

## Project Structure

```text
ticketing-engine-microservices/
├── README.md
├── backend/
│   ├── pom.xml                        # Parent POM (ticketing-engine-parent)
│   ├── docker-compose.yml             # Local PostgreSQL, Redis, Kafka, etc.
│   ├── gateway-service/
│   ├── booking-service/
│   ├── payment-service/
│   └── notification-service/
└── frontend/
    ├── .env
    └── src/
        ├── api/ticketingApi.ts
        ├── hooks/useCheckoutFlow.ts
        ├── components/
        │   ├── GatewayPaymentPanel.tsx
        │   ├── PaymentBarcode.tsx
        │   └── TelemetryFeed.tsx
        ├── pages/ShowCheckoutPage.tsx
        └── types/ticketing.ts
```

---

## Prerequisites

- **JDK 21** (64-bit)
- **Maven 3.9+** (or IntelliJ IDEA's bundled Maven on Windows)
- **Docker / Docker Compose**
- **Node.js & npm**

---

## Local Setup (Windows PowerShell)

### 1. Add Maven to `PATH` (If Using IntelliJ's Bundled Maven)

```powershell
$mavenBin = "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.4\plugins\maven\lib\maven3\bin"
$env:PATH = "$mavenBin;$env:PATH"
mvn -v
```

### 2. Start Infrastructure & Verify Redis

```powershell
cd D:\ticketing-engine-microservices\backend
docker compose up -d
Test-NetConnection -ComputerName localhost -Port 6379
```

### 3. Build Backend Modules

```powershell
# Cap JVM memory to avoid native-memory allocation crashes during large scans
$env:MAVEN_OPTS = "-Xms256m -Xmx1g -XX:MaxMetaspaceSize=512m -XX:ReservedCodeCacheSize=128m -XX:+TieredCompilation -XX:TieredStopAtLevel=1"

# Install parent POM if updated, then compile the reactor
mvn -N install
mvn -T 1C test-compile
```

### 4. Configure & Start Frontend

```powershell
cd D:\ticketing-engine-microservices\frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Example `.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_PAYMENT_PROVIDER=RAZORPAY
```

---

## Verification & Troubleshooting Commands

```powershell
# Filtered dependency tree for a single service (quote -Dincludes in PowerShell)
mvn -pl payment-service -am dependency:tree "-Dincludes=org.postgresql:postgresql,ch.qos.logback,com.fasterxml.jackson.core:jackson-databind,org.springframework.kafka:spring-kafka"

# Export per-module trees offline to avoid multi-module OOMs
mvn -o -pl gateway-service -am dependency:tree -DoutputFile=gateway-deps.txt
mvn -o -pl booking-service -am dependency:tree -DoutputFile=booking-deps.txt

# Resume a reactor build from booking-service
mvn -T 1C test-compile -rf :booking-service
```

---

## Known Gaps Before Production

- **Redis health:** Bring Redis online so `booking-service` leaves `DEGRADED` (`Redis DOWN (DB UP)`) and enforces distributed locks/TTLs.
- **BOM & CVE alignment:** The parent POM is still tied to Spring Boot `3.3.5` (with `logback-classic` overridden to `1.5.37` and transitive Mend.io findings across Boot, Jackson, Tomcat, Kafka, Netty, and Spring Cloud). Align BOM/overrides, re-check `dependency:tree`, and re-scan.
- **Payment & gateway security:** Perform Razorpay/Stripe signature and webhook verification strictly server-side in `payment-service` before settling bookings, and enforce gateway auth, CORS allowlists, and rate limits.
- **Test coverage:** Add automated integration tests for idempotent replays, `409` race conflicts, hold expiration/seat release, and Saga compensation.
