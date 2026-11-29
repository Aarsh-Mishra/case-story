# Apni Baat Round 2 delivery status

**Status:** Local prototype implementation complete. Local real-microphone check and submission materials remain.

## Implemented scope

- Public landing, sign-up/sign-in, community creation and invitation joining.
- Hindi and English browser speech recognition controls, start/stop/clear and retry, with transcript correction during review. The browser owns microphone permission; audio is not sent to the Apni Baat API.
- Optional issue title, category, location, and problem-start date; explicit share confirmation; a temporary report draft in browser session storage.
- Resident issue history and replies; coordinator queue, filters, assignment and status updates; responder assigned work, progress, and resolution.
- Role-aware profile, always-available Home navigation, FastAPI/Pydantic backend layers, PostgreSQL migrations, privacy-conscious structured logs, and Docker Compose startup.

This is one focused journey within a broader product vision. There is no public resident report feed, government integration, generated follow-up question flow, timeline speech playback, deployment, or hosted service.

## Verification evidence

- Frontend production build passed.
- All 13 backend unit tests passed.
- Existing Playwright issue journey passed across signup, community setup, report/review, coordinator assignment/update, responder resolution, and resident timeline. The browser speech result is simulated in this automated test.
- The journey checks the mobile report/review layout and removes its temporary test records.
- Docker Compose configuration and local container/database journey checks passed during implementation; the database was left without demo/test records.
- The user confirmed that a real English voice flow transcribes successfully in their local browser. This does not establish browser-wide, Hindi, or code-switching accuracy.

These results record the last completed implementation checks; rerun local commands if the checkout or environment has since changed.

## Remaining before submission

- User: start locally with `docker compose up --build` and check one real voice report in the target browser, including stopping and clearing/retrying if desired.
- User: prepare and review the demo video (up to three minutes) and PDF pitch deck.
- User: submit the repository, video, and PDF through the participant dashboard by **30 November, 11:59 pm**. A hosted live link is optional.

## Canva status

The shared Canva deck and older UI set remain drafts. The female Mitra art and broad warm palette informed the interface, but the decks contain inconsistent sample copy and are not approved screen specifications. No Canva edits are part of this delivery pass. See [Canva references](canva-designs.md) and the [design map](canva-design-map.md).
