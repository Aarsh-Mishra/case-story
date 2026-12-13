# Progress and handoff

**Read this first when picking up the project.** Update it in the same commit as each feature.

Last updated: 13 December 2026, before the finale.

## Where we are

- **All planned features are built** and merged into `main`. No large feature is in progress.
- **The demo runs on Aarsh's laptop** with Docker. Aarsh tested it with a real voice, and tests 1 to 12 of the [test cases](test-cases.md) passed on 13 December 2026.
- **A hosted copy is the backup.** It runs the same app on Render. See [Deployment](deployment.md).
- **What is left is polish.** See [Finale day](#finale-day).

## What we are building

Apni Baat is a shared repair desk for apartment societies. A resident tells Mitra, the voice helper, what is wrong. The coordinator assigns a worker. The worker updates the job by speaking. Mitra then asks the resident if it is really fixed: yes confirms it, and no reopens it. Each person can use their own language.

## Goal

Place in the top 15 at the Scaler × Wispr "India Runs on Voice" finale on 13 December 2026. The day includes a 5-hour build.

See [How we are judged](#how-we-are-judged) for the scoring.

**What sets it apart:** the repair worker also updates by speaking, and a repair counts as confirmed only when the resident says it is fixed. Protect these two flows first.

## How we are judged

From the organiser's finale email. Use this to choose what to polish: a change that helps no row below can wait.

**Round 1: every team, scored by mentors, 100 points**

| Criterion | Points | What mentors look for | What we show |
| --- | --- | --- | --- |
| Build depth | 50 | The logic, data, and fallbacks built beyond the APIs | Our own rules for priority, duplicates, deadlines, and the best worker; checks on the AI; a fallback for each voice and AI service |
| Live reliability | 20 | Mentors use it themselves, off-script, and it holds up | Unclear answers, corrections, silence, and lost connections are handled; nothing is saved without a yes |
| Voice-first flow | 15 | How much of the core task runs on voice | The resident reports, answers, and confirms by voice; the worker hears and updates jobs by voice |
| User fit for voice | 15 | A clear user, a real pain point, and why voice wins | Workers with busy hands, and residents who would rather speak than type, each in their own language |

**Round 2: top 15 teams, scored by the jury, 100 points**

| Criterion | Points | What the jury looks for |
| --- | --- | --- |
| Problem and market opportunity | 25 | Who it is for, and how big the opportunity is |
| Competitive edge and adoption potential | 25 | Competition, why voice wins, and what is hard to copy |
| Technical depth and relevance | 25 | Whether the product solves the problem it describes |
| Risks and challenges | 25 | What could go wrong, and how we would handle it |

**Special awards, separate from the top 15:** Best UX, Moonshot (most ambitious), and Best Use of Voice (voice at its most useful).

**Rules and expectations**

- The finale continues the Round 2 project; there is no new problem statement.
- The 5-hour build is for polishing and for using the mentors' feedback.
- AI coding assistants, our own API keys, and other services are allowed.
- A local app or a hosted app is fine.
- The final deliverables are announced in the opening keynote. Write them here as soon as they are known.

**Order of the day:** opening keynote, 5-hour build, Round 1, Round 2, awards.

## Steps

| Step | Status | Branch |
| --- | --- | --- |
| 1. Reliable issue flow, live refresh, demo data | Done | `feat/reliable-issue-flow` |
| 2. Smart rules: priority, details, duplicates, best responder, overdue | Done | `feat/smart-triage` |
| 3. Mitra conversation: follow-up questions and spoken corrections | Done | `feat/mitra-conversation` |
| 4. Worker voice updates and resident voice confirmation | Done | `feat/worker-voice` |
| 5. Fallbacks and off-script testing | Done | `feat/tough-testing` |
| 6. Demo script, pitch, and jury answers | Demo script done and rehearsed; Aarsh is practising the pitch | `feat/demo-ready` |

Each branch started from the one before it, and all of them are merged into `main`. Start new work on a new branch, and merge only when Aarsh approves.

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

**Step 5**
- A lost or slow connection keeps the person's words and shows “Try again”. `useVoiceLoop.ts` keeps the recording, and `crud/api.ts` stops waiting after 20 seconds.
- Saying yes again after a lost connection does not create a second report.
- `sarvam.py` uses a second chat model when the first is busy, and stops calling a failed service for 20 seconds. The account allows 60 chat requests a minute.
- Short answers such as “नहीं” are sent with their language, because the speech service misheard them without it.
- “Not now”, “that is a lie”, and “when will it be fixed?” never count as a yes, even if the AI says so.
- `translate_reply()` translates Mitra's own sentences apart from the person's words. `translate()` rejects added sentences, added numbers, and the wrong script, and then keeps the original words.
- Mitra reads the short title instead of the full report. Saying “repeat” reads the full report.

**Step 6**
- [Demo script](demo-script.md): one story, resident in English and worker in Hindi. It ran four times in a row in Chrome with generated speech.
- `translate()` keeps text that is already English, and rejects Hinglish when English was asked for.
- `repeatIfLost()` in `crud/api.ts` repeats a lost request once. Only requests that save nothing use it.
- Reporting and existing issues now share the remembered language, so the greeting is in the right language.
- Pitch notes are kept outside the public repository.
- The landing page now scrolls and explains the whole app (`LandingStory.tsx` and `LandingSections.tsx` in `frontend/src/pages/public/`). If a rule, language, or target time changes, update its text there too.
- Landing page sections now stack and appear while scrolling (`useScrollStory.ts` and `styles.css`), with no new library. A section needs `data-layer` to stack and an item needs `data-reveal` to appear.
- “No, this is a different problem” now counts as a no. Before, Mitra asked about the same issue again (`says_different()` in `understanding.py`).

**Finale day, after mentor feedback**
- `backend/app/logic/prompts.py` holds every system prompt: who Mitra is, the rules she always follows, and one task for reporting, job updates, and translation.
- `backend/app/logic/mitra_tools.py` gives the AI two read-only checks while a resident reports: `check_priority` (our safety rules) and `find_similar_issue` (our records, without private details). `sarvam.py` runs them in `run_checks()`.
- The AI chooses when to call a check. It has no function that saves, sends, assigns, or closes. Our code repeats both checks afterwards and still chooses the next question.
- If the checks fail or take over 2 seconds, Mitra answers without them. Without AI, the word rules work as before.
- The log shows `mitra_check_completed` with the check's name, never the person's words.
- Mitra greets once at the start of every conversation.
- A worker's or resident's note now stays in the language they spoke. English answers used to come back in Hinglish.
- The home page shows a few numbers for each role. `frontend/src/logic/issueNumbers.ts` counts them and `pages/issues/IssueNumbers.tsx` shows them. They come from the issues already loaded, so each person counts only what they may see.
- The [README](../README.md) now starts with a two-minute setup, then shows the voice journey, what we built around the AI, and the fallbacks, with links to the code. It says "complaints", not "repairs", because the app also covers cleaning, garbage, and lights. Keep its test counts and file links current.

## Run and test

```sh
docker compose up --build -d
docker compose exec backend python -m backend.app.seed   # resets the demo community
cd frontend && npm ci && npm run test:e2e                # needs Docker running and Google Chrome
```

Put `SARVAM_API_KEY` in `.env` for the full voice experience. To test the fallback, run `SARVAM_API_KEY= docker compose up -d backend`.

Backend tests run from `backend/` with Python 3.12 and `requirements.txt` installed: `python -m unittest discover -s tests`.

Demo accounts are `resident`, `neighbour`, `coordinator`, `responder` (plumber), and `electrician`, all `@case-story.local`. The password is in the main [README](../README.md).

Last results: 79 backend tests passed. All five browser tests passed with and without the key, using simulated speech and one lost connection. In a set of off-script sentences, 24 of 25 report answers and 23 of 24 job answers were understood; the other two were not saved as a yes. Chrome runs used generated Hindi and Tamil speech. They recovered from silence, a failed upload, and a wrong key. With other voices in the background, full sentences were understood, but short answers were often misheard. Nothing was saved without a yes. The automated checks use generated speech or typed sentences, so they can be repeated. Aarsh also tested the app with a real voice, and tests 1 to 12 of the [test cases](test-cases.md) passed.

## Known gaps

- The screens are in English; only the conversation uses the resident's language.
- Without the key, Mitra asks questions in Hindi and English only, and a correction is added to the report instead of replacing the old words.
- With people talking close by, a short “yes” can be missed or heard as “no”. Use a headset microphone or the buttons.
- Languages other than Hindi and English use live translation, which can be wrong. One Tamil phrase came out garbled in testing. Ask a native speaker to check any language used in the demo.
- The voice request limit is counted inside one server process.
- The rules know common words. Unusual wording falls back to "Other" and normal priority.
- Suggestions disappear if the review page is reloaded. The server still sets the priority when the report is shared.
- A signed-in user with a community cannot open the page to add another one.
- The home page numbers count up to 100 issues, the most that one request returns.
- Sign-in has no rate limit.

## Finale day

There are 5 hours. Only polish, and keep `main` working at all times.

**Order of work**

1. Go through Part A of the [test cases](test-cases.md), then run the [demo script](demo-script.md) once on the venue's Wi-Fi, before changing anything.
2. Fix what mentors find, starting with anything that stops a voice step.
3. Then take small items from the list below, one at a time.
4. Stop changing code one hour before judging. Reset the demo data and rehearse.

**Small items, most useful first**

| Item | Where | Done when |
| --- | --- | --- |
| Add words that mentors used and the rules missed | `backend/app/logic/triage_words.py` | A test contains the missed sentence |
| Show the microphone, Yes, and No buttons in Hindi when Hindi is chosen | `frontend/src/components/voice/ConversationPanel.tsx` and the pages that pass `yesOrNo` | The browser tests pass, with their button names updated |
| Limit repeated sign-in attempts | `backend/app/logic/auth.py`, using the idea in `infrastructure/rate_limit.py` | A test covers it, and the demo accounts can still switch quickly |

**Do not start today:** photos, notifications, phone calls, payments, maps, new user roles, a new AI service, or a redesign. They are future ideas for the pitch.

**If a change goes wrong:** go back to the working version with `git switch main`, then run `docker compose up -d --build`. Building needs good internet, so try changes early.

**After the finale:** replace the Sarvam key in `.env` and on Render.

## Working rules

- Follow the layers: page → logic → crud on the frontend, router → logic → crud → models on the backend.
- Keep code simple, start each file with a one-line description, and add tests for each rule.
- Add a numbered SQL migration for schema changes. Migrations run at every start, so they must be safe to repeat.
- Do not log speech, issue text, or locations. Do not add GitHub Actions.
- Push with Aarsh's personal GitHub account over SSH. The `gh` command is signed in to a work account, so do not use it here.
- The Sarvam key lives only in `.env` and in Render's settings. Never print, log, or commit it.
- Pitch and jury notes are PDFs in `docs/private/` on Aarsh's laptop. Git ignores that folder, so never add it.
