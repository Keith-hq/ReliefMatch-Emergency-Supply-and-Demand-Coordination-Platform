# 2026-12-15 verification run

- **Command**: `reliefmatch/scripts/verify.ps1`
- **Environment**: Java 21, Maven 3.9.9, Docker Desktop on Windows, WildFly 42.0.1.Final, PostgreSQL 16.6.
- **Build and unit tests**: `mvn -B clean verify` completed successfully. It compiled 47 application sources and 5 test sources. All 7 unit tests passed, with 0 failures and 0 errors.
- **Container startup**: Docker built the WildFly image. PostgreSQL passed its health check, the application passed its readiness check, and the Compose stack started successfully.
- **Application end-to-end test**: 1 test passed. It exercised role login and access checks, demand and supply creation, recommendation comparison, allocation idempotency, state changes, cancellation, eight concurrent allocation requests against finite stock, and notifications for all four allocations across the three target roles.
- **Testcontainers cases**: The standalone Artemis JMS test was skipped, and both PostgreSQL schema tests were skipped. Failsafe reported `disabledWithoutDocker is true and Docker is not available` for those three tests, despite Docker Compose being available to the verification script. Their results are not counted as passed.
- **Overall**: Maven verification completed with `BUILD SUCCESS`, 0 test failures, and 3 skipped integration tests. The Docker Compose script reported the skips explicitly.
- **Related code and verification-script corrections**: See implementation commit `a559fbd5363e39c5f2c27b3272f20cad702e5946ea6f8ffe7835f9dff5645ed4` and its change evidence in [a559fbd.patch](../commits/a559fbd.patch).

Generated reports remain under the ignored `reliefmatch/target/` directory. This summary preserves the outcomes without copying local paths, runtime properties, or demo credentials from those reports.
