#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$repo_root/reliefmatch"
export COMPOSE_PROJECT_NAME="reliefmatch-ci-${GITHUB_RUN_ID:-local}-$$"
if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
    export RELIEFMATCH_HTTP_PORT=18080
    export RELIEFMATCH_POSTGRES_PORT=15432
else
    export RELIEFMATCH_HTTP_PORT=0
    export RELIEFMATCH_POSTGRES_PORT=0
fi

cleanup() {
    status=$?
    if (( status != 0 )); then
        docker compose logs --tail=100 app postgres >&2 || true
    fi
    docker compose down -v --remove-orphans || true
    exit "$status"
}
trap cleanup EXIT

DEMO_PASSWORD=$(openssl rand -hex 18)
export DEMO_PASSWORD
mvn -B clean package
docker compose up -d --build --wait --wait-timeout 180
app_port=$(docker compose port app 8080 | sed 's/.*://')
python_command=$(command -v python3 || command -v python || true)
if [[ -z "$python_command" ]]; then
    echo 'Python 3 is required to inspect Failsafe reports.' >&2
    exit 1
fi

mvn -B -Dreliefmatch.baseUrl="http://127.0.0.1:${app_port}" -Pintegration-tests verify

"$python_command" - <<'PY'
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

reports = sorted(Path('target/failsafe-reports').glob('TEST-*.xml'))
if not reports:
    raise SystemExit('No integration test reports were generated.')
suites = [ET.parse(report).getroot() for report in reports]
tests = sum(int(suite.attrib.get('tests', '0')) for suite in suites)
skipped = sum(int(suite.attrib.get('skipped', '0')) for suite in suites)
failures = sum(int(suite.attrib.get('failures', '0')) for suite in suites)
errors = sum(int(suite.attrib.get('errors', '0')) for suite in suites)
print(f'Integration tests: {tests}, skipped: {skipped}, failures: {failures}, errors: {errors}')
if skipped or failures or errors:
    sys.exit('ReliefMatch integration tests must all execute and pass.')
PY

cp target/reliefmatch.war target/ROOT.war
mkdir -p ../target
cp target/ROOT.war ../target/ROOT.war
export RELIEFMATCH_WAR_SOURCE=target/ROOT.war
export RELIEFMATCH_DEPLOYMENT_NAME=ROOT.war
export RELIEFMATCH_CONTEXT_PATH=
docker compose up -d --build --force-recreate --wait --wait-timeout 180 app
app_port=$(docker compose port app 8080 | sed 's/.*://')
curl -fsS "http://127.0.0.1:${app_port}/api/health/ready" |
    "$python_command" -c "import json,sys; assert json.load(sys.stdin)['status'] == 'UP'"

origin="http://127.0.0.1:${app_port}"
curl -fsS "$origin/openapi.yaml" | cmp - openapi.yaml
if [[ ${CHECK_BROWSER:-} == true ]]; then
    node ../scripts/browser/flow.cjs "$origin/"
fi

docker compose up -d --force-recreate --wait --wait-timeout 180 app
sql() {
    docker compose exec -T postgres psql -XqAt -v ON_ERROR_STOP=1 -U reliefmatch -d reliefmatch "$@"
}
sql -c "SELECT count(*) FROM allocation WHERE status='DELIVERED'" | grep -Ex '[1-9][0-9]*'
differences=$(sql < ../scripts/check-coordination.sql)
if [[ -n "$differences" ]]; then
    printf 'Inventory or demand imbalance (type, ID, stored, expected)\n%s\n' "$differences" >&2
    exit 1
fi
echo 'PASS deliveries and all batch and demand counters after restart'
