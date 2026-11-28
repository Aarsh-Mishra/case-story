# Case Story

Case Story is a shared issue desk for apartment societies, housing groups, and village communities. Residents can report everyday community problems by speaking in Hindi, Hinglish, or English. The responsible coordinator and responder manage that same issue record, assign ownership, and post updates residents can follow.

The product is designed around one clear loop: **report → review and correct → share with the community team → track progress → see resolution**. Voice is central to how residents explain and correct an issue. Team members use simple queue and status controls so the whole workflow stays easy to follow.

## Round 2 prototype scope

The prototype will demonstrate one complete resident-to-team workflow in a fictional community:

1. A resident creates an account and joins or creates a community.
2. The resident tells Mitra about an issue by voice, reviews the summary, corrects a detail, and confirms sharing it with the community team.
3. A coordinator sees the issue in the team queue, assigns it, and posts a progress update.
4. A responder updates the issue, and the resident sees the same record marked resolved with a short completion note.

The demo uses an illustrative apartment maintenance issue. It does not define the product's full range of community issues. Case Story works as a standalone community product; it has no government or municipal integration. The prototype does not include a public feed of residents' reports.

## Planning documents

Start with [the product and implementation planning pack](docs/README.md). It contains the finalized product scope, decisions, proposed architecture, API contracts, page-by-page API calls, voice notes, and Canva design references. All application routes are planned under `/api/v1`; breaking API changes would use a new major path such as `/api/v2`.

The planned stack is React and TypeScript for the web app, Fastify and TypeScript for the API, PostgreSQL, Docker Compose, structured logs, and a 24-hour JWT session. Technical stack choices and Canva screens still need approval before implementation. **No application code, database migrations, or deployment has been started.**

## Hackathon submission

Round 2 requires a public GitHub repository that starts with Docker Compose and no secret AI key, a public or unlisted demo video of up to three minutes, and a PDF pitch deck. A live link is optional. The supplied brief says the submission is due **30 November at 11:59 pm** and can be submitted only once. See the participant dashboard and current submission rules before submitting.

This repository is public under Aarsh Mishra's personal GitHub account. GitHub Actions are intentionally not used. App implementation requires Aarsh's explicit approval.
