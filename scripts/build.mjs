import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const courseId = "snowflake-snowpro-core";
const courseDir = path.join(root, courseId);
const pagesDir = path.join(courseDir, "pages");
const outCourse = path.join(dist, courseId);
const outAssets = path.join(outCourse, "assets");
const tmpDir = path.join(root, ".build-tmp");

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pageBaseName(file) {
  return path.basename(file, ".tsx");
}

const sharedAliasPlugin = {
  name: "grok-canvas-alias",
  setup(build) {
    build.onResolve({ filter: /^grok\/canvas$/ }, () => ({
      path: path.join(root, "shim/grok-canvas/index.tsx"),
    }));
  },
};

/**
 * Prepare page sources for esbuild:
 * decode \\uXXXX (esbuild leaves them literal inside JSX attributes).
 * RankedDiagram keeps width="100%" so trees scale to the reading column.
 */
function materializePage(pageTsxAbs, outPath) {
  const text = fs
    .readFileSync(pageTsxAbs, "utf8")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
  fs.writeFileSync(outPath, text);
  return outPath;
}

function writeClientEntry(pageTsxAbs, entryOut) {
  const rel = path
    .relative(path.dirname(entryOut), pageTsxAbs)
    .replaceAll("\\", "/");
  const importPath = rel.startsWith(".") ? rel : `./${rel}`;
  fs.writeFileSync(
    entryOut,
    `import { hydrateRoot } from "react-dom/client";
import { createElement } from "react";
import Page from ${JSON.stringify(importPath)};

const el = document.getElementById("root");
if (el) {
  hydrateRoot(el, createElement(Page));
}
`,
  );
}

function writeSsrEntry(pageTsxAbs, entryOut) {
  const rel = path
    .relative(path.dirname(entryOut), pageTsxAbs)
    .replaceAll("\\", "/");
  const importPath = rel.startsWith(".") ? rel : `./${rel}`;
  fs.writeFileSync(
    entryOut,
    `import Page from ${JSON.stringify(importPath)};
export default Page;
`,
  );
}

function htmlShell({ title, body, scriptSrc, cssHref, faviconHref = "../favicon.svg" }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="${faviconHref}" type="image/svg+xml" />
  <link rel="stylesheet" href="${cssHref}" />
</head>
<body>
  <div id="root">${body}</div>
  <script type="module" src="${scriptSrc}"></script>
</body>
</html>
`;
}

function writeLanding(courses) {
  // Prefer repo-root index.html; regenerate course list from courses.json
  const items = courses
    .map(
      (c) => `        <li>
          <a href="${escapeHtml(c.hub)}">
            <div class="title">${escapeHtml(c.title)}</div>
            <div class="meta">${escapeHtml(c.description)}</div>
          </a>
        </li>`,
    )
    .join("\n");

  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  html = html.replace(
    /<ul class="course-list">[\s\S]*?<\/ul>/,
    `<ul class="course-list">\n${items}\n      </ul>`,
  );
  fs.writeFileSync(path.join(dist, "index.html"), html);
}

async function main() {
  console.log("Cleaning output…");
  rmrf(dist);
  rmrf(tmpDir);
  ensureDir(outAssets);
  ensureDir(tmpDir);

  const courses = JSON.parse(
    fs.readFileSync(path.join(root, "courses.json"), "utf8"),
  );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(courseDir, "manifest.json"), "utf8"),
  );

  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/styles.css"),
    path.join(dist, "shared.css"),
  );
  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/styles.css"),
    path.join(outCourse, "shared.css"),
  );
  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/favicon.svg"),
    path.join(dist, "favicon.svg"),
  );
  fs.copyFileSync(
    path.join(courseDir, "manifest.json"),
    path.join(outCourse, "manifest.json"),
  );

  writeLanding(courses);

  const pageFiles = fs
    .readdirSync(pagesDir)
    .filter((f) => f.endsWith(".tsx"))
    .sort();

  if (pageFiles.length !== 60) {
    console.warn(`Expected 60 pages, found ${pageFiles.length}`);
  }

  const titleByFile = Object.fromEntries(
    manifest.map((e) => [path.basename(e.file), e.title]),
  );

  const clientEntries = {};
  const ssrEntryPaths = [];

  for (const file of pageFiles) {
    const base = pageBaseName(file);
    const pageAbs = path.join(pagesDir, file);
    const materialized = path.join(tmpDir, `${base}.page.tsx`);
    materializePage(pageAbs, materialized);
    const clientEntry = path.join(tmpDir, `${base}.client.tsx`);
    const ssrEntry = path.join(tmpDir, `${base}.ssr.tsx`);
    writeClientEntry(materialized, clientEntry);
    writeSsrEntry(materialized, ssrEntry);
    clientEntries[base] = clientEntry;
    ssrEntryPaths.push({ file, base, ssrEntry });
  }

  console.log("Bundling client assets (shared chunks)…");
  await esbuild.build({
    entryPoints: clientEntries,
    bundle: true,
    outdir: outAssets,
    entryNames: "[name]",
    chunkNames: "chunk-[hash]",
    format: "esm",
    splitting: true,
    platform: "browser",
    target: ["es2020"],
    jsx: "automatic",
    jsxImportSource: "react",
    minify: true,
    plugins: [sharedAliasPlugin],
    define: {
      "process.env.NODE_ENV": '"production"',
    },
  });

  console.log("Bundling SSR modules…");
  await esbuild.build({
    entryPoints: Object.fromEntries(
      ssrEntryPaths.map(({ base, ssrEntry }) => [base, ssrEntry]),
    ),
    bundle: true,
    outdir: path.join(tmpDir, "ssr"),
    entryNames: "[name]",
    format: "esm",
    platform: "node",
    target: ["node18"],
    jsx: "automatic",
    jsxImportSource: "react",
    packages: "external",
    plugins: [sharedAliasPlugin],
    define: {
      "process.env.NODE_ENV": '"production"',
    },
  });

  let ok = 0;
  const failures = [];

  for (const { file, base } of ssrEntryPaths) {
    process.stdout.write(`Prerender ${file}… `);
    try {
      const ssrOut = path.join(tmpDir, "ssr", `${base}.js`);
      const mod = await import(pathToFileURL(ssrOut).href + `?t=${Date.now()}`);
      const Page = mod.default;
      if (typeof Page !== "function") {
        throw new Error("Page default export is not a component");
      }
      const body = renderToString(createElement(Page));
      const title = titleByFile[file] || base;
      const html = htmlShell({
        title,
        body,
        scriptSrc: `./assets/${base}.js`,
        cssHref: "./shared.css",
      });
      fs.writeFileSync(path.join(outCourse, `${base}.html`), html);
      ok += 1;
      console.log("ok");
    } catch (err) {
      console.log("FAIL");
      failures.push({ file, err });
      console.error(err);
    }
  }

  let leftover = 0;
  for (const file of fs.readdirSync(outCourse)) {
    if (!file.endsWith(".html")) continue;
    const text = fs.readFileSync(path.join(outCourse, file), "utf8");
    leftover += (text.match(/cursor\.com\/canvas/g) || []).length;
  }

  console.log(`\nBuilt ${ok}/${pageFiles.length} pages`);
  console.log(`Remaining cursor.com/canvas links in HTML: ${leftover}`);
  console.log(`Output size: ${du(dist)}`);

  if (failures.length || leftover > 0) {
    for (const f of failures) {
      console.error(`- ${f.file}: ${f.err?.message || f.err}`);
    }
    process.exit(1);
  }

  rmrf(tmpDir);
}

function du(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += Number(duBytes(p));
    else total += fs.statSync(p).size;
  }
  if (total > 1024 * 1024) return `${(total / (1024 * 1024)).toFixed(1)} MB`;
  return `${(total / 1024).toFixed(0)} KB`;
}

function duBytes(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += duBytes(p);
    else total += fs.statSync(p).size;
  }
  return total;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
