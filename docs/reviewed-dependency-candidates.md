# Reviewed compatible dependency candidates

The candidate run 46220374054 produced the following results using unchanged manifests.

| Scope | Original production findings (critical/high/moderate) | Candidate findings |
| --- | --- | --- |
| Bot | 2 / 57 / 16 | 0 / 13 / 12 |
| Panel | 1 / 8 / 5 | 1 / 2 / 4 |

The downloaded artifacts were inspected. Their archive digests matched GitHub's recorded digests. The bot lockfile keeps Baileys pinned to 36273665da8fa8a0dd9e6e1fc5488ecd158525f3. Both candidates resolve Axios 1.21.1; Next remains 14.2.35.

The one-time reviewed-lockfiles workflow checks exact candidate file digests, installs them using npm ci, and runs the bot tests and panel build. Its write job is isolated from dependency installation; it can commit only the two verified lockfiles to dev after both validations pass. A non-fast-forward push fails instead of overwriting newer work. No production deployment or main merge is authorized by this workflow. A push made with GITHUB_TOKEN does not normally trigger additional workflows, so the validation jobs are the evidence for that lockfile commit.

Remaining critical/high advisory findings are a release blocker. This is a partial remediation, not a security certification. Next.js and Baileys need dedicated compatibility work. Remove the one-time promotion workflow after the run completes.

## Integration outcome

Run 46221060435 completed successfully: both candidate validation jobs and promotion passed. Commit fa72407707ce0b81528fba9e2879b889a5e6fab3 integrates the reviewed lockfiles in dev. Bot candidate: 263/263 tests, zero failures or skips; panel candidate: typecheck and build passed. The temporary write-enabled promotion workflow was removed after completion. Residual advisories remain a release blocker.
