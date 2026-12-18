# ReliefMatch

CST3492 Assignment B · Emergency Supply and Demand Coordination Platform

ReliefMatch uses simulated supplies and organisations for a classroom exercise. The Jakarta EE 10 application runs on WildFly 38.0.1.Final (Java 21). WildFly provides the JTA data source and an embedded ActiveMQ Artemis broker. PostgreSQL 16 holds the inventory and demo accounts.

## Current coordination application

The full application and its canonical bilingual console are in [`reliefmatch/`](reliefmatch/README.md). The console there uses the second-stage demand, recommendation, allocation, notification, and bearer-authentication APIs. Start it from that directory and open `http://localhost:8080/reliefmatch/`.

The root Maven project is retained as the first-stage inventory API. CI and the demo release now build and test `reliefmatch/`. The tested second-stage WAR is passed to the existing receiver as `ROOT.war`, while the WAR itself selects its context from its deployment filename. The root service remains available for local first-stage work and is no longer the public demo release target.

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

The root script uses a separate Compose project, an ephemeral loopback port and disposable volumes for first-stage API diagnostics. GitHub Actions uses `scripts/verify-reliefmatch.sh` for the active second-stage application.

## Demo checklist

1. Build the images while online. Run `docker compose ps` and confirm that both services are healthy. Open `/openapi?format=JSON` to check the API and inspect the registration example.
2. Register a batch as `provider`. Record its ID. Check that `partner` sees only its own stock and `coordinator` can read the registered batch. Show the `403` for a write by the coordinator.
3. Recreate the application with `docker compose up -d --force-recreate --wait app`. Sign in again and check the same batch. For a port conflict, export a free `APP_PORT` and repeat the startup command.
4. If the network is unavailable, use the prebuilt images with `docker compose up --no-build --pull never -d --wait`. If login fails, check the pairing of `.env` and the original database volume. Preserve the volume while investigating.

[Platform presentation and Q&A](docs/platform-demo.md) · [Verification evidence](docs/ai4se/evidence/platform-checks.md)

## Classroom deployment

The demo serves Swagger UI at `/docs/` and the API on the same HTTPS origin. Ask the operator for the address and a demo account. Use simulated data. Sign out and refresh the page after testing to clear the request editor.

GitHub Actions runs the full `reliefmatch/` build, unit tests, Compose API/JMS checks and PostgreSQL/Artemis integration tests. It exports the tested `reliefmatch.war` bytes as `ROOT.war` for the existing receiver protocol. Pull requests exercise artifact delivery through download and archive validation. On a push to `master`, the repository variables `RELIEFMATCH_DEPLOY_ENABLED=true` and `RELIEFMATCH_HOST_PREPARED=true` enable SSH delivery. Set the host-prepared variable only after the isolated schema, WildFly data sources and queue are installed and the root-context readiness route has been checked. The gateway uses the dedicated key and pinned host entry in `RELIEFMATCH_DEPLOY_KEY` and `RELIEFMATCH_KNOWN_HOST`.

The gateway runs [the forced relay command](deploy/demo/delivery.py) with `relay` and forwards the package through a private SSH connection. The application host runs the same script with `receive` in its private service directory. Copy [the systemd unit](deploy/demo/reliefmatch-receiver.service) to `/var/lib/reliefmatch-ci/reliefmatch-receiver.service` on the host so the loopback receiver stays available across SSH sessions and machine restarts. With the deployment account and directory shown in the unit, install and start it with:

```sh
sudo install -o root -g root -m 0644 /var/lib/reliefmatch-ci/reliefmatch-receiver.service /etc/systemd/system/reliefmatch-receiver.service
sudo systemctl daemon-reload
sudo systemctl enable --now reliefmatch-receiver.service
sudo systemctl status reliefmatch-receiver.service
sudo ss -ltnp 'sport = :28764'
```

If the deploy job reports `ConnectionRefusedError` for `127.0.0.1:28764`, check `sudo systemctl status reliefmatch-receiver.service` and `sudo journalctl -u reliefmatch-receiver.service -n 100`. The receiver must be active on the same host where the forced SSH command runs. It verifies the public GitHub run, successful `verify` job, current branch tip and artifact SHA-256. It retains the previous WAR and restores it if deployment or health checks fail. Sign in again after a release. To pause deliveries, set the variable to `false`. To retry a failed delivery, rerun the failed job for the current `master` while its artifact is available.

The ReliefMatch WAR has no fixed context root. The local Compose file names it `reliefmatch.war`, which serves `/reliefmatch/`. The current demo receiver names the same tested bytes `ROOT.war`, which serves the console at `/`. The health API retains `/api/health` for the receiver's first rollout check and exposes `/api/health/ready` for database readiness.

The demo host runs Java 21 and WildFly 38.0.1.Final. The `preconfigure` job runs after the verified build on a `master` push and executes [the idempotent online preparation script](deploy/prepare-online.sh) through the pinned deployment host. It prepares the isolated `reliefmatch_v2` schema, adds the two ReliefMatch data sources and `ReliefMatchEvents` queue when absent, reloads WildFly when resources change, and waits for root-context readiness. The script uses `DB_PASSWORD` from the WildFly service environment or an available local database administrator path. The repository variable `RELIEFMATCH_DEPLOY_ENABLED=true` remains the release switch. The delivery step runs only after this preconfiguration succeeds, so a missing schema or WildFly resource blocks the WAR cutover. The equivalent resources for a fresh host remain in [deploy/wildfly.cli](deploy/wildfly.cli) and [deploy/init.sql](deploy/init.sql). This keeps the existing first-stage tables in `public` while the second-stage migrations use `reliefmatch_v2`.

Run `python3 -m unittest discover -s deploy/demo -v` to test the delivery checks and simulated rollback. The GitHub Actions workflow also checks the ReliefMatch artifact and health route.
