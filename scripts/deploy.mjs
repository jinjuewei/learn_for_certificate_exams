#!/usr/bin/env node
/**
 * Deploy the static site to Cloudflare Pages.
 *
 * Required env vars:
 *   CLOUDFLARE_API_TOKEN   – API token with Pages Edit permission
 *   CLOUDFLARE_ACCOUNT_ID  – Cloudflare account ID
 *
 * Optional:
 *   CF_PAGES_PROJECT       – Pages project name (default: learn-for-certificate-exams)
 *   CF_PAGES_BRANCH        – Branch name Pages should treat this upload as
 *                            (default: main → production on the CF project).
 *                            The GitHub repo default branch is `master`; CI
 *                            pushes to master but deploys with branch=main.
 *
 * CLI:
 *   npm run deploy -- --branch preview-feature
 *   (CLI --branch wins over CF_PAGES_BRANCH)
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const projectName =
  process.env.CF_PAGES_PROJECT || "learn-for-certificate-exams";
// Cloudflare Pages production branch for this project (cannot be renamed).
const DEFAULT_BRANCH = "main";

function parseBranchArg(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--branch" && argv[i + 1]) {
      return argv[i + 1];
    }
    if (arg.startsWith("--branch=")) {
      return arg.slice("--branch=".length);
    }
  }
  return null;
}

const branch =
  parseBranchArg(process.argv.slice(2)) ||
  process.env.CF_PAGES_BRANCH ||
  DEFAULT_BRANCH;

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

if (!process.env.CLOUDFLARE_API_TOKEN) {
  fail("Missing CLOUDFLARE_API_TOKEN");
}
if (!process.env.CLOUDFLARE_ACCOUNT_ID) {
  fail("Missing CLOUDFLARE_ACCOUNT_ID");
}
if (!fs.existsSync(path.join(dist, "index.html"))) {
  fail("dist/ is missing. Run `npm run build` first.");
}

const wrangler = path.join(root, "node_modules/.bin/wrangler");
const bin = fs.existsSync(wrangler) ? wrangler : "npx";
const prefix = fs.existsSync(wrangler) ? [] : ["wrangler"];

function run(args) {
  const result = spawnSync(bin, [...prefix, ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  return result.status ?? 1;
}

console.log(`Ensuring Cloudflare Pages project "${projectName}" exists…`);
const created = run([
  "pages",
  "project",
  "create",
  projectName,
  "--production-branch",
  DEFAULT_BRANCH,
]);
// create fails if project already exists — that is fine
if (created !== 0) {
  console.log(
    "(create exited non-zero; continuing if the project already exists)",
  );
}

console.log(
  `Deploying ${dist} → ${projectName} (branch: ${branch}${
    branch === DEFAULT_BRANCH ? ", production" : ", preview"
  })…`,
);
const status = run([
  "pages",
  "deploy",
  dist,
  `--project-name=${projectName}`,
  `--branch=${branch}`,
]);
process.exit(status);
