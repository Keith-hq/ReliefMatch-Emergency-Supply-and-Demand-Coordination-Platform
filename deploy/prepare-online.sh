#!/usr/bin/env bash
set -Eeuo pipefail

# This script runs on the application host after the verified build has passed.
# It is intentionally idempotent so a retry cannot recreate existing resources.

APP_ROOT="${RELIEFMATCH_APP_ROOT:-/var/lib/reliefmatch-ci}"
DB_HOST="${RELIEFMATCH_DB_HOST:-db}"
if [[ ! "$DB_HOST" =~ ^[A-Za-z0-9._-]+$ ]]; then
  echo 'RELIEFMATCH_DB_HOST contains unsupported characters' >&2
  exit 2
fi

if ! getent hosts "$DB_HOST" >/dev/null 2>&1 && getent hosts localhost >/dev/null 2>&1; then
  DB_HOST=localhost
fi

if [[ -z "${JBOSS_HOME:-}" ]]; then
  for candidate in \
    "$APP_ROOT/wildfly" \
    /opt/wildfly \
    /opt/jboss/wildfly \
    "$HOME/wildfly"; do
    if [[ -x "$candidate/bin/jboss-cli.sh" ]]; then
      JBOSS_HOME="$candidate"
      break
    fi
  done
fi
if [[ -z "${JBOSS_HOME:-}" || ! -x "$JBOSS_HOME/bin/jboss-cli.sh" ]]; then
  echo 'WildFly jboss-cli.sh was not found' >&2
  exit 3
fi

sql_file=$(mktemp)
trap 'rm -f "$sql_file"' EXIT
cat >"$sql_file" <<'SQL'
BEGIN;
CREATE SCHEMA IF NOT EXISTS reliefmatch_v2 AUTHORIZATION relief_app;
ALTER SCHEMA reliefmatch_v2 OWNER TO relief_app;
GRANT USAGE, CREATE ON SCHEMA reliefmatch_v2 TO relief_app;
COMMIT;
SQL

load_service_password() {
  [[ -n "${DB_PASSWORD:-}" ]] && return 0
  command -v systemctl >/dev/null 2>&1 || return 0
  local unit environment password
  for unit in wildfly reliefmatch-wildfly reliefmatch; do
    environment=$(systemctl show "$unit" --property=Environment --value 2>/dev/null || true)
    password=$(printf '%s\n' "$environment" | tr ' ' '\n' | sed -n 's/^DB_PASSWORD=//p' | head -n 1)
    if [[ -n "$password" ]]; then
      DB_PASSWORD="$password"
      export DB_PASSWORD
      return 0
    fi
  done
}

load_service_password
schema_ready=false
if command -v psql >/dev/null 2>&1; then
  if [[ -n "${DB_PASSWORD:-}" ]]; then
    if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -U relief_app -d reliefmatch -v ON_ERROR_STOP=1 -f "$sql_file"; then
      schema_ready=true
    fi
  fi
  if [[ "$schema_ready" != true ]] && command -v sudo >/dev/null 2>&1 && sudo -n -u postgres psql -d reliefmatch -v ON_ERROR_STOP=1 -f "$sql_file"; then
    schema_ready=true
  fi
  if [[ "$schema_ready" != true ]] && psql -d reliefmatch -U relief_app -v ON_ERROR_STOP=1 -f "$sql_file"; then
    schema_ready=true
  fi
fi
if [[ "$schema_ready" != true ]]; then
  echo 'Unable to apply reliefmatch_v2 schema with the available database credentials' >&2
  exit 4
fi
echo "Schema reliefmatch_v2 is ready on $DB_HOST"

CLI="$JBOSS_HOME/bin/jboss-cli.sh"
cli_read() {
  local address="$1" output
  output=$("$CLI" --connect --commands="$address:read-resource" 2>&1 || true)
  [[ "$output" == *'"outcome" => "success"'* ]]
}
cli_add() {
  local address="$1" operation="$2"
  "$CLI" --connect --commands="$address:$operation"
}

db_url="jdbc:postgresql://${DB_HOST}:5432/reliefmatch?currentSchema=reliefmatch_v2"
changed=false
if ! cli_read '/subsystem=datasources/data-source=ReliefMatchV2DS'; then
  cli_add '/subsystem=datasources/data-source=ReliefMatchV2DS' "add(jndi-name=java:jboss/datasources/ReliefMatchDS,driver-name=postgresql,connection-url=\"$db_url\",user-name=relief_app,password=\"\${env.DB_PASSWORD}\",jta=false,validate-on-match=true,check-valid-connection-sql=\"SELECT 1\",max-pool-size=15)"
  changed=true
else
  echo 'ReliefMatchV2DS already exists'
fi
if ! cli_read '/subsystem=datasources/data-source=ReliefMatchJpaDS'; then
  cli_add '/subsystem=datasources/data-source=ReliefMatchJpaDS' "add(jndi-name=java:jboss/datasources/ReliefMatchJpaDS,driver-name=postgresql,connection-url=\"$db_url\",user-name=relief_app,password=\"\${env.DB_PASSWORD}\",jta=true,validate-on-match=true,check-valid-connection-sql=\"SELECT 1\",max-pool-size=15)"
  changed=true
else
  echo 'ReliefMatchJpaDS already exists'
fi
if ! cli_read '/subsystem=messaging-activemq/server=default/jms-queue=ReliefMatchEvents'; then
  cli_add '/subsystem=messaging-activemq/server=default/jms-queue=ReliefMatchEvents' 'add(entries=["java:/jms/queue/ReliefMatchEvents"],durable=true)'
  changed=true
else
  echo 'ReliefMatchEvents already exists'
fi
if [[ "$changed" == true ]]; then
  "$CLI" --connect --commands=':reload'
fi

ready=false
for attempt in {1..60}; do
  for port in "${RELIEFMATCH_HEALTH_PORT:-28763}" 8080; do
    for path in /api/health/ready /reliefmatch/api/health/ready; do
      if command -v curl >/dev/null 2>&1 && curl --noproxy '*' -fsS "http://127.0.0.1:${port}${path}" >/dev/null 2>&1; then
        echo "Readiness passed at 127.0.0.1:${port}${path}"
        ready=true
        break 3
      fi
    done
  done
  sleep 2
done
if [[ "$ready" != true ]]; then
  echo 'ReliefMatch readiness did not recover after WildFly configuration' >&2
  exit 5
fi
