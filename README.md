# ReliefMatch

CST3492 Assignment B · Emergency Supply and Demand Coordination Platform

ReliefMatch uses simulated supplies and organisations for a classroom exercise. The Jakarta EE 10 application runs on WildFly 38.0.1.Final (Java 21). WildFly provides the JTA data source and an embedded ActiveMQ Artemis broker. PostgreSQL 16 holds the inventory and demo accounts.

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
