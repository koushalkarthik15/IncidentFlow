# AI-assisted development

I used the **CodeZero VS Code extension with Codex CLI** to work through the application in phases. I reviewed the proposed design and checked the running application separately. The linked phase records contain the implementation prompts and test notes.

## 1. [Dependency remediation](phases/phase-01-1-security-remediation.md)

CodeZero compared dependency trees and identified migration work around Mongoose, Zod and the test runner. I installed the upgrades and checked the application after the changes. CodeZero corrected transaction cleanup and the Vite config runner. The release audit was repeated with direct Codex assistance.

## 2. [Authentication and provisioning](phases/phase-02-authentication.md)

CodeZero added MongoDB-backed sessions, CSRF rotation and account provisioning. I found the original local-only seed guard rejected my Atlas development database. After the explicit hostname check was added, I ran provisioning twice and verified login and logout. The second seed preserved the existing accounts.

## 3. [Concurrent edits and history](phases/phase-03-incident-crud.md)

CodeZero implemented revision-checked updates and transactional activity writes. Its automated tests raced two edits and forced activity insertion failures. I completed the manual incident workflow, including the stale revision check. A stale update returns HTTP 409 and leaves the newer revision intact.

## 4. [Resolution and reopening](phases/phase-04-incident-lifecycle.md)

CodeZero implemented the transition rules and generated a PowerShell verification workflow. I ran it against my development instance. I checked revisions 1 through 9, both resolution notes and the reopening reason. Three rejected operations returned 409. Activity retrieval returned 404 after administrator deletion.

## Later work

After CodeZero's free allowance ended, I used Codex directly for release testing, hosting configuration, isolated review data, screenshots and documentation. I deployed the application on Cloudflare Pages and Render and signed in with the reviewer account to verify that the populated dashboard loaded. See the [release notes](phases/RELEASE.md).
