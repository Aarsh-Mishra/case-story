# Apni Baat planning pack

This folder explains the product vision and the working prototype. Use the API and page guides for current behavior; capabilities labelled future are not in the prototype.

## Documents

Start with [Progress and handoff](progress.md) for the current finale build, what is finished, and what comes next. Use the [Demo script](demo-script.md) to show the full story, and the [Test cases](test-cases.md) to check the app by voice.

1. [Prototype recovery plan](prototype-recovery-plan.md) — history only: the state of the app at Round 2.
2. [Canva-to-prototype map](canva-design-map.md) — draft visual context and mapping to implemented screens.
3. [Product brief](product-brief.md) — community users, resident-to-team workflow, privacy, prototype scope, and demo.
4. [Final product decisions](decisions.md) — the settled product scope and implementation baseline.
5. [Implementation plan](implementation-plan.md) — folder structure, frontend/backend layers, database entities, authorization, and logging.
6. [Versioned API design](api-design.md) — `/api/v1` contracts, permissions, role-specific routes, and page-by-page calls.
7. [Frontend and page flows](frontend-pages.md) — resident, coordinator, and responder screens with responsive behavior and API calls.
8. [Canva design references](canva-designs.md) — existing female Mitra designs and community-team references.
9. [Voice technology research](voice-research.md) — history only: the research behind the Round 2 voice choice.
10. [Free demo deployment](deployment.md) — how the hosted copy is updated, its setup, and its free-tier limits.

## Approval boundary

These documents describe the current app and the broader product direction. Work on a new branch, and merge to `main` only when Aarsh approves.

## Source design rule

Canva files listed in [Canva design references](canva-designs.md) are drafts and provide broad palette and character context only. They are not approved screen specifications, and their inconsistent demo details do not describe current app behavior.

## Round 2 requirements (completed)

Round 2 closed on 30 November 2026. It asked for a public repository that starts with one Docker Compose command and needs no AI key, a demo video, and a PDF pitch deck. Keep the first part true for the finale.
