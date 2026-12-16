import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const tmpRoot = path.join(root, ".build-tmp");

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

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  let courseFilter = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--course" && argv[i + 1]) {
      courseFilter = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--course=")) {
      courseFilter = arg.slice("--course=".length);
    }
  }
  return { courseFilter };
}

function loadCourses(courseFilter) {
  const coursesPath = path.join(root, "courses.json");
  if (!fs.existsSync(coursesPath)) {
    fail("courses.json is missing at the repo root.");
  }
  let courses;
  try {
    courses = JSON.parse(fs.readFileSync(coursesPath, "utf8"));
  } catch (err) {
    fail(`courses.json is not valid JSON: ${err.message}`);
  }
  if (!Array.isArray(courses) || courses.length === 0) {
    fail("courses.json must be a non-empty array of course entries.");
  }

  const resolved = courses.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      fail(`courses.json entry #${index} is not an object.`);
    }
    if (!entry.id || typeof entry.id !== "string") {
      fail(`courses.json entry #${index} is missing a string "id".`);
    }
    const id = entry.id;
    const courseDir = path.join(root, id);
    const manifestRel = entry.manifest || path.join(id, "manifest.json");
    const manifestPath = path.isAbsolute(manifestRel)
      ? manifestRel
      : path.join(root, manifestRel);
    const hub = entry.hub || path.posix.join(id, "00-hub.html");
    const pagesDir = path.join(courseDir, "pages");
    const componentsDir = path.join(courseDir, "components");

    if (!fs.existsSync(courseDir) || !fs.statSync(courseDir).isDirectory()) {
      fail(
        `Course "${id}" is listed in courses.json but folder ${path.relative(root, courseDir)}/ is missing.`,
      );
    }
    if (!fs.existsSync(manifestPath)) {
      fail(
        `Course "${id}" is listed in courses.json but manifest ${path.relative(root, manifestPath)} is missing.`,
      );
    }
    if (!fs.existsSync(pagesDir) || !fs.statSync(pagesDir).isDirectory()) {
      fail(
        `Course "${id}" is missing a pages/ directory at ${path.relative(root, pagesDir)}/.`,
      );
    }

    let manifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch (err) {
      fail(`Course "${id}" manifest is not valid JSON: ${err.message}`);
    }
    if (!Array.isArray(manifest)) {
      fail(`Course "${id}" manifest must be a JSON array.`);
    }

    return {
      id,
      title: entry.title || id,
      description: entry.description || "",
      hub,
      courseDir,
      pagesDir,
      componentsDir,
      manifestPath,
      manifest,
      canvasStore: entry.canvas_store || entry.canvasStore || null,
    };
  });

  if (courseFilter) {
    const match = resolved.filter((c) => c.id === courseFilter);
    if (match.length === 0) {
      const known = resolved.map((c) => c.id).join(", ");
      fail(
        `Unknown course "${courseFilter}". Known courses: ${known || "(none)"}.`,
      );
    }
    return match;
  }
  return resolved;
}

function canvasIdToHtml(manifest) {
  const map = new Map();
  for (const entry of manifest) {
    if (!entry?.canvas_id || !entry?.file) continue;
    const html = path.basename(entry.file).replace(/\.tsx$/i, ".html");
    map.set(entry.canvas_id, html);
  }
  return map;
}

function detectCanvasStore(pagesDir, explicit) {
  if (explicit) return explicit.replace(/\/$/, "");
  const storeRe =
    /https:\/\/cursor\.com\/canvas\/store-[0-9a-fA-F-]+(?=\/|"|'|`|\s|$)/;
  for (const file of fs.readdirSync(pagesDir)) {
    if (!file.endsWith(".tsx")) continue;
    const text = fs.readFileSync(path.join(pagesDir, file), "utf8");
    const m = text.match(storeRe);
    if (m) return m[0];
  }
  return null;
}

/**
 * Rewrite canvas URLs, decode \\uXXXX, and inject progress recording for
 * quiz/mock pages (keeps page content otherwise verbatim).
 */
function materializePage(pageTsxAbs, outPath, { idToHtml, storePrefix, kind }) {
  let text = fs.readFileSync(pageTsxAbs, "utf8");

  text = text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16)),
  );

  if (storePrefix) {
    const escaped = storePrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const fullUrl = new RegExp(`${escaped}/([0-9a-fA-F-]{36})`, "g");
    text = text.replace(fullUrl, (_, id) => idToHtml.get(id) || "00-hub.html");

    const tpl = new RegExp("`\\$\\{PAGE\\}/([0-9a-fA-F-]{36})`", "g");
    text = text.replace(
      tpl,
      (_, id) => `"${idToHtml.get(id) || "00-hub.html"}"`,
    );

    text = text.replace(
      new RegExp(`const PAGE\\s*=\\s*"${escaped}";?\\n*`),
      "",
    );
  }

  text = text.replace(
    /https:\/\/cursor\.com\/canvas\/store-[0-9a-fA-F-]+\/([0-9a-fA-F-]{36})/g,
    (_, id) => idToHtml.get(id) || "00-hub.html",
  );

  const isQuiz = kind === "quiz";
  const isMock =
    kind === "mock" ||
    kind === "mock_exam" ||
    path.basename(pageTsxAbs).includes("mock-exam");

  if ((isQuiz || isMock) && !text.includes("__LFCE_PROGRESS_RECORD__")) {
    // Ensure useEffect is imported from grok/canvas.
    if (/from\s+"grok\/canvas"/.test(text) && !/\buseEffect\b/.test(text)) {
      text = text.replace(
        /import\s*\{([^}]+)\}\s*from\s*"grok\/canvas";/,
        (full, inner) => {
          const names = inner
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          if (!names.includes("useEffect")) names.push("useEffect");
          return `import {\n  ${names.join(",\n  ")}\n} from "grok/canvas";`;
        },
      );
    }

    const recordBlock = isMock
      ? `
  // __LFCE_PROGRESS_RECORD__
  useEffect(() => {
    if (!submitted) return;
    const timeUsedMs =
      typeof startAt === "number" && startAt
        ? Math.min(
            typeof EXAM_MS === "number" ? EXAM_MS : 0,
            Math.max(0, Date.now() - startAt),
          )
        : null;
    const domains =
      typeof domainStats !== "undefined"
        ? domainStats.map((d) => ({
            id: d.id,
            label: d.label || d.title || d.id,
            correct: d.correct,
            total: d.total,
          }))
        : [];
    window.__LFCE_PROGRESS__?.recordPageAttempt?.({
      score,
      total: QUESTIONS.length,
      answers,
      domains,
      timeUsedMs,
    });
  }, [submitted, score, answers]);
`
      : `
  // __LFCE_PROGRESS_RECORD__
  useEffect(() => {
    if (!submitted) return;
    window.__LFCE_PROGRESS__?.recordPageAttempt?.({
      score,
      total: QUESTIONS.length,
      answers,
    });
  }, [submitted, score, answers]);
`;

    // Insert before the main return of the default export component.
    const returnIdx = text.lastIndexOf("\n  return (");
    if (returnIdx !== -1) {
      text = text.slice(0, returnIdx) + recordBlock + text.slice(returnIdx);
    }
  }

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

function htmlShell({ title, body, scriptSrc, cssHref, faviconHref, pageMeta }) {
  const metaJson = JSON.stringify(pageMeta || null).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="${faviconHref}" type="image/svg+xml" />
  <link rel="stylesheet" href="${cssHref}" />
  <script>window.__LFCE_PAGE__ = ${metaJson};</script>
</head>
<body>
  <div id="root">${body}</div>
  <script type="module" src="${scriptSrc}"></script>
</body>
</html>
`;
}

function writeLanding(courses) {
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

function makeAliasPlugin(course) {
  return {
    name: `aliases-${course.id}`,
    setup(build) {
      build.onResolve({ filter: /^grok\/canvas$/ }, () => ({
        path: path.join(root, "shim/grok-canvas/index.tsx"),
      }));
      // Optional course-local components: import from "course-local/Foo"
      build.onResolve({ filter: /^course-local(\/.*)?$/ }, (args) => {
        const sub = args.path.replace(/^course-local\/?/, "") || "index";
        const base = course.componentsDir;
        const candidates = [
          path.join(base, sub),
          path.join(base, `${sub}.tsx`),
          path.join(base, `${sub}.ts`),
          path.join(base, `${sub}.jsx`),
          path.join(base, `${sub}.js`),
          path.join(base, sub, "index.tsx"),
          path.join(base, sub, "index.ts"),
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return { path: candidate };
          }
        }
        return {
          errors: [
            {
              text: `course-local module "${args.path}" not found under ${path.relative(root, base)}/. Create that folder and file, or use a relative import.`,
            },
          ],
        };
      });
    },
  };
}

function countCanvasLinks(dir) {
  let leftover = 0;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".html")) continue;
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    leftover += (text.match(/cursor\.com\/canvas/g) || []).length;
  }
  return leftover;
}

function checkInternalLinks(courseId, outCourse) {
  const htmls = new Set(
    fs.readdirSync(outCourse).filter((f) => f.endsWith(".html")),
  );
  const broken = [];
  for (const file of htmls) {
    const text = fs.readFileSync(path.join(outCourse, file), "utf8");
    for (const m of text.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)) {
      const href = m[1];
      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("../") ||
        href.startsWith("assets/") ||
        href.startsWith("./assets/") ||
        href.startsWith("./shared") ||
        href === "shared.css"
      ) {
        continue;
      }
      const name = href.replace(/^\.\//, "");
      if (name.endsWith(".html") && !htmls.has(name)) {
        broken.push(`${file} → ${name}`);
      }
    }
  }
  if (broken.length) {
    console.error(
      `Broken internal links in ${courseId}:\n` +
        broken.map((b) => `  - ${b}`).join("\n"),
    );
  }
  return broken.length;
}

async function buildCourse(course, { allCoursesForLanding }) {
  const outCourse = path.join(dist, course.id);
  const outAssets = path.join(outCourse, "assets");
  const tmpDir = path.join(tmpRoot, course.id);
  ensureDir(outAssets);
  ensureDir(tmpDir);

  const idToHtml = canvasIdToHtml(course.manifest);
  const storePrefix = detectCanvasStore(course.pagesDir, course.canvasStore);

  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/styles.css"),
    path.join(outCourse, "shared.css"),
  );
  fs.copyFileSync(course.manifestPath, path.join(outCourse, "manifest.json"));

  const pageFiles = fs
    .readdirSync(course.pagesDir)
    .filter((f) => f.endsWith(".tsx"))
    .sort();

  if (pageFiles.length === 0) {
    fail(`Course "${course.id}" has no .tsx pages in pages/.`);
  }

  const metaByFile = Object.fromEntries(
    course.manifest.map((e) => [
      path.basename(e.file),
      {
        courseId: course.id,
        pageId: e.canvas_id,
        kind:
          e.kind ||
          (String(e.file).includes("mock")
            ? "mock"
            : String(e.file).includes("quiz")
              ? "quiz"
              : String(e.file).includes("hub")
                ? "hub"
                : "lesson"),
        title: e.title,
        lessonNumber: e.lesson_number ?? null,
        file: path.basename(e.file),
      },
    ]),
  );

  const clientEntries = {};
  const ssrEntryPaths = [];
  const aliasPlugin = makeAliasPlugin(course);

  for (const file of pageFiles) {
    const base = pageBaseName(file);
    const pageAbs = path.join(course.pagesDir, file);
    const pageMeta = metaByFile[file] || {
      courseId: course.id,
      pageId: base,
      kind: "lesson",
      title: base,
      file,
    };
    const materialized = path.join(tmpDir, `${base}.page.tsx`);
    materializePage(pageAbs, materialized, {
      idToHtml,
      storePrefix,
      kind: pageMeta.kind,
    });
    const clientEntry = path.join(tmpDir, `${base}.client.tsx`);
    const ssrEntry = path.join(tmpDir, `${base}.ssr.tsx`);
    writeClientEntry(materialized, clientEntry);
    writeSsrEntry(materialized, ssrEntry);
    clientEntries[base] = clientEntry;
    ssrEntryPaths.push({ file, base, ssrEntry, pageMeta });
  }

  console.log(`[${course.id}] Bundling client assets…`);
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
    plugins: [aliasPlugin],
    define: {
      "process.env.NODE_ENV": '"production"',
    },
  });

  console.log(`[${course.id}] Bundling SSR modules…`);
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
    plugins: [aliasPlugin],
    define: {
      "process.env.NODE_ENV": '"production"',
    },
  });

  let ok = 0;
  const failures = [];

  for (const { file, base, pageMeta } of ssrEntryPaths) {
    process.stdout.write(`[${course.id}] Prerender ${file}… `);
    try {
      const ssrOut = path.join(tmpDir, "ssr", `${base}.js`);
      const mod = await import(pathToFileURL(ssrOut).href + `?t=${Date.now()}`);
      const Page = mod.default;
      if (typeof Page !== "function") {
        throw new Error("Page default export is not a component");
      }
      const body = renderToString(createElement(Page));
      const title = pageMeta?.title || base;
      const html = htmlShell({
        title,
        body,
        scriptSrc: `./assets/${base}.js`,
        cssHref: "./shared.css",
        faviconHref: "../favicon.svg",
        pageMeta,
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

  const leftover = countCanvasLinks(outCourse);
  const broken = checkInternalLinks(course.id, outCourse);

  console.log(`[${course.id}] Built ${ok}/${pageFiles.length} pages`);
  console.log(`[${course.id}] Remaining cursor.com/canvas links: ${leftover}`);

  if (failures.length || leftover > 0 || broken > 0) {
    for (const f of failures) {
      console.error(`- ${f.file}: ${f.err?.message || f.err}`);
    }
    fail(
      `Course "${course.id}" build failed (${failures.length} page error(s), ${leftover} canvas link(s), ${broken} broken link(s)).`,
    );
  }

  // Landing always lists every registered course (even when --course filters build).
  writeLanding(allCoursesForLanding);
}

function du(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += duBytes(p);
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

async function main() {
  const { courseFilter } = parseArgs(process.argv.slice(2));
  const allCourses = loadCourses(null);
  const toBuild = courseFilter
    ? allCourses.filter((c) => c.id === courseFilter)
    : allCourses;

  if (courseFilter && toBuild.length === 0) {
    fail(`Unknown course "${courseFilter}".`);
  }

  console.log("Cleaning output…");
  rmrf(dist);
  rmrf(tmpRoot);
  ensureDir(dist);
  ensureDir(tmpRoot);

  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/styles.css"),
    path.join(dist, "shared.css"),
  );
  fs.copyFileSync(
    path.join(root, "shim/grok-canvas/favicon.svg"),
    path.join(dist, "favicon.svg"),
  );

  writeLanding(allCourses);

  for (const course of toBuild) {
    console.log(`\n=== Building course: ${course.id} ===`);
    await buildCourse(course, { allCoursesForLanding: allCourses });
  }

  rmrf(tmpRoot);
  console.log(`\nAll done. Output: ${dist} (${du(dist)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
