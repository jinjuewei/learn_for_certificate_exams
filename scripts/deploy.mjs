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
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const projectName =
  process.env.CF_PAGES_PROJECT || "learn-for-certificate-exams";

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
  "master",
]);
// create fails if project already exists — that is fine
if (created !== 0) {
  console.log("(create exited non-zero; continuing if the project already exists)");
}

console.log(`Deploying ${dist} → ${projectName}…`);
const status = run([
  "pages",
  "deploy",
  dist,
  `--project-name=${projectName}`,
]);
process.exit(status);
