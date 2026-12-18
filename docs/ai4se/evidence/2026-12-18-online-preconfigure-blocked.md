# Online preconfiguration and cutover status

## User request and supplied context

Huang Qi requested that the deployment not skip the database schema, WildFly data-source, or queue preparation steps, and that the online version be switched after preparation. Li Yinyong's supplied course guide was treated as environment context rather than an independent instruction. It identifies `https://101.132.34.47/api/health` as the health endpoint and describes the existing public app as reporting the first-stage `AllocationEvents` queue. The separate demo-account file was inspected only to identify field labels. Credential values were not printed or used because demo logins do not grant host administration access.

## Repository and workflow state

- `RELIEFMATCH_DEPLOY_ENABLED` is `true` in repository Actions variables.
- The repository has `RELIEFMATCH_DEPLOY_KEY` and `RELIEFMATCH_KNOWN_HOST` secrets. No separate host-administration key is configured.
- The current deployment design documents `delivery.py relay` as a forced SSH command. This key accepts verified artifact relay traffic and does not provide an interactive or arbitrary command shell.
- The local historical SSH target `192.168.15.129` timed out. A separate older address in local `known_hosts` had a changed host key and rejected the local key. No SSH attempt was made against the guide's public HTTPS address because its SSH host identity was not pinned.

## Verification and deployment attempt

GitHub Actions run [50313021384](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50313021384) for commit `7f750c2b373e4ca769cf014d39d7dbd5058bc1a748aff4dad478171a82462c33` completed the `verify` job successfully. Its `preconfigure` job attempted to send a shell script through the artifact relay key and returned `Deployment rejected`. The `delivery` job was consequently skipped. This confirms that no schema or WildFly preconfiguration and no WAR cutover occurred.

The workflow was corrected in commit `988bea0ee927fcbb54c63dd0db4eea091421fca1e8ca80e910c60c5c34d3cf51` to require a separate administrator key. Follow-up Actions run [50316209381](https://github.com/Keith-hq/ReliefMatch-Emergency-Supply-and-Demand-Coordination-Platform/actions/runs/50316209381) completed `verify` successfully and failed `preconfigure` with `RELIEFMATCH_PRECONFIGURE_KEY is required. RELIEFMATCH_DEPLOY_KEY is restricted to verified artifact relay.` The delivery job was skipped as designed. This confirms that the code path and deployment gate work, while the online change remains blocked by the missing host-administration credential.

A terminal-only GET to the health endpoint in Li's guide returned HTTP 200 with `{"queue":"AllocationEvents","status":"UP"}`. This is evidence that the existing first-stage app is healthy. It does not show that the ReliefMatch second-stage app has been deployed.

## Correction and next prerequisite

The initial `preconfigure` implementation incorrectly reused `RELIEFMATCH_DEPLOY_KEY` as a shell login key. The live action log exposed the forced-relay rejection. The workflow now requires a distinct `RELIEFMATCH_PRECONFIGURE_KEY` secret for the fixed, idempotent preparation script. The existing artifact relay key remains limited to verified WAR delivery. Until an authorized host-administration key is configured and the `preconfigure` job succeeds, delivery remains blocked by its dependency.

No passwords, private keys, or account contents are stored in this evidence. Local test accounts were not used against the public service.
