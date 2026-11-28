# Case Story planning pack

This folder is the planning source of truth for Case Story's shared community issue desk. Read the finalized product scope and decisions first, then the versioned API, architecture, and screen-flow documents.

## Documents

1. [Prototype recovery plan](prototype-recovery-plan.md) — staged implementation and review checklist.
2. [Canva-to-prototype map](canva-design-map.md) — screen mapping, visual tokens, and the consistent demo story.
3. [Product brief](product-brief.md) — community users, resident-to-team workflow, privacy, prototype scope, and demo.
4. [Final product decisions](decisions.md) — the settled product scope and implementation baseline.
5. [Implementation plan](implementation-plan.md) — frontend/backend layers, database entities, authorization, logging, and delivery phases.
6. [Versioned API design](api-design.md) — `/api/v1` contracts, permissions, role-specific routes, and page-by-page calls.
7. [Frontend and page flows](frontend-pages.md) — resident, coordinator, and responder screens with responsive behavior and API calls.
8. [Canva design references](canva-designs.md) — existing female Mitra designs and community-team references.
9. [Voice technology research](voice-research.md) — browser speech, language support, consent, privacy, and recommendation.

## Approval boundary

These documents remain the product and technical source of truth. Aarsh approved the proposed local implementation baseline on 28 November 2026; local app code, migrations, and Docker Compose work may proceed. Deployment and live services remain separate from that approval.

## Source design rule

Use the shared community issue desk Canva draft listed in [Canva design references](canva-designs.md) for broad visual direction only. Correct its demo content before treating it as a screen-by-screen reference. Do not base the frontend on the separately supplied Eigi Landing HTML artifact or the older local HTML mock.

## Hackathon requirements supplied by the participant

- Public GitHub project, with a `docker-compose.yml` that starts the app with one command.
- The app must start and show its main screen without any supplied AI-provider secret. Optional features that require a provider key should show a clear “key not set” state.
- About 300 lines or more of original code, written during the hackathon.
- A public or unlisted YouTube demo of three minutes or less.
- A PDF pitch deck with readable text covering problem/solution, users and potential reach, service dependencies and fallback, and the launch plan.
- A live link is optional; the participant hosts it.
- One final submission by 30 November, 11:59 pm (per the participant-provided Round 2 page).

The Round 2 requirements are transcribed from the participant's supplied page. Recheck the signed-in hackathon page before final submission in case the organiser changes them.
