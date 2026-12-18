# Classroom host operations

The HTTPS gateway and the Java host have different roles. The gateway serves the site through a private reverse SSH connection. The Java host runs Java 21, WildFly 38.0.1.Final, PostgreSQL 16, the embedded Artemis broker and the release receiver. Only the gateway needs inbound public access.

## Application host

Use a private service directory owned by the application user. Keep `env.sh`, `.env`, `gateway.env`, `gateway_key`, `pinned_host` and database backups out of Git. Restrict this directory to the owner. The native host requires Bash, tmux, flock, procps, curl, OpenSSH, Python 3.9+ and an existing configured WildFly and PostgreSQL installation.

1. Set `BASE`, `JAVA_HOME`, `JBOSS_HOME`, `PGDATA`, `PGPORT`, `APP_PORT=28763`, `TZ=Asia/Shanghai` and `PATH` in `env.sh`. The scripts expect WildFly at `$BASE/wildfly`. Keep HTTP and management bound to loopback. Configure the native driver and pools using [wildfly.cli](../wildfly.cli) and [business.cli](../business.cli) with local database hostnames, ports and driver path. Apply these CLI files once to a fresh configuration.
2. Keep the original inventory database separate from the `coordination` database. Create the latter with a dedicated `coordination` login as owner. The business application applies its versioned schema and seed migrations on first start. Configure private values for `DB_PASSWORD`, `BUSINESS_DB_PASSWORD`, `DEMO_PASSWORD` and, for distinct classroom passwords, `SHELTER_DEMO_PASSWORD`, `SUPPLIER_DEMO_PASSWORD` and `COORDINATOR_DEMO_PASSWORD` in `.env`. `BUSINESS_DATE` optionally fixes the scenario date. Seed passwords apply only at account creation.
3. In `gateway.env` set `GATEWAY_HOST` to the gateway and `GATEWAY_BIND` to the gateway's private address reachable by its HTTPS proxy. Use an independently verified SSH host key in `pinned_host` and a dedicated forwarding key. Restrict the gateway account to the two reverse listeners and disable shell sessions. Route `/`, `/index.html`, `/app.css`, `/app.js`, `/i18n.js`, `/reliefmatch/api/*`, `/reliefmatch/openapi.yaml`, `/api/*` and `/openapi` through the HTTP listener. `/docs/` is available when the host also provides Swagger UI. Keep management and the release port private.
4. Copy the six shell scripts and `delivery.py` into the private directory. Install `ROOT.war` and `reliefmatch.war` from a verified release into `wildfly/standalone/deployments`. Keep the exact `reliefmatch-release.zip` in `releases/` named by its SHA-256 plus `.zip`. Point `current.zip` at that file after both applications pass health checks. The receiver needs this known good baseline before the first automatic deployment.
5. Run `bash resume.sh`. On hosts with a user startup hook, invoke `ensure.sh` after user networking is ready. An example for Bash, placed before the non-interactive return, is shown below. The host must supply the working network and persistent user directory. A suspended lab environment needs to be awakened by its platform.

```sh
if [ -z "${TMUX:-}" ] && [ -x "$HOME/.local/share/reliefmatch/ensure.sh" ]; then
    "$HOME/.local/share/reliefmatch/ensure.sh" </dev/null >/dev/null 2>&1 || true
fi
```

`tmux -L reliefmatch ls` should list `guard`, `app`, `link` and `delivery`. The guard restores missing sessions every ten seconds. `run.sh` verifies the wrapper and JVM identity, keeps PostgreSQL running and closes the monitor's lock descriptor in child services. `link.sh` reconnects the tunnel. `receiver.sh` restarts a failed receiver. For maintenance, create `maintenance` in the service directory before stopping the relevant sessions, then remove that marker and run `bash resume.sh` to restore them. On systemd hosts the included [unit](reliefmatch-receiver.service) can manage the receiver instead of the tmux delivery session. Use one supervisor per process.

## Verified releases

The gateway constrains the CI key to `python3 -I delivery.py relay` with a timeout. The relay connects to its loopback port 28764, forwarded back to the Java host's loopback receiver. The receiver serialises releases, verifies the workflow, repository, push event, current `master` commit, successful `verify` job and raw artifact SHA-256 against GitHub, then checks the ZIP members. It advances `current.zip` only after both WildFly deployment markers change and both health endpoints report `UP`. A failed activation triggers a redeployment of the previous pair. Keep database backups for separate schema recovery.

For a refused connection, check the two listeners on the gateway, then the `link` and `delivery` sessions on the Java host. Check `link.log`, `delivery.log`, `server.log` and both readiness endpoints. Retry the failed job for the latest `master` while its artifact is retained. Set the repository variable `RELIEFMATCH_DEPLOY_ENABLED=false` to pause remote delivery. The pipeline updates the two WARs. Coordinate changes to host scripts, database configuration and the gateway separately.
