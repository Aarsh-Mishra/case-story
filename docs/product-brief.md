# Case Story — product brief

## Product in one sentence

Case Story helps residents explain neighbourhood civic issues by voice, answer a few clarifying questions, and save a clear complaint record they have checked.

## The problem

Residents who want to raise a neighbourhood issue often have to navigate forms, type a clear description, and provide the right details. This can be hard on a phone or when formal written English is not the language they are most comfortable using. Speaking lets them explain the issue naturally; a guided voice flow can ask for missing details and read the summary back before it is saved.

## Who it is for

Residents in India who want to prepare a clear complaint about a neighbourhood civic issue, especially people who find long forms or typing on a phone inconvenient. The workflow can fit issues such as waste collection, damaged roads, water supply, drainage, or streetlights. These are examples of the same intake task, not separate products.

## Product flow

1. A resident creates an account or signs in.
2. Mitra asks what is happening. The resident speaks in Hindi, Hinglish, or English; the interface keeps a simple typed fallback.
3. Mitra asks only for useful missing details, such as the type of issue, nearby area or landmark, and how long it has been happening.
4. Case Story shows the issue, category, and location in plain language. The resident can correct the details by speaking or typing, then hear the summary read back.
5. After the resident confirms, Case Story stores the complaint under their account and shows a receipt.

The interaction is voice-first because speaking is the main way to describe the issue, answer follow-up questions, and correct the summary. Reviewing the result is a trust step, not a substitute for the spoken flow.

## Demo example

The demo video should use one fictional complaint from start to finish so reviewers can see the flow clearly. The example is only a demonstration of the broader civic-complaint workflow; it does not limit Case Story to that one issue. Use a brief example such as a resident describing a broken streetlight or uncollected waste, then show Mitra asking for a landmark, reading the summary back, accepting a spoken correction, and saving the checked record.

## What the Round 2 prototype does

- Provides simple sign-up and login screens.
- Issues a signed JWT that expires after 24 hours; the proposed delivery/storage method is in [Agreed decisions](decisions.md).
- Uses PostgreSQL for account and confirmed complaint records.
- Supports Hindi, Hinglish, and English as the intended prototype languages; the selected browser speech capability must be checked early, with typed correction available.
- Captures a spoken issue and relevant location details when the browser supports the selected speech features.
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
