# Implementation plan — local prototype

**Local implementation approved 28 November 2026.** The product scope is finalized in [Product brief](product-brief.md), and the baseline below is approved for the local prototype. Deployment and hosted services require separate approval.

## Proposed stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, and a few shadcn/ui accessible primitives. Follow the approved Canva style; do not use a stock dashboard template.
- **Backend:** Fastify with TypeScript, REST routes under `/api/v1`.
- **Database:** PostgreSQL with Drizzle ORM and reviewed SQL migrations.
- **Shared contracts:** Zod request/response schemas and types in `packages/contracts`.
- **Authentication:** Email/password, Argon2id hashes, signed JWT with `exp` at 24 hours, delivered as an `HttpOnly`, `Secure`, `SameSite` cookie.
- **Logging:** Fastify's Pino-based structured logger configured once in the server core. Redact credentials and never log issue text, transcripts, audio, or precise locations.
- **Voice:** A small browser speech adapter for the prototype, plus speech synthesis for read-back. Hindi, Hinglish, and English are intended. Check browser language support early and keep typed correction available. Browser speech may use the browser's own recognition service; disclose that before microphone use. No Case Story server stores audio.
- **Local startup:** Docker Compose starts the web/API app and PostgreSQL. The main screen and local authentication must work without a paid AI key. A temporary random signing secret may be generated for local development if none is provided; deployed environments require a stable secret set outside the code.

## Proposed folder structure

```text
case-story/
├── apps/
│   ├── web/
│   │   └── src/
│   │       ├── app/                 # Router, layouts, auth/community guards
│   │       ├── features/
│   │       │   ├── auth/            # Login, sign-up, session state, auth calls
│   │       │   ├── communities/     # Create/join community, workspace selector
│   │       │   ├── issues/          # Resident issue list, timeline, manager queue
│   │       │   └── voice-intake/    # Voice capture, read-back, correction UI
│   │       ├── shared/              # Small genuinely reusable UI and API client
│   │       └── styles/              # Tailwind entry and design tokens
│   └── api/
│       └── src/
│           ├── app.ts               # Fastify setup and plugin registration
│           ├── modules/
│           │   ├── auth/            # Versioned auth routes, rules, service, storage
│           │   ├── communities/     # Workspaces, memberships, invitation codes
│           │   └── issues/          # Issue queue, assignment, status, event history
│           └── core/                # Config, database, auth, logger, shared errors
├── packages/
│   └── contracts/                   # Shared Zod schemas and API types
├── db/
│   ├── schema.ts                    # PostgreSQL tables and relations
│   └── migrations/                  # Versioned SQL migrations
├── docs/                            # Product, API, design, and implementation plan
├── design/                          # Approved Canva exports/references only
├── docker-compose.yml
├── Dockerfile
├── package.json                     # npm workspaces and root scripts
├── README.md
└── .env.example                     # Variable names only; no real secrets
```

## Module and layer rules

- Keep files grouped around `auth`, `communities`, `issues`, and `voice-intake`; one feature owns its screens/routes, validation, and state.
- In the API, keep a consistent short path: route handler → service/business rule → repository/data access. Each layer must have an actual separate responsibility; avoid pass-through abstractions.
- Put route schemas next to their feature. Keep shared contracts in one package and keep persistence details out of frontend code.
- `issues` owns issue creation, visibility checks, assignment, status transitions, and timeline events. `communities` owns membership and invitation rules. `auth` owns password/session behavior.
- Keep components in `shared/` only when multiple features reuse them. Keep UI copy and layout aligned with the approved Canva references.
- Prefer clear names, short functions, explicit types, and simple control flow. A new developer should be able to follow one resident report and one manager update without understanding a framework of abstractions.
- Configure Pino once. Add request ID, method, versioned route, status code, duration, and safe error code. Redact authorization headers, cookies, passwords, JWTs, and invite codes; never log issue descriptions, free-text updates, audio, transcripts, or location details.

## PostgreSQL model

### `users`

`id` UUID primary key; normalized unique email; `password_hash`; timestamps; optional `token_version` for immediate session invalidation.

### `communities`

`id`; `name`; `type` (`apartment_society`, `housing_group`, `village_community`); optional broad area label; creator; timestamps. Do not store precise GPS in the prototype.

### `memberships`

`id`; `community_id`; `user_id`; role (`resident`, `coordinator`, `responder`); state (`active`, `disabled`); joined timestamp; unique `(community_id, user_id)`. Roles are scoped to one community.

### `invitations`

`id`; `community_id`; hash of the invitation code; role granted (`resident` or `responder` in the first version); creator; expiry; accepted timestamp; created timestamp. Return the raw code only once and never log it.

### `issues`

`id`; `community_id`; `reporter_membership_id`; nullable `assigned_responder_membership_id`; category; title; confirmed description; area/building/landmark text; language; status (`submitted`, `acknowledged`, `in_progress`, `needs_info`, `resolved`); timestamps and nullable `resolved_at`.

### `issue_events`

`id`; `issue_id`; `actor_membership_id`; event type (`created`, `assignment_changed`, `status_changed`, `message_added`); optional visible message; optional old/new status or assignee; timestamp. The reporter and responsible team see the same history. No private staff note in v1.

Use foreign keys and indexes for community membership and issue queue queries. Check that assignments belong to the issue's community. Issue creation and its first event, and each status/assignment change and matching event, must be committed in one transaction.

## Authorization rules

- Every workspace request checks the active user's membership in that community.
- Residents read their own reports and may add a reply to their issue.
- Coordinators see and manage all issues in their community, invite residents/responders, assign responders, and update status.
- Responders see issues assigned to their membership and may add progress/status updates.
- Never authorize using a client-supplied role, user ID, membership ID, or community ID alone. Resolve each against the signed-in user and database.
- Do not show other residents' reports in a general member feed by default.

## Delivery sequence

1. **Approve product and designs.** Confirm the resident-to-team workflow, role permissions, status labels, mobile resident screens, and laptop manager queue.
2. **Create the foundation.** Set up workspaces, versioned `/api/v1` contracts, Docker Compose, PostgreSQL, migrations, and safe logging.
3. **Implement accounts and community membership.** Sign-up/login/logout, create community, issue invitation, accept invite, and role-aware workspace selection.
4. **Implement the resident flow.** Voice issue report, follow-up, read-back, correction, explicit share confirmation, create issue and event.
5. **Implement team handling.** Coordinator queue, assignment to responder, status transitions, visible messages, and issue timeline.
6. **Implement resident tracking.** Resident issue list/detail and spoken read-back of status/update text.
7. **Prepare submission.** Verify Compose starts without provider secrets, code is public, demo is no more than three minutes, and pitch deck covers problem, users/reach, dependencies/fallback, and launch plan. Never run GitHub Actions.

## Explicit prototype exclusions

No government API/MCP integration, public complaint feed, payments, photo uploads, maps/GPS, push notifications, analytics, complex permission engine, social login, password reset, WebSockets, external AI key requirement, or separate microservices.

## Technical references

- [React](https://react.dev/learn), [Vite](https://vite.dev/guide/), and [TypeScript support](https://vite.dev/guide/features.html#typescript).
- [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite) and [shadcn/ui theming](https://ui.shadcn.com/docs/theming).
- [Fastify TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/) and [PostgreSQL](https://www.postgresql.org/docs/current/).
- [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql) and [migrations](https://orm.drizzle.team/docs/migrations).
- [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
