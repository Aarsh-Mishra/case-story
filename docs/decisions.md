# Agreed decisions and open questions

This log distinguishes user-confirmed decisions from recommendations that still need approval. An implementation detail is not approved merely because it appears in a proposal.

## Confirmed by Aarsh

| Decision | Current understanding |
| --- | --- |
| Product name | Case Story. |
| Round 2 product direction | Case Story is a voice-first civic complaint assistant for residents in India. It helps people explain different neighbourhood issues, fill in useful details through a short conversation, review/correct the summary, and save it. The demo will show one fictional issue as an example; the product is not limited to garbage collection or another single complaint type. The earlier Round 1 legal-intake idea remains historical context and should not be mixed into this Round 2 prototype. |
| Prototype language preference | Use Hindi, Hinglish, and English. Keep language choice simple, and do not promise reliable mid-sentence code-switching until it has been tested with the chosen speech input. |
| Government connection | No government or municipal connection in the Round 2 prototype. A future integration can be considered after access and partner requirements are clear. |
| Design source | Use the Case Story Canva designs created earlier. Do not use the separately supplied Eigi Landing HTML artifact as a design source. |
| Visual style | Minimal screens, female friend-like Mitra, mobile and laptop layouts, with no clutter or oversized microphone. |
| Authentication | Include a simple sign-up page and a simple login page. The user receives JWTs with a 24-hour expiry. |
| Database | Use PostgreSQL, not SQLite or MongoDB. |
| Logging | Include application logging from the start. Keep logs useful for debugging, but never log passwords, authentication tokens or cookies, microphone audio, transcripts, complaint descriptions, or precise location details. |
| Code readability | Keep code simple to read and explain. Each module and file should have a clear responsibility, with small, useful abstractions across the frontend and backend. Avoid unnecessary layers and over-engineering so a new developer can follow the project. |
| Plan before code | Produce the detailed product, API, architecture, and UI documents first. Do not implement anything until Aarsh explicitly approves the plan. |
| Project location/account | Keep the work under the existing personal `case-story` project and use the personal GitHub account `Aarsh-Mishra` when the repository is ready. The Round 2 code repository must be public under the supplied rules. |

## Recommended baseline, pending approval

| Area | Recommendation | Why |
| --- | --- | --- |
| Web app | React + TypeScript + Vite | Clear component and page boundaries; fast local development; straightforward static production build. |
| Styling | Tailwind CSS, with shadcn/ui only for accessible primitives that fit | Gives consistent tokens and reusable controls while leaving the Canva look custom. Do not use a stock dashboard template. |
| API | Fastify + TypeScript | Small, explicit route modules with schema validation and a low-overhead HTTP server. |
| Logging implementation | Fastify's Pino-based structured logger, configured once and used consistently | Structured request/error logs are searchable while redaction rules help keep private information out of logs. Keep logging setup small and avoid noisy per-function logs. |
| Database access | PostgreSQL + Drizzle ORM + checked-in SQL migrations | Typed schema in TypeScript while keeping generated SQL reviewable and the database portable. |
| Authentication storage | JWT in an `HttpOnly`, `Secure`, `SameSite` cookie, with the JWT `exp` set to 24 hours | Avoids exposing the token to ordinary browser JavaScript. The backend still issues and verifies the JWT. |
| Password handling | Argon2id password hashes with a unique salt per password | Passwords must never be stored as plain text or reversibly encrypted. |
| Monorepo | npm workspaces with `apps/web`, `apps/api`, and `packages/contracts` | Keeps frontend, API, and shared request/response types separate without creating many services. Within each app, group code by feature and keep each feature's UI or route, validation, business logic, and data access easy to find. |
| Local launch | Docker Compose with web/API and PostgreSQL services | Lets a reviewer start the complete prototype in one command, without an external AI key. |

These are recommendations for review, not final approvals. Official references are in [Implementation plan](implementation-plan.md).

## Still open before implementation

1. Confirm the proposed stack and folder structure, especially Drizzle ORM and the JWT cookie approach.
2. Decide whether the home screen shows a small recent-complaints list or goes straight to “Report a problem.” The current recommendation is one main action plus a compact recent list because the user has an account and complaints are saved per account.
3. Confirm whether sign-up uses email and password only. The current recommendation is email and password, with no phone number or email verification in the hackathon prototype.
4. Select a small initial category list that shows the shared civic-complaint workflow without making the product about one issue.
5. Decide the voice implementation after approving the page designs. Check Hindi, Hinglish, and English behavior early; Pipecat has been researched but is not selected for implementation.
6. Confirm the exact Round 2 brief and demo example, then approve the Canva page set and responsive layouts before coding.

## Changes explicitly not approved

- Replacing PostgreSQL with SQLite.
- Removing authentication from the prototype.
- Adding government integration, MCP submission, or external AI services.
- Starting app implementation before Aarsh approves the plan.
