# Release gates carried to Batch 8

Items the external reviewer ruled must be real acceptance gates before `dev` goes to `main`. Each needs an explicit disposition before deployment.

## RG-1: an older open tab writing after a newer one (from Batch 4, 15 Dec 2026)
- **Risk:** a tab still running the previous app version (schema 3) saves after the new version has stored unit ticks, and its whole-state write drops `units`. The newer app refusing a higher schema protects the other direction only.
- **Required:** a test of an older instance writing over a newer copy, a finding on whether `units` can be lost, a defined mitigation or release restriction, and a recorded disposition.
- **Authority:** the external reviewer under the owner's delegation, 15 Dec 2026. Not owner-approved.
