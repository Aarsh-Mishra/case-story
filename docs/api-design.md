# API design

**Status: proposed contract for review. Do not implement until approved.**

## Conventions

- Base path: `/api`.
- Request and response bodies use JSON, UTF-8.
- Authentication is a signed JWT with a 24-hour expiry, sent by the server in an `HttpOnly`, `Secure`, `SameSite` cookie (proposed). The browser sends the cookie automatically on same-origin requests; frontend JavaScript never reads the token.
- Every complaint read is scoped to the authenticated user's `sub`; client-supplied user IDs are ignored.
- All complaint records are demo records. Nothing is transmitted to a city or government service.
- Standard error shape: `{"error":{"code":"...","message":"..."}}`. Validation errors may add `fields` with field-specific messages.
- Use UTC timestamps in ISO 8601 format.

## Authentication routes

### `POST /api/auth/signup`

Creates an account, sets a signed JWT cookie, and returns the safe public profile.

Request:

```json
{
  "email": "resident@example.com",
  "password": "a-long-passphrase"
}
```

Response `201`:

```json
{
  "user": { "id": "uuid", "email": "resident@example.com" },
  "expiresAt": "2026-11-29T10:00:00.000Z"
}
```

Expected failures: `400` invalid email/password; `409` email already registered. Never return or log the password hash.

### `POST /api/auth/login`

Checks the password hash, sets a fresh 24-hour JWT cookie, and returns the same safe profile. Use a generic `401 INVALID_CREDENTIALS` response for unknown email and wrong password.

Request body has `email` and `password` only. No email address or password is put in the URL.

### `GET /api/auth/me`

Verifies the JWT cookie and returns `{ "user": { "id": "uuid", "email": "resident@example.com" } }`. Return `401 AUTH_REQUIRED` when absent, invalid, or expired. The frontend calls this at app startup to restore an authenticated screen.

### `POST /api/auth/logout`

Clears the auth cookie and returns `204`. If immediate invalidation of a copied JWT is approved, increment the account's `token_version` and compare it with the JWT claim on each protected request. Otherwise a copied token can remain valid until its 24-hour expiry; document that trade-off.

## Complaint routes

### `GET /api/complaints?limit=3`

Returns the current user's recent saved civic issue records, newest first. Limit is capped (for example, at 20). Used by the compact home screen. Never return other users' records. Categories represent issue groups such as roads, waste, water/drainage, and streetlights; the specific complaint stays in the resident-reviewed description.

Response `200`:

```json
{
  "complaints": [
    {
      "id": "uuid",
      "reference": "CS-7F3A21",
      "category": "Streetlights",
      "description": "The streetlight near the park entrance has not worked for a week.",
      "location": "Near the park entrance",
      "status": "saved",
      "createdAt": "2026-11-28T10:00:00.000Z"
    }
  ]
}
```

### `POST /api/complaints`

Stores a complaint only after the resident has reviewed it and checked the explicit save-consent control. Speech recognition, TTS, transcript edits, and incomplete drafts stay in the browser; audio is never part of this request.

Request:

```json
{
  "category": "Streetlights",
  "description": "The streetlight near the park entrance has not worked for a week.",
  "location": "Near the park entrance",
  "language": "Hinglish",
  "consent": true
}
```

Response `201`:

```json
{
  "complaint": {
    "id": "uuid",
    "reference": "CS-7F3A21",
    "category": "Streetlights",
    "description": "The streetlight near the park entrance has not worked for a week.",
    "location": "Near the park entrance",
    "status": "saved",
    "createdAt": "2026-11-28T10:00:00.000Z"
  },
  "notice": "Saved in the Case Story prototype. Nothing was sent to a city service."
}
```

Expected failures: `400` invalid fields or missing consent; `401` expired/missing login; `413` overlong input; `503` database unavailable. The UI keeps the editable fields on failure and offers retry.

### `GET /api/complaints/:id`

Returns a complaint only when it belongs to the current user. Used if a receipt URL is opened or reloaded. Respond `404` for both unknown and another user's ID to avoid disclosing that a record exists.

## Page-by-page call map

| Page / moment | API request | Auth? | Notes |
| --- | --- | --- | --- |
| App starts | `GET /api/auth/me` | Cookie sent if present | On `401`, show sign-in/create-account. |
| Sign up submit | `POST /api/auth/signup` | No | Sets JWT cookie; success moves to home. |
| Login submit | `POST /api/auth/login` | No | Sets fresh JWT cookie; success moves to home. |
| Home opens | `GET /api/complaints?limit=3` | Yes | Loads compact recent records. |
| Voice capture / follow-up | None | No | Browser speech APIs only; no transcript sent. |
| Review / edit / read aloud | None | No | All edits stay local until confirmation. |
| Save confirmed complaint | `POST /api/complaints` | Yes | Sends only reviewed text fields plus consent. |
| Receipt opens after refresh | `GET /api/complaints/:id` | Yes | Check ownership. |
| Sign out | `POST /api/auth/logout` | Yes | Clears cookie; optional token-version invalidation pending decision. |

## Abuse and safety controls to include in implementation

- Validate all body fields on the server; validate email and password bounds.
- Add modest rate limits to sign-up and login routes.
- Compare request `Origin` for cookie-authenticated state-changing routes and use `SameSite` cookie protection.
- Use generic login errors and never log credential or token values.
- Do not trust a reference ID as authorization; still check the user ID from the JWT.
- Do not return a government case number or status. This prototype has no government integration.
