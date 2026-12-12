# Progress and handoff

**Read this first when picking up the project.** Update it in the same commit as each feature.

Last updated: 12 December 2026, after Step 4.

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
| 3. Mitra conversation: follow-up questions and spoken corrections | Done | `feat/mitra-conversation` |
| 4. Worker voice updates and resident voice confirmation | Done | `feat/worker-voice` |
| 5. Fallbacks and off-script testing | Next | |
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

**Step 3**
- `backend/app/infrastructure/sarvam.py` is the only file that calls Sarvam: speech-to-text (`saaras:v4`), speech (`bulbul:v4-flash`), and understanding (`sarvam-105b-conversations`).
- `backend/app/logic/understanding.py` combines the AI answer with the Step 2 rules. The more serious priority always wins.
- `backend/app/logic/conversation.py` chooses Mitra's next question. The AI only explains what the resident meant; it never decides to share.
- `frontend/src/logic/useConversation.ts` runs the loop: listen, understand, speak, listen again. `listen.ts` records and detects the end of speech; `speak.ts` plays replies.
- Fallbacks: speech service → browser speech → typing; AI → rules.
- Mobile has a menu button, one-row filters, and the invite button beside the heading.

**Step 4**
- `backend/app/logic/issue_conversation.py` goes through a responder's jobs or a resident's waiting issues. `update_understanding.py` finds what they meant, with word rules as the fallback.
- A worker can say that a job is done, delayed, or needs an answer. Mitra reads the note back and the browser saves it only after a yes.
- Mitra asks the resident if a resolved issue is really fixed. Yes sets `confirmed_at`; no reopens it, and the worker hears the reason.
- Mitra translates reports and notes into the listener's language.
- `frontend/src/logic/useVoiceLoop.ts` now holds the shared listening loop. `useConversation.ts` (reporting) and `useIssueConversation.ts` (existing issues) use it, and `components/voice/ConversationPanel.tsx` shows both.
- The signed-out pages no longer show a Home button; the logo links to the first page.

## Run and test

```sh
docker compose up --build -d
docker compose exec backend python -m backend.app.seed   # resets the demo community
cd frontend && npm ci && npm run test:e2e                # needs Docker running and Google Chrome
```

Put `SARVAM_API_KEY` in `.env` for the full voice experience. To test the fallback, run `SARVAM_API_KEY= docker compose up -d backend`.

Backend tests run from `backend/` with Python 3.12 and `requirements.txt` installed: `python -m unittest discover -s tests`.

Demo accounts are `resident`, `neighbour`, `coordinator`, `responder` (plumber), and `electrician`, all `@case-story.local`. The password is in the main [README](../README.md).

Last results: 63 backend tests passed. All three browser journeys passed with and without the key, using simulated speech. Separate runs in Chrome used generated Hindi and Tamil speech with background noise: a worker updated two jobs, and a resident confirmed one, answered one, and reopened one. A person speaking into a real microphone in a crowded room is still to be checked.

## Known gaps

- The screens are in English; only the conversation uses the resident's language.
- Without the key, Mitra asks questions in Hindi and English only, and a correction is added to the report instead of replacing the old words.
- Spoken translations can lose detail. In one check, “for two days, in the mornings” became “since this morning” in English. The original words stay on screen.
- The voice request limit is counted inside one server process.
- The rules know common words. Unusual wording falls back to "Other" and normal priority.
- Suggestions disappear if the review page is reloaded. The server still sets the priority when the report is shared.
- A signed-in user with a community cannot open the page to add another one.
- Sign-in has no rate limit.

## Next: Step 5

- Check and improve translations, especially from Hindi written in English letters.
- Try real microphones, phones, crowd noise, long pauses, and people changing their mind.
- Shorten Mitra's longer replies. Reading the issue takes most of each turn.
- Check slow or lost internet in the middle of a conversation.
- Decide how mentors will open the app on their own phones. A microphone needs HTTPS outside `localhost`.

## Working rules

- Follow the layers: page → logic → crud on the frontend, router → logic → crud → models on the backend.
- Keep code simple, start each file with a one-line description, and add tests for each rule.
- Add a numbered SQL migration for schema changes. Migrations run at every start, so they must be safe to repeat.
- Do not log speech, issue text, or locations. Do not add GitHub Actions.
- Push with Aarsh's personal GitHub account over SSH.
