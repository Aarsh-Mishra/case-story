# Apni Baat

**Report a repair by speaking. The worker updates it by speaking. It counts as confirmed only when the resident says it is fixed.**

Apni Baat is a shared issue desk for apartment societies, housing groups, and village communities. Mitra, its voice helper, talks with residents and repair workers in their own languages.

## What it does

1. **A resident tells Mitra what is wrong**, in Hindi, English, mixed Hindi-English, or nine more Indian languages. Mitra asks for a missing place, accepts spoken corrections, and reads the report back. Nothing is shared without a yes.
2. **The coordinator sees one queue** with emergencies first, and assigns the suggested worker in one tap.
3. **The worker hears each job and updates it by speaking.** Mitra translates between the resident and the worker.
4. **Mitra asks the resident if it is really fixed.** A yes confirms the repair. A no reopens it, and the worker hears why.

Every voice step also works by tapping and typing.

## How it works

**The AI listens, and the code decides.** The speech and AI service turns speech into words and explains what the person meant. The server chooses each next step, checks access, and saves nothing without a clear yes.

- **The AI can check facts, but never change them.** It can call two of our read-only functions: one for how urgent a problem is, and one for whether it is already reported.
- **Rules that need no AI** find the priority, place, start date, duplicates, deadline, and best worker from Hindi, Hinglish, and English words.
- **Checks on the AI** reject translations that add a sentence or a number, and never treat a question or a doubt as a yes.
- **Fallbacks** cover each service: a second AI model, then word rules; browser speech, then typing; and a retry that keeps the recording when the connection drops.
- **Privacy:** the app does not store recordings or write speech to its logs. With a voice key set, Sarvam processes the speech.

This is a working prototype with a fictional demo community. It has no government integration, does not contact emergency services, and has no public feed of reports.

See the [demo script](docs/demo-script.md) to try the full story, and [Progress and handoff](docs/progress.md) for the current state and known gaps.

## Find your way around the code

Each layer calls only the one after it: page → logic → crud on the frontend, and router → logic → crud on the backend. Every file starts with one line that says what it does.

**Follow one spoken report through the code:**

| Step | File |
| --- | --- |
| 1. Listen, get a reply, speak it, and listen again | `frontend/src/logic/useVoiceLoop.ts` |
| 2. Send the words to the server | `frontend/src/crud/voice.ts` → `backend/app/router/voice.py` |
| 3. Choose what Mitra says next | `backend/app/logic/conversation.py` |
| 4. Work out what the person meant | `backend/app/logic/understanding.py`, with the prompts in `prompts.py` |
| 5. Check priority, place, and duplicates with our own rules | `backend/app/logic/triage.py` |
| 6. Let the AI look up facts, but never change them | `backend/app/logic/mitra_tools.py` |
| 7. After a clear yes, check access and set the deadline | `backend/app/logic/issues.py` |
| 8. Save the report | `backend/app/crud/issues.py` |

Workers' updates and residents' confirmations follow the same path through `issue_conversation.py` and `update_understanding.py`. All calls to the AI and speech service are in `backend/app/infrastructure/sarvam.py`.

## Planning documents

Start with [the product and implementation planning pack](docs/README.md). It describes the broader product, the implemented prototype, API contracts, page flows, architecture, voice limitations, and draft Canva references. Application routes use `/api/v1`; breaking API changes require a new major path such as `/api/v2`.

The stack is React, TypeScript, Vite, Tailwind, and React Router in `frontend/`; Python, FastAPI, Pydantic, and SQL migrations in `backend/`; PostgreSQL; and Docker Compose. The backend uses Argon2id password hashes, a 24-hour JWT cookie, and structured JSON logs. Canva materials are draft visual references, not approved screen specifications; current behavior is documented in the page guide and code.

## Local prototype

From the repository root, run:

```sh
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173). The API health endpoint is [http://localhost:3000/health](http://localhost:3000/health). Stop the app with `Ctrl+C`; run `docker compose down` to remove its containers while keeping the database volume. The database starts with its schema and no accounts, communities, or issues. Create an account from the sign-in page, then create your community or join one with an invitation. No AI-provider key is required. To use Indian-language voice and AI understanding, copy `.env.example` to `.env` and set `SARVAM_API_KEY`; without it the app uses browser speech and its own rules. The backend applies checked-in SQL migrations at startup.

For a local test journey, you can explicitly load the fictional fixture after starting the app with `docker compose exec backend python -m backend.app.seed`. This creates the Shanti Apartments community, five test accounts (`resident`, `neighbour`, `coordinator`, `responder`, and `electrician`, all `@case-story.local`), and six example issues. Running it again resets that demo community's issues to the same starting point. Its test password is `case-story-demo`; pass a different value with `docker compose exec -e DEMO_PASSWORD=your-test-password backend python -m backend.app.seed`. These records are optional test data; normal startup never creates them. Local startup does not deploy the application or start any hosted service. Set a private `JWT_SECRET` before sharing a deployment; production startup rejects a missing or short secret.

To run the browser journey locally, start the Compose app, then run `npm ci` and `npm run test:e2e` from `frontend/`. The test uses Google Chrome (set `PLAYWRIGHT_CHANNEL=msedge` for Microsoft Edge), simulates the browser speech-recognition result, and removes its temporary accounts and issue data when it finishes.

The app has been tested with a real voice and with automated checks. See the [test cases](docs/test-cases.md). Speech quality can vary with the microphone and background noise.

For the optional free hosted demo, see the [deployment guide](docs/deployment.md). The checked-in Render setup generates a production JWT secret and uses Neon for PostgreSQL; hosted deployment is separate from local Docker Compose.

## Hackathon

Built for Scaler × Wispr "India Runs on Voice" by Aarsh Mishra. The repository starts with Docker Compose and needs no secret AI key. GitHub Actions are intentionally not used. Canva designs are drafts, not screen specifications.
