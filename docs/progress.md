# Progress and handoff

**Read this first when picking up the project.** Update it in the same commit as each feature.

Last updated: 12 December 2026, after Step 2.

## Goal

Place in the top 15 at the Scaler × Wispr "India Runs on Voice" finale on 13 December 2026. The day includes a 5-hour build.

Round 1 scoring: build depth 50%, live reliability 20%, voice-first flow 15%, user fit for voice 15%. Mentors use the app themselves, off-script.

Round 2 scoring (top 15), 25% each: market, competition and adoption, technical depth, risks.

**Pitch:** the resident reports by speaking, the repair worker updates by speaking, and the issue closes only when the resident says it is fixed. ADDA already advertises voice complaints, so the worker's voice flow and resident confirmation are what set this apart.

## Steps

| Step | Status | Branch |
| --- | --- | --- |
| 1. Reliable issue flow, live refresh, demo data | Done | `feat/reliable-issue-flow` |
| 2. Smart rules: priority, details, duplicates, best responder, overdue | Done | `feat/smart-triage` |
| 3. Mitra conversation: follow-up questions and spoken corrections | Next | |
| 4. Worker voice updates and resident voice confirmation | To do | |
| 5. Fallbacks and off-script testing | To do | |
| 6. Demo script, pitch, and jury answers | To do | |

Each branch starts from the one before it. `main` has the Round 2 version; merge only when Aarsh approves.

## What was built

**Step 1**
- Team can resolve from any active status, ask for details, and post repeat updates. Residents can reply and reopen.
- Open screens refresh every 4 seconds (`frontend/src/logic/useCaseStory.ts`).
- A status change based on an old status returns `409 ISSUE_CHANGED`.

**Step 2**
- `backend/app/logic/triage.py` holds the rules and `triage_words.py` holds the Hindi, Hinglish, and English words. No AI key is needed.
- The rules find the category, place, start date, priority, unclear speech, and matching issues.
- Residents can join a matching issue. This can raise its priority.
- Deadlines are 1, 8, and 72 hours. The team queue shows emergencies, then urgent, then overdue issues.
- Responders have a specialty, set in their invitation. The least busy match is suggested.
- Coordinators can correct the priority.

## Run and test

```sh
docker compose up --build -d
docker compose exec backend python -m backend.app.seed   # resets the demo community
cd frontend && npm ci && npm run test:e2e                # needs Docker running and Google Chrome
```

Backend tests run from `backend/` with Python 3.12 and `requirements.txt` installed: `python -m unittest discover -s tests`.

Demo accounts are `resident`, `neighbour`, `coordinator`, `responder` (plumber), and `electrician`, all `@case-story.local`. The password is in the main [README](../README.md).

Last results: 39 backend tests and 2 browser journeys passed. The browser tests use simulated speech, so check a real microphone by hand.

## Known gaps

- Voice still uses browser speech recognition only, and the screens are in English.
- The rules know common words. Unusual wording falls back to "Other" and normal priority.
- Suggestions disappear if the review page is reloaded. The server still sets the priority when the report is shared.
- A signed-in user with a community cannot open the page to add another one.
- Sign-in has no rate limit.

## Next: Step 3

- Add a conversation endpoint that uses the triage rules first and an AI service when a key is set.
- Ask only for missing details, accept spoken corrections, and keep the resident's final confirmation.
- Planned service: Sarvam for Indian-language speech. Put keys in `.env`, which Git ignores, and never in the frontend.

## Working rules

- Follow the layers: page → logic → crud on the frontend, router → logic → crud → models on the backend.
- Keep code simple, start each file with a one-line description, and add tests for each rule.
- Add a numbered SQL migration for schema changes. Migrations run at every start, so they must be safe to repeat.
- Do not log speech, issue text, or locations. Do not add GitHub Actions.
- Push with Aarsh's personal GitHub account over SSH.
