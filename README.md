# CollabDocs

CollabDocs includes TXT and Markdown import, a responsive dashboard, demo identities, TipTap editing with autosave and owner-managed sharing.

## Local setup

Use Node.js 22.12+ and npm. Verification used Node.js 26.14.0 on Windows. Run commands from this folder.

1. Run `npm ci`.
2. Copy `.env.example` to `.env`. Set DATABASE_URL to a dedicated PostgreSQL database you can migrate. Keep credentials out of source control. PORT defaults to 3000.
3. Run `npm run db:validate` and `npm run build`. The build generates Prisma Client, checks TypeScript and compiles both applications.
4. Run `npm run db:migrate` followed by `npm run db:seed`. The seed upserts Alex Morgan, Priya Shah and Sam Rivera by email. Repeat runs keep existing IDs.
5. Run `npm start`. Open [CollabDocs](http://localhost:3000) and [API health](http://localhost:3000/api/health).

The readiness endpoint checks connectivity with SELECT 1. A successful query returns HTTP 200. A failed query returns HTTP 503 without database error details. This check does not verify migrations or seed data.

## Dashboard walkthrough

1. Open / and choose a demo user from the top right. Tab and Enter operate the switcher. Escape closes it. The browser remembers the selection under collabdocs.user and checks it against /api/users at startup.
2. Select New document. The API assigns the current owner and saves an untitled document. The /documents/:id route loads the current title and TipTap content, including on refresh.
3. Return to My documents to reopen the document. Shared with me at /shared lists only incoming shares. Both lists keep the API order. Switching identity returns to My documents.
4. Use Retry after a failed read. If a create request loses its response, check My documents before trying again. The in-flight lock prevents repeated clicks but cannot guarantee idempotency after a connection loss.

The sidebar becomes horizontal navigation at 850 px and below.

## Editing and saving

Open a document from either list. Owners can edit the title (1–150 characters) and content. Shared editors can edit content only. Enter in the title moves focus to the document. Use the toolbar for paragraphs, H1–H3, bold, italic, underline, bullet and ordered lists, undo and redo. Existing H4–H6 headings are supported by the schema. Use Ctrl or Cmd with B, I, U, Z and Shift+Z for marks and history.

Edits to content and valid owner titles save after 1.5 seconds of inactivity. Save or Ctrl+S / Cmd+S cancels the timer and uses the same version-checked request. Only one write runs per editor. Later edits remain dirty until a follow-up save succeeds. Wait for All changes saved before leaving.

After a failed or unconfirmed request, automatic retries pause. Retry submits the current draft against the last confirmed version, so even a lost response cannot cause a silent overwrite. If access is removed, writes stop. Copy my draft preserves the title and readable text on the clipboard.

On Version conflict, choose Copy my draft, confirm Reload latest version, or use Save as a new document to keep the local formatting in a separate document owned by the current demo user. A failed recovery keeps the draft. Check My documents before repeating an unconfirmed creation. No automatic merge or offline backup is provided. Navigation and identity changes prompt before leaving a dirty document. Refresh and close prompts depend on browser policy and prior interaction.

Run the focused editor checks with `npx vitest run client/src/utils/editor.test.ts`. They use the actual TipTap schema without database access. The browser walkthrough and conflict simulations are separate from the automated test suite.

## Import a file

Select **Import file** on either dashboard, then drop one file or choose **Browse files**. Choose **Import document** when conversion succeeds. The current user owns the result in My documents. The editor opens with All changes saved. Replace or remove a selection to choose another file.

- Use UTF-8 **.txt** or **.md** files up to 1 MB (1,048,576 bytes). Empty, whitespace-only, invalid UTF-8 and binary-looking content with unsupported control characters are rejected. Validation uses the extension and decoded content. MIME metadata is optional.
- TXT preserves Unicode, literal formatting characters and line breaks. A blank line separates paragraphs.
- Markdown supports paragraphs, H1–H3, bold, italic, bullets, ordered lists and breaks. Marked supplies tokens only. Unsupported constructs, including links, images, code, tables and embedded HTML, remain readable as literal source. No embedded scripts run and no images are fetched.
- The trimmed filename stem becomes the title, capped at 150 UTF-16 units without splitting surrogate pairs. An empty stem becomes Imported document. The body is never truncated.
- A browser worker checks conversion against the existing creation schema, including six list levels, depth 40, 30,000 JSON values and a 2 MiB serialized request limit. Split highly formatted documents that exceed these limits or the 12-second conversion budget.
- Only the title and converted JSON go to POST /api/documents in a single request. There is no raw upload storage. Failed saves retain the selected file for retry. A connection loss or 30-second timeout can leave the outcome unknown. Check My documents before retrying. A save already sent may still complete after navigation.

Run `npx vitest run client/src/utils/documentImport.test.ts` to check import conversion and validation without a database.

## Sharing walkthrough

1. As Alex, open a saved document and choose Share. Each opening loads current access. Select Priya and choose Share in the dialog. The owner and existing editors are excluded. Sharing applies to the saved document. Unsaved edits remain local until the next successful save.
2. Choose Done, then switch to Priya. Open Shared with me, check the owner, edit the content and save. The shared editor has a read-only title and no sharing controls.
3. Switch back to Alex, open the document and choose Share. Choose Remove access beside Priya, then confirm. Cancel or Escape backs out of the confirmation. Escape from the main dialog closes it.
4. Priya loses access on the next fetch or save. An open tab can still show previously loaded content. Copy unsaved text before leaving. Reopen the document after access is restored. There is no polling, remote erasure or real-time notification.

Use Retry on a failed request. A request already sent may complete even if the dialog is closed. Reopen Share to check current access. Only seeded demo identities can be selected. The server verifies ownership on each sharing operation. Anyone can switch identities in this demo, so use synthetic data only.

## Development

Run `npm run dev` for Express with reload and `npm run dev:client` separately for Vite. Vite proxies /api to http://localhost:3000 by default. Set API_ORIGIN in the Vite process environment if Express uses another origin. Express serves the last compiled client from client/dist. Rebuild before checking production behavior.

Run `npm test` after building. Set TEST_ADMIN_URL in .env to a local PostgreSQL account with CREATEDB using localhost or 127.0.0.1 and the /postgres maintenance database. No query parameters are accepted. The suite creates a randomly named database, overrides both Prisma URLs, migrates, seeds, checks the database name, then removes only that generated database. Never supply production credentials for tests. Run `npx vitest run server/tests/health.test.ts` for database-free tests.

## Browser verification

With Chrome installed and the built server running, make Playwright Core available to Node. For a local check use `npm install --no-save --package-lock=false playwright-core@1.66.0`. This tool is optional and excluded from the app dependencies.

- `node scripts/smoke.mjs http://localhost:3000` checks health and identity switching in a fresh session.
- Append `--write` only on an authorized demo instance. It creates three sample documents, tests manual and automatic saves, shares and revokes a document, checks unauthorized access, imports both formats and checks five viewport sizes. It does not delete documents. The expected access denial is intentional.
- Set SMOKE_SCREENSHOTS to an output directory for screenshots. Never use sensitive documents for these checks.

## Database environments

The linked Neon development branch is collabdocs-dev. Keep DATABASE_URL (pooled runtime) and DATABASE_URL_UNPOOLED (direct migrations) on the same branch. The direct URL is optional for local setups. Confirm branch selection before migrating or seeding. Neon checkout can rewrite .env. Keep .env, .env.local and .neon private. Do not deploy TEST_ADMIN_URL.

For local-only API development, copy .env.example to .env.local and set a migrated and seeded local DATABASE_URL, then use `npm run dev:local`. Normal dev and start scripts use .env. This explicit fallback avoids switching data sources mid-session. The local PostgreSQL server must be running separately.

## API contract

**Simulated authentication.** Anyone can impersonate any listed user by sending their UUID as X-User-Id. Use synthetic data only. The server checks identity and permissions on every document request. Real authentication is required before handling private data.

Use application/json for writes. Responses are plain JSON objects or arrays. All paths below are relative to /api.

| Method and path | Input and result |
| --- | --- |
| GET /users | Public demo profiles with id, name and email |
| GET /documents?scope=owned | Owner metadata and document summaries, newest updates first |
| GET /documents?scope=shared | Shared summaries in the same format. Neither list includes content |
| POST /documents | Optional title and content. Send {} for defaults. Returns 201 with the created document |
| GET /documents/:id | Owner or editor receives the document, including content, ownerId and version |
| PATCH /documents/:id | Required version and at least one of title or content. Returns the saved document |
| GET /documents/:id/shares | Owner receives recipients and grant timestamps |
| POST /documents/:id/shares | Owner sends userId. Returns 201 with documentId and userId |
| DELETE /documents/:id/shares/:userId | Owner revokes access. Returns 204 |

The creator owns the document. Editors may save content only. A PATCH that includes a forbidden field fails in full. Send the version from the last read or save. The database checks access and version in the update and increments version once. On STALE_VERSION, retain local edits and fetch the latest revision before reconciling.

Titles are trimmed and require 1–150 UTF-16 code units. The 2 MiB JSON limit allows overhead for a 1 MB source file. TipTap JSON supports paragraphs, headings 1–6, hard breaks, text with bold, italic or underline, and bullet or ordered lists up to six levels. Validation also caps content at 30,000 JSON values and depth 40. Unsupported fields and raw HTML nodes are rejected.

Errors use `{ "code": "...", "message": "..." }`. Invalid requests and self-sharing return 400, invalid identities 401, editor-only permission violations 403, missing or inaccessible documents 404, duplicate grants and stale versions 409, oversized payloads 413 and unexpected errors 500. Health uses its own status response.

Run `npm audit` to review dependencies. Keep the scoped Effect override until Prisma's configuration package resolves a patched release independently.

## Implementation checklist

- [x] 1. Project foundation, schema, migration, seeding and health
- [x] 2. Document APIs, validation and authorization
- [x] 3. Dashboard and user switching
- [x] 4. TipTap, rename, manual save and reopen
- [x] 5. Sharing and revocation
- [x] 6. TXT and Markdown import up to 1 MB
- [x] 7. Autosave and conflict UI using the existing atomic version check
- [x] 8. Broader automated testing and fixes
- [x] 9. Deployment and production verification
- [ ] 10. Documentation, walkthrough video and submission

See [AI_WORKFLOW.md](AI_WORKFLOW.md) for decisions and verification history.

## Public assessment demo

[Open CollabDocs](https://collabdocs-assessment-ohtp.onrender.com) · [Database health](https://collabdocs-assessment-ohtp.onrender.com/api/health)

Select Alex Morgan to open **Sample · Team meeting notes**. Anyone can choose any identity and modify demo documents. Use only non-sensitive content.

### Release procedure

The free Singapore Render service uses the private main branch with automatic deployment off. The validated render.yaml describes a fresh service. Build with Node 24.14.0 and `npm ci --include=dev && npm run build`. Express serves the compiled SPA and API on 0.0.0.0 using Render's PORT. Start with `npm start` and NODE_ENV=production.

Before release, supply the separate Neon production branch's pooled DATABASE_URL and direct DATABASE_URL_UNPOOLED in a trusted migration session. Run `npm run db:migrate`, then `npm run db:seed` and verify the schema and demo identities. Keep migration credentials off Render. The live service loads the pooled DATABASE_URL from a Render secret file named .env through dotenv. For Blueprint provisioning, supply the equivalent secret as an environment variable. Never commit either value. Deploy the reviewed commit manually, check health and run the browser checks above.

On December 15, 2026, the public Chrome write run passed at five viewport widths, including sharing, denied access after revocation and both imports. Two verification imports were removed. One sample and zero grants remained.
