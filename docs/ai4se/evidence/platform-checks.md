# Platform verification · 15 December 2026

## Runtime

The local Compose startup check used Java 21, WildFly 38.0.1.Final with the full profile and PostgreSQL 16.16. Both containers reached healthy status. `GET /api/health` returned HTTP 200 and the binding `AllocationEvents`.

The application tests ran on Linux AArch64 with OpenJDK 21, Maven 3.9.9, WildFly 38.0.1.Final, Artemis 2.42.0 and PostgreSQL 16.16. The server and database ran as separate processes on loopback. The server configuration used a local JDBC driver path, database address and port offset. The SQL schema and WAR came from this repository.

## Observed checks

| Check | Evidence |
| --- | --- |
| `mvn clean verify` | JUnit covered valid unit pairs, leap-day expiry, input types, overflow, ownership and malformed JSON. All 25 cases passed. |
| `scripts/check-stock.sql` | The application role received constraint failures for stock below zero and above the initial quantity. A change to the initial quantity was denied. The transaction rolled back. |
| `scripts/smoke.py` | Real session cookies, two providers, one coordinator and one shelter. The API returned 400 for invalid requests, 401 for anonymous access, 403 for disallowed roles and 201 for registration. Four simultaneous registrations produced four distinct rows with the expected quantities. |
| `scripts/jms-smoke.sh` | A temporary startup bean sent and received its own correlation ID through the durable queue. The probe was undeployed. |
| Restart | After a full database and application restart, a fresh login returned the same batch ID and stock values. |
| Recovery | With WildFly running, PostgreSQL was stopped and health returned 503. After PostgreSQL started, health returned 200 and a fresh login restored access to the same batch. |

Selected console output, with host paths and deployment identifiers omitted

```text
[INFO] Tests run: 25, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.160 s -- in org.reliefmatch.supply.RegistrationTest
[INFO] BUILD SUCCESS
PASS health and generated OpenAPI contract
PASS anonymous, invalid credentials and role restrictions
PASS validation, ownership spoofing and unchanged inventory after rejection
PASS organisation isolation, pagination, inclusive expiry, depleted and expired stock
PASS four concurrent registrations and session invalidation
PASS inventory persisted across restart
PASS AllocationEvents JMS send, receive and probe removal
Database stopped, health returned 503
{"queue":"AllocationEvents","status":"UP"}
PASS inventory persisted across restart
```

Use `./scripts/integration.sh` for the disposable Compose suite. The database-only outage was an additional manual service check. Allocation contention, Outbox retries, notification deduplication and the browser workflow still require the corresponding application modules.

## Continuous integration

[GitHub Actions verification on 15 December 2026](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/49471789269/job/152293692486) completed successfully in 74 seconds. The runner built the image, passed all 25 unit tests and ran the HTTP, database and JMS checks on a fresh Compose project. Both containers returned to healthy status after recreation. The stored batch matched the original response. The job removed the temporary containers and both data volumes.
