# AI usage

AI assistance prepared workspace configuration, the health API and UI,
transaction verification, tests and documentation. Installation continued
in the background while implementation proceeded. See TESTING.md for limits.

## Phase 1.1 security remediation and debugging

CodeZero compared user-provided npm audits and registry metadata with the
installed workspace tree. The developer ran the dependency upgrades locally.
CodeZero fixed error handling in transaction cleanup, constrained the Atlas
database, added configuration tests, added a React asset check to the
smoke script and switched Vite configuration loading after an access error.
See TESTING.md for the checks that passed and the limits of the environment.

The developer independently completed local verification for Phases 1 and
1.1, including the clean install, audits, both smoke checks and Atlas.

## Phase 2 backend authentication

The developer specified the API, security policy and provisioning limits
and handled the local dependency installation. CodeZero implemented the
shared contracts, Mongoose model, authentication and role middleware,
CSRF checks, session lifecycle, seed guards and isolated tests. A CodeZero
security review prompted an independent CSRF request limit and explicit
environment selection. The shared initial demo password remains a development-only
assessment constraint. CodeZero corrected the cookie clearing types and
verified rolling expiration against connect-mongo's indexed expiry field.

The developer identified that the original loopback restriction excluded
the approved Atlas development cluster. CodeZero added an explicit Atlas
opt-in, exact SRV hostname matching and a connected database check before
writes. CodeZero ran all 43 automated tests using isolated data. The developer
independently verified Phase 2, including live Atlas provisioning and a
repeat run without duplicate accounts. See [verification results](TESTING.md).
