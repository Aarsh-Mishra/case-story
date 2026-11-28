# Case Story planning pack

This folder is the planning source of truth for the Round 2 prototype. Read the product brief and decisions first, then the architecture, API, and screen-flow documents.

## Documents

1. [Product brief](product-brief.md) — the problem, user, promise, prototype scope, and what the demo does.
2. [Agreed decisions](decisions.md) — decisions the user confirmed, recommendations that still need approval, and questions left open.
3. [Implementation plan](implementation-plan.md) — proposed TypeScript stack, folder structure, database models, security approach, and build phases.
4. [API design](api-design.md) — routes, request/response shapes, authentication requirements, and when each call happens.
5. [Frontend and page flows](frontend-pages.md) — minimal responsive pages, mobile and laptop behaviour, and the API calls made on each screen.
6. [Canva design references](canva-designs.md) — links to the existing female Mitra designs and the responsive page-set design in progress.
7. [Voice technology research](voice-research.md) — browser speech versus Pipecat, key requirements, privacy, and the recommendation for this prototype.

## Approval boundary

These are planning documents. **No application implementation should start until Aarsh explicitly approves the plan.** Updating these documents after feedback is allowed; code, database migrations, deployments, GitHub pushes, and external service connections are separate actions.

## Source design rule

Use the Case Story Canva designs listed in [Canva design references](canva-designs.md) as the visual source of truth. Do not base the frontend on the separately supplied Eigi Landing HTML artifact. The older local HTML mock is not the source of truth either.

## Hackathon requirements supplied by the participant

- Public GitHub project, with a `docker-compose.yml` that starts the app with one command.
- The app must start and show its main screen without any supplied AI-provider secret. Optional features that require a provider key should show a clear “key not set” state.
- About 300 lines or more of original code, written during the hackathon.
- A public or unlisted YouTube demo of three minutes or less.
- A PDF pitch deck with readable text covering problem/solution, users and potential reach, service dependencies and fallback, and the launch plan.
- A live link is optional; the participant hosts it.
- One final submission by 30 November, 11:59 pm (per the participant-provided Round 2 page).

The Round 2 requirements are transcribed from the participant's supplied page. Recheck the signed-in hackathon page before final submission in case the organiser changes them.
