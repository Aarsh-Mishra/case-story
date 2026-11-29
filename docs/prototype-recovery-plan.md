# Apni Baat prototype recovery plan

**Status:** In progress
**Branch:** `main`
**Product scope:** One complete resident-to-team-to-resolution journey, within the broader shared community issue desk vision.

This plan tracks the recovery in reviewable milestones. Canva content and visual direction will be agreed before the first screen is rebuilt; the first resident screen will then be reviewed before the rest of the journey is implemented.

## Milestones

### 0. Baseline and safety

- [x] Read repository instructions, README, and planning documents.
- [x] Start a dedicated `feat/...` branch.
- [x] Remove the unused, untracked `design/mobile-voice-flow.html` mock after confirming the Canva set is the approved visual source.
- [x] Record the current repository baseline: the UI and API entrypoints are monolithic, and no automated test files are present.
- [x] Export the existing `case_story_data` database to a verified backup outside the repository before changing its demo data.

### 1. Canva alignment and design map

- [x] Inspect the eight-slide Shared Issue Desk deck text and confirm page order/dimensions.
- [x] Create separate Canva working copy `DAHcNhO7Www`; the source deck remains unchanged.
- [ ] Reconcile the story around the parking-area water leak, one corrected start time, and a consistent issue status/timeline. Replace claims that Mitra reliably understands speech with accurate capture/review wording.
- [x] Export and review the female Mitra reference; crop and optimize the character art for the app. Temporary page previews are not suitable production assets.
- [x] Map each slide to the prototype flow, screen, role, and frontend feature in `canva-design-map.md`.
- [ ] Review and approve the design map before treating it as the final Canva specification.

### 2. First resident screen checkpoint

- [x] Build the resident report/review screen around the mapped flow, Canva design tokens, and stable Mitra art.
- [x] Capture mobile and desktop screenshots and review visual spacing, clarity, and responsive behavior. The resident report and review screens fit at a 390px viewport without horizontal overflow.
- [ ] Review the screenshots with Aarsh before marking visual fidelity complete.

### 3. Layered implementation

- [x] Separate the React frontend and Python backend into `frontend/` and `backend/`; keep backend-applied SQL migrations in `backend/migrations/`.
- [x] Organize the frontend around a central React Router and the page → logic → CRUD → API flow.
- [x] Organize the FastAPI backend into router → logic → CRUD → Pydantic models, with database, auth, errors, and structured logging in infrastructure.
- [x] Complete local dependency locks, frontend build, backend import/OpenAPI smoke checks, and Compose configuration check for the new stack.
- [x] Complete resident home/community entry, voice report, transcript/detail review and explicit share, private issue history/reply, coordinator queue/filter/assignment/update, and responder progress/resolution.
- [x] Keep the resident's optional corrected issue start date in PostgreSQL and show the same date to each role.
- [x] Preserve existing `/api/v1` routes and database model. Breaking API changes use `/api/v2` with a migration and compatibility note.
- [x] Enforce community/privacy boundaries in the API; no government integration or public issue feed is present.
- [x] Add a minimal public landing page using the existing Mitra art and Canva palette; sign-up and sign-in stay on the existing auth screen.

### 4. Local data and validation

- [x] Back up existing local database data before resetting this project's demo database; retain the verified dump outside the repository at `%TEMP%\case-story-before-reset-20261128.dump`.
- [x] Keep normal startup schema-only; make fictional community and role data an explicit local test fixture.
- [x] Add API access/status-transition tests and run the resident → coordinator → responder → resident journey against the local API.
- [x] Add durable Playwright coverage for the landing-to-community-to-resolution journey. The test stubs browser speech, checks the landing/report/review layouts at 390px, and cleans temporary data.
- [ ] Validate actual browser speech with a spoken sample; the mic entered its active state, but no transcript was captured.
- [x] Validate responsive landing/report/review layouts at 390px, Compose configuration, frontend build, and all 13 backend unit tests.
- [x] Review structured logging fields; request logs contain route, method, status, duration, and request ID, not request bodies or credentials.
- [x] Verify tab order and visible focus on the resident voice-report screen.
- [x] Verify named community-action/filter groups, issue/timeline lists, and keyboard operation through coordinator assignment and updates.
- [x] Verify responder keyboard operation through progress update and resolution.
- [ ] Review with a screen reader.
- [ ] Review final screenshots against approved Canva references and update this checklist with evidence and any remaining limitations.

## Design and demo defaults

- Primary design source: eight-slide Shared Issue Desk Canva deck.
- Character source: female Mitra Canva reference.
- Supplemental visual source: earlier resident-only UI set, only where it fills a genuine gap.
- Canonical demonstration: Shanti Apartments parking-area water leak; resident corrects that it began the day before yesterday; coordinator assigns Maintenance and posts progress; responder resolves it; resident sees the same issue history.
- User roles: resident, coordinator, responder. A resident sees only their own reports, a coordinator sees their community queue, and a responder sees issues assigned to them.
- Voice: guided browser speech with transcript preview and correction on the review step; the browser handles microphone permission, and audio is not sent to the Apni Baat API.
- Local database reset: only the project's demo database/volume, after a verified backup. No other Docker data is in scope.
- No deployment, hosted services, remote GitHub workflow operations, or GitHub Actions.

## Simplicity rules

- Keep the Compose stack to the web app, API, and PostgreSQL; keep one straightforward Dockerfile per app and use the checked-in lockfile for reproducible installs.
- Use the documented feature/module folders, but add no pass-through service/repository layer, generic component library, or dependency unless it has a clear use in the end-to-end flow.
- Add only stable visual assets that the implemented UI actually uses. Do not keep temporary exports, obsolete mocks, generated build output, or duplicate planning files in the repository.
- Use Tailwind utility classes for frontend styling. Keep the Tailwind entry file limited to framework directives; do not add authored CSS or UI component dependencies unless they clearly remove complexity.
- Keep the plan and design map as the two working documents for this recovery; update them instead of creating additional status/checklist files.

## Review log

| Date | Milestone | Result |
| --- | --- | --- |
| 2026-11-28 | Baseline | Started `feat/prototype-recovery`; source deck content has an incident mismatch and inconsistent timeline. Docker daemon is inaccessible from this session; database has not been changed. |
| 2026-11-28 | Design map | Mapped all eight slides and visually inspected their previews. Created Canva working copy `DAHcNhO7Www`; content correction and stable original artwork remain pending review. |
| 2026-11-28 | Simplicity | Removed the unused untracked HTML mock; updated both app Dockerfiles to use the committed lockfile with `npm ci`. `docker compose config -q` and `git diff --check` pass; Docker engine access is unavailable for image builds or data backup. |
| 2026-11-28 | Build baseline | Existing API and web builds pass with `npm run build`. Generated `dist/` and TypeScript build-info files were removed afterward to keep the checkout clean. |
| 2026-11-28 | Structure | Added React Router and frontend layers; separated `frontend/` and `backend/`; replaced the TypeScript API with FastAPI, Pydantic request/response models, SQL CRUD, and structlog JSON logging. Frontend production build, backend import/OpenAPI generation, and Compose config pass. Database-backed journey and Docker builds remain pending because Docker is unavailable here. |
| 2026-11-28 | Journey iteration | Added working team status filters, responder progress updates, resident replies to information requests, Canva palette alignment across authenticated pages, and backend validation/community-access/transition checks. Frontend build, eight backend unit tests, API import/OpenAPI generation, and Compose config pass. Local HTTP/TestClient and Docker runtime checks are unavailable because this environment denies socket access. |
| 2026-11-28 | Mitra artwork | Exported and reviewed the separate female Mitra reference, cropped the character art to a 42 KB WebP, and replaced the CSS-drawn avatar in the sign-in and voice flow. The eight-slide deck remains unchanged. Local browser preview and Docker runtime checks are still blocked by socket access in this environment. |
| 2026-11-28 | Community switcher | Added an accessible top-bar selector for accounts in more than one community. It loads the new community's issues and coordinator members before switching screens, avoiding stale issue history on a failed load. Frontend production build passes. |
| 2026-11-28 | Minimal Tailwind UI | Replaced authored frontend CSS with Tailwind utilities across the shell and all pages. Reduced reporting to a short describe step and an editable detail review before explicit sharing; removed decorative report mockup and demo-fill link. Mobile view checked at 390px. `npm run build`, nine backend tests, Compose config, and a real frontend container rebuild pass. Durable Playwright coverage remains unavailable because npm registry access failed; no test dependency or scaffolding was kept. |
| 2026-11-28 | Voice-first simplification | Made the home screen's report action primary and removed duplicate status/helper blocks from team views. Reduced responder updates to one note field. Added a local UI font stack with Hindi fallbacks and no remote font request. Desktop sign-in, resident home/report/review, coordinator queue, and resident timeline reviewed; mobile recheck and full design approval remain pending. |
| 2026-11-28 | Voice-only report and clean startup | Removed text entry from the report step and retained transcript/detail correction in review. Removed the microphone checkbox; the browser handles its own permission prompt and the page explains browser speech processing. Normal backend startup now applies migrations without creating demo accounts or communities; the optional fixture remains manual. Backed up the local database, cleared its known demo/test rows, and verified zero users, communities, memberships, issues, and events. Tailwind-only spacing and transitions were reviewed on sign-in, resident home/report/review, issue detail, coordinator queue, and fresh-community onboarding. |
| 2026-11-28 | Invitation preview and generic issue updates | Added a read-only invitation preview so a signed-in user sees the community and granted role before accepting. Removed issue-specific canned progress/resolution notes; team members must post updates that match the actual issue. Added focused API contract and logic tests. |
| 2026-11-29 | Journey and interaction checkpoint | Added restrained pressed states and keyboard focus to issue rows, filters, onboarding tabs, and secondary actions. Frontend production build and all 12 backend tests pass. Rebuilt both app containers and ran the complete dummy-data API journey through invitation, report, assignment, progress, resolution, and resident timeline; confirmed the same issue persisted across roles and cleared the test rows afterward. The project database is empty. Browser automation, microphone permission, and screenshot review remain pending. |
| 2026-11-29 | Browser review | Verified account creation, community creation, resident invitation preview/acceptance, resident home, and the desktop voice screen. Mitra art, language choices, one microphone action, and the browser-processing disclosure are present. The microphone action entered its active state, but no speech was supplied and no transcript was produced; live transcription remains unverified. The temporary review account and community were removed. |
| 2026-11-29 | Follow-up checkpoint | Frontend build and all 12 backend unit tests pass. Added `@playwright/test` and a local browser journey test; it passes from signup and community setup through invitations, voice transcript review, coordinator assignment/progress, responder update/resolution, and the resident timeline. The browser test checks 390px layouts with no horizontal overflow and cleans all temporary test rows. A direct API run also verified the five-event timeline and denied an unrelated user's issue request. Canva text corrections remain unsaved; slide 4's preview is updated, but Canva still returns stale rendered images for slides 3 and 5. Remaining: resolve Canva preview rendering, obtain the user's screenshot review, validate actual microphone/transcript behavior, and review keyboard/screen-reader behavior. |
| 2026-11-29 | Canva story consistency | Read the staged text across resident home, voice report, review, timeline, coordinator, and responder slides. Staged one consistent parking-area leak title and location, accurate transcript-review wording, the coordinator update, and chronological timeline labels in working copy `DAHcNhO7Www`. Canva reports `edits_unverified`; slide 3 and 5 thumbnails remain stale. No Canva changes were saved. Remaining: trustworthy visual preview and user approval before saving. |
| 2026-11-29 | UI clarity and keyboard pass | Removed the duplicate Back action from review, the extra Back to home action on the report step, and the repeated privacy note on issue detail. Added visible Tailwind focus indicators to report, account, community, and team controls. Reviewed mobile resident report/review/timeline and desktop coordinator/responder queue/detail screenshots. The resident report tabs in keyboard order and show a visible focus outline; the full Playwright journey passes with checks for duplicate actions/privacy copy. Screen-reader and broader team keyboard review remain open. |
| 2026-11-29 | Canva draft reopened | The earlier unsaved transaction expired without saving. Reopened the working copy and re-staged story corrections on slides 2–5, 7, and 8. Design content confirms the new text, but Canva reports `edits_unverified`; its temporary preview URL returns `SignatureDoesNotMatch`, and the editor shows the saved original. Visual fit remains unconfirmed, so the copy was not saved. |
| 2026-11-29 | Accessibility semantics | Made community choices and coordinator filters named groups, issue queues unordered lists, and issue history an ordered list with machine-readable timestamps. Extended Playwright to navigate the coordinator issue card, assignment, acknowledgement, and progress update by keyboard and check the accessible group/list names. Frontend build and full browser journey pass; screen-reader and responder keyboard review remain open. |
| 2026-11-29 | Navigation and spacing cleanup | Removed the issue-detail and unavailable-issue back controls because each duplicated the header brand link to the same workspace. Kept the review screen’s single “Back to report” action because it returns to a different step. Added end-to-end assertions for one workspace navigation target on resident, responder, and unavailable-issue screens; corrected the test’s Tab sequence and verified the full browser journey passes. Frontend build and rebuilt container pass. Screen-reader review and final Canva comparison remain open. |
| 2026-11-29 | Resident review details | Added an optional start date to the review step and carried it through Pydantic, the versioned SQL migration, PostgreSQL, and issue details for residents, coordinators, and responders. The E2E test supplies a relative date and checks it across roles; the optional blank case has a backend unit test. Tightened mobile form spacing after the first screenshot placed Share below the 390 × 844 viewport; the revised screenshot shows the full action. Frontend build, all 13 backend unit tests, and the full browser journey pass. No demo records remain. Canva approval, live microphone behavior, and screen-reader review remain open. |
| 2026-11-29 | Staged Canva preview | Rendered and visually reviewed the staged slide 4 preview with the corrected issue title and start-date detail. The Canva transaction expired before the remaining slides could be reviewed; the saved working copy remains unchanged. The map now records this state. |
| 2026-11-29 | Screen layout and Canva consistency pass | On issue details, show team actions below the heading on mobile, and render a sidebar only when the active role has actions. Removed the empty `db/` duplicate. Frontend production build and full browser journey pass; the temporary visual-review fixture was removed and the project database is empty. Staged Canva story corrections on slides 2–8 in transaction `695203910297320348`; visually compared slides 2, 3, 5, 6, 7, and 8 with their saved versions, and slide 4 had been visually checked earlier. Slide 1 remains unchanged; its temporary preview expired. No Canva changes were saved. Screen-reader, live microphone, and user review/approval of the design remain open. |
| 2026-11-29 | Migration folder ownership | Moved the checked-in SQL migrations into `backend/migrations/`, updated the runner, Dockerfile, and planning docs. Rebuilt the backend; startup completed, and PostgreSQL confirms the `issues` table and `started_on` column exist. All 13 backend tests, the full browser journey, frontend build, and Compose configuration pass. Temporary test records were removed. |
| 2026-11-29 | Public landing page | Added a single-screen public introduction with one sign-up action, a sign-in link, the existing Mitra illustration, and the established Canva palette. `/signup` opens the existing account form in create-account mode; `/login` opens sign-in. The frontend build passes and the browser showed the desktop landing and signup screens. The Playwright Edge launch failed once in the sandbox; rerunning with local browser access passed the complete journey. Canva remains unchanged: the slide 2 wording trial fit its frame but was canceled, and the slide 3 preview link returned an invalid-signature page. |
| 2026-11-29 | Product rename | Selected Apni Baat; updated application branding, API metadata, documentation, and end-to-end accessibility labels. The frontend production build, all 13 backend unit tests, and Compose configuration pass. Aarsh will verify live microphone transcription locally. |
