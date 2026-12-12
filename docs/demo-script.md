# Demo script

One problem, from report to confirmed repair, in about 2 minutes 15 seconds. The resident speaks English and the worker speaks Hindi.

## Before the demo

The demo runs on one laptop. Build it the night before with `docker compose up -d --build`, because a build needs good internet.

1. At the venue, open Docker Desktop, then start the app: `docker compose up -d`
2. Reset the demo data: `docker compose exec backend python -m backend.app.seed`
3. Open `http://localhost:5173` in three separate browser profiles or windows that do not share a sign-in. The password is `case-story-demo`.

| Window | Sign in as | Language in Mitra's menu |
| --- | --- | --- |
| Resident | `resident@case-story.local` | English |
| Worker | `responder@case-story.local` | Hindi |
| Coordinator | `coordinator@case-story.local` | Not needed |

4. In the resident window, tap **Tell Mitra**, choose English, and go back. The app remembers the language.
5. Say one test sentence in each window, so the browser has permission to use the microphone. Then reset the demo data again.

## The story

| Time | Window | Do and say |
| --- | --- | --- |
| 0:00 | Resident | Tap **Tell Mitra**. “Water is leaking from a pipe near the C Block parking since last night.” |
| 0:15 | Resident | Correct it: “No, sorry, it is D Block parking.” |
| 0:25 | Resident | “Yes, send it.” |
| 0:40 | Coordinator | Open the new issue and tap **Assign best match**. |
| 0:45 | Worker | Open the issue and tap **Update by voice**. “पाइप का joint ढीला था, टाइट कर दिया, काम हो गया.” Then “हां, भेज दो.” |
| 1:05 | Resident | Tap **Answer by voice**. “No, it is still leaking near the wall.” |
| 1:30 | Worker | Open the issue again and tap **Update by voice**. Mitra reads the resident's reason in Hindi. “पूरा पाइप बदल दिया, अब काम हो गया.” Then “हां, भेज दो.” |
| 1:55 | Resident | Open the issue and tap **Answer by voice**. “Yes, it is fixed now.” |
| 2:15 | Coordinator | Show **Confirmed by resident** and the full history. |

**Short version, about 1 minute 30 seconds:** stop after the worker hears the resident's reason.

Mitra moves to the next waiting issue after each one. Tap **Back to issues** to leave.

## If something goes wrong

- **Mitra mishears a yes:** tap the **Yes** button.
- **The room is too loud:** use a headset microphone, or type the same sentence.
- **“Try again” appears:** tap it. The recording is kept.
- **The Wi-Fi is slow:** switch the laptop to a phone hotspot. Mitra's voice needs internet; the rest of the app runs on the laptop.
- **The voice service is down:** the app uses the browser's speech, then typing. The story still works.

## Let people try it

Ask them to report anything in Hindi or English, change their mind halfway, or say something unclear. Reset the demo data afterwards.
