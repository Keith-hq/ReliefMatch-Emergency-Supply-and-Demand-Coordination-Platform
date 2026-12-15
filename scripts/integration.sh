#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/setup.sh
COMPOSE_PROJECT_NAME="reliefmatch-check-$(openssl rand -hex 6)"
export COMPOSE_PROJECT_NAME
export APP_PORT=0
cleanup() {
    if [ "$?" -ne 0 ]; then
        docker compose logs --tail=100 app db || true
    fi
    docker compose down -v --remove-orphans --rmi local
}
trap cleanup EXIT
run_http_checks() {
    local address
    address=$(docker compose port app 8080)
    APP_PORT="${address##*:}" python3 scripts/smoke.py "$@"
}

docker compose up --build -d --wait --wait-timeout 180
docker compose exec -T db psql -XqAt -U postgres -d reliefmatch < scripts/check-stock.sql | run_http_checks
docker compose exec -T app bash -s < scripts/jms-smoke.sh
# Exercise the deployment budget without running javac or the admin CLI inside it.
if [[ ${EXPORT_WAR:-} == true ]]; then
    export COMPOSE_FILE=compose.yaml:deploy/demo/limits.yaml
fi
docker compose up -d --force-recreate --wait --wait-timeout 180
run_http_checks --after-restart

# Export the exact application that survived the restart check.
if [[ ${EXPORT_WAR:-} == true ]]; then
    docker compose exec -T db psql -XqAt -U postgres -d reliefmatch < scripts/check-stock.sql | run_http_checks
    docker compose stats --no-stream
    docker compose cp app:/opt/jboss/wildfly/standalone/deployments/ROOT.war target/ROOT.war
fi
