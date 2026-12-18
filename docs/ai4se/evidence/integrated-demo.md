# Coordination console and deployment checks

## Environment and release

The integrated application uses Jakarta EE 10, Java 21, WildFly 38.0.1.Final, PostgreSQL 16 and embedded Artemis. Two independent Maven builds share a single HTTP origin. The console uses the business database. The inventory API has its own accounts and database. GitHub Actions uses an isolated Compose project on Ubuntu. The classroom host runs the same pair of WARs on ARM64 with a private SSH link to its HTTPS gateway.

| Check | Observed result |
| --- | --- |
| [Previous master run](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50129879240) | After host recovery the failed delivery job succeeded with the original single WAR. |
| [Browser regression](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50231564105) | The eight integration tests passed. The browser timed out after login. Reproduction showed an already translated category being looked up again in the message catalog. |
| [Integrated CI](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50232030128) | `1cbcc69` passed 25 inventory and 12 business unit tests, 8 business integration tests, 6 delivery tests, 3 translation checks, HTTP and JMS smoke tests, Chromium and container recreation. The download job checked the ZIP. The push-only SSH step was skipped. |
| Preview | The operator verified the artifact SHA-256 against GitHub, installed the pair on the classroom host and checked both deployed WARs byte for byte. The receiver remains restricted to verified `master` pushes. |
| Browser | Three classroom roles signed in and out. A shelter requested six blankets and a supplier registered six. The coordinator switched languages, restored the session, compared both profiles, confirmed the allocation and recorded transit and delivery. The shelter saw the delivery and marked a JMS notification read. |
| API documents | Swagger loaded 18 business operations and 5 inventory operations. Both interactive health requests returned `UP`. All four inventory accounts passed their separate cookie checks. |
| Service recovery | Stopping the receiver session triggered recovery after seven seconds. Stopping only the project sessions, JVM and PostgreSQL, then invoking a new user shell, restored public readiness in seven seconds. A repeat with the checked-in scripts passed. The lab container itself was left running. |
| Persistence | The counts before and after restart matched at 3 demands, 3 batches, 2 delivered allocations, 6 notifications and 0 unsent events. [Counter reconciliation](../../../scripts/check-coordination.sql) returned zero discrepancies. |
| Rollback | A controlled exception after a real two-WAR activation triggered redeployment of the CI pair. Both health checks passed and both WARs matched the previous release. Database contents remained unchanged. |

The tested preview archive from run `50232030128` had SHA-256 `d13c38b837bf869177c2f7bce19668e218ef2495c5faeafc23029cf430f9254f`. The paired push workflow requires the team to merge the PR. A sleeping classroom host needs its platform to resume it before user startup checks can run. No uptime guarantee or hard container reboot test is implied.

## Reproduction and evidence

Use [root verification instructions](../../../README.md#verification), [browser scenario](../../../scripts/browser/flow.cjs), [release checks](../../../deploy/demo/test_delivery.py) and [host operations](../../../deploy/demo/README.md). The shared weights are 40/30/30 for Balanced and 70/15/15 for Urgency-first in urgency, expiry and distance order. Both simulations read one snapshot. The notification records confirmation or cancellation. Read the allocation for its current status.

| Commit | Evidence |
| --- | --- |
| `e8de4914072317a135825a56b6735be8a8b83bfcc9710e8ffac0b6176fc99c4b` | [Compose, browser and paired deployment](../commits/e8de491.patch) |
| `1cbcc69071212dd8cb77c606d03a5d3112e6edcd634cb0322d36e878f50c09b4` | [Login rendering, stock date and UI corrections](../commits/1cbcc69.patch) |
| `347701742fc10d999b2df82a454396702ff5b8cacc680cf33f5298b77fde0186` | [User service supervision and reconciliation](../commits/3477017.patch) |
