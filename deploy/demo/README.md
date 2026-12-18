# Classroom host operations

The HTTPS gateway and the Java host have different roles. The gateway serves the site through a private reverse SSH connection. The Java host runs Java 21, WildFly 38.0.1.Final, PostgreSQL 16, the embedded Artemis broker and the release receiver. Only the gateway needs inbound public access.

## Application host

Use a private service directory owned by the application user. Keep `env.sh`, `.env`, `gateway.env`, `gateway_key`, `pinned_host` and database backups out of Git. Restrict this directory to the owner. The native host requires Bash, tmux, flock, procps, curl, OpenSSH, Python 3.9+ and an existing configured WildFly and PostgreSQL installation.

1. Set `BASE`, `JAVA_HOME`, `JBOSS_HOME`, `PGDATA`, `PGPORT`, `APP_PORT=28763`, `TZ=Asia/Shanghai` and `PATH` in `env.sh`. The scripts expect WildFly at `$BASE/wildfly`. Keep HTTP and management bound to loopback. Install the PostgreSQL driver and the [native data sources and queue](coordination.cli) once on a fresh, stopped WildFly instance. Stage the JDBC JAR at `$BASE/postgresql.jar`. Run the CLI from `$BASE` with `BASE`, `PGPORT` and `BUSINESS_DB_PASSWORD` exported. For an existing host inspect its bindings before provisioning. The shared-database `reliefmatch_v2` scripts under `deploy/` target a different installation and share JNDI names with this configuration.
2. Create an isolated `coordination` database with a dedicated `coordination` login as owner. Keep the original inventory database separate. The business application applies versioned migrations on startup. Configure private values for `DB_PASSWORD` (existing inventory pool), `BUSINESS_DB_PASSWORD`, `DEMO_PASSWORD` and, for distinct roles, `SHELTER_DEMO_PASSWORD`, `SUPPLIER_DEMO_PASSWORD` and `COORDINATOR_DEMO_PASSWORD` in `.env`. `BUSINESS_DATE` optionally fixes the scenario date. Seed passwords apply only at account creation.
3. In `gateway.env` set `GATEWAY_HOST` and the private `GATEWAY_BIND` address reachable by the HTTPS proxy. Pin the SSH host key in `pinned_host`. Restrict `gateway_key` to the two reverse listeners and disable shell sessions. Route `/`, `/index.html`, `/app.css`, `/app.js`, `/i18n.js`, `/api/*`, `/openapi.yaml` and the optional `/docs/*` through the HTTP listener. Keep management and release ports private.
4. Copy the six shell scripts and `delivery.py` into the service directory. Back up the database and existing deployments before the initial installation. Stop the previous business WAR before starting `ROOT.war` to keep one set of scheduled tasks. Install a verified `ROOT.war` at `wildfly/standalone/deployments/ROOT.war`. Store identical bytes at `releases/<sha256>.war`. After readiness succeeds, point `current.war` to this file. Run `. ./env.sh && python3 -I delivery.py check` in the service directory to check the installation.
5. Run `bash resume.sh`. On hosts with a user startup hook, invoke `ensure.sh` after user networking is ready. An example for Bash, placed before the non-interactive return, is shown below. The host must supply the working network and persistent user directory. A suspended lab environment needs to be awakened by its platform.

```sh
if [ -z "${TMUX:-}" ] && [ -x "$HOME/.local/share/reliefmatch/ensure.sh" ]; then
    "$HOME/.local/share/reliefmatch/ensure.sh" </dev/null >/dev/null 2>&1 || true
fi
```

`tmux -L reliefmatch ls` should list `guard`, `app`, `link` and `delivery`. The guard restores missing sessions every ten seconds. `run.sh` verifies the wrapper and JVM identity, keeps PostgreSQL running and closes the monitor's lock descriptor in child services. `link.sh` reconnects the tunnel. `receiver.sh` restarts a failed receiver. For maintenance, create `maintenance` in the service directory before stopping the relevant sessions, then remove that marker and run `bash resume.sh` to restore them. On systemd hosts the included [unit](reliefmatch-receiver.service) can manage the receiver instead of the tmux delivery session. Use one supervisor per process.

## Verified releases

The gateway constrains the CI key to `python3 -I delivery.py relay` with a timeout. The relay connects to its loopback port 28764, forwarded back to the Java host's loopback receiver. The receiver serialises releases and verifies the repository, workflow, push event, successful `verify` job, current `master` commit and raw `ROOT.war` SHA-256 against GitHub. Configure `RELIEFMATCH_DEPLOY_KEY` for the forced command and `RELIEFMATCH_KNOWN_HOST` for the pinned gateway. The private host settings remain on the application host.

The receiver runs the local WildFly CLI on loopback port 30673. It checks both JNDI bindings, JTA modes, connection URLs, live database connections and the durable, unpaused `ReliefMatchEvents` queue. The running application must pass `/api/health/ready` with its schema migration and business tables present. The current checksum and deployed WAR must match. A failed prerequisite stops the release before a file replacement. Verify `delivery.log` and `server.log` locally, repair the resource and retry the failed delivery job for the latest `master` while its artifact is retained.

After staging a candidate, the receiver waits up to 90 seconds for a new WildFly deployment marker and successful readiness. It advances `current.war` only on success and redeploys the previous WAR on failure. Keep database backups for schema recovery. If an interruption leaves a mismatch, check the saved checksum and restore the known good `current.war` to the deployment directory before retrying. Coordinate host script changes separately. Set `RELIEFMATCH_DEPLOY_ENABLED=false` to pause delivery.
