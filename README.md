# ReliefMatch

CST3492 Assignment B · Emergency Supply and Demand Coordination Platform

ReliefMatch uses simulated supplies and organisations for a classroom exercise. The Jakarta EE 10 application runs on WildFly 38.0.1.Final (Java 21). WildFly provides the JTA data source and an embedded ActiveMQ Artemis broker. PostgreSQL 16 holds the inventory and demo accounts.

## Current coordination application

The full application and its canonical bilingual console are in [`reliefmatch/`](reliefmatch/README.md). The console there uses the second-stage demand, recommendation, allocation, notification, and bearer-authentication APIs. Start it from that directory and open `http://localhost:8080/reliefmatch/`.

The root Maven project is retained as the first-stage inventory API and is still used by the existing CI and deployment workflow. Its former console has been merged into `reliefmatch/` and is no longer packaged in the root WAR. The root service continues to expose its REST API and generated Swagger documentation.

## Run locally

Use Docker Engine with BuildKit and Compose v2, a POSIX shell and OpenSSL. From the repository root run

```sh
./scripts/setup.sh
docker compose up --build -d --wait
curl -fsS http://127.0.0.1:18080/api/health
```

Set `APP_PORT` in your shell to choose a different loopback port. The database, management console and broker use internal connections. `scripts/setup.sh` creates a private `.env` once. Keep that file alongside the local database volume. Database initialisation reads the credentials and `deploy/init.sql` only on first start with an empty volume.

Use `docker compose ps` and `docker compose logs --tail=100 app db` to diagnose startup. `docker compose down` preserves the database and Artemis journal. Run `docker compose up -d --wait` to start them again. Use a fresh Compose project name (`-p`) and a free port for independent test data.

## Service contracts

- `GET /api/health` checks the `supply_batch` relation and the queue binding. It returns HTTP 200 with `status` set to `UP` when ready.
- `java:/jdbc/ReliefMatchDS` is the JTA data source for persistence unit `reliefmatch`. The application uses the restricted `relief_app` database role. Hibernate validates the schema on deployment.
- `java:/jms/queue/AllocationEvents` is the durable allocation queue. Producers and consumers can inject it with `@Resource(lookup = "java:/jms/queue/AllocationEvents")` and use the server's default `JMSContext`.
- Database and application use Asia/Shanghai for inventory dates. `expiryDate` includes the whole named day.

## Inventory API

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

Run `mvn clean verify` with Java 21 and Maven 3.9.9 for JUnit tests and the WAR. The container build runs `mvn verify` as well. For the complete test suite, install Python 3.9+ with time zone data and run

```sh
./scripts/integration.sh
```

The script uses a separate Compose project, an ephemeral loopback port and disposable volumes. It tests database constraints, real HTTP sessions, role and organisation isolation, registration, expiry, pagination and concurrent inserts. A temporary startup bean sends a uniquely tagged JMS message, receives that message and is undeployed. The test recreates both containers and checks the saved batch again. The exit handler removes only the test project. GitHub Actions runs these checks on pull requests and pushes to `master`.

## Demo checklist

1. Build the images while online. Run `docker compose ps` and confirm that both services are healthy. Open `/openapi?format=JSON` to check the API and inspect the registration example.
2. Register a batch as `provider`. Record its ID. Check that `partner` sees only its own stock and `coordinator` can read the registered batch. Show the `403` for a write by the coordinator.
3. Recreate the application with `docker compose up -d --force-recreate --wait app`. Sign in again and check the same batch. For a port conflict, export a free `APP_PORT` and repeat the startup command.
4. If the network is unavailable, use the prebuilt images with `docker compose up --no-build --pull never -d --wait`. If login fails, check the pairing of `.env` and the original database volume. Preserve the volume while investigating.

[Platform presentation and Q&A](docs/platform-demo.md) · [Verification evidence](docs/ai4se/evidence/platform-checks.md)

## Classroom deployment

The demo serves Swagger UI at `/docs/` and the API on the same HTTPS origin. Ask the operator for the address and a demo account. Use simulated data. Sign out and refresh the page after testing to clear the request editor.

GitHub Actions builds the image, runs the integration suite, recreates the containers and exports the tested `ROOT.war`. Pull requests exercise artifact delivery through download and archive validation. On a push to `master`, the repository variable `RELIEFMATCH_DEPLOY_ENABLED=true` enables the SSH delivery step. The gateway uses the dedicated key and pinned host entry in `RELIEFMATCH_DEPLOY_KEY` and `RELIEFMATCH_KNOWN_HOST`.

The gateway runs [the forced relay command](deploy/demo/delivery.py) with `relay` and forwards the package through a private SSH connection. The application host runs the same script with `receive` in its private service directory. It verifies the public GitHub run, successful `verify` job, current branch tip and artifact SHA-256. It retains the previous WAR and restores it if deployment or health checks fail. Sign in again after a release. To pause deliveries, set the variable to `false`. To retry a failed delivery, rerun the failed job for the current `master` while its artifact is available.

The release updates the application on an existing Java 21 / WildFly 38.0.1.Final host. Coordinate database migrations, changes to the runtime, deployment scripts and gateway configuration with the operator. Run `python3 -m unittest discover -s deploy/demo -v` to test the delivery checks and simulated rollback.
