# Canva design references

Case Story's Canva screens are the design source of truth. The supplied Eigi Landing HTML artifact is not a reference for this app. Do not use its layout or copy.

## Existing Canva screens

| Use | Canva view | Design ID | What is in it |
| --- | --- | --- | --- |
| Original Case Story mobile screen | [Open original Canva screen](https://www.canva.com/d/jarDo9OJnUYZix4) | `DAHcLNPjoww` | One portrait screen with “Hi, I’m Mitra. What happened in your area?” and a voice-first garbage collection example. This is one example only, not the product's limit. |
| Female Mitra variant | [Open female Mitra Canva screen](https://www.canva.com/d/XFAjErQHR6wplNI) | `DAHcLIiR_yo` | One portrait screen with the same short welcome and the preferred female character. This is the visual reference to extend. |

The connected Canva reader reports each source as a single 794 × 1123 page. Neither one by itself defines the login, sign-up, review, receipt, or desktop layout.

## Responsive screen set

The six-slide responsive set is available in Canva as a **draft**: [Open Case Story UI System](https://www.canva.com/d/eZbJBqI_UFKUMXz) (design ID `DAHcLfcgrP8`; edit link: https://www.canva.com/d/zC5x72X5_iYXMNf). It is a 16:9 presentation intended to show phone and laptop treatments for:

1. Sign in.
2. Sign up.
3. Minimal authenticated home with the main “Report a problem” action and a compact recent list.
4. Voice capture and area follow-up.
5. Review/read-back/correction and save consent.
6. Demo receipt with an explicit no-government-submission notice.

The presentation uses the female Mitra reference. Treat it as a starting point rather than an approved implementation spec: its generated content has inconsistencies that need review before implementation. The sample complaint shown on any screen should be treated as a demo scenario, not the product definition. The review page says “submit” even though this prototype has no government or municipal connection, and the receipt includes a stale-looking 2024 date. The consent copy should distinguish permission to use the microphone from permission to save the resident-reviewed record. These are design corrections, not confirmed product decisions.

Use Hindi, Hinglish, and English as the intended prototype language options. Keep the language control simple and avoid promising reliable mixed-language recognition until it has been tested.

## Getting images into the project

The available Canva connector exposes design view links and expiring preview-thumbnail URLs, but no durable page-export/download operation. For now, this document links to the Canva source designs rather than storing short-lived image URLs. Before implementation is approved, attach stable PNG exports of the approved Canva pages under `docs/design-assets/` if Canva exposes a supported export path or Aarsh supplies the exports. Do not copy a temporary signed preview URL into a long-lived document.

## Approval checkpoint

The responsive Canva screen set is an unapproved design proposal for Aarsh to review and correct. UI code should not be written from it until Aarsh approves the screens and this plan.
