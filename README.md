# Learn for Certificate Exams

Static study sites for certification exams. Courses live as React/TSX page sources; `npm run build` prerenders one HTML file per page (with client hydration for quizzes, timers, and interactive diagrams) and deploys to Cloudflare Pages with Functions + D1 for cross-device progress sync.

## Repository layout

```
courses.json                 # Registry of available courses (landing page)
index.html                   # Landing page template (course list filled at build)
templates/course/            # Scaffold used by npm run new-course
snowflake-snowpro-core/      # First course: SnowPro Core COF-C03
shim/grok-canvas/            # Shared UI kit
shim/progress/               # Progress client (localStorage + /api sync)
functions/api/               # Cloudflare Pages Functions (Access JWT + D1)
migrations/                  # D1 SQL migrations
scripts/build.mjs            # Builds every course listed in courses.json
scripts/deploy.mjs           # Cloudflare Pages deploy via Wrangler
.github/workflows/deploy.yml # Build + deploy on push to master
dist/                        # Build output (gitignored)
```

## Local preview (static only)

```bash
npm install
npm run build
npm run preview   # serves ./dist on http://localhost:4173 (no Functions/D1)
```

## Local preview with progress API (Functions + D1)

```bash
npm install
npm run build
npm run db:migrate:local
npm run pages:dev
```

`pages:dev` runs `wrangler pages dev dist` with:

- `DEV_AUTH_BYPASS=1`
- `DEV_USER_EMAIL=dev@example.com`

That bypass is **only** for local Wrangler. Never set `DEV_AUTH_BYPASS` in the Cloudflare Pages dashboard / production env.

Open the hub, mark a lesson complete or submit a quiz, reload — progress should persist (local D1 + localStorage).

## Build

```bash
npm run build
npm run test
```

- `dist/index.html` — course listing
- `dist/<course-id>/*.html` — prerendered pages (Snowflake URLs unchanged)
- `functions/` stays at the repo root; `wrangler pages deploy` uploads Functions with the assets

Single course: `npm run build -- --course snowflake-snowpro-core`

## Progress sync (D1 + Access)

### What is saved

Keyed by `course_id` + page id (`manifest.canvas_id`):

- Quiz attempts (score, total, answers, timestamp) — every attempt + best/last
- Mock exam attempts (score, domain breakdown, time used)
- Lesson completion
- Hub module checklist toggles
- Weak spots on the hub (low quiz / mock-domain scores)

Always writes to `localStorage`. When signed in, merges with D1 and syncs.

### Auth model

- The static site stays public.
- Only `/api/*` is protected by Cloudflare Access (email one-time PIN).
- Functions verify `Cf-Access-Jwt-Assertion` (or `CF_Authorization` cookie) against the team JWKS.
- `GET /api/login?return=/path` is the sign-in entry; Access intercepts unauthenticated users, then redirects back.
- Frontend treats Access redirects / opaque responses as signed out.

### API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/me` | `{ email }` |
| GET | `/api/login?return=` | Start Access login, then redirect |
| GET | `/api/progress?course_id=` | Load snapshot |
| PUT | `/api/progress?course_id=` | Merge client snapshot |
| POST | `/api/progress?course_id=` | `{ action: quiz\|mock\|lesson\|checklist, ... }` |

### One-time Cloudflare setup (you run these)

1. **Create the D1 database**

```bash
npx wrangler d1 create learn-for-certificate-exams-progress
```

Copy the printed `database_id` into `wrangler.toml` (`[[d1_databases]].database_id`), replacing the placeholder UUID.

2. **Apply migrations (remote)**

```bash
npm run db:migrate:remote
# same as:
npx wrangler d1 migrations apply learn-for-certificate-exams-progress --remote
```

3. **Create Cloudflare Access application**

- Zero Trust → Access → Applications → Add application → Self-hosted
- Application domain: `learn-for-certificate-exams.pages.dev`
- Path: `/api/*` (protect API only; leave the rest of the site public)
- Policy: allow your email (OTP / one-time PIN)
- Copy the application **AUD** tag

4. **Set Pages environment variables** (Production; not repo secrets)

| Variable | Example | Notes |
|----------|---------|--------|
| `ACCESS_TEAM_DOMAIN` | `https://<your-team>.cloudflareaccess.com` | Team domain |
| `ACCESS_AUD` | `<application aud tag>` | Access application audience |

Do **not** set `DEV_AUTH_BYPASS` in production.

5. **Deploy** (or push to GitHub `master`)

```bash
npm run build
export CLOUDFLARE_API_TOKEN=…
export CLOUDFLARE_ACCOUNT_ID=…
npm run deploy
```

`wrangler pages deploy dist --project-name=learn-for-certificate-exams --branch=main` uploads `dist/` **and** root `functions/`.

### GitHub Actions token permissions

Existing secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` are enough for Pages deploy with a D1 binding already attached via `wrangler.toml`. Prefer a token with:

- Account → Cloudflare Pages → Edit
- Account → D1 → Edit (needed if you create DBs / apply migrations from CI; optional for deploy-only once the binding exists)

### Deploy branch

The GitHub default branch is **`master`** (workflow triggers on push to `master`). The Cloudflare Pages project's production branch is **`main`** and cannot be renamed. CI therefore sets `CF_PAGES_BRANCH=main`, and `npm run deploy` defaults to `--branch=main`, so a push to git `master` still deploys Pages production. Override with `CF_PAGES_BRANCH` or `--branch` only for preview uploads.

## Adding a new course

```bash
npm run new-course -- my-cert-id --title "My Cert" --description "Short blurb"
npm run build
```

Or add `<id>/pages` + `manifest.json` and register in `courses.json`. Progress keys are `course_id` + `canvas_id`, so new courses sync automatically.

Course-local components: `<id>/components/` via relative import or `course-local/…`. Shared kit: `grok/canvas`.

## SnowPro Core course

- **Hub:** `snowflake-snowpro-core/00-hub.html`
- **Contents:** course hub, 30 lessons, 28 quizzes, 100-question timed mock exam
