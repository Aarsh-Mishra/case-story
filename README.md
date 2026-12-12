# Apni Baat

Apni Baat is a shared issue desk for apartment societies, housing groups, and village communities. Residents can report everyday community problems by speaking in Hindi, English, or naturally mixed Hindi-English. They choose Hindi or English as the browser's recognition language. The responsible coordinator and responder manage that same issue record, assign ownership, and post updates residents can follow.

The product is designed around one clear loop: **report → review and correct → share with the community team → track progress → see resolution**. Voice is central to how residents explain and correct an issue. Team members use simple queue and status controls so the whole workflow stays easy to follow.

## Product vision and Round 2 prototype

The long-term product supports apartment societies, housing groups, and village communities. This Round 2 prototype demonstrates one focused workflow in a fictional community; it is not a full community-management platform.

The implemented prototype demonstrates one complete resident-to-team workflow in a fictional community:

1. A resident creates an account and joins or creates a community.
2. The resident tells Mitra about an issue by voice, reviews the summary, corrects a detail, and confirms sharing it with the community team.
3. A coordinator sees the issue in the team queue, assigns it, and posts a progress update.
4. A responder updates the issue, and the resident sees the same record marked resolved with a short completion note.

The demo uses an illustrative apartment maintenance issue. It does not define the product's full range of community issues. Apni Baat works as a standalone community product; it has no government or municipal integration. The prototype does not include a public feed of residents' reports.

## Current work

The finale build is in progress. See [Progress and handoff](docs/progress.md) for what is finished and what comes next.

## Planning documents

Start with [the product and implementation planning pack](docs/README.md). It describes the broader product, the implemented prototype, API contracts, page flows, architecture, voice limitations, and draft Canva references. Application routes use `/api/v1`; breaking API changes require a new major path such as `/api/v2`.

The stack is React, TypeScript, Vite, Tailwind, and React Router in `frontend/`; Python, FastAPI, Pydantic, and SQL migrations in `backend/`; PostgreSQL; and Docker Compose. The backend uses Argon2id password hashes, a 24-hour JWT cookie, and structured JSON logs. Canva materials are draft visual references, not approved screen specifications; current behavior is documented in the page guide and code.

## Local prototype

The Round 2 implementation is complete. From the repository root, run:

```sh
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173). The API health endpoint is [http://localhost:3000/health](http://localhost:3000/health). Stop the app with `Ctrl+C`; run `docker compose down` to remove its containers while keeping the database volume. The database starts with its schema and no accounts, communities, or issues. Create an account from the sign-in page, then create your community or join one with an invitation. No AI-provider key is required. To use Indian-language voice and AI understanding, copy `.env.example` to `.env` and set `SARVAM_API_KEY`; without it the app uses browser speech and its own rules. The backend applies checked-in SQL migrations at startup.

For a local test journey, you can explicitly load the fictional fixture after starting the app with `docker compose exec backend python -m backend.app.seed`. This creates the Shanti Apartments community, five test accounts (`resident`, `neighbour`, `coordinator`, `responder`, and `electrician`, all `@case-story.local`), and five example issues. Running it again resets that demo community's issues to the same starting point. Its test password is `case-story-demo`; pass a different value with `docker compose exec -e DEMO_PASSWORD=your-test-password backend python -m backend.app.seed`. These records are optional test data; normal startup never creates them. Local startup does not deploy the application or start any hosted service. Set a private `JWT_SECRET` before sharing a deployment; production startup rejects a missing or short secret.

To run the browser journey locally, start the Compose app, then run `npm ci` and `npm run test:e2e` from `frontend/`. The test uses Google Chrome (set `PLAYWRIGHT_CHANNEL=msedge` for Microsoft Edge), simulates the browser speech-recognition result, and removes its temporary accounts and issue data when it finishes.

Hindi and English real-microphone transcription have been confirmed by the user in their local browser. Browser support and recognition quality can vary.

For the optional free hosted demo, see the [deployment guide](docs/deployment.md). The checked-in Render setup generates a production JWT secret and uses Neon for PostgreSQL; hosted deployment is separate from local Docker Compose.

## Hackathon submission

Round 2 requires a public GitHub repository that starts with Docker Compose and no secret AI key, a public or unlisted demo video of up to three minutes, and a PDF pitch deck. A live link is optional. The participant dashboard lists the submission deadline as **30 November at 11:59 pm** and allows one final submission. Check the dashboard for submission steps.

This repository is public under Aarsh Mishra's personal GitHub account. GitHub Actions are intentionally not used. The hosted demo setup is optional and separate from the local Compose workflow. Canva designs remain drafts and are not this submission's screen specification.
