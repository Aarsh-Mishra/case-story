# Free demo deployment

## Current state

The app is hosted on Render and was last deployed by hand from `main` on 13 December 2026. The address is in the Render dashboard. It is the backup for the finale; the demo runs on a laptop.

- **To update it:** in Render, open the service and choose **Manual Deploy → Deploy latest commit**. Pushing to GitHub does not update it.
- **Settings it needs:** `DATABASE_URL`, `JWT_SECRET`, and `SARVAM_API_KEY`. Without the Sarvam key, it uses browser speech and the app's own rules.
- **Its data is separate** from the laptop's database. Do not run the demo seed against it.
- **Anyone with the address can sign up** and use the Sarvam credits, so share it carefully.
- **Open it a few minutes early,** because it sleeps when nobody uses it.

## Recommended setup

Use one Render Docker web service to serve the Vite frontend and FastAPI API from the same origin, with Neon Free PostgreSQL for the database. This preserves the existing HttpOnly `SameSite=Lax` session cookie without requiring cross-site cookie changes. The deployment files are [`Dockerfile.deploy`](../Dockerfile.deploy) and [`render.yaml`](../render.yaml); local Docker Compose is unchanged.

The Render Blueprint generates `JWT_SECRET` for the service and asks for `DATABASE_URL` when you create it. Use Neon’s direct PostgreSQL URL because this app applies schema migrations at startup; a single free web instance with the existing 10-connection pool is sufficient for the demo. Do not paste secrets into Git or this document. The deployment Dockerfile sets `APP_ENV=production`; startup rejects a missing/short JWT secret and marks cookies Secure. The service reads Render's `PORT` and uses its [`RENDER_EXTERNAL_URL`](https://render.com/docs/environment-variables#all-runtimes) value as the allowed web origin.

## Setup steps

1. Create a free Neon project and database. Copy its PostgreSQL connection string into a password manager temporarily.
2. In Render, create a Blueprint from the `main` branch of `Aarsh-Mishra/case-story` and select the checked-in `render.yaml`.
3. When prompted, provide the Neon connection string for `DATABASE_URL` and your `SARVAM_API_KEY`. Keep the generated `JWT_SECRET`; do not replace it with a committed value.
4. Review the Blueprint so it creates only the one free web service, then create it. `autoDeployTrigger: off` prevents later pushes from automatically publishing; deploy manually when you choose.
5. Wait for the service health check to pass, then open its `onrender.com` URL and try sign-up, community setup, and a voice report.

Render Free web services sleep after 15 minutes of inactivity and can take about a minute to wake. Neon Free currently includes 1 GB storage and 100 compute-hours per month; its compute scales to zero while idle. Both providers can change free-tier limits. See the current [Render free-service limits](https://render.com/docs/free), [Neon Free plan](https://neon.com/pricing), and [Neon connection guidance](https://neon.com/docs/connect/connection-pooling).

Vercel is excellent for the Vite frontend, but deploying the frontend there and this API on a separate free provider would put the current session cookie on a cross-site request. Keeping both app layers on one origin is the simpler fit for the current authentication setup. Vercel's Vite and FastAPI support exists, but combining this repository's frontend build and nested FastAPI app into one Vercel project needs additional routing/build configuration. See [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite) and [Vercel's FastAPI guide](https://vercel.com/kb/guide/ship-a-fastapi-app-on-vercel).
