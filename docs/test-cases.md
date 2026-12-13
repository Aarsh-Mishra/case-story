# Test cases

A checklist for testing Apni Baat with your own voice. **Part A takes about 20 minutes and matters most.** Do Part B if you have time.

Mitra's exact words can change a little. Check the meaning, not every word.

## Before you start

1. Start the app: `docker compose up -d`
2. Reset the demo data: `docker compose exec backend python -m backend.app.seed`
3. Put on your headset and open `http://localhost:5173` in three places that do not share a sign-in. The password is `case-story-demo`.

| Person | Open in | Sign in as |
| --- | --- | --- |
| Resident | Chrome | `resident@case-story.local` |
| Worker | Chrome, incognito window | `responder@case-story.local` |
| Coordinator | Safari, or another Chrome profile | `coordinator@case-story.local` |

4. Allow the microphone when the browser asks.
5. Do the tests in order, because later tests use earlier ones.

**How to talk:** wait until you see “Listening…”, speak normally, then stop. Mitra answers by herself.

## Part A: must work

### Resident: report problems

Tap **Tell Mitra** before each test. Choose **English** in the language menu, except in test 3.

| # | Say this | What should happen | OK? |
| --- | --- | --- | --- |
| 1 | “Garbage has not been collected near the A Block gate since Monday.” Then: “No, it is the B Block gate.” Then: “Yes, send it.” | Mitra reads it back, changes A Block to B Block, and sends it only after your yes. | ☐ |
| 2 | “The lights are not working.” Then: “In the C Block stairs.” Then: “Yes, send it.” | Mitra notices the place is missing and asks where it is. | ☐ |
| 3 | Choose **Hindi**. “सी ब्लॉक की सीढ़ियों में पानी फैला है।” Then: “हां, भेज दो।” | Mitra speaks Hindi and sends it. | ☐ |
| 4 | “Someone is stuck in the C Block lift!” Then: “Yes, send it.” | Mitra says it sounds like an emergency and tells you to call 112 or security. | ☐ |

### Coordinator: assign work

| # | Do this | What should happen | OK? |
| --- | --- | --- | --- |
| 5 | Look at the issue list. | The lift emergency is at the top. The new reports appear without refreshing the page. | ☐ |
| 6 | Open the **C Block stairs lights** issue and tap **Assign best match**. | It goes to the electrician, not the plumber. | ☐ |

### Worker: update by voice

Tap **Talk to Mitra** and choose **Hindi**.

| # | Say this | What should happen | OK? |
| --- | --- | --- | --- |
| 7 | Listen to the first job. | Mitra reads the B Block water pressure job first and says it is late. | ☐ |
| 8 | “वाल्व बदल दिया, काम हो गया।” Then: “हां, भेज दो।” | Mitra reads it back, sends it after your yes, and moves to the next job. | ☐ |
| 9 | For the next job: “पार्ट नहीं मिला, कल आऊंगा।” Then: “नहीं, मत भेजो।” | Mitra does **not** send it and asks what to write. Tap **Back to issues**. | ☐ |

### Resident: is it really fixed?

Choose **English**. Tap **Answer by voice** in the yellow box.

| # | Say this | What should happen | OK? |
| --- | --- | --- | --- |
| 10 | When asked about the water pressure: “No, the water pressure is still low.” | Mitra translates the worker's Hindi note into English. After your no, the issue opens again. Tap **Back to issues**. | ☐ |
| 11 | **Worker:** open the B Block issue and tap **Update by voice**. “पूरा पाइप बदल दिया, अब काम हो गया।” Then: “हां, भेज दो।” | Mitra first tells the worker in Hindi why the resident said no. | ☐ |
| 12 | **Resident:** open the same issue and tap **Answer by voice**. “Yes, it is fixed now.” | The issue shows **Confirmed by resident**. The coordinator sees it too. | ☐ |

## Part B: try to break it

Use the **resident** window in English, and tap **Tell Mitra** each time.

| # | Do or say this | What should happen | OK? |
| --- | --- | --- | --- |
| 13 | “The A Block lift is making a loud noise.” Then: “No, this is a different problem.” | Mitra says a similar report exists. After your no, she offers to send a new one and does not ask again. Say “Cancel”. | ☐ |
| 14 | Say the same lift problem again. Then: “Yes, it is the same.” | Your report joins the existing one. No duplicate is made. | ☐ |
| 15 | “The D Block gate is broken.” Then: “Maybe later, not now.” | Nothing is sent. Mitra asks again. | ☐ |
| 16 | Then say: “Cancel.” | Mitra says she has not sent the report. | ☐ |
| 17 | “Umm, hello, hello.” | Mitra says she did not understand and asks again. | ☐ |
| 18 | Say nothing after the microphone opens. | Nothing is sent, and you can tap the microphone and try again. | ☐ |
| 19 | Type a problem in the box instead of speaking. | It works the same way. | ☐ |
| 20 | Play a video with people talking nearby, then repeat test 1. | Full sentences work. If a short “yes” is missed, tap the **Yes, send it** button. | ☐ |
| 21 | Turn off the Wi-Fi, then type a problem. | You can still report by typing, in simpler words and perhaps more slowly. Turn the Wi-Fi back on. | ☐ |

## When something goes wrong

Write down these four things and give them to your coding tool:

1. The test number
2. What you said
3. What the screen shows after “You”, which is what Mitra heard
4. What Mitra answered

**If “You” shows the wrong words,** it is a hearing problem. Move the microphone closer, or check the language menu.
**If “You” is right but the answer is wrong,** it is a bug. Fix that first.

## Ready for the judges?

- **Ready:** tests 1 to 12 all work.
- **Fix first:** any test sends or confirms something without a clear yes.
- **Use the buttons:** only short answers fail in a noisy room.

Reset the demo data again before the real demo.
