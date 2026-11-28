# Implementation plan — approval required

**Status: planning only. Do not implement until Aarsh approves this document set.**

## Proposed stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, and a small number of shadcn/ui primitives. The Canva layouts determine the visual style; shadcn is only a source for accessible controls.
- **Backend:** Fastify with TypeScript. Keep routes, validation, authentication, and database access in separate modules.
- **Database:** PostgreSQL. Use Drizzle ORM for typed schema and version-controlled SQL migrations.
- **Shared contracts:** `packages/contracts` for Zod request/response schemas and types used by both web and API packages.
- **Authentication:** email/password sign-up and login; Argon2id password hashes; signed JWT with a 24-hour `exp`; recommended delivery through an `HttpOnly`, `Secure`, `SameSite` cookie.
- **Voice:** browser speech recognition and speech synthesis for the first key-free prototype, behind a small replaceable voice adapter. Hindi, Hinglish, and English are the intended prototype modes. Check recognition quality early; code-switching behavior depends on the browser and must not be promised unless tested. No microphone audio is uploaded to Case Story or saved in PostgreSQL. Whether browser speech processing uses an online service depends on the browser and must be disclosed.
- **Local launch:** Docker Compose starts the web/API container and PostgreSQL. No OpenAI, Google, or government-service secret is needed to start the app. If an optional provider feature is later added, it remains disabled with a clear “key not set” message when no key is configured.

React components support a small, focused page flow; Vite provides the development server and production build; Tailwind integrates directly with Vite; Fastify supports typed routes and plugins; Drizzle supports PostgreSQL and versioned migrations. See the official links under [References](#references).

## Proposed folder structure

```text
case-story/
├── apps/
│   ├── web/                     # React pages, components, styles, API client
│   │   └── src/
│   │       ├── app/             # Router, shared layout, authenticated routes
│   │       ├── features/
│   │       │   ├── auth/        # Login/sign-up screens, form rules, auth calls
│   │       │   ├── complaints/  # Home, review, receipt, complaint calls and types
│   │       │   └── voice-intake/# Capture flow, voice adapter, capture UI state
│   │       ├── shared/          # Small reusable UI controls and API client
│   │       └── styles/          # Tailwind entry and design tokens
│   └── api/                     # Fastify server and REST API
│       └── src/
│           ├── app.ts           # Fastify setup and plugin registration
│           ├── modules/
│           │   ├── auth/        # Routes, validation, service, data access
│           │   ├── complaints/  # Routes, validation, service, data access
│           │   └── voice-intake/# Only if server-side voice sessions are approved
│           └── core/            # Config, database, auth, logger, shared errors
├── packages/
│   └── contracts/               # Shared Zod schemas and API types
├── db/
│   ├── schema.ts                # PostgreSQL table definitions
│   └── migrations/              # Reviewed SQL migrations
├── docs/                        # Product, design, API, and implementation plan
├── design/                      # Links/approved exported Canva reference images
├── docker-compose.yml
├── Dockerfile
├── package.json                 # npm workspaces and root scripts
├── README.md                    # Project entry point; keep Round 1 record intact
└── .env.example                 # Names of optional local variables, never real values
```

The exact structure can be simplified during implementation approval. Do not create a separate microservice for voice, authentication, or government integration in the first build.

### Readability and module boundaries

- Keep each feature's related files together so a new developer can trace a screen or API action without searching across unrelated folders.
- In the API, use a small, consistent path for each feature: route handler → service for business rules → repository/data access. Keep validation schemas beside the feature that owns them. Do not add a layer when it has no separate responsibility.
- In the web app, keep each feature's pages, local state, validation, and API calls together. Put a component in `shared/` only when more than one feature needs it and it remains genuinely generic.
- Prefer clear names, short functions, explicit types, and a few meaningful abstractions over clever or highly generic frameworks.
- Configure the Fastify/Pino logger once in `core/`. Include a request ID, route, status, duration, and safe error context; redact authorization headers, cookies, and token-like fields. Do not log passwords, tokens, audio, transcripts, complaint text, or precise locations.

## PostgreSQL data model

### `users`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Generated by the application or database. |
| `email` | CITEXT or normalized TEXT, unique | Store lowercase/normalized email and enforce uniqueness. |
| `password_hash` | TEXT | Argon2id hash only; never store the original password. |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set in UTC. |
| `token_version` | INTEGER, default 0 | Optional simple way to invalidate all of a user's active JWTs on logout/password change. Confirm during implementation approval. |

### `complaints`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | UUID primary key | Internal identifier. |
| `user_id` | UUID foreign key to `users.id` | Every read is scoped to the authenticated user. |
| `reference` | TEXT, unique | Friendly demo receipt reference. Clearly marked as a prototype reference, not a government ticket. |
| `category` | TEXT or constrained enum | One of a small set of civic issue groups, not a single hardcoded issue. |
| `description` | TEXT | User-reviewed description of the specific issue. |
| `location_text` | TEXT | Area/landmark supplied and reviewed by the resident. No precise GPS required in this prototype. |
| `language` | TEXT | Voice language chosen for the session. |
| `status` | TEXT | Prototype-only state such as `saved`; must not imply municipal progress. |
| `consent_at` | TIMESTAMPTZ | Time the resident confirmed the record for storage. |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set in UTC. |

Use a foreign-key cascade policy only if account deletion is approved. Never add transcript/audio retention beyond the confirmed complaint fields without revisiting the privacy plan.

## Security and secrets

- The supplied Round 2 rule says the application must start and show its main screen without supplied AI-provider keys. Authentication must still work for the local demo. The plan is for local startup to generate a random temporary JWT signing secret if none is configured; restarting the local app can invalidate active sessions. A deployed instance should use a stable secret from its host's secret store.
- JWTs must have a fixed algorithm allow-list, a subject identifying the user, an issuer/audience appropriate to this app, and a 24-hour expiration. Verify the signature and required claims on every protected request.
- Put the JWT in an `HttpOnly`, `Secure`, `SameSite` cookie rather than `localStorage`. Clear it on logout; decide whether to use `token_version` to immediately invalidate outstanding JWTs.
- Hash passwords with Argon2id and unique salts. Never log passwords, cookies, JWTs, voice transcripts, or database passwords.
- Check ownership in every complaint read. Never trust a `user_id` sent by the client; derive it from the verified token.
- For microphone access, explain browser processing before the first capture and offer typed entry if unavailable or declined.

## Phased delivery after approval

1. **Approve the documents and Canva screens.** Freeze route names, copy, categories, auth transport, and mobile/desktop behavior.
2. **Build the foundation.** Create workspace structure, shared contracts, Tailwind design tokens, Docker Compose, PostgreSQL, and migrations.
3. **Build authentication.** Sign-up, login, logout, JWT verification, and an authenticated route check; no social login or password reset in the prototype.
4. **Build the complaint flow.** Voice capture, typed fallback, follow-up location, editable read-back, consent, and save/receipt.
5. **Handle UI states.** Loading, missing microphone, denied permission, unsupported language/browser, API errors, duplicate account, invalid login, expired token, and database unavailable.
6. **Prepare the hackathon submission.** Run the local build and Compose launch check, make the repository public under the personal account, record a <=3-minute demo, and prepare the PDF pitch deck. Do not run GitHub Actions.

## References

- [React Quick Start](https://react.dev/learn) — component-driven UI.
- [Vite Getting Started](https://vite.dev/guide/) and [TypeScript support](https://vite.dev/guide/features.html#typescript) — React/TypeScript project setup and separate type checking.
- [Tailwind CSS with Vite](https://tailwindcss.com/docs/installation/using-vite) — Vite plugin setup.
- [shadcn/ui manual installation](https://ui.shadcn.com/docs/installation/manual) and [theming](https://ui.shadcn.com/docs/theming) — accessible source components and custom theme tokens.
- [Fastify TypeScript](https://fastify.dev/docs/latest/Reference/TypeScript/) — type support and plugin organization.
- [PostgreSQL documentation](https://www.postgresql.org/docs/current/) — database and SQL reference.
- [Drizzle with PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql) and [migrations](https://orm.drizzle.team/docs/migrations) — typed PostgreSQL schema and migration workflow.
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) — Argon2id password hashing.
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) — HttpOnly/Secure/SameSite cookies and avoiding browser storage for tokens.
- [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519.html) and [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725.html) — JWT expiry and implementation guidance.
