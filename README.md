# ReliefMatch

CST3492 Assignment B · Emergency Supply and Demand Coordination Platform

The bilingual console at `/` uses the coordination API at `/reliefmatch/api`. Run the root Compose stack to serve the console and business services together on WildFly 38.0.1.Final with Java 21 and Jakarta EE 10. The original inventory API at `/api` keeps separate data and accounts. All examples use simulated organisations and supplies.

## Run locally

Use Docker Engine with BuildKit and Compose v2, a POSIX shell and OpenSSL. From the repository root run

```sh
./scripts/setup.sh
docker compose up --build -d --wait
curl -fsS http://127.0.0.1:18080/api/health
curl -fsS http://127.0.0.1:18080/reliefmatch/api/health/ready
```

Set `APP_PORT` in your shell to choose a different loopback port. The database, management console and broker use internal connections. `scripts/setup.sh` creates a private `.env` and fills missing business settings on earlier installations. Keep that file alongside the local database volume. Database initialisation reads the credentials and `deploy/init.sql` only on first start with an empty volume.

Use `docker compose ps` and `docker compose logs --tail=100 app db business-db` to diagnose startup. `docker compose down` preserves the database and Artemis journal. Run `docker compose up -d --wait` to start them again. Use a fresh Compose project name (`-p`) and a free port for independent test data.

## Sign in and coordinate a delivery

Open [the console](http://127.0.0.1:18080/). The role buttons fill in the username. Enter the local `DEMO_PASSWORD` generated in `.env`. The hosted classroom deployment uses separate private credentials. Choose Settings to switch between English and Simplified Chinese.

| Username | Task |
| --- | --- |
| `shelter-demo` | Register a need for six blankets in R1, then review deliveries and notifications. |
| `supplier-demo` | Register six blankets in R2 with a future expiry date. |
| `coord-demo` | Compare Balanced and Urgency-first, confirm the match, then move it from Pending delivery to In transit and Delivered. |

Sign out through the account menu before changing roles. The browser keeps a Bearer session in the current tab. Refresh to see another user's changes. Confirmation and cancellation generate asynchronous notifications. Delivery progress appears under Allocations. Cancelling a pending or in-transit allocation restores both counters. A delivered allocation is final.

`reliefmatch.war` uses `business-db` and the `coordination` database. Its JDBC and JPA pools have separate transaction settings. Allocation changes, history, idempotency records and the Outbox share one PostgreSQL transaction. Artemis carries persistent events on `ReliefMatchEvents`. The [business OpenAPI contract](reliefmatch/openapi.yaml) is served at `/reliefmatch/openapi.yaml`. `BUSINESS_DATE` optionally fixes the stock date for a demonstration. The default uses Asia/Shanghai. See the [standalone business project](reliefmatch/README.md) for the separate WildFly 42 development stack.

## Independent inventory service

- `GET /api/health` checks the `supply_batch` relation and the queue binding. It returns HTTP 200 with `status` set to `UP` when ready.
- `java:/jdbc/ReliefMatchDS` is the JTA data source for persistence unit `reliefmatch`. The application uses the restricted `relief_app` database role. Hibernate validates the schema on deployment.
- `java:/jms/queue/AllocationEvents` is the durable allocation queue. Producers and consumers can inject it with `@Resource(lookup = "java:/jms/queue/AllocationEvents")` and use the server's default `JMSContext`.
- Database and application use Asia/Shanghai for inventory dates. `expiryDate` includes the whole named day.

### Inventory API

Open [the generated OpenAPI definition](http://127.0.0.1:18080/openapi?format=JSON) for request fields, examples, error responses and session details. The [integration notes](docs/platform.md) describe ownership and handoffs.

| Demo account | Password in `.env` | Access |
| --- | --- | --- |
| `provider` | `PROVIDER_PASSWORD` | Register and list North Depot batches |
| `partner` | `PARTNER_PASSWORD` | Register and list South Depot batches |
| `coordinator` | `COORDINATOR_PASSWORD` | Read all batches |
| `site` | `SITE_PASSWORD` | Sign in as a shelter representative |

Use the browser console on the local application origin or a same-origin frontend. The login response sets an HttpOnly session cookie. Sessions expire after 30 minutes of inactivity. The following example reads the demo password from a prompt.

```js
async function post(path, body) {
  const response = await fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
  })
  if (response.status === 204) return
  const data = await response.json()
  if (!response.ok) throw new Error(`${data.message} (${data.requestId})`)
  return data
}
await post('auth/login', {username: 'provider', password: prompt('Provider password')})
await post('supplies', {category: 'WATER', unit: 'BOX', quantity: 12, region: 'NORTH', expiryDate: '2030-06-01'})
console.table(await (await fetch('/api/supplies?availableOnly=true')).json())
await post('auth/logout', {})
```

`GET /api/supplies` includes depleted and expired batches. `availableOnly=true` narrows it to current stock. Use `offset` and `limit` for pages of up to 100 rows. Each successful registration creates a new batch. On a lost response, check the inventory before resubmitting.

## Verification

To add interface copy, add both English and Simplified Chinese to the same entry in
[`i18n.js`](src/main/webapp/i18n.js). Reference the key with `data-i18n` in static HTML,
`t(key, params)` for plain text or `h(key, params)` in an HTML template. Put a whole
sentence in the catalog and use matching placeholders in both languages. Use `Intl`
for dates and numbers. Account names and identifiers are displayed as entered.
Run `node --test scripts/check-i18n.mjs` to check both translations and their parameters.

Run `mvn clean verify` with Java 21 and Maven 3.9.9 for JUnit tests and the WAR. The container build runs `mvn verify` as well. For both applications, install Python 3.9+ with time zone data, Docker Compose, Java 21 and Maven. To include the browser scenario, also install Node.js 20+ and Chrome and run

```sh
npm ci --prefix scripts/browser --ignore-scripts
CHECK_BROWSER=true CHROME_PATH="$(command -v google-chrome)" ./scripts/integration.sh
```

The script uses a separate Compose project, an ephemeral loopback port and disposable volumes. It tests database constraints, real HTTP sessions, role and organisation isolation, registration, expiry, pagination and concurrent inserts. A temporary startup bean sends a uniquely tagged JMS message, receives that message and is undeployed. The business suite runs HTTP, concurrent allocation, cancellation, Outbox, PostgreSQL and Artemis integration tests with a fixed business date. Skipped integration tests fail verification. The browser checks real sign-ins and a complete delivery. After recreating the containers the script checks the original batch and delivered allocations, then [reconciles persisted stock and demand counters](scripts/check-coordination.sql). The exit handler removes only the test project. GitHub Actions runs these checks on pull requests and pushes to `master`.

## Independent inventory checklist

1. Build the images while online. Run `docker compose ps` and confirm that both services are healthy. Open `/openapi?format=JSON` to check the API and inspect the registration example.
2. Register a batch as `provider`. Record its ID. Check that `partner` sees only its own stock and `coordinator` can read the registered batch. Show the `403` for a write by the coordinator.
3. Recreate the application with `docker compose up -d --force-recreate --wait app`. Sign in again and check the same batch. For a port conflict, export a free `APP_PORT` and repeat the startup command.
4. If the network is unavailable, use the prebuilt images with `docker compose up --no-build --pull never -d --wait`. If login fails, check the pairing of `.env` and the original database volume. Preserve the volume while investigating.

[Platform presentation and Q&A](docs/platform-demo.md) · [Verification evidence](docs/ai4se/evidence/platform-checks.md)

## Classroom deployment

The gateway serves the console at `/`, the business Swagger UI at `/docs/` and the inventory Swagger UI at `/docs/?api=inventory`. Use only the private credentials for the selected service. Sign out after testing and refresh Swagger to clear form values.

GitHub Actions builds the image on pull requests and pushes to `master`, tests both applications, recreates the stack and exports the deployed `ROOT.war` and `reliefmatch.war` together in `reliefmatch-release.zip`. Pull requests stop after validating the downloaded artifact. For a push to `master`, the repository variable `RELIEFMATCH_DEPLOY_ENABLED=true` enables SSH delivery using `RELIEFMATCH_DEPLOY_KEY` and `RELIEFMATCH_KNOWN_HOST`. The gateway relays the artifact to the application host. See [host setup and recovery](deploy/demo/README.md) and [integrated verification](docs/ai4se/evidence/integrated-demo.md).
