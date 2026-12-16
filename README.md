# Learn for Certificate Exams

Static study sites for certification exams. Courses live as React/TSX page sources; `npm run build` prerenders one HTML file per page (with client hydration for quizzes, timers, and interactive diagrams) and deploys to Cloudflare Pages.

## Repository layout

```
courses.json                 # Registry of available courses (landing page)
index (generated)            # dist/index.html lists courses
snowflake-snowpro-core/      # First course: SnowPro Core COF-C03
  pages/*.tsx                # Source of truth (60 pages)
  manifest.json              # Order, canvas_id → file map, prev/next
  CANVAS_COMPONENTS.md       # grok/canvas API notes from the export
shim/grok-canvas/            # Reimplementation of the grok/canvas kit
scripts/build.mjs            # Link-aware prerender + hydrate bundles
scripts/deploy.mjs           # Cloudflare Pages deploy via Wrangler
.github/workflows/deploy.yml # Build + deploy on push to main
dist/                        # Build output (gitignored)
```

## Local preview

```bash
npm install
npm run build
npm run preview   # serves ./dist on http://localhost:4173
```

Open the landing page, then **Snowflake SnowPro Core** → course hub. Quizzes and the mock exam stay interactive after hydration.

## Build

```bash
npm run build
```

Produces:

- `dist/index.html` — course listing
- `dist/snowflake-snowpro-core/*.html` — 60 prerendered pages
- `dist/snowflake-snowpro-core/assets/*.js` — per-page hydration bundles

Internal `cursor.com/canvas/...` links are rewritten to relative `.html` paths in the page sources.

## Deploy (Cloudflare Pages)

Project name: **`learn-for-certificate-exams`**.

### Required secrets / env vars

| Name | Where | Purpose |
|------|--------|---------|
| `CLOUDFLARE_API_TOKEN` | GitHub Actions secret + local env | API token with **Cloudflare Pages** edit permission (Account → Cloudflare Pages → Edit) |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions secret + local env | Your Cloudflare account ID |

Optional:

| Name | Purpose |
|------|---------|
| `CF_PAGES_PROJECT` | Pages project name (default `learn-for-certificate-exams`) |
| `CF_PAGES_BRANCH` | Branch name passed to `wrangler pages deploy --branch` (default `main` → production). Use another value for preview deploys. |

CLI override: `npm run deploy -- --branch preview-feature` (wins over `CF_PAGES_BRANCH`).

### Local deploy

```bash
npm run build
export CLOUDFLARE_API_TOKEN=…
export CLOUDFLARE_ACCOUNT_ID=…
npm run deploy
```

`npm run deploy` creates the Pages project if it is missing (production branch `main`), then runs:

```bash
wrangler pages deploy dist --project-name=learn-for-certificate-exams --branch=main
```

Always pass `--branch` (default `main`) so a checkout that is not on `main` still updates production instead of creating a preview.

### GitHub Actions

On every push to `main`, `.github/workflows/deploy.yml` runs `npm ci`, `npm run build`, and `npm run deploy` with `CF_PAGES_BRANCH=main`, so the site updates at https://learn-for-certificate-exams.pages.dev.

## Adding a new course

1. Create a folder at the repo root, e.g. `aws-saa-c03/`, with `pages/*.tsx`, `manifest.json`, and optional docs.
2. Either reuse `shim/grok-canvas` (same imports) or add course-specific components.
3. Register the course in `courses.json`:

```json
{
  "id": "aws-saa-c03",
  "title": "AWS Solutions Architect Associate",
  "description": "…",
  "hub": "aws-saa-c03/00-hub.html",
  "manifest": "aws-saa-c03/manifest.json"
}
```

4. Extend `scripts/build.mjs` to prerender the new course directory the same way as Snowflake (or generalize the loop over `courses.json`).
5. Run `npm run build` and confirm the landing page links to the new hub.

## SnowPro Core course

- **Hub:** `snowflake-snowpro-core/00-hub.html`
- **Contents:** course hub, 30 lessons, 28 quizzes, 100-question timed mock exam
- **Sources:** exported from Cursor canvas; interactive kit provided by `shim/grok-canvas`
