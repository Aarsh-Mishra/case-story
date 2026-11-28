# Final product decisions and implementation choices

This file separates the product scope Aarsh asked to finalize from technical choices that remain recommendations. The product scope is settled for planning; **no application implementation is approved by this document**.

## Finalized product scope

| Area | Decision |
| --- | --- |
| Product | Case Story is a shared issue desk for apartment societies, housing groups, and village communities. Residents report community issues by voice; the responsible team manages the same issue record in the same app. |
| Value | A voice report becomes a clear, correctable issue with a responsible owner and visible progress, helping residents and the community team stay on the same page. |
| Roles | Resident, coordinator, and responder. Roles belong to a community membership, so a user can have different roles in different communities. |
| Community joining | A coordinator creates a community and invites residents/responders with an invitation code. A user may belong to multiple communities. |
| Issue flow | Resident speaks, answers only necessary follow-ups, reviews/corrects, and confirms sharing. A coordinator triages and assigns; a responder or coordinator posts progress; the resident sees the status and update history. |
| Issue types | Shared community services and maintenance, including water supply, cleaning/waste, lighting, lifts, and repairs. No single issue defines the product. |
| Issue visibility | Reporter sees their own issues; coordinators see the community queue; responders see issues assigned to them. No resident-wide public feed by default. All issue updates shown in the prototype are visible to the reporter and responsible team. |
| Languages | Hindi, Hinglish, and English are the intended prototype language options. A typed correction path remains available. Do not promise reliable code-switching until tested. |
| Integrations | Case Story is a standalone product. It does not depend on government or municipal systems, and the prototype does not submit issues to them. |
| Demo | One fictional apartment community and one issue, demonstrated from a resident's voice report through team assignment/update to a visible resolution. The demo issue is illustrative only. |
| Simplicity | Keep the prototype to the complete resident-to-team loop. No public feed, analytics dashboard, push notifications, payments, emergency response, photo uploads, or live audio streaming in v1. |
| Code approval | Documentation and design planning may continue. App code, migrations, deployment, and live services must wait for Aarsh's explicit implementation approval. |

## Confirmed technical requirements

| Area | Requirement |
| --- | --- |
| Authentication | Simple sign-up and login. JWT expiry is 24 hours. |
| Database | PostgreSQL. |
| API versioning | Use path versioning from the first route: `/api/v1/...`. Keep v1 backward-compatible; make breaking contract changes under `/api/v2`. |
| Logging | Include structured application logging. Never log passwords, tokens/cookies, raw speech, transcripts, issue descriptions, or personal location details. |
| Readability | Keep code straightforward, with each module/file responsible for one clear task and small abstractions that help a new developer follow the flow. Avoid unnecessary layers and over-engineering. |
| GitHub | Public project under Aarsh's personal `Aarsh-Mishra` account. Never run or add GitHub Actions workflows. |

## Recommended implementation baseline (pending technical approval)

| Area | Recommendation | Reason |
| --- | --- | --- |
| Web | React + TypeScript + Vite | Clear page/feature separation and fast local build. |
| Styling | Tailwind CSS; use shadcn/ui only for accessible primitives that fit the Canva style | Avoids a stock dashboard look while keeping common controls consistent. |
| API | Fastify + TypeScript | Small route modules, validation, plugins, and built-in structured logging support. |
| Database access | PostgreSQL + Drizzle ORM + checked-in SQL migrations | Typed schema with reviewable migrations. |
| Auth transport | JWT in an `HttpOnly`, `Secure`, `SameSite` cookie | Keeps the token out of ordinary browser JavaScript while honoring the 24-hour expiry. |
| Passwords | Argon2id password hashes | Store no plain-text or reversibly encrypted passwords. |
| Logging | Fastify's Pino-based structured logger, configured once | Add request ID, route, status, duration, and safe error context with redaction. |
| Workspace | npm workspaces: `apps/web`, `apps/api`, `packages/contracts` | Separate frontend/backend/shared contracts without introducing microservices. |
| Local launch | Docker Compose starts app and PostgreSQL without AI-provider secrets | Satisfies the supplied hackathon launch rule. |

## Remaining technical choices before coding

1. Approve or adjust the proposed stack, especially Drizzle ORM and the JWT-cookie transport.
2. Decide whether the demo community is created through the UI or seeded with an invitation code; the product model supports both.
3. Confirm whether coordinators can invite other coordinators in the first version. The proposed API starts with one coordinator who can invite residents/responders.
4. Test Hindi/Hinglish/English recognition in target browsers and choose the voice adapter; Pipecat is researched but not selected.
5. Update and approve the Canva screens to include the coordinator queue and issue detail/status flow before coding.

## Explicitly out of scope for this prototype

- Government/municipal integration or public-authority credentials.
- A public board exposing residents' reports to all community members.
- Legal case intake, police workflows, payments, access control, analytics, and emergency dispatch.
- A large generic role/permission engine or microservice architecture.
- Any implementation before Aarsh explicitly approves the plan.
