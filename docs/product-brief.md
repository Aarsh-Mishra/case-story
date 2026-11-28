# Case Story — product brief

## Product in one sentence

Case Story helps a resident explain a local civic problem by voice, check the details Mitra understood, and save a clear complaint record.

## The problem

People often have to type, tap through forms, or explain the same local problem more than once when they report an issue. That can be difficult when someone is on a phone, has limited time, prefers speaking, or is more comfortable in Hindi or Hinglish than writing a formal description.

## Who it is for

Residents in India who want to report a problem in their neighbourhood, especially people who find long forms or typing on a phone inconvenient. The example used in the prototype is a resident reporting that garbage has not been collected for three days near Shanti Nagar, lane 4.

## Product flow

1. A resident creates an account or signs in.
2. Mitra asks what is happening. The resident speaks in Hindi or English; the interface keeps a simple typed fallback.
3. Mitra asks for the area or a nearby landmark if it was not provided.
4. Case Story shows the issue, category, and location in plain language. The resident can edit any field and hear the summary read back.
5. After the resident confirms, Case Story stores the complaint under their account and shows a receipt.

The interaction is voice-first because speaking is the main way to describe the problem and answer the follow-up. Reviewing and correcting the transcript is a safety and trust step, not a substitute for the spoken flow.

## What the Round 2 prototype does

- Provides simple sign-up and login screens.
- Issues a signed JWT that expires after 24 hours; the proposed delivery/storage method is in [Agreed decisions](decisions.md).
- Uses PostgreSQL for account and confirmed complaint records.
- Captures a spoken issue and location when the browser supports the selected speech features.
- Lets the resident review and correct the complaint before saving.
- Shows the new record and reference after saving.
- Demonstrates one end-to-end flow with fictional details.

## What it does not do in this round

- It does not send complaints to a government or municipal service.
- It does not claim that a demo receipt is an official complaint or promise government status updates.
- It does not use MCP as a way around government access or credentials.
- It does not include a police-investigation workflow, legal case intake, caseworker dashboard, image upload, public feed, or large admin console.
- It does not keep microphone audio in the Case Story database.

## Future product direction

After a city or municipal partner approves an integration, a server-side adapter could submit confirmed complaint data and retrieve official status. That requires an approved interface, credentials, category mapping, privacy review, and a service workflow. An MCP server could later expose approved complaint tools to AI assistants, but the resident app itself should call its backend and the backend should call the authorised city API.

## Visual direction

The interface should feel calm, minimal, mobile-first, and friendly without becoming childish. Mitra is a female, friend-like guide who listens. Use the existing Canva female Mitra design as the visual reference and create responsive mockups for laptop and mobile. Keep each page focused on one action and avoid a dashboard-heavy layout. See [Canva design references](canva-designs.md) and [Frontend pages](frontend-pages.md).
