# CollabDocs development log

## Phase 1 · December 15, 2026

The user approved the stack and phased workflow and requested foundation work only. Codex inspected the empty workspace, selected a single npm package with separate TypeScript targets, and drafted the Prisma schema and seed. The user approved manual persistence before autosave. Real-time collaboration and production authentication were excluded during planning. The user selected Render with Neon subject to availability over the original three-service proposal.

No local database URL, PostgreSQL service or Docker command was detected. The verification plan uses a temporary PostgreSQL installation outside the app.

### Implementation and verification

Codex implemented the React and SCSS entry point, Express static hosting, injected readiness probe, tests, environment template, PostgreSQL migration and transactional seed. The user has not reviewed the implementation yet. The frontend remains a shell. Feature-specific directories and TipTap are deferred until they have consumers.

The initial Prisma 6 install produced four high npm audit findings. Codex chose Prisma 7.10.1 with the PostgreSQL adapter and standalone config. Three findings remained through Effect. Codex rejected the suggested forced downgrade and scoped an Effect 3.22.6 override to @prisma/config. The final npm audit reported zero vulnerabilities.

- Prisma validation and generation, strict TypeScript checks and Vite production build passed.
- All three Vitest/Supertest tests passed with injected probes, covering success, sanitized 503 and unknown API routes.
- Temporary PostgreSQL 19 on loopback accepted the initial migration. A repeat deploy found no pending migrations. Prisma diff found no drift.
- A separate local smoke script verified three stable users across repeated seeding, default document JSON and version, duplicate share rejection and cascading share removal. These checks are outside the committed test suite.
- The built Express server returned 200 for /api/health with a real database, / and /documents/test. The latter served the React shell only.
- The temporary database was stopped. No hosted database, production deployment or public URL was configured.

Phase 1 complete. Phase 2 awaits user approval. See README.md for the checklist.

## Phase 2 · December 15, 2026

The user approved Phase 1, requested the backend including sharing and directed Codex to link an existing Neon project. Codex reviewed the schema, app factory, tests and package configuration before adding routes, controllers, services, identity and error middleware, strict Zod input validation and PostgreSQL integration tests. No frontend files changed. Elapsed time was approximately 13 minutes including Neon sign-in and retries.

### Decisions

- X-User-Id is simulated identity. Ownership comes from the validated user. Inaccessible documents return 404. Shared editors receive 403 on rename and sharing operations.
- Implemented the version guard immediately instead of waiting for Phase 7. A conditional update checks permissions and version together and returns the saved revision. A two-writer test verified one success and one conflict.
- Kept the Phase 1 schema and the scoped Effect 3.22.6 override. Prisma config requests 3.20.0. Generation, migration, seed, diff and application checks succeeded with the override. No incompatibility was observed in those operations.
- Zod allows only the planned editor subset, with a 2 MiB transport limit and bounded nesting and node traversal. Replaced an initial string API unsupported by the ES2022 TypeScript target with Unicode validation.
- The initial local development database was migrated and seeded. The user subsequently specified Neon. Installed the Neon CLI and its Codex plugin via neon init, which added neon.ts and the Neon config and env packages. Linked tiny-sound-80308242 in org-damp-rice-35587575. Created collabdocs-dev, removed its initial seven-day expiration for persistence, and checked the branch identity and both endpoint hosts. No migrations or tests ran on the default production branch.
- Intermittent DNS resolution initially blocked Neon. A retry succeeded. Migrations use the direct endpoint when available and runtime uses the pooled endpoint with explicit TLS hostname verification on Neon. Local fallback remains opt-in. Git ignores .env, .env.local and .neon.

### Verification

- Applied the initial migration and seeded Neon development. Prisma diff found no schema differences. Compiled Express read-only smoke checks passed for health, three users and both list scopes for each user on Neon and local development.
- npm run build passed including Prisma generation, strict TypeScript checks, server compilation and Vite. npm audit found zero vulnerabilities.
- npm test passed 15 tests in two files. Four cover health, routing and error handling. Eleven exercise the document API against a fresh local PostgreSQL database. Tests override both connection URLs, verify the database name and drop only their own generated database. A follow-up check found zero remaining integration databases.
- Neon write endpoints were tested through the same services on isolated local PostgreSQL only. No public deployment, frontend work or Phase 3 approval occurred. The installed Neon plugin requires an agent restart to load its MCP integration.

## Phase 3 · December 15, 2026

The user approved Phase 2 and requested a dashboard and demo-user switcher only. Codex reviewed the verified API and client, added React Router and Lucide React, implemented the TypeScript modules and SCSS, and wrote temporary Playwright checks outside the application. No backend source or database schema changed. Playwright Core stayed in the work directory.

### Decisions

- Use native fetch and a validated localStorage selection. Remount route content by identity and pathname, cancel reads on unmount and ignore late arrivals. Return to the owned view on identity changes.
- Keep server order and fetch document metadata from real APIs. The document route checks access via GET. A synchronous ref guards duplicate clicks alongside disabled buttons. An in-flight write may finish after navigation, but its old page cannot redirect the new identity.
- Keep the switcher keyboard accessible with native buttons and Escape. Use a horizontal navigation strip below the sidebar breakpoint. The disabled import entry has a visible Soon label and a focusable explanation.
- Keep the editor at a saved-title placeholder. No TipTap, sharing dialog, file import or autosave was introduced.

### Verification

- npm run build completed including strict TypeScript, Prisma generation and Vite. Vite emitted nonfatal warnings about ignored use-client directives from Lucide and React Router. npm test passed all 15 existing backend tests in two files. npm reported no vulnerabilities during dependency installation.
- The first live users request failed with HTTP 500. Separate PostgreSQL probes saw intermittent DNS failures for Neon. Subsequent Chrome runs against the compiled Express app on the development branch succeeded.
- A double-click sent a single POST and created one Untitled document for Alex Morgan on Neon. Refresh retained the saved document. A temporary API grant let Priya Shah see it only in Shared with me. Sam Rivera could not see it. The grant was revoked after verification. The document remains owned by Alex.
- Verified invalid stored ID fallback, all three identities, refresh persistence, keyboard open and Escape, loading skeletons, empty states and delayed previous-user reads during rapid switching. Injected browser failures checked user and listing retries and unlocked create controls after a failed request. Browser checks were separate from Vitest.
- Checked horizontal overflow at 320, 360, 390, 768, 850, 900 and 1280 CSS pixels. Captured desktop, tablet and mobile screens with real document data. Visual review prompted a mobile first-row border adjustment.

## Phase 4 · December 15, 2026

The user approved Phase 3 and requested TipTap and manual saves only. Codex reviewed the server validation and authorization logic, implemented the lazy editor route, toolbar, responsive canvas, title and status controls, persistence helpers, navigation guards and focused tests. No backend schema changes were needed. Elapsed time was approximately eight minutes.

### Engineering decisions

- Explicit TipTap 3.35.2 extensions match the supported JSON nodes and marks. Avoided a broad preset that could create unsupported nodes. The toolbar exposes H1–H3 while the schema retains H4–H6. Save serialization handles hard-break marks and list attributes, and reports excessive nesting.
- Compare immutable ProseMirror nodes to the last confirmed snapshot. The initial snapshot is taken after hydration. A synchronous lock prevents duplicate writes. Successful responses advance the saved title, version and submitted snapshot while leaving newer local edits intact. Shared editor requests omit title. HTTP 409 preserves the draft, blocks another stale save and warns before leaving.
- React Router data routing enables history blocking and separate loading of the editor bundle. The user switcher checks unsaved state before changing identities. Browser refresh and tab close use beforeunload, subject to browser behavior.

### Verification and issues

- Strict TypeScript and the production build passed. Vite reported nonfatal ignored use-client directives in dependencies. npm audit reported zero vulnerabilities. Vitest passed all 21 tests across three files, including six new editor tests. The existing integration tests used isolated local PostgreSQL.
- Chrome checks ran separately with temporary Playwright scripts against the compiled app and Neon development. Created CollabDocs · Editor walkthrough under Alex Morgan. Renamed it, applied headings, paragraphs, both lists and all three marks, saved, refreshed and reopened it. Verified clean hydration, blank-title rejection, Ctrl+S, simulated Meta+S on Windows, Save, keyboard formatting and undo/redo. Inspected desktop, tablet and mobile screenshots and checked widths from 320 to 1440 px.
- Simulated an aborted save and delayed a retry. Local text survived failure. Repeated shortcuts during the pending retry sent no extra PATCH. New title and content edits remained dirty and saved with the next version. The temporary test edits were removed.
- Temporarily shared the verification document with Priya Shah. Verified a read-only title and content-only PATCH. An actual competing owner rename generated a 409 for the shared editor. Local text remained visible and server content was unchanged by the stale write. Restored the walkthrough title, verified denied access as Sam Rivera and revoked the temporary grant.
- Verified cancelled user switching, back navigation, history cancellation and confirmation, document reset and refresh protection. The first Playwright page.close runs ended the page without observing a prompt. A separate multi-tab Chrome DevTools Page.close check observed a prevented beforeunload event and a dialog. Dismissing it kept the editor open. Browser prompts cannot guarantee recovery after forced termination.
- The walkthrough document remains in Neon development. Sharing dialogs, import, autosave and full conflict recovery remain deferred. The next phase requires user approval.

## Phase 5 · December 15, 2026

The user approved Phase 4 and requested sharing and revocation for seeded users. Codex reviewed the existing API and editor state, implemented ShareDialog, AccessList, useDocumentShares, typed share requests and recipient filtering, and added responsive SCSS and five Vitest checks. No new dependencies or server changes were needed.

- The native modal handles focus containment and dismissal. Only the owner has the trigger. The existing backend remains responsible for permissions. Every opening fetches shares. Confirmed writes update the dialog locally. A request lock blocks duplicates and cancellation on unmount isolates old responses. Stale grants or missing recipients trigger a fresh read.
- Sharing is separate from the save hook. Ctrl+S and Cmd+S do not save through an open dialog. A denied document read explains the missing access. A denied write keeps the local draft and suggests copying it or getting access restored.
- Production build and strict TypeScript passed. Vite printed existing nonblocking use-client warnings. npm audit reported zero vulnerabilities. Initially the local PostgreSQL cluster was stopped and 11 database tests skipped. After restarting it, all 26 tests across four files passed, including five new sharing checks.
- The first browser run timed out waiting for the dashboard after switching users. The cause was not confirmed. A complete rerun succeeded using the same Neon development document. Chrome verified owner creation and formatting, sharing, filtered recipients, duplicate suppression, cancellation, removal, dashboard filtering, shared-editor restrictions, persisted edits and direct URL denial. Injected GET, POST and DELETE failures verified retries. A second browser session retained an unsaved draft after a real revoked save failed.
- Verified loading, fresh reads on reopen, delayed response isolation, keyboard navigation, Escape, close and focus return. Captured desktop, tablet and mobile screenshots and checked narrow dialog overflow at 320px. A final read confirmed the saved review, absence of the private unsaved note, unchanged version across dialog opens, and zero remaining grants. Alex retains CollabDocs · Sharing walkthrough on collabdocs-dev.
- Browser checks ran separately from Vitest. Revocation is observed on the next server operation. File import, autosave and real-time updates remain out of scope. Phase 6 awaits approval.

## Phase 6 · December 15, 2026

The two pasted requests matched. The user approved Phase 5 and requested single-file TXT and Markdown import. Codex reviewed the TipTap extensions, Zod validation, payload limit and create service. The measured wall-clock span from first inspection to final checks was about 56 minutes. The lockfile installation timestamp to final checks spanned about seven minutes.

### Decisions and implementation

- Added a native modal with browse, drag-and-drop, selected file details, replace, remove, validation, progress, retry and success feedback. The import hook guards repeated clicks, terminates obsolete workers and aborts stale requests. A 30-second network timeout prevents an indefinite wait. A lost response is treated as an uncertain outcome.
- Added Marked 18.4.2 for tokenization. An explicit converter maps supported tokens to JSON and treats unsupported syntax as text. No HTML rendering or DOM insertion is used. A browser worker decodes UTF-8 and validates with the existing createInput Zod schema and serialized byte count. The first TypeScript check caught optional token arrays and was fixed by narrowing the token kind before testing for children.
- The existing create endpoint stores title, content and ownership atomically. No database, storage or backend changes were needed. Only the filename-derived title is shortened. Content exceeding the limits is rejected.

### Verification

- Production build and strict TypeScript passed. Nonblocking Vite directive and Zod comment annotation warnings remained. Vitest passed all 39 tests in five files including 13 new import checks. npm audit reported zero vulnerabilities.
- Chrome imported TXT through Browse and Markdown through a synthetic file drop against Neon development. Double-clicks made one creation request per successful import. Verified saved state, titles, ownership, Unicode, literal TXT syntax, headings, lists, marks, breaks and inert script text. Edited and reopened Markdown. Priya opened the shared result and the temporary grant was revoked.
- Verified invalid, oversized, empty, whitespace-only, multiple, binary, invalid UTF-8, overly complex and oversized serialized inputs issued no creation requests. A simulated 503 retained the file and retry succeeded. A separate malformed request reached the real API, returned HTTP 400 and left the owned list unchanged. Delayed response simulation verified navigation isolation after switching identities. Escape returned focus. Captured desktop, tablet and mobile views and checked the dialog at 320 px.
- Two owner-only verification documents remain for Alex on collabdocs-dev, Import review · Plain text and Import review · Markdown. Browser scripts remain separate from Vitest. PDF, DOCX, autosave and real-time features remain out of scope. Awaiting Phase 7 approval.

## Phase 7 · December 15, 2026

The user authorized continuous Phases 7–9. Codex added a cancellable 1.5 second timer to the version-checked manual pipeline, snapshot comparison, explicit pause on failures and access loss, and recovery controls. No new packages. A failed or timed out write may already be committed. An explicit retry reasserts the current draft at the last known version rather than advancing it without confirmation.

Production build passed. Vitest passed 42 tests including three timer and status tests. Chrome against Neon development verified clean hydration, invalid title blocking, debounce, manual cancellation, in-flight edits, lost-response handling, retry, clipboard, cancelled and failed reload, confirmed reload and a formatted recovery copy after concurrent edits. Initial shared testing hit an unexpected API error and a subsequent list request returned 500. A focused rerun succeeded, including shared autosave, access loss, no repeated writes, copy and verified grant cleanup. The development autosave review and recovery copy were retained. No destructive database tests ran on Neon.

## Phase 8 · December 15, 2026

Codex froze feature scope and checked the dependency lock, Node entry point, Prisma, authorization and input validation, ignored files and error responses. Clean npm ci, schema validation, Prisma generation, strict builds, unused-code checks and npm audit passed. Final Vitest result was 43 tests passed with zero reported audit vulnerabilities. Vite emitted dependency annotation and use-client warnings.

The server now binds explicitly to 0.0.0.0. Malformed SPA paths reach the sanitized error handler. The database adapter rejects malformed URLs without printing them and reuses idle connections longer. The seed script uses node --import tsx after a direct Prisma execution lacked npm's PATH. Uncertain creation feedback advises checking the dashboard. Additional ignore patterns exclude local dumps and keys.

The retained scripts/smoke.mjs passed in fresh Chrome against a compiled production server using a disposable local database. Verified creation, all formatting, manual and automatic saves, persistence, sharing, revocation and imports at 320, 390, 768, 1024 and 1440 pixels. The temporary edge harness initially double-handled a browser dialog. After synchronizing it, rapid navigation, delayed GETs, timer cleanup, uncertain POST, error retry, invalid file, focus restoration and unavailable database responses passed. The temporary database was removed. No release URL had been verified at this point.

## Phase 9 · December 15, 2026

The user chose Render CLI browser login. Codex validated the free Singapore Blueprint, checked staged files and client assets for credentials, created a private GitHub repository and pushed main. Render built and served commit 9a8fdb7 on port 10000. Deployment is manual. A temporary file supplied the pooled URL as a Render secret and was removed. The service became reachable before migration completed, so health alone was insufficient for release verification.

Local DNS failed repeatedly for the separate Neon production endpoint. Codex verified the endpoint against Neon and checked the empty database using DNS over HTTPS with TLS hostname verification. Prisma's native engine needed a temporary loopback relay with verified upstream TLS. The first relay incorrectly reused the loopback hostname and refused connections. Preserving the original TLS target fixed it. No workaround ships with the app. Prisma migrate deploy and schema diff exited zero. Two seed runs resulted in three users, zero documents and zero grants.

Fresh Chrome verified https://collabdocs-assessment-ohtp.onrender.com and /api/health, all identities, persistence, creation, renaming, formatting, manual and automatic saving, refresh, sharing, shared editing, revocation, direct URL denial, TXT and Markdown imports and responsive layouts at 320, 390, 768, 1024 and 1440 pixels. No unexpected console errors or foreign origin requests were detected. A temporary smoke script copy recorded the created IDs for cleanup. The 18 screenshots predate cleanup. Only the two unmodified, unshared imports matching ID, title, owner and version were removed. Final counts were three users, one sample and no grants. No cold-start delay was measured. Phase 10 is pending approval.
