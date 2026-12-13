# Canva references and implemented screens

**Status:** Canva materials are drafts. This file maps broad visual context to the current prototype; it is not a design approval or a requirement to change the app.

## Reference material

- [Shared Issue Desk](https://www.canva.com/d/3ymkab5o9aNXtuG) — eight-slide draft, design `DAHcLxdsm08`.
- [Female Mitra](https://www.canva.com/d/XFAjErQHR6wplNI) — character reference, design `DAHcLIiR_yo`; cropped art is used as [`mitra.webp`](../frontend/public/mitra.webp).
- [Case Story UI System](https://www.canva.com/d/eZbJBqI_UFKUMXz) — older resident-only draft.
- [Canva design references](canva-designs.md) contains the broader source descriptions and observed content mismatches.

## Useful visual context

The references use warm cream surfaces, dark brown text, coral actions, and sage status accents. The app uses the same broad direction with its own accessible Tailwind tokens and responsive layouts. Current tokens are `case.ink` `#2f241e`, `case.muted` `#6e625a`, `case.paper` `#fffdfa`, `case.canvas` `#f7f3ed`, `case.line` `#e7ddd2`, `case.coral` `#b4442e`, `case.coral-hover` `#983a28`, and `case.sage` `#64865a`. Inter and Noto Sans Devanagari load from Google Fonts, with local system fallbacks configured in the frontend.

The app uses the Mitra character art only; Canva device mockups and full slide backgrounds are not app assets. The Canva deck's issue story and timeline contain inconsistent details, so do not copy its sample text as current product behavior. The designs were drawn before Mitra could ask questions and fill in the details.

## Mapping to the prototype

| Canva concept | Current screen | Implemented behavior |
| --- | --- | --- |
| Entry and account | Landing, sign-up/sign-in, community setup | Create account, create a community, or join with an invitation. |
| Resident home | Workspace | Private list of issues the resident reported or joined, and a primary report action. |
| Voice report | Resident report flow | A spoken conversation with Mitra in 11 languages, with yes and no buttons and a text box. |
| Review and share | Report review | Optional page to edit the details before sharing. |
| Issue follow-up | Issue detail | Current status, timeline, and voice answers, including confirming the repair; no public resident feed. |
| Team work | Coordinator and responder workspace/detail | Search/filter, priority, assignment, and status updates, which workers can also give by voice. |
| Account context | Profile page | Email, community, active role and role description. |

Use [Frontend pages](frontend-pages.md) and [Product brief](product-brief.md) for actual behavior and product scope. The Canva work remains unchanged by this documentation pass.
