# CodeZero assistance

- [Infrastructure](phases/phase-01-infrastructure.md) — CodeZero connected a shared health schema to React and Express and tested real commit and rollback on an isolated replica set.
- [Dependency remediation](phases/phase-01-1-security-remediation.md) — The developer installed upgrades. CodeZero compared dependency trees, corrected transaction cleanup that could mask an error and tested the Vite config runner after a Windows access failure.
- [Sessions and provisioning](phases/phase-02-authentication.md) — CodeZero tested the store's rolling expiry behavior. The developer identified the Atlas mismatch and verified real provisioning after CodeZero added an explicit SRV host check.
- [Incident integrity](phases/phase-03-incident-crud.md) — CodeZero implemented conditional writes and one event per revision. It tested rollback by forcing MongoDB to reject events and tested concurrency by racing two authenticated edits. The developer independently verified Phase 3.
- [Lifecycle and fixtures](phases/phase-04-incident-lifecycle.md) — CodeZero reused transition rules for historical events and wrote tests that replay changes and simulate an interrupted insert. Security review identified an inactive-assignee edge case. The developer completed independent Phase 4 verification.
