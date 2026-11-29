# Implementation plan — local prototype

**Local implementation approved 28 November 2026.** The product scope is in [Product brief](product-brief.md). Deployment and hosted services require separate approval.

## Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, and React Router.
- **Backend:** Python, FastAPI, and Pydantic. All routes use `/api/v1`; breaking API changes use a new major path such as `/api/v2`.
- **Database:** PostgreSQL with checked-in SQL migrations in `backend/migrations/`.
- **Authentication:** Argon2id password hashes and a signed 24-hour JWT in an HttpOnly, SameSite cookie. Cookies are Secure in production.
- **Logging:** structlog JSON logs include request ID, method, route template, status, and duration. Do not log passwords, cookies, tokens, invitation codes, speech, issue text, or precise locations.
- **Voice:** Browser speech recognition and read-back. The report step is voice-only; residents can correct the transcript and details on the review step. No audio is sent to the Case Story API.
- **Local startup:** Docker Compose runs PostgreSQL, backend, and frontend. No paid AI key is needed.

## Repository structure

```text
case-story/
├── frontend/
│   └── src/
│       ├── router/                 # Central React Router and app shell
│       ├── pages/                  # Auth, communities, issues, voice intake
│       ├── logic/                  # Frontend workflow state and actions
│       ├── crud/                   # HTTP calls grouped by resource
│       ├── models/                 # Frontend types and labels
│       ├── main.tsx                # Browser entry and router provider
│       └── styles.css
├── backend/
│   ├── app/
│   │   ├── router/                 # HTTP endpoints and Pydantic binding
│   │   ├── logic/                  # Permissions and business rules
│   │   ├── crud/                   # PostgreSQL queries and transactions
│   │   ├── models/                 # Pydantic request and response schemas
│   │   ├── infrastructure/         # Database pool, auth, errors, logging
│   │   ├── main.py                 # FastAPI configuration and startup
│   │   ├── migrate.py              # Apply SQL migrations
│   │   └── seed.py                 # Optional local test fixture; never runs at startup
│   ├── migrations/                 # Versioned PostgreSQL SQL
│   ├── Dockerfile
│   └── requirements.txt
├── docs/                           # Product, API, design, and recovery plan
├── docker-compose.yml
└── README.md
```

## Layer rules

- **Frontend:** page → logic → CRUD → API. Pages render UI; logic owns interaction state; CRUD modules call the API; models describe browser data.
- **Backend:** router → logic → CRUD → models. Routers bind HTTP input and declare response models; logic checks permissions and applies rules; CRUD owns SQL; Pydantic models validate request and response shapes.
- Pydantic models use camelCase aliases on the wire and snake_case in Python, and reject extra input fields. FastAPI validates request bodies before calling a route and validates/serializes results declared with `response_model`.
- `issues` owns issue access, assignment, valid status transitions, and events. `communities` owns membership and invitation rules. `auth` owns passwords and sessions.
- Keep functions small and names familiar. Add a module or dependency only when it makes the workflow clearer or safer.

## Core data and permissions

The SQL schema contains users, communities, memberships, invitations, issues, and issue events. Membership roles are scoped to a community. Database constraints keep issue reporters and assigned responders in the same community. Creating an issue and its first event, or changing status/assignment and its event, must commit together.

Residents see only their own reports. Coordinators see their community queue. Responders see issues assigned to them. A resident confirms sharing before issue creation; no general member feed or government integration is included.

## Delivery sequence

1. Correct and approve the Canva story, then review the design map.
2. Finish the layered app foundation, local Compose startup, and safe logs.
3. Complete account and community join/create flows.
4. Complete resident voice report, transcript correction, review, and explicit share.
5. Complete coordinator triage, assignment, and progress updates.
6. Complete responder resolution and resident tracking of the same issue.
7. Validate the complete journey, responsive/accessibility behavior, privacy boundaries, and screenshots against the reviewed design.

## Out of scope

No government integration, public report feed, payments, photos, GPS, notifications, analytics, social login, password reset, WebSockets, AI-provider key requirement, deployment, or microservices.
