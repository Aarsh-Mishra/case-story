# API design — versioned community issue desk

**Status: API source of truth for the current app.** Routes use `/api/v1`; breaking contract changes use a new major path such as `/api/v2`. Future product capabilities are not implied by this contract.

## API versioning

- Every public application route starts with `/api/v1`, for example `POST /api/v1/auth/login`.
- Keep v1 stable for the prototype. Adding an optional response field or a new route is compatible; renaming/removing fields, changing their meaning, or changing authorization behavior is breaking.
- A breaking change gets a new prefix such as `/api/v2`. Do not silently change v1.
- Define request and response shapes with Pydantic models under `backend/app/models/`; FastAPI validates request bodies and response models at the API boundary.
- No version header is needed for the prototype; the path makes the contract visible in logs and easy for a new developer to follow.

## Conventions and authorization

- JSON request/response bodies use UTF-8. Use ISO 8601 UTC timestamps.
- Authentication is a signed JWT with a 24-hour expiry in an `HttpOnly`, `SameSite` cookie. The cookie is `Secure` in production; the frontend never reads the token.
- All community and issue routes require membership in the community in the URL. Check membership and role on every request; never trust a client-supplied role or user ID.
- Residents can read and reply to issues they reported or joined. Coordinators can manage issues in their community. Responders can read/update issues assigned to them. No resident-wide issue feed is exposed by default.
- All updates on an issue are visible to its reporter and the responsible community team. The prototype has no private staff-only notes.
- Saving an issue means sharing it inside the selected community workspace. It does not contact a government or municipal service.
- Standard error: `{"error":{"code":"...","message":"..."}}`. Validation responses use a generic message and do not echo submitted values.

## Authentication routes

### `POST /api/v1/auth/signup`

Create an account and set a JWT cookie. Request includes email and password. Return a safe user profile and expiry. Hash passwords with Argon2id; never return or log the password/hash.

```json
{ "email": "resident@example.com", "password": "a-long-passphrase" }
```

Response `201`: `{ "user": { "id": "uuid", "email": "resident@example.com" }, "expiresInSeconds": 86400 }`.

### `POST /api/v1/auth/login`

Check the password, set a fresh 24-hour JWT cookie, and return the same safe profile. Use one generic `401 INVALID_CREDENTIALS` response for unknown email and wrong password.

### `GET /api/v1/auth/me`

Validate the cookie and return the user profile plus community memberships and each membership role. This restores the user's available workspaces after refresh.

```json
{
  "user": { "id": "uuid", "email": "resident@example.com" },
  "memberships": [
    { "communityId": "uuid", "communityName": "Shanti Apartments", "communityType": "apartment_society", "role": "resident" }
  ]
}
```

### `POST /api/v1/auth/logout`

Clear the auth cookie and return `204`. Sessions expire after 24 hours; logout clears the browser cookie.

## Community routes

### `POST /api/v1/communities`

Create a community workspace. The authenticated creator becomes its first coordinator. Response `201` includes the new community and creator membership.

```json
{
  "name": "Shanti Apartments",
  "type": "apartment_society",
  "area": "Pune"
}
```

`type` is an initial label for the workspace, not a separate product workflow. Initial values: `apartment_society`, `housing_group`, `village_community`.

### `GET /api/v1/communities`

Return only the signed-in user's community memberships, with community name, type, and role.

```json
{
  "communities": [
    { "id": "uuid", "name": "Shanti Apartments", "type": "apartment_society", "role": "coordinator" }
  ]
}
```

### `GET /api/v1/communities/:communityId/members`

Coordinator-only. Return active responder memberships with the member email as the assignment label, their specialty, and their number of open issues. With the optional `category` query, the matching specialist with the fewest open issues has `isSuggested: true`. The response is `{ "members": [{ "id": "uuid", "role": "responder", "label": "responder@example.com", "specialty": "water_supply", "openIssues": 1, "isSuggested": true }] }`.

### `POST /api/v1/communities/:communityId/invitations`

Coordinator-only. Create a one-time or expiring invitation code for a `resident` or `responder`. Request: `{ "role": "resident", "expiresInHours": 72 }`. A responder invitation may include `specialty`, which uses the issue category keys. Response `201`: `{ "invitationCode": "one-time-code", "role": "resident", "expiresAt": "..." }`. Return the code once; store only its hash. Coordinators cannot grant another coordinator role through this basic invite flow.

### `POST /api/v1/invitations/preview`

Check an invitation before the signed-in user accepts it. Request: `{ "code": "one-time-code" }`. Response `200` includes the community name and role the code grants. This read-only action does not consume the invitation. Invalid, expired, or used codes return the same generic `400 INVALID_INVITATION` as acceptance.

### `POST /api/v1/invitations/accept`

Accept an invitation code and create a membership for the signed-in user. Request: `{ "code": "one-time-code" }`. Response `201` returns the community name, ID, and granted membership role. Invalid, expired, or used codes return a generic `400 INVALID_INVITATION`.

## Issue routes

### `GET /api/v1/communities/:communityId/issues`

Return issues visible to the current role. Residents receive issues they reported or joined; coordinators receive all issues in the community; responders receive issues assigned to them. Optional query parameters are `status` and `limit` (1–100). Residents see their latest updates first. Teams see emergencies, then urgent and overdue issues, with resolved issues last. Results are shaped as the issue response, including confirmed report details needed by the responsible team. No unrelated resident email or public feed is exposed. The response is `{ "issues": [ ... ], "nextCursor": null }`.

### `POST /api/v1/communities/:communityId/issues/check`

Resident-only. Suggest details for a description before it is shared; nothing is saved. AI understanding is used when available; the server rules work alone. Request: `{ "description": "B block ki lift mein koi phasa hai" }`. Optional `category` and `location` improve matching after the resident corrects them.

```json
{
  "isClear": true,
  "category": "lift_maintenance",
  "priority": "emergency",
  "priorityReason": "Someone may be trapped in a lift",
  "location": "B Block",
  "startedOn": null,
  "similarIssue": {
    "id": "uuid", "category": "lift_maintenance", "location": "B Block", "status": "submitted",
    "createdAt": "...", "reportCount": 2, "alreadyFollowing": false
  }
}
```

`similarIssue` never includes the other resident's words or identity. Reports that mention a flat or home are never matched.

### `POST /api/v1/communities/:communityId/conversation`

Resident-only. Take one turn in the conversation with Mitra. Nothing is saved: the browser sends back the `state` from the last reply. Send empty `text` to hear the next question.

```json
{ "text": "nahi, C block", "languageCode": "hi-IN", "state": { "draft": {}, "expects": "confirmation" } }
```

The response has Mitra's `reply`, `languageCode`, the new `state`, a `similarIssue` or `null`, and an `action`: `listen`, `share`, `join`, or `cancel`. The browser then calls the normal create or join route, which checks access again.

### `POST /api/v1/communities/:communityId/issue-conversation`

Responder or resident. Talk through the issues waiting for the caller, one at a time. Responders hear active jobs, most important first. Residents hear the team's question or are asked whether a resolved issue is really fixed. Send empty `text` to hear the next issue, or set `state.issueId` to start with one.

```json
{ "text": "valve badal diya, ho gaya", "languageCode": "hi-IN", "state": { "issueId": null } }
```

The response has `reply`, `languageCode`, `state`, and an `action`: `listen`, `save`, or `stop`. With `save`, `update` holds the `issueId`, `message`, and `status`. Nothing is saved by this route: the browser sends the confirmed update to the status, updates, or confirmation route, which checks access again.

### Voice routes

All need a signed-in user. A user can make 60 voice and conversation requests a minute, then receives `429 TOO_MANY_REQUESTS`.

- `GET /api/v1/voice/status` returns `{ "isAvailable": true }` when a voice key is set.
- `POST /api/v1/voice/transcriptions` takes a recording as the request body, up to 5 MB and 30 seconds, and returns `{ "text": "...", "languageCode": "hi-IN" }`. Add `?languageCode=hi-IN` for a short answer such as yes or no, because its language is hard to detect.
- `POST /api/v1/voice/speech` takes `{ "text": "...", "languageCode": "hi-IN" }` and returns MP3 audio.

Transcription and speech return `503 VOICE_UNAVAILABLE` when the service fails, so the browser can use its fallback.

### `POST /api/v1/communities/:communityId/issues`

Create a report after resident read-back and explicit confirmation. The confirmed description is required; category is worked out from the description when omitted, and title, location, and start date are optional. Missing title/location are stored as null and returned as empty strings in v1 to preserve its response shape. Only confirmed text is stored; audio is never stored.

```json
{
  "description": "Water pressure has been low since the day before yesterday.",
  "language": "Hindi",
  "shareWithCommunityTeam": true
}
```

The server sets `reporterMembershipId`, `communityId`, and initial status `submitted` from the authenticated session and route. It creates a matching `issue_events` row in the same database transaction. Initial category keys are `water_supply`, `cleaning_waste`, `electrical_lighting`, `lift_maintenance`, `general_repair`, and `other`; coordinators can configure categories in a later version.

The server sets `priority` (`normal`, `urgent`, or `emergency`), its reason, and `dueAt` (72, 8, or 1 hours). A short report with no recognizable words returns `400 UNCLEAR_REPORT`.

### `POST /api/v1/issues/:issueId/join`

Resident-only. Add a matching report to an existing issue instead of creating a duplicate. Request: `{ "description": "...", "shareWithCommunityTeam": true }`, with optional `category` and `location`. The server checks the match again and returns `404` if it does not match, so an ID alone never opens a report. The resident can then read the issue, reply, and reopen it. A more serious report raises the priority. Repeating the request changes nothing.

### `POST /api/v1/issues/:issueId/confirmation`

Only a resident of the issue. Confirm that a resolved issue is really fixed. This sets `confirmedAt` and adds a timeline event. Returns `409 ISSUE_CHANGED` when the issue is not resolved. Repeating the request changes nothing, and reopening clears the confirmation.

### `PATCH /api/v1/issues/:issueId/priority`

Coordinator-only. Correct the priority and restart its deadline. Request: `{ "priority": "urgent" }`.

### `GET /api/v1/issues/:issueId`

Return the issue and its chronological, reporter-visible update history only if the caller is the reporter, a resident who joined it, a coordinator in the community, or the assigned responder. Return `404` for an unknown or unauthorized issue. The response includes the issue fields, assigned responder when present, and `events: [{ id, type, actorRole, message, oldStatus, newStatus, createdAt }]`.

### `PATCH /api/v1/issues/:issueId/assignment`

Coordinator-only. Assign to a responder membership in the same community, or clear the assignment. Write an assignment event in the same transaction. Do not allow assignment across communities. Return the updated issue and assignment event.

```json
{ "responderMembershipId": "uuid" }
```

### `PATCH /api/v1/issues/:issueId/status`

Coordinator or assigned responder, plus the issue's residents for reopening only. Accept only supported transitions: `submitted`, `acknowledged`, `in_progress`, `needs_info`, and `resolved`. Include an optional short update visible to the reporter. Store the new status and timeline event atomically.

```json
{
  "status": "in_progress",
  "message": "The maintenance team is checking the water line today."
}
```

Allowed transitions are `submitted -> acknowledged | in_progress | needs_info | resolved`, `acknowledged -> in_progress | needs_info | resolved`, `in_progress -> needs_info | resolved`, `needs_info -> acknowledged | in_progress | resolved`, and `resolved -> in_progress` (reopen). Only the issue's residents or a coordinator can reopen. Asking for details and reopening need a message (`400 MESSAGE_REQUIRED`). Invalid transitions return `409 INVALID_STATUS_TRANSITION`; a change made after someone else's update returns `409 ISSUE_CHANGED`. The API must not claim that a service is resolved without an explicit authorized update. Return the updated issue and created event.

### `POST /api/v1/issues/:issueId/updates`

A resident of the issue, a community coordinator, or the assigned responder can add a short visible reply/update. This supports a resident answering a follow-up and a team posting progress. Speech-to-text may happen in the browser, but only the user's confirmed text is submitted. When a resident replies to a `needs_info` issue, it returns to `in_progress` if a responder is assigned, otherwise `acknowledged`. Return the updated issue, including its event history.

```json
{ "message": "It is still low on the third floor." }
```

## Database entities

- `users`: account identity and password hash.
- `communities`: one workspace per society, housing group, or village community.
- `memberships`: unique `(community_id, user_id)`, role (`resident`, `coordinator`, `responder`), join date, and membership state.
- `invitations`: hashed code, community, invited role, expiry, creator, and accepted time.
- `issues`: community, reporter, assigned responder (nullable), category, optional title/location/start date, confirmed description, language, status, timestamps.
- `issue_followers`: residents who added a matching report to an existing issue.
- `issue_events`: issue, actor, event type (`created`, `assignment_changed`, `status_changed`, `message_added`, `priority_changed`, `report_joined`, `resident_confirmed`), safe visible message, previous/new values when relevant, timestamp.

Every issue query must include community membership and role checks. Every assignment must reference a responder membership for that same community. Use a transaction for issue creation plus its first event, and for status/assignment changes plus their event.

## Page-to-API map

| Screen / moment | API call | Who can call | Result |
| --- | --- | --- | --- |
| App starts | `GET /api/v1/auth/me` | Signed-in user | Restore profile and memberships. |
| Sign up / login / logout | `/api/v1/auth/signup`, `/login`, `/logout` | Public / signed-in | Establish or clear session. |
| Create a community | `POST /api/v1/communities` | Signed-in user | Create workspace and coordinator membership. |
| Join a community | `POST /api/v1/invitations/accept` | Signed-in user | Add invited role membership. |
| Community home opens | `GET /api/v1/communities` | Signed-in user | Select workspace and role. |
| Resident issue list | `GET /api/v1/communities/:id/issues` | Resident | Issues they reported or joined. |
| Coordinator/responder queue | `GET /api/v1/communities/:id/issues` | Coordinator/responder | Community queue or assigned work. |
| Resident confirms report | `POST /api/v1/communities/:id/issues` | Resident | Save confirmed report and create timeline. |
| Join a matching issue | `POST /api/v1/issues/:id/join` | Resident | Add their report to an existing issue. |
| Open issue detail | `GET /api/v1/issues/:id` | Issue's residents/team | Current record and visible timeline. |
| Assign issue | `PATCH /api/v1/issues/:id/assignment` | Coordinator | Set responder and record event. |
| Update status | `PATCH /api/v1/issues/:id/status` | Coordinator/assigned responder | Change status and add visible update. |
| Correct the priority | `PATCH /api/v1/issues/:id/priority` | Coordinator | Set the priority and restart the deadline. |
| Add a reply/update | `POST /api/v1/issues/:id/updates` | Issue's residents/team | Append visible timeline entry. |
| Confirm a repair | `POST /api/v1/issues/:id/confirmation` | Issue's residents | Mark the repair as confirmed. |
| Report to Mitra | `POST /api/v1/communities/:id/conversation` | Resident | Choose the next question without saving anything. |
| Talk about existing issues | `POST /api/v1/communities/:id/issue-conversation` | Responder/resident | Hear, update, or answer about waiting issues. |

## Safe defaults

- Validate all fields and lengths on the server. Voice requests are limited per user; sign-in attempts are not limited yet.
- Check request origin on state-changing routes.
- Redact credentials and never log passwords, cookies, tokens, raw speech, transcripts, complaint content, or personal location details.
- Keep issue access within community boundaries. Return no information about cross-community records.
- Do not add a public community feed or staff-only notes in v1 without an explicit privacy and product decision.
