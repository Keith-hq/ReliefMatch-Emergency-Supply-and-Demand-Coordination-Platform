#!/usr/bin/env bash
# Native, user-owned classroom installation. env.sh sets the runtime paths and ports.
set -eu
cd "$(dirname "$0")"
umask 077
. ./env.sh
. ./.env
: "${DB_PASSWORD:?}" "${BUSINESS_DB_PASSWORD:?}" "${DEMO_PASSWORD:?}"
export DB_PASSWORD BUSINESS_DB_PASSWORD DEMO_PASSWORD BUSINESS_DATE
export SHELTER_DEMO_PASSWORD SUPPLIER_DEMO_PASSWORD COORDINATOR_DEMO_PASSWORD
exec 8>runtime.lock
flock -n 8 || exit 1
while true; do
    if ! pg_ctl status >/dev/null; then
        pg_ctl -l "$BASE/postgres.log" -o "-p $PGPORT -h 127.0.0.1 -k $BASE -c shared_buffers=48MB -c max_connections=40" \
            start 8>&- || { sleep 20; continue; }
    fi
    pid=$(cat server.pid 2>/dev/null || true)
    # A recycled PID is insufficient evidence that the wrapper survived a host restart.
    if ! [[ $pid =~ ^[0-9]+$ ]] || ! grep -aFq "$JBOSS_HOME/bin/standalone.sh" "/proc/$pid/cmdline" 2>/dev/null; then
        if ! pgrep -u "$(id -u)" -f "^$JAVA_HOME/bin/java .*$JBOSS_HOME/jboss-modules.jar" >/dev/null; then
            [[ ! -f server.log ]] || mv server.log server.log.old
            "$JBOSS_HOME/bin/standalone.sh" -c standalone-full.xml -b 127.0.0.1 -bmanagement 127.0.0.1 \
                -Djboss.socket.binding.port-offset=$((APP_PORT-8080)) >server.log 2>&1 8>&- &
            echo $! >server.pid
        fi
    fi
    sleep 12 8>&-
done
