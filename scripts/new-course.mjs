#!/usr/bin/env node
/**
 * Scaffold a new course folder from templates/course and append courses.json.
 *
 * Usage:
 *   npm run new-course -- <course-id> [--title "…"] [--description "…"]
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const templateDir = path.join(root, "templates/course");

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  const positional = [];
  let title = null;
  let description = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--title" && argv[i + 1]) {
      title = argv[++i];
    } else if (arg.startsWith("--title=")) {
      title = arg.slice("--title=".length);
    } else if (arg === "--description" && argv[i + 1]) {
      description = argv[++i];
    } else if (arg.startsWith("--description=")) {
      description = arg.slice("--description=".length);
    } else if (arg.startsWith("-")) {
      fail(`Unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  return { id: positional[0], title, description };
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

const { id, title, description } = parseArgs(process.argv.slice(2));
if (!id) {
  fail("Usage: npm run new-course -- <course-id> [--title \"…\"] [--description \"…\"]");
}
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
  fail(
    `Course id "${id}" must be lowercase kebab-case (letters, digits, hyphens).`,
  );
}

const courseDir = path.join(root, id);
if (fs.existsSync(courseDir)) {
  fail(`Folder already exists: ${id}/`);
}
if (!fs.existsSync(templateDir)) {
  fail("templates/course/ is missing.");
}

const coursesPath = path.join(root, "courses.json");
const courses = JSON.parse(fs.readFileSync(coursesPath, "utf8"));
if (courses.some((c) => c.id === id)) {
  fail(`courses.json already lists id "${id}".`);
}

copyDir(templateDir, courseDir);

const displayTitle = title || id;
const displayDescription =
  description || "New certification course — replace the hub and add pages.";

const hubTsx = path.join(courseDir, "pages/00-hub.tsx");
let hub = fs.readFileSync(hubTsx, "utf8");
hub = hub.replace("New Course Hub", displayTitle);
fs.writeFileSync(hubTsx, hub);

const manifestPath = path.join(courseDir, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
manifest[0].title = `${displayTitle} · Course Hub`;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

courses.push({
  id,
  title: displayTitle,
  description: displayDescription,
  hub: `${id}/00-hub.html`,
  manifest: `${id}/manifest.json`,
});
fs.writeFileSync(coursesPath, JSON.stringify(courses, null, 2) + "\n");

console.log(`Created ${id}/ from templates/course`);
console.log(`Registered in courses.json`);
console.log(`Next: edit ${id}/pages/, then npm run build`);
