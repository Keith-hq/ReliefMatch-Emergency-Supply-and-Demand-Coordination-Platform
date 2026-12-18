# ReliefMatch

Jakarta EE emergency supply and demand coordination demo. The application provides role-scoped demand and supply APIs, a globally sorted recommendation preview, allocation transactions, cancellation, Outbox/JMS notifications, and a small browser interface.

## Requirements

- Docker Desktop with its Linux container engine running
- Java 21
- Maven 3.9.9 or later

The container build uses WildFly 38.0.1.Final on Java 21 with `standalone-full.xml`, PostgreSQL 16, and the WildFly Artemis messaging subsystem. The server provides Jakarta EE 10, matching the application API baseline. Credentials in this document and Compose defaults are for local coursework demonstrations only.

## Start the platform

From this directory first run `mvn -B clean package`, then run `docker compose up --build -d --wait`. Check `docker compose ps` and `docker compose logs -f app`. Open [http://localhost:8080/reliefmatch](http://localhost:8080/reliefmatch). The readiness endpoint checks the live PostgreSQL datasource at [http://localhost:8080/reliefmatch/api/health/ready](http://localhost:8080/reliefmatch/api/health/ready). The demo clock defaults to the fixed date `2026-12-14` for reproducibility. Set `BUSINESS_DATE` to another ISO date when preparing a different exercise. The default should be updated when the course demonstration date changes.

The browser application uses the bilingual coordination console from the first-stage project. English and Simplified Chinese are available from Settings. The console calls this application's bearer-token API for login, role-scoped data, recommendations, allocation updates, and notification read status. No page action substitutes local demo data for a server response.

The application applies versioned SQL migrations on startup and inserts synthetic organizations, one demand and one supply batch. Demo accounts are `coord-demo`, `shelter-demo`, `shelter-north-demo`, and `supplier-demo`. The coordinator can select either seeded shelter or any other shelter organization returned by the authorized shelter-list API. The local-only default password is `DemoOnly-Password-123!`. Override it on first database initialization with `DEMO_PASSWORD`. Do not use demo credentials or the Compose database password outside a local isolated demo. The native demo can set `SHELTER_DEMO_PASSWORD`, `SUPPLIER_DEMO_PASSWORD` and `COORDINATOR_DEMO_PASSWORD` for role-specific credentials. Both shelter accounts use the shelter setting on first creation. Existing account hashes are preserved across deployments.

Log in with `POST /reliefmatch/api/auth/login` and a JSON body such as:

```json
{"username":"coord-demo","password":"DemoOnly-Password-123!"}
```

Use the returned `accessToken` as `Authorization: Bearer <token>`. Tokens are random, expire after eight hours, are stored as SHA-256 hashes, and can be revoked with `POST /reliefmatch/api/auth/logout`. Passwords use PBKDF2-HMAC-SHA256 with individual random salts. The demonstration Compose port is plain HTTP. Use TLS and a secret manager before exposing any deployment beyond a local demo.

## Core API

Local Compose serves these endpoints under `/reliefmatch/api`. The HTTPS demo serves them under `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | Create an eight-hour bearer session |
| POST | `/auth/logout` | Revoke the current session |
| GET | `/organizations/shelters` | List selectable shelters for coordinators |
| GET, POST | `/demands` | Role-scoped demand list and creation |
| GET, POST | `/supplies` | Role-scoped batch list and supplier registration |
| POST | `/recommendations/preview` | Globally simulate all open demands using one weight profile |
| POST | `/recommendations/compare` | Compare both profiles from the same database snapshot |
| GET, POST | `/allocations` | List allocations or confirm with an `idempotencyKey` |
| PATCH | `/allocations/{id}/status` | Advance or cancel an allocation |
| GET | `/notifications` | List the current user's notifications |
| PATCH | `/notifications/{id}/read` | Mark a notification read |

Errors use `{ "code", "message", "requestId" }`. The request ID is per HTTP request. `idempotencyKey` is a separate client-generated business key for allocation retries. Quantities are positive integers. All allocation confirmation paths lock demand then batch, re-check current stock/gap and update both in one transaction. Cancellation locks allocation, demand, then batch and restores exactly once.

## Automated tests

Run `mvn test` for unit tests. This compiles the application and runs the pure recommendation and password tests. Start Docker Desktop and run `./scripts/verify.ps1` in PowerShell for the complete verification workflow. It uses an isolated Compose project and temporary database volume, runs Maven unit tests, starts PostgreSQL and WildFly, runs PostgreSQL schema and constraint tests, JMS container tests, and API end-to-end tests for permissions, recommendation, idempotency, concurrent stock protection, state changes, cancellation, and notification delivery. It then deploys the same WAR as `ROOT.war` and checks the demo root-context readiness route. Integration tests are in `src/test/java` and are tagged `integration`.

Integration results require a working Docker daemon and are not inferred from a successful compile or unit test run. Testcontainers uses isolated disposable PostgreSQL and Artemis containers. End-to-end tests target the Compose application and use unique data per run. If Docker Desktop cannot pull the BuildKit helper image, run `./scripts/verify.ps1 -DockerBuildKit 0` in PowerShell to use the Docker classic builder for the local image build.

For a controlled failed-event review, run `scripts/outbox-recovery.ps1 -ListFailed` from this directory. After checking the allocation and notification state, replay one event with `scripts/outbox-recovery.ps1 -EventId <event-id> -Acknowledge`. The script preserves the event ID and notification idempotency key. See the [message recovery runbook](../docs/第二阶段消息恢复运行手册.md).

The coordinator's organization selector is loaded from `/organizations/shelters`. The endpoint is coordinator-only and includes all organizations whose type is `SHELTER`, sorted by display name and ID. Migrations seed two synthetic shelters so both choices are available in the local demo.

## Stop services

Run `docker compose down`. This stops the containers and retains the PostgreSQL named volume. `docker compose down -v` deletes the local demo database and its data.
