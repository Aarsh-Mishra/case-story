# Canva design references

Apni Baat's Canva screens are the design source of truth. The supplied Eigi Landing HTML artifact is not a reference for this app. Do not use its layout or copy.

## Existing Canva screens

| Use | Canva view | Design ID | What is in it |
| --- | --- | --- | --- |
| Original Case Story mobile screen | [Open original Canva screen](https://www.canva.com/d/jarDo9OJnUYZix4) | `DAHcLNPjoww` | One portrait screen with “Hi, I’m Mitra. What happened in your area?” and a voice-first garbage collection example. This is one example only, not the product's limit. |
| Female Mitra variant | [Open female Mitra Canva screen](https://www.canva.com/d/XFAjErQHR6wplNI) | `DAHcLIiR_yo` | One portrait screen with the same short welcome and the preferred female character. This is the visual reference to extend. |

The connected Canva reader reports each source as a single 794 × 1123 page. Neither one by itself defines the login, sign-up, review, receipt, or desktop layout.

## Shared community issue desk screen set (draft)

A new eight-slide responsive design was generated from the finalized scope and the female Mitra reference: [Open Shared Issue Desk in Canva](https://www.canva.com/d/3ymkab5o9aNXtuG) (design ID `DAHcLxdsm08`; edit link: https://www.canva.com/d/6gf6l_b7pjHpe9c). It covers:

1. Resident sign-up/community invitation-code join.
2. Resident home with only their own issues and statuses.
3. Voice report with Hindi or English recognition settings; natural mixed Hindi-English speech may be used with the closer locale selected.
4. Read-back, spoken correction, and confirmation to share with the community team.
5. Resident issue timeline and team updates.
6. Coordinator queue on laptop and mobile.
7. Coordinator assignment and visible status update.
8. Responder's assigned issue and progress/resolution update.

This is a **draft**, not an approved implementation reference. Content review found inconsistencies in the demo record: the voice screen describes a parking-area leak while the review screen switches to low water pressure in Block B, and the issue timeline includes differing times/status snippets. The generated copy “Mitra understands” also promises too much about speech recognition. Correct these items before using the screens as a build reference. The demo example in the [product brief](product-brief.md) is a water leak in the parking area, corrected by voice and shared with Maintenance.

## Previous responsive screen set (resident-only flow)

The six-slide responsive set is available in Canva as a **draft**: [Open Case Story UI System](https://www.canva.com/d/eZbJBqI_UFKUMXz) (design ID `DAHcLfcgrP8`; edit link: https://www.canva.com/d/zC5x72X5_iYXMNf). It was made for the earlier resident-only complaint flow and is not a complete design for the finalized shared issue desk. It currently shows:

1. Sign in.
2. Sign up.
3. Minimal authenticated resident home with a main report action and a compact recent list.
4. Voice capture and area follow-up.
5. Review/read-back/correction and save consent.
6. Demo receipt.

The presentation uses the female Mitra reference. Treat it as a visual starting point, not an approved implementation spec. It has no community create/join flow, resident issue timeline, coordinator queue, assignment controls, responder view, or shared status history. The review page's “submit” wording should become “Share with my community team,” and its consent should make that sharing clear. The receipt includes a stale-looking 2024 date. The product should not be presented as a government portal.

Use Hindi and English as the selectable recognition options. Residents may speak in naturally mixed Hindi and English, but the browser has no dedicated Hinglish locale, so avoid promising reliable code-switching until it has been tested.

## Additional screens needed for the shared issue desk

Before frontend implementation, extend the Canva reference with a small consistent set of resident and team screens:

1. Create a community or join with an invitation code.
2. Resident home with their own issue list and status labels.
3. Resident voice report, read-back, correction, and explicit sharing confirmation.
4. Resident issue detail with the same team updates and resolution history.
5. Coordinator queue with status filters and a focused issue list, shown on laptop and mobile.
6. Coordinator issue detail with assignment, status change, and visible update composer.
7. Responder assigned-work list and issue update view; this may reuse the coordinator detail layout with fewer actions.

Keep the resident interface friendly and voice-led; keep the team interface visually consistent but efficient. Do not add analytics cards or a public complaint feed. The eight-slide draft exists, but its content needs cleanup and the revised design still needs approval as the screen-by-screen reference.

## Getting images into the project

The Canva connector exposes expiring preview-thumbnail URLs, not stable exports. A high-resolution PNG of the separate female Mitra reference was exported and reviewed; the cropped, optimized character art used by the app is [`frontend/public/mitra.webp`](../frontend/public/mitra.webp). No full Canva page is used as a screen background. The eight-slide Shared Issue Desk deck remains a draft with inconsistent demo copy, so its page exports are not included as app assets. Do not copy a temporary signed preview URL into a long-lived document.

## Approval checkpoint

The new shared-workspace Canva deck is still a draft and has content inconsistencies listed above. Local implementation is approved using the finalized product and page specifications; treat Canva as broad visual guidance until the issue story, correction, and timeline are consistent and Aarsh approves the updated design.
