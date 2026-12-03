# christiangibson.com

Personal portfolio site for Christian Gibson, plus a handful of static client previews and case studies served from the same Vercel project.

Live: https://www.christiangibson.com

## Stack

- React 18 + TypeScript, built with Vite 5
- Tailwind CSS 3
- React Router 7 (client-side routing for the portfolio pages)
- Framer Motion and GSAP for animation, lucide-react for icons
- Vercel: static hosting, Routing Middleware (`middleware.ts`), and one Vercel Function (`api/`)

## What's interesting here

### `middleware.ts` — password-protected client previews

Vercel Routing Middleware that gates several static sub-sites under `public/` (client redesign previews, a YouTube channel dashboard, a website brief) behind per-site passwords, without a database or auth provider.

- Each protected site is one entry in a `SITES` table: URL prefix, the env var holding its password, a cookie name, a salt, and a function that renders its branded unlock page. Adding a protected site is a new table entry plus a `matcher` path.
- The unlock form POSTs to `<site>/unlock`. On a correct password the middleware sets an `HttpOnly; Secure; SameSite=Lax` cookie for 30 days whose value is `SHA-256(salt:password)`, so the password itself is never stored in the cookie and changing the env var invalidates every existing session.
- Wrong passwords get a 600 ms delay to slow guessing. The post-login redirect target is checked to stay under the site's own prefix (no open redirect).
- Requests to a protected API route without the cookie get a JSON `401` instead of an HTML page. Selected paths (for example, icons shown on the unlock page) can be marked as open.
- If a site's password env var is missing on a deployment, the middleware returns a `500` rather than serving the content unprotected.
- Unlock pages are `noindex` and some carry Open Graph tags, since link previews (iMessage, Slack) only ever see the unlock page.

### `api/projectsmashburger-form.ts` — form-to-email function

A Vercel Function (`POST /api/projectsmashburger-form`) behind the Project Smashburger preview's forms. It handles three form types (`booking`, `contact`, `newsletter`):

- Re-checks the same access cookie as the middleware, so the endpoint is protected even if called directly.
- Validates required fields per form type (a booking needs either an email or a phone number).
- HTML-escapes every value, builds a simple table email, and sends it through the Resend HTTP API, setting `reply_to` to the submitter's email when one is given.
- Returns `400` for bad or incomplete input, `500` if email is not configured, `502` if Resend rejects the send.

## Project structure

```
src/                 React portfolio app (pages: Home, Works, NewWorks, About)
  components/        Navigation, theme toggle, shared UI
  contexts/          Theme (light/dark) context
public/              Static assets and standalone HTML sub-sites served as-is
                     (projectsmashburger, golfmonkey*, gmdashboard, burdenedhope,
                     briefs/, blog/, albumrank, og/ images)
api/                 Vercel Functions
middleware.ts        Vercel Routing Middleware (password gate)
vercel.json          Rewrites (SPA fallback, sub-site index pages), cache headers, redirects
```

## Local development

Requires Node.js 18+.

```sh
npm install
npm run dev        # Vite dev server
npm run build      # production build to dist/
npm run preview    # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit for src/
```

`npm run dev` serves only the Vite app and `public/`. The middleware and the API function run on Vercel; use `vercel dev` to exercise them locally.

## Deployment

Hosted on Vercel: the Vite build output (`dist/`), `middleware.ts`, and the functions in `api/` deploy together. `vercel.json` rewrites unknown paths to `/` for the React app and maps the sub-site folders to their `index.html`.

## Environment variables

Set in Vercel project settings. Names only:

| Variable | Used by | Purpose |
| --- | --- | --- |
| `PROJECTSMASHBURGER_PASSWORD` | middleware, API | Password for `/projectsmashburger` and its form API |
| `GOLFMONKEYREDESIGN_PASSWORD` | middleware | Password for `/golfmonkeyredesign` |
| `GMDASHBOARD_PASSWORD` | middleware | Password for `/gmdashboard` |
| `BURDENEDHOPE_PASSWORD` | middleware | Password for `/burdenedhope` and `/briefs/burdenedhope` |
| `RESEND_API_KEY` | API | Resend API key |
| `PS_TO_EMAIL` | API | Recipient(s) for form submissions, comma-separated |
| `PS_FROM_EMAIL` | API | Sender address on a Resend-verified domain |

The React app itself reads no environment variables.
