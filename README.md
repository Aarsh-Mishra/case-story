# Case Story

> **Current repository focus:** Round 2 planning for Case Story, a shared issue desk for apartment societies, housing groups, and village communities. Residents report community issues by voice; coordinators and responders manage the same issue record and keep residents updated. The legal-intake concept below is Round 1 history, not the current product direction. No government integration is needed, and no app implementation has started.

Start with the [planning pack](docs/README.md) for the finalized product scope, decisions, proposed stack and folder layout, versioned API, resident/team screen flows, Canva references, and voice research. The plan keeps the code simple to follow, with clear responsibilities per module and structured, privacy-conscious logs. App implementation requires Aarsh's explicit approval.

---

## Round 1 history

Case Story is a voice-first tool for first consultations at legal aid clinics and grievance helplines in India. It helps a caseworker turn a spoken account into a timeline and a draft case note, with a chance for the person seeking help to hear and correct the record before the conversation ends.

**Project status as of 9 November 2026.** Case Story was submitted for Activity 1. The participant's dashboard shows that the quality check passed and the evaluation is pending. Activity 2, the prototype prompt, opens on 13 November. Round 2 has a shared brief that Scaler will release on 27 November.

## Product scope

- **One problem.** A caseworker has to listen, clarify details, and write a reliable record from a first conversation. When an important detail is unclear at the end of the meeting, the caseworker may need to call the person back or ask them to repeat their account.
- **Who, where, and when.** The people seeking help and the advocates, paralegals, or caseworkers who meet them at clinics or speak with them on grievance helplines face this task with each new case. Housing, consumer, and workplace disputes are examples of the same intake workflow.
- **Why voice.** The person tells their story and answers questions in the language they already speak. They hear the key facts read back in that language and can correct them aloud. The caseworker can stay in the conversation and choose which follow-up to ask.
- **What the caseworker receives.** A draft first consultation note with the person's account, a timeline, open questions, documents to collect, and agreed next steps. The caseworker reviews the note before it goes into the case file. The note distinguishes what the person reported from evidence the caseworker has reviewed.

The product is meant to support several types of consultations. The rental deposit example makes the workflow concrete without defining the whole product. The distinctive interaction is the spoken review and correction before the person leaves. Live transcription, question suggestions, and timelines are already offered in related products. [Onyx legal intake](https://www.onyxlegal.ai/) · [Finch litigation tools](https://finchandbench.com/solutions/litigation)

## Activity 1 submission text

**Case Story — a voice-first tool for first consultations**

At legal aid clinics and grievance helplines in India, people explain what happened in their own words. The caseworker has to listen, ask follow-up questions, and turn the conversation into a written record. That happens with every new case. If a key detail is still unclear when the conversation ends, the caseworker may have to call the person back or ask them to tell the story again.

With permission, Case Story listens to the conversation and builds a timeline. A tenant says in Hindi, “Maine flat khali kar diya, par deposit wapas nahi mila.” (I moved out, but I haven’t received my deposit back.) The app suggests a question for the caseworker to ask: “Aapne chaabi kab lautayi?” (When did you return the keys?) Before the conversation ends, the app reads back the key facts in Hindi. The tenant corrects the draft aloud: “Main teen tareekh ko shift hua tha. Chaabi paanch tareekh ko di thi.” (I moved out on the 3rd. I handed over the keys on the 5th.) Case Story records these as two separate events. The caseworker then reviews the draft, which includes the timeline, open questions, and agreed next steps.

Voice is how the person tells their story, answers follow-up questions, and checks the draft. They can do all three in the language they’re comfortable speaking, while the caseworker stays focused on the conversation. The same workflow can help with housing, consumer, and workplace disputes.

## Hackathon and timeline

**India Runs on Voice / Build for Bharat** is a Scaler × Wispr Flow hackathon about voice-first tools for India. The participant is registered solo. **Civic Services** is the proposed track for Case Story because the product helps people explain a complaint or dispute when they seek help. Round 1 consists of the Idea, Prompt, and Impact submissions. The working build is a Round 2 deliverable. [Official event page and schedule](https://hackos.scaler.com/wispr/) · [Participant dashboard](https://hackos.scaler.com/wispr/dashboard.html)

| Published date in 2026 | Milestone | Case Story deliverable or action |
| --- | --- | --- |
| **5 November** | Round 1 opens. Activity 1 is Idea. | Submitted. The quality check passed and evaluation is pending. |
| **13 November** | Activity 2 opens. | Submit a prompt an AI app builder could follow to create the prototype. |
| **20 November** | Activity 3 opens. | Describe who benefits, what could improve, and how to measure it. |
| **Week of 23 November** | Optional Wispr Flow masterclass. | Check the dashboard for the session time and RSVP. |
| **26 November** | Published Round 1 close. | Complete all three activities and verify their status in the dashboard. |
| **27–29 November** | Round 2 build. The shared brief is released on the 27th and the build is due on the 29th. | Read the brief before deciding which parts of this concept apply. |
| **2 December** | Round 2 shortlist announcement. | Check results. |
| **13 December** | On-campus finale for shortlisted teams. | Follow the organizer's instructions if shortlisted. |

The participant's Activity 1 screenshot showed **Due 13 Dec**, while the public schedule and dashboard listed **26 November** as the Round 1 close when checked on 7 November. Use 26 November as the planning deadline and confirm the applicable cutoff in the signed-in dashboard or with the organizer. [Official schedule](https://hackos.scaler.com/wispr/) · [Participant dashboard](https://hackos.scaler.com/wispr/dashboard.html)

The Activity 1 screen asks for one specific problem, who encounters it and how often, a step-by-step spoken interaction, and why voice is essential. The participant reported that the submission gets an automated quality check worth up to **25 points**. Voice is the main criterion, followed by problem specificity. The screen allows editing and resubmitting after feedback. Check the signed-in forms for the exact Activity 2 and 3 instructions as they unlock. The dashboard links Wispr Flow use with prize eligibility and asks participants to use their registered email. [Participant dashboard](https://hackos.scaler.com/wispr/dashboard.html)

## Activity 2 prototype plan

Use one fictional Hindi or Hinglish rental deposit consultation to show the complete flow. This is the proposed scope for the build prompt.

1. Start the session with the speaker's permission. Show an evolving timeline while the person talks.
2. When the tenant says they moved out and the deposit was withheld, suggest one relevant question on the caseworker's screen, such as when they returned the keys. The caseworker chooses whether to ask it.
3. Read back key facts in the speaker's language. Capture the tenant's spoken correction that moving out on the 3rd and returning the keys on the 5th were separate events.
4. Show both events separately in the draft note. Keep unknown dates or amounts marked as unknown. Include any agreed next steps and leave the draft open for the caseworker's review.

An optional mock can be done in chat by sharing the fictional interview one segment at a time, reviewing the suggested questions, and checking the final note. That exercise tests the interaction design. A working prototype is needed to test microphone input, language recognition, and whether suggestions arrive in time to be useful.

## Activity 3 impact plan

Compare Case Story with ordinary notes and a manual read-back on a few fictional first consultations. Use a reference sheet for each case with the expected facts, ambiguities, and corrections. Measure how many important gaps are resolved before the conversation ends, how many factual errors or unsupported assumptions remain in the final note, how often suggestions repeat answered questions, and how long the note takes to prepare. In the rental example, check specifically that the two dates stay separate.

The expected benefits are more accurate notes, less rework for caseworkers, and an opportunity for people seeking help to correct the record in their language. Fewer callbacks and better handoffs are hypotheses for a later pilot. A fictional test can establish whether the prototype handles the scripted cases and measure how it performs under those conditions.

## Research context

- NALSA's handbook describes gathering the facts and documenting the first briefing in legal aid work. Aajeevika Bureau describes its teams piecing together limited records, and India Labourline provides a real example of multilingual intake and case handoff. These sources establish the workflow in India. [NALSA handbook](https://nalsa.gov.in/uploads//pdf/2020/06/04/04_06_2020_752453282.pdf) · [Aajeevika Bureau](https://aajeevika.org/what-we-do-program/) · [India Labourline](https://indialabourline.org/about-us/)
- Legal interviewing guidance describes paraphrasing what the client said so they can correct it. A study of AI-generated follow-up questions in interviews also identified divided attention as a concern, which is why the prototype would show one quiet suggestion at a time. [Legal interviewing guide](https://interviewingandcounseling.lawbooks.cali.org/chapter/chapter-five-preliminary-fact-gathering/) · [AI-assisted interviewing study](https://arxiv.org/abs/2606.30980)
