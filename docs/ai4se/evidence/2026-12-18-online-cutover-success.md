# Online cutover after deployment strategy update

## Remote strategy and sync

Huang Qi asked Codex to synchronize `master` and retry the online cutover after Li Yinyong updated the deployment strategy. The local branch was clean at `ee5bf30318a7ea827a83c47e24b34ad69f96ef83c68e170c8c946606f8d51462`. A fast-forward brought it to merge commit `d97bf7206cb8376d55aaa821d8940ac55d68e298255fedd826ecaebcdb81493b`, which includes PR #4 and the updated host workflow.

The updated design uses a separate `coordination` database on the Java host and native WildFly resources. The old inventory database remains separate. `deploy/demo/delivery.py` runs its local `check_host()` before replacing the current WAR. It checks both datasource JNDI bindings, JTA modes, JDBC URLs and live connections, then checks the durable, unpaused `ReliefMatchEvents` queue. The app readiness check also requires the business database migration to be available. This supersedes the earlier `reliefmatch_v2` schema and separate `RELIEFMATCH_PRECONFIGURE_KEY` proposal for this host.

## CI delivery and live checks

GitHub Actions run [50328799484](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50328799484) for `d97bf7206cb8376d55aaa821d8940ac55d68e298255fedd826ecaebcdb81493b` completed with `success`. The `verify` job, browser and restart recovery workflow, artifact check, and `Deploy verified master to the demo server` step all completed successfully. The delivery log ended with `Verified deployment healthy`. The deployed `ROOT.war` artifact SHA-256 was `8ab0659bdd0f328c47db3d641bb2a8b76d7eea8745ddee514250485cbff58e49`.

Terminal-only public GET checks after delivery returned HTTP 200 for `/`, `/app.js`, `/app.css`, `/i18n.js`, `/docs/`, `/openapi.yaml`, and `/api/health/ready`. Readiness returned `{"businessDate":"2026-12-14","check":"ready","database":"PostgreSQL connected","status":"UP"}`. The fixed business date is the configured demonstration scenario date. The browser UI and API are served at the root context.

## Outcome and remaining scope

The online switch succeeded. The receiver's successful preflight and activation verified the host datasources, database connections, queue and application readiness before advancing the deployment pointer. The service is now the integrated root WAR from `reliefmatch/` plus the retained inventory API. No legacy inventory database migration was performed. The public health response does not expose queue details; the queue check is performed locally through the WildFly management interface before each delivery.

This task used command-line HTTP checks and the Chromium workflow from CI. It did not perform a new manual authenticated browser session against the live site. No credentials were printed or added to this evidence.
