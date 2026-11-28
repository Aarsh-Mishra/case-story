# Frontend pages and responsive behavior

**Status: proposed page spec. The Canva mockups are the visual source; implementation waits for explicit approval.**

## Shared visual rules

- Keep the Canva female Mitra character, warm cream background, brown text, coral primary action, soft green confirmation, rounded but restrained shapes, and generous whitespace.
- Use the same design language on mobile and laptop. Mobile is the main layout; laptop can use a calm two-column composition without adding a new dashboard.
- Each screen has one primary action and only the fields needed at that moment.
- Make focus, disabled, listening, loading, error, and success states visible without adding dense status panels.
- Keep text readable at phone width. Buttons should be comfortable to tap. Keep voice controls small and visually secondary to Mitra and the user's words.
- Do not use the Eigi Landing HTML artifact or the previous local HTML mock as a source of frontend structure. Follow the approved Canva references and page set.

## Page 1 — Sign in

**Purpose:** let a returning resident open their saved complaints.

**Content:** Case Story wordmark; a small Mitra greeting; email; password with show/hide; “Sign in”; link “Create an account”; short “Your reports stay with your account” privacy note.

**Mobile:** single narrow column, form near center, primary button full width, no decorative side panel.

**Laptop:** keep the form in a narrow centered card or a two-column layout with a calm Mitra illustration. Do not stretch the inputs across the full monitor.

**API:** `POST /api/auth/login`; after success, `GET /api/complaints?limit=3` and show home. If a saved cookie exists at app startup, `GET /api/auth/me` determines whether this page is needed.

**States:** empty, invalid input, incorrect credentials (generic), submitting, server unavailable, success.

## Page 2 — Sign up

**Purpose:** create the account that owns future complaint records.

**Content:** email, password, show/hide, one short password requirement, “Create account”, link “Already have an account? Sign in”, short privacy note. Do not ask for full name or phone number in this prototype.

**Mobile/laptop:** reuse the same auth shell as Sign in to keep the screens quiet and recognizable.

**API:** `POST /api/auth/signup`; backend hashes the password and sets the 24-hour JWT cookie. On success, load `GET /api/complaints?limit=3` and continue.

**States:** invalid email, password too short, account exists, submitting, server unavailable, success.

## Page 3 — Home / start

**Purpose:** start a report quickly and make saved work findable after login.

**Content:** a short Mitra welcome; one main “Tell Mitra what needs attention” action; language choice for Hindi, Hinglish, or English; if prior records exist, show up to three compact rows with issue group, area, date, and prototype status; quiet sign-out control. Empty state has no list box.

**Mobile:** main action near the top; recent rows form a short list below. Keep the page scroll short.

**Laptop:** place Mitra and the primary action beside the small recent list, within a readable max-width. Do not turn it into analytics/dashboard cards.

**API:** on entry, call `GET /api/auth/me` then `GET /api/complaints?limit=3`. `POST /api/auth/logout` on sign out.

## Page 4 — Tell Mitra

**Purpose:** let the resident speak the problem and location in their normal language.

**Content:** a short spoken/text prompt, Hindi/Hinglish/English choice, explicit microphone disclosure/consent before the browser listens, small listening animation around Mitra, live transcript, and only the follow-up details that are missing (for example, the issue group, landmark, or how long it has been happening). Include a clear stop/continue action and a quiet typed fallback.

**Mobile:** one stacked conversation view; one active listening state at a time; keep the keyboard and next action visible when a person types.

**Laptop:** keep conversation content at a comfortable width; Mitra can sit to one side while transcript and follow-up remain in one reading column.

**API:** no API calls while speaking. Browser speech features work locally in the page or through the browser's own recognition provider; Case Story sends no microphone audio. Do not save incomplete draft text to the server.

**States:** permission not yet given, listening, stopped, no speech detected, recognition unsupported, permission denied, network/service error, typed fallback.

## Page 5 — Check and correct

**Purpose:** give the resident control over the record before it is saved.

**Content:** editable issue description, category selector, area/landmark, “Hear it” control, a simple read-back sentence, save consent checkbox, “Save complaint” and “Speak again” actions.

**Mobile:** one column; fields and read-back above a full-width save action. Keep the save-consent text beside its checkbox.

**Laptop:** form and read-back can sit side by side while preserving clear reading order and a visible primary save action.

**API:** no call while editing, correcting, or reading aloud. `POST /api/complaints` only after the user checks save consent and taps Save.

**States:** incomplete data, corrected values, consent missing, saving, save failed with values preserved.

## Page 6 — Receipt

**Purpose:** confirm the text was saved to the Case Story account and explain the boundary honestly.

**Content:** success mark; demo reference; saved category, issue and location; “Saved in Case Story” status; clear notice “This is a prototype receipt. Nothing was sent to a city or government service”; “Report another problem” action.

**Mobile:** receipt is a single focused card with a clear next action.

**Laptop:** center the receipt in a modest column; no extra charts or admin sections.

**API:** use the `POST /api/complaints` response immediately. If the page is refreshed/reopened, call `GET /api/complaints/:id` and verify the logged-in user owns it.

## Responsive and visual review checklist

- Check phone widths around 320–430 px and laptop widths around 1280–1440 px.
- No horizontal scroll, clipped form labels, or off-screen primary buttons.
- Ensure the mobile design is not simply a squeezed desktop layout.
- Confirm the same Mitra illustration and colors follow the Canva page set.
- Test Hindi, Hinglish, and English transcripts, including a code-switched phrase; keep the typed correction fallback available if recognition is unclear. Also check long email addresses, validation errors, and empty recent reports.
- Screen readers announce labels, validation, listening state, and save result.
