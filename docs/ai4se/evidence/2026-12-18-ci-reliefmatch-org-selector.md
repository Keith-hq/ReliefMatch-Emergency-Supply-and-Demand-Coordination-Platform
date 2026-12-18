# ReliefMatch CI and organization selector verification

Date: 2026-12-18 (Asia/Shanghai)

## Requested outcome

黄奇要求将 CI 和演示部署目标切换到 `reliefmatch/`，并修复协调员创建需求时目标组织固定为 `shelter-01` 的问题。

## Implemented

- GitHub Actions now builds and tests `reliefmatch/` with Java 21, PostgreSQL, WildFly 38 and the Compose integration suite.
- The tested `reliefmatch.war` bytes are copied to `ROOT.war` for the existing receiver protocol. The same bytes are also started under the root context in the verification script.
- Deployment health accepts the existing `/api/health` baseline and requires `/api/health/ready` for a new candidate. Both health paths are public so the receiver can probe them without a bearer token.
- The Compose verification uses a unique project name and temporary ports and removes its own volume during cleanup.
- A coordinator-only `GET /api/organizations/shelters` endpoint returns all `SHELTER` organizations ordered by display name and ID.
- Migration V3 seeds `shelter-02` and `shelter-north-demo`. The Liu Hongming console loads the list after coordinator login, renders escaped options, validates the selected ID against the loaded list, and sends the selected `organizationId` in the demand request.
- The existing root page copies from the remote branch were removed during merge because the team decision was to keep Liu Hongming's console in `reliefmatch/` as the single frontend.
- Demo host preparation is documented and guarded by `RELIEFMATCH_HOST_PREPARED=true`. The database schema and WildFly data source/JMS setup have not been applied to the remote host in this task.

## Verification evidence

Commands run from the workspace:

```text
reliefmatch/scripts/verify.ps1 -DockerBuildKit 0
```

Result after the health-route and artifact-path fixes:

```text
Tests run: 12, Failures: 0, Errors: 0, Skipped: 0
Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
Build, unit tests, and all integration tests passed with no skips.
Verified the exact ROOT.war artifact at the demo root context.
```

The integration suite included one API end-to-end test, two Artemis tests, three outbox tests and two PostgreSQL tests. The API test covered both shelters, coordinator-only access, forbidden non-coordinator access, creation for `shelter-02`, and visibility at the matching shelter.

Additional checks passed:

```text
python -m unittest discover -s deploy/demo -v  # 5 tests passed in Linux Python 3.13 container
node --check reliefmatch/src/main/webapp/app.js
node --check reliefmatch/src/main/webapp/i18n.js
node --test scripts/check-i18n.mjs               # 3 passed
bash -n scripts/verify-reliefmatch.sh
git diff --check
```

The WAR hashes were identical at all three paths:

```text
reliefmatch.war       FD7D9840A6AD35F87F433847F48C174320A6B3EE5E8FD4F6983E3A5C78B5DADF
reliefmatch/target/ROOT.war
target/ROOT.war
```

Terminal smoke checks against the locally started Compose app returned page HTTP 200, `shelter-north-demo` present in the page source, and readiness `UP`.

After the merge was pushed, GitHub Actions run `50283931098` reached the Java setup, deployment rules, and bilingual checks successfully, then failed in the ReliefMatch Compose step. The public GitHub API exposed the failed step status but not its log body without repository authentication. A local Git Bash reproduction first reached all 12 unit and 8 integration tests and then showed `python3: command not found` on this Windows host while inspecting reports. The script now accepts `python3` or `python`, uses fixed isolated ports on GitHub runners and re-reads the published port after the root-context recreation. The same script then completed locally with `Integration tests: 8, skipped: 0, failures: 0, errors: 0` and the root `ROOT.war` readiness check.

The first integration attempt failed because the new `/api/health` compatibility route was still protected and returned 401. The filter whitelist was corrected and the suite passed. A root-context smoke attempt first used the old randomly published port after container recreation. The script was corrected to read the published port again and then passed.

After the CI portability fix, GitHub Actions run [50305545077](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50305545077) completed successfully. The `verify` job, artifact check and delivery job passed. The delivery step itself was skipped because `RELIEFMATCH_HOST_PREPARED` is not enabled, so no remote host cutover was performed by this run.

## Delivery state

- Implementation commit: `b644a8b`.
- Merge commit incorporating the latest `origin/master`: `857f667`.
- AI4SE and remote branch evidence from the merge were retained, including `deploy/demo/reliefmatch-receiver.service`.
- The follow-up AI4SE evidence commits are `612032b` and `26b323f`. The branch is ready to push to `origin/master`.
- Remote deployment remains gated until an operator applies `deploy/prepare-reliefmatch.sql`, `deploy/reliefmatch-online.cli`, verifies the root readiness endpoint, and sets `RELIEFMATCH_HOST_PREPARED=true`.
