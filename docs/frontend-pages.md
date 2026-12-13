# Frontend pages and API calls

**Status: guide to the current app. The broader product may grow beyond these pages. Canva files are draft visual references, not approved screen specifications.**

## Shared visual rules

- Keep resident screens warm, minimal, and friendly with the female Mitra design. Keep team screens calm and practical using the same typography, colors, and components.
- Mobile is the resident's primary layout. The coordinator queue should be comfortable on a laptop and still usable on a phone.
- Each screen has one main action. The home page shows a few numbers for each role; do not add a separate analytics page, dense cards, or generic admin controls.
- Show only the information needed for the current role. Never show a resident-wide feed of private issue details.
- Signed-in users have a Home link to their workspace. Signed-out pages have no Home link; the logo opens the landing page.
- Keep a compact profile button beside Home. The profile shows account email, current community, and the active community role with its responsibilities.
- Keep clear listening, stopped, correction, loading, empty, error, and saved states. Explain clearly if speech is unavailable.

## Page 1 — Sign up / sign in

**Who:** anyone using Apni Baat.

**Content:** email, password, simple sign-up/login switch, small Mitra illustration, short privacy note. Do not ask for unnecessary profile fields.

**API:** `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`.

**After login:** if the user has no memberships, go to Create/Join Community. Otherwise open the workspace selector/home.

## Page 2 — Create or join a community

**Who:** signed-in user without a selected workspace, or a user adding another community.

**Content:** two simple choices: create a community or enter an invitation code. Create asks for community name, type, and optional broad area. The creator becomes its coordinator. Joining an invitation shows the community name and the role they will receive before they accept.

**API:** `POST /api/v1/communities`; `GET /api/v1/communities`; `POST /api/v1/invitations/preview`; `POST /api/v1/invitations/accept`.

**States:** invalid/expired invitation, already a member, community created, server unavailable.

## Page 3 — Workspace home

### Resident view

One Mitra greeting, one action (“Tell Mitra what needs attention”), and a short list of the resident's own recent issues with current status. Three numbers show what is being worked on, needs their answer, and is confirmed fixed. The language is chosen inside the conversation with Mitra. No public issue feed.

**API:** `GET /api/v1/communities`; `GET /api/v1/communities/:communityId/issues?limit=100`.

### Coordinator view

Four numbers (open, not assigned, overdue, and confirmed fixed), a small chart of open issues by type, the issue queue, and an invite-code action.

**API:** `GET /api/v1/communities`; `GET /api/v1/communities/:communityId/issues?status=submitted&limit=5`; `POST /api/v1/communities/:communityId/invitations` when inviting.

### Responder view

Show four numbers (to do, overdue, waiting for resident, and confirmed fixed), then assigned issues and their current status, with a direct open action.

**API:** `GET /api/v1/communities/:communityId/issues?assignedToMe=true`.

## Page 4 — Tell Mitra

**Who:** resident.

**Content:** one microphone button, the conversation with Mitra, a language choice, yes/no buttons when Mitra asks to confirm, a text box, and the report so far with “Edit details” and “Start over”. “Tell Mitra” starts the conversation in one tap. Mitra stops listening when the resident stops speaking, or when they tap “Done speaking”.

**Mobile:** one stacked conversation; keep the latest question and next action visible above the keyboard.

**Laptop:** comfortable centered conversation column with Mitra beside the prompt, no large dashboard panel.

**API:** `GET /api/v1/voice/status`, `POST /api/v1/voice/transcriptions`, `POST /api/v1/voice/speech`, and `POST /api/v1/communities/:communityId/conversation`. The unfinished report stays in the browser. If the voice service fails, continue with browser speech or typing.

## Voice page — Talk about issues

**Who:** responder or resident, at `/issues/talk`. Opens from “Talk to Mitra”, “Answer by voice”, or “Update by voice” on one issue.

**Content:** the same conversation panel as “Tell Mitra”. Mitra reads one waiting issue, listens, reads the note back, and moves to the next issue after a yes. For a resolved issue, Mitra asks the resident if it is really fixed: yes confirms it, and no reopens it with the reason.

**API:** `POST /api/v1/communities/:communityId/issue-conversation`, then the status, updates, or confirmation route.

## Page 5 — Review and share

**Who:** resident. This page is optional and opens from “Edit details”.

**Content:** description is required; issue type defaults to Other, while title, area/landmark, and the date the problem began are optional. Keep the problem-start date clearly separate from the automatic report submission time. Mitra reads back a concise summary. The resident can correct the description and optional details. A clear confirmation says the details will be shared with the named community team; the main action is “Share with my community team.”

**API:** `POST /api/v1/communities/:communityId/issues` only after the resident confirms. The request includes reviewed fields and `shareWithCommunityTeam: true`; never include audio or unconfirmed interim transcript.

**Failure:** retain the reviewed text in the browser and let the resident retry. Keep one unfinished report in session storage for the current tab, restore it after navigation or refresh, and clear it on successful share, sign-out, or community change. Do not save audio. Do not create duplicate issues on a repeated request; use an idempotency key if the implementation needs reliable retry.

## Page 6 — Resident issue detail

**Who:** a resident who reported or joined the issue.

**Content:** issue title, current status, assigned team/person when appropriate, location, and a chronological timeline. The resident can reply, answer a request for more information, and confirm or reopen a resolved issue, by voice or on screen. Mitra reads the team's note aloud in the resident's language. Do not show other residents' reports.

**API:** `GET /api/v1/issues/:issueId`; `POST /api/v1/issues/:issueId/updates` for a confirmed reply; `POST /api/v1/issues/:issueId/confirmation` when it is fixed; `PATCH /api/v1/issues/:issueId/status` to reopen.

## Page 7 — Coordinator issue queue

**Who:** community coordinator.

**Content:** a focused queue with search across issue text and area, plus status filters (Submitted, Acknowledged, In progress, Needs info, Resolved), issue title/category, area, time since the latest update, and status. Selecting a row opens the issue. Residents can filter their own reports by active or resolved. Keep search/filter controls small; no charts or public feed.

**Laptop:** table/list layout with a readable detail pane or route. The first visible action is to open and triage an issue.

**Mobile:** stacked issue rows, a simple status filter, and one issue detail at a time.

**API:** `GET /api/v1/communities/:communityId/issues?status=...`.

## Page 8 — Coordinator/responder issue detail

**Who:** coordinator or assigned responder.

**Content:** same issue summary and resident-visible timeline. Coordinator can assign the suggested responder or another one, correct the priority, and change status. Coordinator or assigned responder can post an update. Responder sees only assigned issues and can update them on screen or with “Update by voice”. Every status change creates a timeline event.

**API:** `GET /api/v1/issues/:issueId`; coordinator uses `PATCH /api/v1/issues/:issueId/assignment` and `PATCH /api/v1/issues/:issueId/priority`; coordinator/assigned responder uses `PATCH /api/v1/issues/:issueId/status`; either authorized team role may use `POST /api/v1/issues/:issueId/updates`.

## API call map by user journey

| Journey step | Request |
| --- | --- |
| Restore signed-in user | `GET /api/v1/auth/me` |
| Create account / sign in / sign out | `POST /api/v1/auth/signup`, `/login`, `/logout` |
| Create or join workspace | `POST /api/v1/communities`, `GET /api/v1/communities`, `POST /api/v1/invitations/preview`, `POST /api/v1/invitations/accept` |
| Create invitation | `POST /api/v1/communities/:communityId/invitations` |
| Resident opens own issues | `GET /api/v1/communities/:communityId/issues` |
| Resident speaks and corrects | `POST /api/v1/communities/:communityId/conversation`, which saves nothing |
| Resident shares issue | `POST /api/v1/communities/:communityId/issues` |
| Resident joins a matching issue | `POST /api/v1/issues/:issueId/join` |
| Coordinator/responder loads queue | `GET /api/v1/communities/:communityId/issues` with role-safe filters |
| Team or resident opens issue history | `GET /api/v1/issues/:issueId` |
| Coordinator assigns | `PATCH /api/v1/issues/:issueId/assignment` |
| Team changes status | `PATCH /api/v1/issues/:issueId/status` |
| Resident/team posts visible update | `POST /api/v1/issues/:issueId/updates` |
| Worker or resident talks about an issue | `POST /api/v1/communities/:communityId/issue-conversation`, which saves nothing |
| Resident confirms the repair | `POST /api/v1/issues/:issueId/confirmation` |

## Responsive review checklist

- Check resident layouts at 320–430 px and team screens at 1280–1440 px; ensure the team queue also works on a phone.
- Keep a visible next step without horizontal scrolling or dense tables on mobile.
- Confirm that the same issue status and timeline appear to the reporter and authorized team.
- Check each role cannot see screens, actions, or records it is not authorized to access.
- Test Hindi and English locale choices, mixed Hindi-English speech, long issue summaries, microphone denied/unsupported, empty queues, retry after failure, and status updates.
- Screen readers announce labels, listening state, issue status changes, validation errors, and successful updates.

## Page 0 — Public landing

**Who:** anyone who has not signed in.

**Content:** the first screen has one short explanation, Mitra artwork, “Get started”, “See how it works”, and a sign-in link. Scrolling then shows one example repair in four steps, the three roles, the languages, the priority target times, what the AI and our rules each do, and a closing action with the prototype's limits. Describe only what the app really does. Do not add testimonials, metrics, a public issue feed, or extra setup steps.

**Motion:** each section stops while the next one slides over it, the four repair steps stack like cards, and their content appears in order. `useScrollStory.ts` measures and marks the sections; the effects are in `styles.css`. People who prefer less motion get a plain scrolling page.

The page title is “A simpler way to resolve community issues.” Its supporting copy explains that the resident tells Mitra what needs attention and the community team follows through. The first screen has one primary “Get started” link and a secondary “Sign in” link.

**Visual source:** reuse the existing Canva cream/coral palette and Mitra artwork. This small public entry page extends the eight-slide deck; it does not need a new Canva design.

**Routes:** `/` for the landing page, `/signup` for account creation, `/login` for sign-in. No API call is needed until the user submits account details.
