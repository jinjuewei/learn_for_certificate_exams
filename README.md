# Learn for Certificate Exams

Static study sites for certification exams. Courses live as React/TSX page sources; `npm run build` prerenders one HTML file per page (with client hydration for quizzes, timers, and interactive diagrams) and deploys to Cloudflare Pages.

## Repository layout

```
courses.json                 # Registry of available courses (landing page)
index.html                   # Landing page template (course list filled at build)
templates/course/            # Scaffold used by npm run new-course
snowflake-snowpro-core/      # First course: SnowPro Core COF-C03
  pages/*.tsx                # Source of truth
  manifest.json              # Order, canvas_id → file map, prev/next
  components/                # Optional course-local React modules
  CANVAS_COMPONENTS.md       # grok/canvas API notes from the export
shim/grok-canvas/            # Shared reimplementation of the grok/canvas kit
scripts/build.mjs            # Builds every course listed in courses.json
scripts/new-course.mjs       # Scaffold a new course folder + registry entry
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

Open the landing page, then a course hub. Quizzes and interactive pages stay live after hydration.

## Build

```bash
npm run build
```

Loops over every entry in `courses.json` and produces:

- `dist/index.html` — course listing
- `dist/<course-id>/*.html` — prerendered pages
- `dist/<course-id>/assets/*.js` — per-page hydration bundles
- `dist/<course-id>/manifest.json` — copied from the course

Build a single course (still regenerates the landing list from the full registry):

```bash
npm run build -- --course snowflake-snowpro-core
```

Canvas store URLs (`https://cursor.com/canvas/store-…/<canvas_id>`) are rewritten to relative `.html` paths using each course’s `manifest.json`. You can set an optional `canvas_store` field on a course entry if auto-detection is not enough.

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

No build-script edits are required. A course is a folder plus a `courses.json` entry.

### Quick scaffold

```bash
npm run new-course -- my-cert-id --title "My Cert" --description "Short blurb"
npm run build
```

That copies `templates/course/` to `my-cert-id/`, writes a starter hub + `manifest.json`, and appends the registry entry.

### Manual layout

1. Create `<course-id>/pages/*.tsx` and `<course-id>/manifest.json` (same shape as Snowflake: `file`, `canvas_id`, `title`, `kind`, …).
2. Register the course in `courses.json`:

```json
{
  "id": "aws-saa-c03",
  "title": "AWS Solutions Architect Associate",
  "description": "…",
  "hub": "aws-saa-c03/00-hub.html",
  "manifest": "aws-saa-c03/manifest.json",
  "canvas_store": "https://cursor.com/canvas/store-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

`hub` and `manifest` default to `<id>/00-hub.html` and `<id>/manifest.json` if omitted. `canvas_store` is optional; when present (or when store URLs are found in the pages), the build rewrites those links via the manifest.

3. Run `npm run build`. Missing folders or manifests fail with a clear error naming the course.

### Shared kit vs course-local components

- **Shared UI** lives in `shim/grok-canvas/` and is imported as `grok/canvas` (Page, Section, quizzes, diagrams, hooks, …).
- **Course-only components** go in `<course-id>/components/`. Import them either:
  - with a relative path from a page: `import Thing from "../components/Thing";`, or
  - with the build alias: `import Thing from "course-local/Thing";`

Pages keep using `export default function …()` and the same React patterns as the Snowflake export.

## SnowPro Core course

- **Hub:** `snowflake-snowpro-core/00-hub.html`
- **Contents:** course hub, 30 lessons, 28 quizzes, 100-question timed mock exam
- **Sources:** exported from Cursor canvas; interactive kit provided by `shim/grok-canvas`
