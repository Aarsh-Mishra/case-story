# Apni Baat

Apni Baat is a shared issue desk for apartment societies, housing groups, and village communities. Residents can report everyday community problems by speaking in Hindi, English, or naturally mixed Hindi-English. They choose Hindi or English as the browser's recognition language. The responsible coordinator and responder manage that same issue record, assign ownership, and post updates residents can follow.

The product is designed around one clear loop: **report → review and correct → share with the community team → track progress → see resolution**. Voice is central to how residents explain and correct an issue. Team members use simple queue and status controls so the whole workflow stays easy to follow.

## Round 2 prototype scope

The prototype will demonstrate one complete resident-to-team workflow in a fictional community:

1. A resident creates an account and joins or creates a community.
2. The resident tells Mitra about an issue by voice, reviews the summary, corrects a detail, and confirms sharing it with the community team.
3. A coordinator sees the issue in the team queue, assigns it, and posts a progress update.
4. A responder updates the issue, and the resident sees the same record marked resolved with a short completion note.

The demo uses an illustrative apartment maintenance issue. It does not define the product's full range of community issues. Apni Baat works as a standalone community product; it has no government or municipal integration. The prototype does not include a public feed of residents' reports.

## Planning documents

Start with [the product and implementation planning pack](docs/README.md). It contains the finalized product scope, decisions, proposed architecture, API contracts, page-by-page API calls, voice notes, and Canva design references. All application routes are planned under `/api/v1`; breaking API changes would use a new major path such as `/api/v2`.

The selected stack is React, TypeScript, Vite, Tailwind, and React Router in `frontend/`; Python, FastAPI, Pydantic, and SQL migrations in `backend/`; PostgreSQL; and Docker Compose. The backend uses Argon2id passwords, a 24-hour JWT cookie, and structured JSON logs. The Canva deck remains a draft; its content and the design map need review before the screens are treated as final. The staged recovery is tracked in [the recovery plan](docs/prototype-recovery-plan.md) and [the design map](docs/canva-design-map.md).

## Local prototype

Local implementation is underway following Aarsh's approval on 28 November 2026. Start the prototype with `docker compose up --build`. The database starts with its schema and no accounts, communities, or issues. Create an account from the sign-in page, then create your community or join one with an invitation. No AI-provider key is required. The backend applies the checked-in SQL migrations at startup.

For a local test journey, you can explicitly load the fictional fixture after starting the app with `docker compose exec backend python -m backend.app.seed`. This creates the Shanti Apartments community and resident, coordinator, and responder test accounts. Its test password is `case-story-demo`; pass a different value with `docker compose exec -e DEMO_PASSWORD=your-test-password backend python -m backend.app.seed`. These records are optional test data; normal startup never creates them. Local startup does not deploy the application or start any hosted service. Set a private `JWT_SECRET` before sharing a deployment; production startup rejects a missing or short secret.

To run the browser journey locally, start the Compose app, then run `npm ci` and `npm run test:e2e` from `frontend/`. The test uses Microsoft Edge if it is installed, simulates the browser speech-recognition result, and removes its temporary accounts and issue data when it finishes.

The obsolete local HTML mock has been removed. Use the Canva design map and draft source deck as the visual reference during the recovery; do not treat the current prototype screens as the final design.

## Hackathon submission

Round 2 requires a public GitHub repository that starts with Docker Compose and no secret AI key, a public or unlisted demo video of up to three minutes, and a PDF pitch deck. A live link is optional. The supplied brief says the submission is due **30 November at 11:59 pm** and can be submitted only once. See the participant dashboard and current submission rules before submitting.

This repository is public under Aarsh Mishra's personal GitHub account. GitHub Actions are intentionally not used. Deployment, hosted services, and final approval of Canva designs remain outside the local implementation approval.
