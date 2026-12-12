# Apni Baat planning pack

This folder explains the broad product vision and the narrower, implemented Round 2 prototype. Use the API and page guides for current behavior; capabilities labelled future are not in the prototype.

## Documents

Start with [Progress and handoff](progress.md) for the current finale build, what is finished, and what comes next.

1. [Prototype recovery plan](prototype-recovery-plan.md) — completed implementation, verification evidence, and remaining submission tasks.
2. [Canva-to-prototype map](canva-design-map.md) — draft visual context and mapping to implemented screens.
3. [Product brief](product-brief.md) — community users, resident-to-team workflow, privacy, prototype scope, and demo.
4. [Final product decisions](decisions.md) — the settled product scope and implementation baseline.
5. [Implementation plan](implementation-plan.md) — frontend/backend layers, database entities, authorization, logging, and delivery phases.
6. [Versioned API design](api-design.md) — `/api/v1` contracts, permissions, role-specific routes, and page-by-page calls.
7. [Frontend and page flows](frontend-pages.md) — resident, coordinator, and responder screens with responsive behavior and API calls.
8. [Canva design references](canva-designs.md) — existing female Mitra designs and community-team references.
9. [Voice technology research](voice-research.md) — browser speech, language support, consent, privacy, and recommendation.
10. [Free demo deployment](deployment.md) — Render and Neon setup, generated secrets, and free-tier limits.

## Approval boundary

These documents describe the current prototype and broader product direction. Local app implementation is complete; optional free deployment preparation is documented in [the deployment guide](deployment.md).

## Source design rule

Canva files listed in [Canva design references](canva-designs.md) are drafts and provide broad palette and character context only. They are not approved screen specifications, and their inconsistent demo details do not describe current app behavior.

## Hackathon requirements supplied by the participant

- Public GitHub project, with a `docker-compose.yml` that starts the app with one command.
- The app must start and show its main screen without any supplied AI-provider secret. Optional features that require a provider key should show a clear “key not set” state.
- About 300 lines or more of original code, written during the hackathon.
- A public or unlisted YouTube demo of three minutes or less.
- A PDF pitch deck with readable text covering problem/solution, users and potential reach, service dependencies and fallback, and the launch plan.
- A live link is optional; the participant hosts it.
- One final submission by 30 November, 11:59 pm (per the participant-provided Round 2 page).

The Round 2 requirements are transcribed from the participant's supplied page. Recheck the signed-in hackathon page before final submission in case the organiser changes them.
