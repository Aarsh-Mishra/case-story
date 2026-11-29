# Canva-to-prototype design map

**Status:** Draft for review; do not treat as a visual approval.
**Primary source:** [Shared Issue Desk](https://www.canva.com/d/3ymkab5o9aNXtuG), design `DAHcLxdsm08`, eight 1920 × 1080 slides.
**Working copy:** [Shared Issue Desk — recovery copy](https://www.canva.com/d/TuoABr8nN9LJiVO), design `DAHcNhO7Www`. The source remains unchanged.
**Character reference:** [Female Mitra](https://www.canva.com/d/XFAjErQHR6wplNI), design `DAHcLIiR_yo`.
**Supplemental source:** [Case Story UI System](https://www.canva.com/d/eZbJBqI_UFKUMXz), older resident-only set.

## Source review findings

All eight slide previews were visually inspected. The common composition is warm cream/beige, dark espresso text, coral-orange section labels and primary actions, soft sage status/choice treatments, and lifestyle imagery with device mockups. Resident pages use a phone; the coordinator queue pairs a laptop and phone; responder work uses a laptop. Copy and action summaries generally sit on the left, with the device scene on the right. The previews show black bands above and below the designed canvas; these may be part of the Canva page, so confirm before reproducing them.

### Extracted style tokens

| Token | Canva value | Use |
| --- | --- | --- |
| Primary text | `#321509` (related variants: `#2F1509`, `#32160A`) | Warm near-black headings and body copy |
| Action coral | `#F87B58` (related variants: `#FF7F5C`, `#F87052`) | Primary actions, active labels, microphone emphasis |
| Warm surface | `#F8F0E8` / `#F6F1EC` | Main canvas and soft cards |
| Sage status | `#7B9F70`, `#336436` | Progress/resolved status accents |
| Font roles | Canva refs `YAFdJvAvvwQ,0` and `YAFdJsjyMsM,0` | The connector exposes font references but not display names; prototype uses a platform UI sans stack with Devanagari fallbacks |

Use a compact token set and accessible contrast rather than copying every near-duplicate color. Keep the resident screen mobile-first and the coordinator workspace dense enough for laptop, while retaining the same cream/coral/espresso visual language. Build the controls as real web UI; the Canva device mockups and scene are references, not raster screenshots to stretch across the app.

The implementation uses Tailwind's `font-sans` stack (`Segoe UI`, `Roboto`, `Noto Sans Devanagari`, `Nirmala UI`, then the platform sans-serif) so Hindi and English have local fallbacks without a remote font request. This is a practical UI choice until the Canva font names can be confirmed.

The connector returns temporary thumbnail URLs, not stable page exports. Do not save those URLs as project assets. A full-resolution PNG export of the separate female Mitra reference was reviewed; its character art is cropped and optimized as [`frontend/public/mitra.webp`](../frontend/public/mitra.webp). The exported page copy and background are not reused in the interface. The eight-slide Shared Issue Desk deck remains a draft and has no exported slide assets in the repository.

The saved working copy still contains the original story mismatches. The earlier edit transaction expired without saving. A fresh review transaction changed only the slide 2 sentence “Speak naturally. Mitra understands.” to “Speak, then review the transcript.” The saved and updated previews were compared; the new wording fits. That one-slide trial was then canceled so the working copy stays unchanged while the full story is reviewed. A fresh saved preview link for slide 3 returned “Signature invalid,” so later slides still need reliable visual review. The prototype only captures browser speech into a transcript for the resident to review; it does not infer details or ask generated follow-up questions. Keep the original Canva source unchanged and reconcile only the working copy after reviewing the proposed story below.

## Screen mapping

The public landing page is a small entry point ahead of slide 1. It reuses the Canva palette and existing Mitra artwork, then sends the visitor to sign-up or sign-in. It is not a new Canva screen or a reason to expand the deck.

| Slide | Canva intent | Product screen | Role / feature | Implementation notes |
| --- | --- | --- | --- | --- |
| 1 | Join community; sign in or create account | Auth and community entry | Any user / `auth`, `communities` | Keep account entry short; joining must show the community and granted role before acceptance. |
| 2 | Resident home with private issue list | Workspace home | Resident / `issues` | Show only the current resident's issues and one prominent report action. |
| 3 | Tell Mitra what needs attention | Voice-led report | Resident / `voice-intake` | Offer Hindi and English recognition settings; residents may speak naturally with both. Include listening/stopped states and a transcript preview. State that the resident should review the transcript; do not imply speech understanding or generated follow-up questions. The browser handles its own microphone permission. |
| 4 | Review issue and share with community team | Review and confirm | Resident / `voice-intake`, `issues` | Use “Water leak in parking area,” let the resident correct the optional problem-start date and location, then require explicit sharing. |
| 5 | Follow the issue through team updates | Issue detail and timeline | Resident / `issues` | Reuse the same issue, location, optional problem-start date, submitted time, status history, and chronological timestamps as the team views. |
| 6 | Coordinator issue queue | Team queue | Coordinator / `issues` | Search issue text and area; filter by status; keep the list concise with no dashboard metrics or resident-wide feed. |
| 7 | Assign, set status, and update residents | Issue management detail | Coordinator / `issues` | Assign Maintenance and post a reporter-visible progress update. |
| 8 | Responder assigned work and resolution | Assigned issue detail | Responder / `issues` | Show only assigned work; add a progress update and resolution note to the same timeline. |

## Coherent story to use after copy review

1. Resident speaks: “Hamare parking area mein paani leak ho raha hai.” Browser speech recognition produces a transcript; Mitra does not interpret it or ask generated questions.
2. On review, the resident confirms “Water leak in parking area,” the parking-area landmark, and a problem-start date two days earlier, then explicitly shares it. If the resident is unsure, the date stays blank rather than being guessed. The app records the report submission time separately.
3. The resident, coordinator, and responder all see the same issue and location. Example timeline labels are chronological: Submitted, Today 9:15 AM; In progress, Today 10:40 AM; Resolved, Today 11:30 AM.
4. Coordinator assigns the issue to the Maintenance responder and posts: “Our maintenance team is on-site and inspecting.”
5. Responder posts progress (“Pump replaced. Monitoring for 30 minutes.”), then resolves it with “Leak stopped. Area dry and clear.” The resident sees both updates and the same resolved status.

The Canva slides are a static storyboard, so their illustrative times must use one consistent sequence. In the app, generate timestamps from the issue events and display those same records to each authorized role. Normal startup stays free of demo records.

## Design decisions to extract during visual review

- Color tokens, page background, card surfaces, borders, and status colors.
- Type scale, heading/body styles, button shape, and input treatment.
- Mitra illustration file/asset and its responsive crop/placement.
- Resident mobile layout versus team laptop/mobile queue layout.
- Which Canva slides serve as exact references and which only establish shared visual language.
- Whether the black top/bottom bands are part of the intended slides or a preview artifact.
- Whether the eight-slide draft should be corrected and approved as the screen-by-screen reference; the connector exposes only expiring previews for that deck.

## Missing prototype screens

The eight-slide set does not fully define account sign-in/create, community creation/invitation acceptance, resident issue reply, empty/error states, or all team queue filters. Extend these from the approved product/page specification and extracted design tokens. Do not add a public report feed, analytics cards, municipal branding, or government integrations.

## Approval gate

The source deck and saved working copy remain unchanged; there is no active edit transaction. Only the slide 2 trial wording was visually checked, then canceled. The current saved slide 3 thumbnail link is invalid. Restage the full story corrections in the working copy, verify each preview, and show the user that review draft before saving. Obtain Aarsh's explicit approval before saving it.
