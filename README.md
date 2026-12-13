# Apni Baat

**Apartment society complaints, handled by voice. The resident reports by speaking, the worker updates by speaking, and a complaint counts as solved only when the resident says it is fixed.**

It covers shared problems such as water, lights, lifts, garbage, and broken gates or benches.

For example, you report a leaking pipe. Two days later the app says "Resolved". The pipe is still leaking, and the plumber never opened the app: someone in the office closed the job. Apni Baat closes that gap. Mitra, its voice helper, talks with both sides, each in their own language.

## Try it in two minutes

You need Docker. No AI key is required.

```sh
docker compose up --build -d
docker compose exec backend python -m backend.app.seed   # loads a fictional society
```

Open [http://localhost:5173](http://localhost:5173) and sign in with the password `case-story-demo`:

| Person | Email |
| --- | --- |
| Resident | `resident@case-story.local` |
| Coordinator | `coordinator@case-story.local` |
| Worker (plumber) | `responder@case-story.local` |

For Indian-language voice and AI understanding, copy `.env.example` to `.env`, set `SARVAM_API_KEY`, and run `docker compose up -d` again. Without a key, the app uses browser speech and its own rules. Follow the [demo script](docs/demo-script.md) for the full story.

## One complaint, from start to finish

```mermaid
flowchart LR
    A[Resident speaks] --> B[Mitra reads it back]
    B -->|Yes| C[Coordinator assigns in one tap]
    C --> D[Worker hears the job and answers by voice]
    D --> E[Mitra asks the resident: is it fixed?]
    E -->|Yes| F[Confirmed]
    E -->|No, with the reason| D
```

1. **The resident tells Mitra what is wrong.** Mitra asks for a missing place, accepts spoken corrections, and reads the report back. Nothing is shared without a yes.
2. **The coordinator sees one queue**, with emergencies first, and assigns the suggested worker in one tap.
3. **The worker hears the job and updates it by speaking.** Mitra translates between the worker and the resident.
4. **The resident decides.** A yes confirms that it is fixed. A no reopens it, and the worker hears why.

## Why voice

- **Workers have wet or busy hands.** They can finish an update without typing.
- **People speak their own language.** Mitra talks in Hindi, English, and nine more Indian languages, and understands mixed Hindi-English. A resident can speak English while the worker speaks Hindi.
- **A conversation does what a form cannot.** Mitra asks only for what is missing and accepts "no, sorry, it is D Block".
- **Nobody is forced to speak.** Every voice step also works by tapping and typing.

## The AI listens, and our code decides

Speech and language models turn speech into words and explain what the person meant. Everything after that is our own code.

| What we built | How it works | Where |
| --- | --- | --- |
| **Conversation engine** | Our code chooses every next question and decides when a report is ready to share. The AI never does. | [`conversation.py`](backend/app/logic/conversation.py), [`issue_conversation.py`](backend/app/logic/issue_conversation.py) |
| **Safety rules** | Rules for Hindi, Hinglish, and English find emergencies, places, and dates. The most serious result from the rules or the AI wins, so neither can hide an emergency. | [`triage.py`](backend/app/logic/triage.py) |
| **Duplicate detection** | Reports are matched by category, building, floor, and shared words. Neighbours join one issue instead of creating five. | [`triage.py`](backend/app/logic/triage.py) |
| **Best worker and deadlines** | Suggests the right specialist with the fewest open jobs. Targets are 1, 8, or 72 hours, based on priority. | [`communities.py`](backend/app/logic/communities.py), [`issues.py`](backend/app/logic/issues.py) |
| **Read-only AI tools** | The AI can call two of our functions: `check_priority` and `find_similar_issue`. It has no tool to save, send, assign, or close anything. | [`mitra_tools.py`](backend/app/logic/mitra_tools.py) |
| **Structured prompts** | One set of rules shared by every conversation, and answers that must follow a strict JSON schema. | [`prompts.py`](backend/app/logic/prompts.py) |
| **Checks on the AI** | "Not now" never counts as a yes to share. A translation that adds a sentence or a number is rejected. | [`understanding.py`](backend/app/logic/understanding.py) |
| **Hands-free loop** | Listens, detects the end of speech, replies aloud, and listens again. | [`useVoiceLoop.ts`](frontend/src/logic/useVoiceLoop.ts), [`listen.ts`](frontend/src/logic/listen.ts) |

## It keeps working when something fails

| If this fails | This takes over |
| --- | --- |
| The main AI model | A second model, then our own word rules |
| The voice service | The browser's speech, then typing |
| The AI's fact checks, after 2 seconds | Mitra answers without them, and our code runs the same checks |
| The connection | The recording is kept, and the person can try again |
| A translation | The original words are shown instead of a wrong translation |
| Two people update one issue together | The second person sees the latest status, and nothing is overwritten |

## Privacy and safety

- **Speech stays private.** The app stores no recordings and never writes speech, reports, or locations to its logs. When a voice key is set, Sarvam processes the speech.
- **People see only what they should.** Residents see issues they reported or joined, workers see jobs assigned to them, and the server checks access on every request. A duplicate match never shows who reported it or what they said.
- **The AI key stays on the server.** It is never sent to the browser.
- **Accounts are protected** with Argon2id password hashes, signed 24-hour sessions, and single-use invitations that expire. Production refuses to start with a weak secret.
- **Emergencies come first.** Mitra tells the person to call 112 or security straight away.

## Find your way around the code

Each layer calls only the one after it, and every source file starts with one line that says what it does.

```text
frontend/src   page → logic → crud
backend/app    router → logic → crud → PostgreSQL
```

**Follow one spoken report through the code:**

| Step | File |
| --- | --- |
| 1. Listen, get a reply, speak it, and listen again | [`useVoiceLoop.ts`](frontend/src/logic/useVoiceLoop.ts) |
| 2. Send the words to the server | [`crud/voice.ts`](frontend/src/crud/voice.ts) → [`router/voice.py`](backend/app/router/voice.py) |
| 3. Choose what Mitra says next | [`conversation.py`](backend/app/logic/conversation.py) |
| 4. Work out what the person meant | [`understanding.py`](backend/app/logic/understanding.py) |
| 5. Check priority, place, and duplicates with our own rules | [`triage.py`](backend/app/logic/triage.py) |
| 6. After a clear yes, check access and set the deadline | [`logic/issues.py`](backend/app/logic/issues.py) |
| 7. Save the report | [`crud/issues.py`](backend/app/crud/issues.py) |

Workers' updates and residents' confirmations follow the same path through `issue_conversation.py` and `update_understanding.py`. Only [`sarvam.py`](backend/app/infrastructure/sarvam.py) calls the AI and speech service, so the provider can be changed in one place.

**Stack:** React, TypeScript, Vite, and Tailwind; Python, FastAPI, and Pydantic; PostgreSQL with SQL migrations; Docker Compose. Speech and understanding use Sarvam's `saaras:v4`, `bulbul:v4-flash`, and `sarvam-105b-conversations`.

## Tests

- **79 backend tests** cover the conversations, safety rules, duplicates, access, fallbacks, and AI tools.
- **5 browser tests** include the full journey: a worker finishes a job by voice and the resident confirms it. They also cover a lost connection and an emergency that a neighbour joins.
- **Real voice:** the app was also tested by speaking to it, using these [test cases](docs/test-cases.md).

```sh
# Browser tests: start the app first. They use Google Chrome and remove their own data.
cd frontend && npm ci && npm run test:e2e

# Backend tests: Python 3.12
cd backend && pip install -r requirements.txt && python -m unittest discover -s tests
```

## More

[Product brief](docs/product-brief.md) · [API design](docs/api-design.md) · [Page flows](docs/frontend-pages.md) · [Deployment](docs/deployment.md) · [Progress and handoff](docs/progress.md) · [All documents](docs/README.md)

Run `docker compose down` to stop the app and keep its data. A normal start creates no accounts; the demo society is loaded only by the seed command, and running it again resets it.

Built by Aarsh Mishra for Scaler × Wispr "India Runs on Voice".
