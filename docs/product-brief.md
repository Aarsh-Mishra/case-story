# Apni Baat — finalized product scope

**Scope status:** The product vision is broader than the completed Round 2 prototype. The prototype demonstrates one resident-to-team issue journey; optional hosting is a separate delivery step.

## Product in one sentence

Apni Baat is a shared issue desk for apartment societies, housing groups, and village communities: residents explain community problems by voice, and the responsible team tracks and updates those reports in the same app.

## The problem

In a community, residents may report repairs or shared-service problems through separate calls, messages, or conversations. The report can be hard to clarify, easy to lose, and difficult for the resident to follow. The responsible committee or maintenance team may not have one clear queue showing what was reported, who owns the next step, and what has changed.

This is the product's working problem statement and should be validated with community residents and managers when access is available. Apni Baat focuses on common shared-property and community-service issues, such as water supply, lighting, cleaning, lifts, and repairs.

## Who uses it

- **Resident:** reports an issue, reviews the record, and follows its progress.
- **Coordinator:** a society manager, committee member, village community organiser, or other person responsible for triage. They review the shared queue, assign a responsible person or team, and post updates.
- **Responder:** a maintenance worker or community team member who receives an assignment and posts progress or completion updates. A coordinator can also act as the responder in a small community.

One person can belong to more than one community. Their role is set for each community, not globally for the account.

## Core promise

The resident and the responsible community team work from the same issue record. A spoken report becomes a clear, correctable item with an owner and a visible update history. Residents do not have to repeat the story to different people just to find out whether anyone has taken it up.

## Main workflow

1. A person signs up or signs in, then creates a community or joins one using an invitation code.
2. A resident tells Mitra what needs attention in Hindi, English, or naturally mixed Hindi-English. The resident chooses Hindi or English as the browser recognition locale; the browser creates a transcript that the resident can correct before sharing.
3. The resident may add an issue type, building or area, landmark, or the date the problem began during review; these details are optional. The app separately records when the report was submitted.
4. The resident reviews and corrects the transcript and details, hears a browser read-back of the report, then confirms sharing with the community's responsible team.
5. The confirmed issue appears in that community's coordinator queue. A coordinator acknowledges it, assigns a responder or team, and updates its status.
6. The resident opens the same issue record to see its status and text updates. Reading issue timeline updates aloud is a future capability; the prototype's read-back is limited to the report review screen.
7. The responder or coordinator marks the issue resolved and adds a short note. The resident can see the resolution in the issue history.

The main voice-first task is how residents report and correct an issue. Coordinators and responders can use compact forms and status controls to manage the queue.

## Scope for the working prototype

- Simple sign-up and login with a 24-hour JWT, PostgreSQL, and role membership per community.
- One or more communities in the data model; a simple create-community or invitation-code join flow.
- Three community roles: resident, coordinator, and responder.
- A voice-only resident report with browser-generated transcript, clear/retry controls, read-back on review, correction, optional details, and explicit confirmation before sharing. It does not generate follow-up questions.
- A coordinator issue queue with filtering by status, assignment to a community responder, and status updates.
- A responder view of assigned issues with a short progress or completion update.
- A resident issue detail page with the current status and chronological update history.
- Hindi and English as the prototype recognition options. Residents may speak mixed Hindi-English, but the browser has no dedicated Hinglish locale. The report step is voice-only; unsupported browsers must explain the limitation.
- A responsive resident experience for mobile and a clean queue/detail experience for laptop and mobile.
- A fictional apartment community and one end-to-end demo issue, from spoken report through a manager update to resolution.

## Privacy and visibility

- A resident sees reports they made or joined. A matching issue shows only its type, place, status, and number of reports until they join. Community coordinators can see reports in their community. Responders can see issues assigned to them.
- Other residents do not see a community-wide complaint feed by default. A future public issue board would need separate visibility controls and privacy review.
- A report is shared with the community team only after the resident reviews and confirms it.
- Store the confirmed issue and its update history. Do not store microphone audio or unconfirmed recognition text.
- Keep authentication details, sensitive issue text, and precise personal details out of application logs.

## What this product is not

- It is not a government or municipal complaint portal, and it does not need a government account, API, or integration to work.
- It does not claim that an issue has been filed with a city or public authority.
- It is not a public social feed, building access-control tool, payment system, emergency-response service, legal case tracker, or analytics dashboard.
- The prototype does not need push notifications, live audio streaming, external AI-provider keys, photos, or maps to demonstrate the core workflow.

## Demo story

Use a fictional apartment community, such as “Shanti Apartments,” for the demo. The intended story is a resident report followed by coordinator assignment/update, responder progress, and resident-visible resolution. The prototype does not have generated questions: the resident speaks, reviews the browser transcript, optionally enters title, category, area, or problem-start date, and explicitly shares the report. Do not imply that Mitra understands, verifies, or automatically infers details.

This scenario demonstrates the shared report-to-resolution workflow; it does not limit the product to water issues or apartment societies.

## Product growth path

The same workflow can support different community types by changing membership, categories, teams, and terminology. Later versions can add notification preferences, configurable workflows, a community-wide board for non-sensitive issues, and integrations chosen by each community. Those are extensions; the product can operate independently without public-sector integrations.

## Visual direction

Keep the resident flow calm, friendly, and minimal, with the female Mitra character used in the app. Use a clear community workspace and restrained status timeline for coordinators and responders. Mobile is the primary resident experience; managers need a responsive, efficient queue on laptop. Canva files remain draft context, not exact or approved screen specifications. See [Canva design references](canva-designs.md) and [Frontend pages](frontend-pages.md) for implemented behavior.
