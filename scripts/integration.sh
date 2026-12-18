#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
./scripts/setup.sh
COMPOSE_PROJECT_NAME="reliefmatch-check-$(openssl rand -hex 6)"
export COMPOSE_PROJECT_NAME
export APP_PORT=0 BUSINESS_DATE=2026-12-14
# Use only test credentials. The business end-to-end test creates real allocations.
export DEMO_PASSWORD="$(openssl rand -hex 18)"
cleanup() {
    if [ "$?" -ne 0 ]; then
        docker compose logs --tail=100 app db business-db || true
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
address=$(docker compose port app 8080)
origin="http://127.0.0.1:${address##*:}"
curl -fsS "$origin/reliefmatch/openapi.yaml" | grep '^openapi: 3.0.3'
(
    cd reliefmatch
    mvn -B -ntp -Pintegration-tests -Dreliefmatch.baseUrl="$origin" clean verify
    python3 - <<'PYTEST'
from pathlib import Path
import xml.etree.ElementTree as ET
reports = [ET.parse(p).getroot() for p in Path('target/failsafe-reports').glob('TEST-*.xml')]
if not reports or any(int(r.attrib['skipped']) or not int(r.attrib['tests']) for r in reports):
    raise SystemExit('Missing or skipped business integration tests')
print('PASS', sum(int(r.attrib['tests']) for r in reports), 'business integration tests')
PYTEST
)
if [[ ${CHECK_BROWSER:-} == true ]]; then
    node scripts/browser/flow.cjs "$origin"
fi
docker compose up -d --force-recreate --wait --wait-timeout 180
run_http_checks --after-restart
docker compose exec -T business-db psql -XqAt -U postgres -d coordination \
    -c "SELECT count(*) FROM allocation WHERE status='DELIVERED'" | grep -Ex '[1-9][0-9]*'
echo 'PASS delivered allocations survived container recreation'

differences=$(docker compose exec -T business-db psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d coordination \
    < scripts/check-coordination.sql)
if [[ -n "$differences" ]]; then
    printf 'Inventory or demand imbalance (type, ID, stored, expected)\n%s\n' "$differences" >&2
    exit 1
fi
echo 'PASS batch and demand counters match all active allocations'

# Export the applications that survived the restart check.
if [[ ${EXPORT_WAR:-} == true ]]; then
    mkdir -p target
    for war in ROOT.war reliefmatch.war; do
        docker compose cp "app:/opt/jboss/wildfly/standalone/deployments/$war" "target/$war"
    done
    (cd target && python3 -m zipfile -c reliefmatch-release.zip ROOT.war reliefmatch.war)
fi
