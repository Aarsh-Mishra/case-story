# Apni Baat Round 2 delivery status

**History only.** This describes the app on 30 November 2026. See [Progress and handoff](progress.md) for the current app.

**Status:** Local prototype implementation and Hindi/English real-microphone checks complete. Submission materials are handled separately.

## Implemented scope

- Public landing, sign-up/sign-in, community creation and invitation joining.
- Hindi and English browser speech recognition controls, start/stop/clear and retry, with transcript correction during review. The browser owns microphone permission; audio is not sent to the Apni Baat API.
- Optional issue title, category, location, and problem-start date; explicit share confirmation; a temporary report draft in browser session storage.
- Resident issue history and replies; coordinator queue, filters, assignment and status updates; responder assigned work, progress, and resolution.
- Role-aware profile, always-available Home navigation, FastAPI/Pydantic backend layers, PostgreSQL migrations, privacy-conscious structured logs, and Docker Compose startup.

This is one focused journey within a broader product vision. There is no public resident report feed, government integration, generated follow-up question flow, or timeline speech playback. Optional free deployment is prepared in [the deployment guide](deployment.md); the live service still awaits user review.

## Verification evidence

- Frontend production build passed.
- All 15 backend unit tests passed.
- Existing Playwright issue journey passed across signup, community setup, report/review, coordinator assignment/update, responder resolution, and resident timeline. The browser speech result is simulated in this automated test.
- The journey checks the mobile report/review layout and removes its temporary test records.
- Docker Compose configuration and local container/database journey checks passed during implementation; the database was left without demo/test records.
- Free-host deployment preparation includes a Render Docker manifest, one-origin frontend/API serving, Render-generated `JWT_SECRET`, and an external Neon PostgreSQL URL. The Render YAML parses locally; the live service has not been created.
- The user confirmed Hindi and English real voice flows transcribe successfully in their local browser. This does not establish support or accuracy on other browsers or for code-switching.

These results record the last completed implementation checks; rerun local commands if the checkout or environment has since changed.

## External submission

The demo video and PDF pitch deck are separate submission materials and will be uploaded through the participant dashboard. Its deadline is **30 November, 11:59 pm**; a hosted live link is optional.

## Canva status

The shared Canva deck and older UI set remain drafts. The female Mitra art and broad warm palette informed the interface, but the decks contain inconsistent sample copy and are not approved screen specifications. No Canva edits are part of this delivery pass. See [Canva references](canva-designs.md) and the [design map](canva-design-map.md).
