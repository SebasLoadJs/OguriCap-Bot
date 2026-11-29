# Dependency security and release checks

The Dependency Security workflow audits the committed npm lockfiles without installing or upgrading packages. Production and complete dependency trees are reported separately. High or critical findings in production cause the security job to fail; audit transport or format failures also fail the job. Reports are uploaded for 14 days. A failed audit is not evidence that all packages are vulnerable, and a successful audit cannot verify unpublished Git dependencies or WhatsApp delivery.

## Review order

1. Review the production findings, then build/dev findings.
2. Review direct dependencies, transitive paths, advisory scope and patch versions.
3. Update compatible dependencies together with their lockfiles, preferably one risk family per commit.
4. Run the bot test suite, protocol capability probe, frontend typecheck and build.
5. Review the real-device test checklist before changing the pinned Baileys commit. Never automatically replace or delete existing authentication state.

The lockfile check verifies manifest dependency specifications. It is not an installation or a complete supply-chain integrity audit. npm audit does not certify the Baileys fork or every Git dependency. Do not run npm audit fix --force blindly.
