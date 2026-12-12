# Final product decisions and implementation choices

This file records the settled product scope and implementation choices. Optional deployment setup is documented separately; creating live hosted services requires a final user review.

## Finalized product scope

| Area | Decision |
| --- | --- |
| Product | Apni Baat is a shared issue desk for apartment societies, housing groups, and village communities. Residents report community issues by voice; the responsible team manages the same issue record in the same app. |
| Value | A voice report becomes a clear, correctable issue with a responsible owner and visible progress, helping residents and the community team stay on the same page. |
| Roles | Resident, coordinator, and responder. Roles belong to a community membership, so a user can have different roles in different communities. |
| Community joining | A coordinator creates a community and invites residents/responders with an invitation code. A user may belong to multiple communities. |
| Product direction | Mitra holds a short spoken conversation: it asks for missing details, accepts corrections, reads the report back, and shares it only after a clear yes. A coordinator assigns, the team posts progress, and the resident sees the update history. |
| Issue types | Shared community services and maintenance, including water supply, cleaning/waste, lighting, lifts, and repairs. No single issue defines the product. |
| Report triage | Server rules in `backend/app/logic/triage.py` find the category, place, start date, priority, and matching issue in Hindi, Hinglish, and English. They work without an AI key. Suggestions stay editable: the resident reviews them and a coordinator can correct the priority. Emergency rules prefer a false alarm over a missed one, and the app tells residents to call 112 or security because it does not call for them. |
| Matching reports | A resident may join a matching issue instead of creating a duplicate. Before joining they see only its type, place, status, and number of reports. After joining they see its history. Reports about a flat or home are never matched. |
| Closing an issue | “Resolved” is the team's claim. The issue shows “Waiting for resident” until a resident of that issue confirms the repair. A “no” reopens it with the resident's reason. If nobody answers, it stays resolved and unconfirmed. |
| Worker voice | A responder can finish the whole job queue by speaking. Mitra reads every note back, and only a clear yes sends it. |
| Translation | Mitra reads reports and notes aloud in the listener's language. The original words stay in the timeline. A translation that adds a number is rejected. |
| Issue visibility | Residents see issues they reported or joined; coordinators see the community queue; responders see issues assigned to them. No resident-wide public feed by default. All issue updates shown in the prototype are visible to the reporter and responsible team. |
| Languages | Sarvam understands and speaks 11 languages, including mixed Hindi-English. Mitra follows the language used to describe the problem, and the resident can change it. Without the service, the browser recognizes the selected language. |
| Voice service | Sarvam provides speech-to-text, understanding, and speech. The key stays on the server. Each part has a fallback: browser speech, the triage rules, then typing. The conversation's steps are decided by `backend/app/logic/conversation.py`, not by the AI, so the AI can never share a report by itself. |
| Voice privacy | Audio goes through the API to Sarvam and is not stored or logged by Apni Baat. The screen tells residents that a voice service is used. |
| Integrations | Apni Baat is a standalone product. It does not depend on government or municipal systems, and the prototype does not submit issues to them. |
| Demo | One fictional apartment community and one issue, demonstrated from a resident's voice report through team assignment/update to a visible resolution. The demo issue is illustrative only. |
| Simplicity | Keep the prototype to the complete resident-to-team loop. No public feed, analytics dashboard, push notifications, payments, emergency response, photo uploads, or live audio streaming in v1. |
| Code approval | Aarsh approved local app code, migrations, and Docker Compose on 28 November 2026. Deployment preparation is now in scope; the live service has not yet been created. |

## Confirmed technical requirements

| Area | Requirement |
| --- | --- |
| Authentication | Simple sign-up and login. JWT expiry is 24 hours. |
| Database | PostgreSQL. |
| API versioning | Use path versioning from the first route: `/api/v1/...`. Keep v1 backward-compatible; make breaking contract changes under `/api/v2`. |
| Logging | Include structured application logging. Never log passwords, tokens/cookies, raw speech, transcripts, issue descriptions, or personal location details. |
| Readability | Keep code straightforward, with each module/file responsible for one clear task and small abstractions that help a new developer follow the flow. Avoid unnecessary layers and over-engineering. |
| GitHub | Public project under Aarsh's personal `Aarsh-Mishra` account. Never run or add GitHub Actions workflows. |

## Approved local implementation baseline

| Area | Recommendation | Reason |
| --- | --- | --- |
| Web | React + TypeScript + Vite | Clear page/feature separation and fast local build. |
| Styling | Tailwind CSS; use shadcn/ui only for accessible primitives that fit the Canva style | Avoids a stock dashboard look while keeping common controls consistent. |
| API | FastAPI + Python + Pydantic | Familiar Python backend with typed request and response models. |
| Database access | PostgreSQL + psycopg + checked-in SQL migrations | Direct SQL remains easy to inspect and review. |
| Auth transport | JWT in an `HttpOnly`, `Secure`, `SameSite` cookie | Keeps the token out of ordinary browser JavaScript while honoring the 24-hour expiry. |
| Passwords | Argon2id password hashes | Store no plain-text or reversibly encrypted passwords. |
| Logging | structlog configured once for JSON output | Add request ID, route template, status, and duration without personal report data. |
| Structure | Top-level `frontend/` and `backend/`; SQL migrations in `backend/migrations/` | Keep backend startup code and the schema changes it applies together, with no npm workspaces. |
| Local launch | Docker Compose starts app and PostgreSQL without AI-provider secrets | Satisfies the supplied hackathon launch rule. |

## Prototype limits and remaining user work

Canva files remain draft visual references; their copy and layouts are not approved screen specifications. Hindi and English real-microphone voice have been confirmed by the user in their local browser. Recognition quality and availability differ by browser; code-switched voice reliability has not been verified across environments. The demo video and PDF pitch deck are handled separately from this codebase status.

Sarvam is the main voice service and browser speech is the fallback. Pipecat is not used. See [Progress and handoff](progress.md) for the current behavior.

## Explicitly out of scope for this prototype

- Government/municipal integration or public-authority credentials.
- A public board exposing residents' reports to all community members.
- Legal case intake, police workflows, payments, access control, analytics, and emergency dispatch.
- A large generic role/permission engine or microservice architecture.
- Creating or publishing a live hosted service before the final configuration review.
