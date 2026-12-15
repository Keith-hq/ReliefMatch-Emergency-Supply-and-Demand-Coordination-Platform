# ReliefMatch · Platform and inventory demo

**CST3492 · Assignment B**

**Speaker time** 3 minutes, followed by questions

## Before presenting

Start the stack with `./scripts/setup.sh` and `docker compose up --build -d --wait` from the project root. Keep `.env` off the shared screen. Prepare one browser profile for `provider`, one for `partner` and one for `coordinator`. Use the same host and port in all tabs. Open the [generated API definition](http://127.0.0.1:18080/openapi?format=JSON), the [health check](http://127.0.0.1:18080/api/health) and the [verification record](ai4se/evidence/platform-checks.md). The [README](../README.md) contains the registration example.

## 0:00–0:40 · Architecture

*Show `docker compose ps` and the [architecture diagram](platform.md).*

“ReliefMatch runs as one Jakarta EE application and one PostgreSQL database. The application server, WildFly, includes the Artemis message broker. This is why you see two containers. A browser request goes through a Jakarta REST endpoint to a CDI service. The service checks the current user's role and organisation. JPA then reads or writes the batch inside PostgreSQL. We keep database records and the broker journal in separate volumes.”

## 0:40–1:45 · One batch, three views

*Register 12 boxes of water for North Depot with a valid expiry date. Note the returned ID. Show that ID in the provider and coordinator views, then look it up as the South Depot provider.*

“North Depot supplies twelve boxes of water. The server assigns ownership from the session and sets both quantities to twelve. The South Depot account can sign in, but its inventory query only returns South Depot records. The coordinator sees both organisations. When we try to register stock as the coordinator, the server returns 403.”

*Show `GET /api/supplies?availableOnly=true`. Point to the expiry date and remaining quantity.*

“A batch stays available through its expiry date in Shanghai time. Once it expires or reaches zero, it remains in the inventory history and drops out of the available list.”

## 1:45–3:00 · Evidence and recovery

*Show the unit-test count, JMS check and restart result in the verification record.*

“The tests cover malformed requests, invalid units, quantity limits and the expiry boundary. We also submitted four registrations concurrently and checked that all four IDs and quantities were distinct. A database constraint rejects negative balances and balances above the initial quantity.”

“For messaging, a temporary component sends a message with a unique correlation ID. It receives that same message from the allocation queue and is removed. The next messaging tests will cover duplicate delivery and retries in the business workflow.”

“We stopped PostgreSQL while the application stayed up. The health endpoint reported 503. After the database came back, the application reconnected and we could read the same batch. We also restarted both processes and checked the saved inventory again.”

## Questions to rehearse

**How do you prevent a provider from writing stock for another organisation?**

The request accepts five fields. The server rejects client-supplied ownership and derives the organisation from the authenticated session. The database query also restricts results to that organisation.

**What does the concurrency test establish?**

They verify independent inserts. To test allocation we need competing requests for the same limited batch and demand, followed by checks of balances, allocation records and cancellation behaviour.

**What did AI contribute, and how did you verify it?**

Codex drafted the environment, inventory endpoints and checks. The first deployment exposed a broker directory permission problem. Malformed request tests exposed HTTP 500 responses. The automated checks then verified startup and the expected HTTP 400 responses. The [AI4SE log](../AI4SE.md) links each stage to its evidence and distinguishes automated checks from team review.

## Recovery during the demo

- For a port conflict, set `APP_PORT` to a free local port, start the stack again and update the browser URLs.
- For a network outage, run `docker compose up --no-build --pull never -d --wait` with the prebuilt images.
- If a session expires, sign in again and check the batch ID before resubmitting. If the database is slow to start, check `docker compose ps` and `docker compose logs --tail=50 db app`. Preserve the existing volumes.
