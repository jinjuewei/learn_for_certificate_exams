import React, { useEffect, useState, type ReactNode } from "react";
import { useGrokTheme } from "../grok-canvas/theme";
import { getProgressStore, type ProgressStore } from "./client.ts";
import type { CourseProgress, PageMeta } from "./types.ts";

function useStore(): ProgressStore {
  const store = getProgressStore();
  const [, setTick] = useState(0);
  useEffect(() => store.subscribe(() => setTick((n) => n + 1)), [store]);
  return store;
}

export function ProgressChrome({ meta }: { meta: PageMeta | null }) {
  const theme = useGrokTheme();
  const store = useStore();
  if (!meta) return null;

  const authLabel =
    store.auth.status === "signed_in"
      ? `Synced as ${store.auth.email}`
      : store.auth.status === "signed_out"
        ? "Sign in to sync"
        : store.auth.status === "error"
          ? "Sync unavailable"
          : "Checking sync…";

  const pageStatus = describePageStatus(store.progress, meta);

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        padding: "10px 12px",
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.border.subtle}`,
        background: theme.bg.subtle,
        fontSize: 13,
      }}
    >
      <div style={{ color: theme.text.secondary, minWidth: 0 }}>
        {pageStatus}
        {store.syncing ? " · Syncing…" : ""}
      </div>
      {store.auth.status === "signed_in" ? (
        <span style={{ color: theme.text.accent, fontWeight: theme.weight.medium }}>
          {authLabel}
        </span>
      ) : (
        <a
          href={store.signInUrl()}
          style={{
            color: theme.text.inverse,
            background: theme.text.accent,
            textDecoration: "none",
            borderRadius: theme.radius.md,
            padding: "6px 10px",
            fontWeight: theme.weight.semibold,
          }}
        >
          {authLabel}
        </a>
      )}
    </div>
  );
}

function describePageStatus(progress: CourseProgress, meta: PageMeta): string {
  if (meta.kind === "lesson") {
    const done = progress.lessons[meta.pageId];
    return done
      ? `Lesson complete · ${new Date(done.completedAt).toLocaleDateString()}`
      : "Lesson not marked complete";
  }
  if (meta.kind === "quiz") {
    const q = progress.quizzes[meta.pageId];
    if (!q) return "No quiz attempts saved yet";
    return `Best ${q.bestScore}/${q.bestTotal} · Last ${q.lastScore}/${q.lastTotal}`;
  }
  if (meta.kind === "mock" || meta.kind === "mock_exam") {
    const m = progress.mocks[meta.pageId];
    if (!m) return "No mock exam attempts saved yet";
    return `Best ${m.bestScore}/${m.bestTotal} · Last ${m.lastScore}/${m.lastTotal}`;
  }
  if (meta.kind === "hub") {
    // Detailed counts live in HubProgressPanel (manifest-filtered).
    return "Course hub — see saved progress below";
  }
  return "Progress";
}

export function LessonCompleteButton({ meta }: { meta: PageMeta }) {
  const theme = useGrokTheme();
  const store = useStore();
  if (meta.kind !== "lesson") return null;
  const done = Boolean(store.progress.lessons[meta.pageId]);
  return (
    <div style={{ marginTop: 8, marginBottom: 8 }}>
      <button
        type="button"
        disabled={done}
        onClick={() => store.completeLesson(meta.pageId)}
        style={{
          appearance: "none",
          border: done ? `1px solid ${theme.tone.success.border}` : "none",
          background: done ? theme.tone.success.bg : theme.text.accent,
          color: done ? theme.tone.success.text : theme.text.inverse,
          borderRadius: theme.radius.md,
          padding: "8px 14px",
          fontWeight: theme.weight.semibold,
          cursor: done ? "default" : "pointer",
          fontFamily: theme.font.family,
        }}
      >
        {done ? "Lesson marked complete" : "Mark lesson complete"}
      </button>
    </div>
  );
}

type ManifestEntry = {
  canvas_id: string;
  kind: string;
  title: string;
  lesson_number?: string | null;
  module?: number | null;
  file: string;
};

export function HubProgressPanel({
  courseId,
}: {
  courseId: string;
}): ReactNode {
  const theme = useGrokTheme();
  const store = useStore();
  const [manifest, setManifest] = useState<ManifestEntry[] | null>(null);

  useEffect(() => {
    void fetch(`./manifest.json`)
      .then((r) => r.json())
      .then((data) => setManifest(data as ManifestEntry[]))
      .catch(() => setManifest([]));
  }, [courseId]);

  if (!manifest) {
    return <p style={{ color: theme.text.tertiary }}>Loading progress…</p>;
  }

  const lessons = manifest.filter((e) => e.kind === "lesson");
  const quizzes = manifest.filter((e) => e.kind === "quiz");
  const mocks = manifest.filter(
    (e) => e.kind === "mock" || e.kind === "mock_exam" || e.file.includes("mock"),
  );
  const completedLessons = lessons.filter(
    (l) => store.progress.lessons[l.canvas_id],
  ).length;
  const quizzesDone = quizzes.filter((q) => store.progress.quizzes[q.canvas_id])
    .length;

  const mock = mocks[0]
    ? store.progress.mocks[mocks[0].canvas_id]
    : undefined;

  const weak = quizzes
    .map((q) => {
      const entry = store.progress.quizzes[q.canvas_id];
      if (!entry || entry.bestTotal === 0) return null;
      const pct = entry.bestScore / entry.bestTotal;
      if (pct >= 0.7) return null;
      return {
        title: q.title.replace(/^SnowPro Core COF-C03 · /, ""),
        detail: `Best ${entry.bestScore}/${entry.bestTotal}`,
      };
    })
    .filter(Boolean) as Array<{ title: string; detail: string }>;

  if (mock?.attempts?.length) {
    const last = mock.attempts[mock.attempts.length - 1];
    for (const d of last.domains || []) {
      if (d.total > 0 && d.correct / d.total < 0.7) {
        weak.push({
          title: `Mock domain: ${d.label || d.id}`,
          detail: `${d.correct}/${d.total} on last attempt`,
        });
      }
    }
  }

  const moduleItems = [1, 2, 3, 4, 5, 6, 7].map((mod) => {
    const modLessons = lessons.filter((l) => l.module === mod);
    const doneCount = modLessons.filter(
      (l) => store.progress.lessons[l.canvas_id],
    ).length;
    const itemId = `module-${mod}`;
    const checked =
      store.progress.checklist[itemId] ??
      (modLessons.length > 0 && doneCount === modLessons.length);
    return {
      itemId,
      text: `Module ${mod}`,
      done: checked,
      meta: `${doneCount}/${modLessons.length} lessons complete`,
    };
  });

  return (
    <section
      style={{
        display: "grid",
        gap: 14,
        marginBottom: 8,
        padding: 14,
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.border.default}`,
        background: theme.bg.subtle,
      }}
    >
      <div>
        <h2
          style={{
            margin: 0,
            fontSize: theme.font.heading3.fontSize + 1,
            fontWeight: theme.weight.semibold,
          }}
        >
          Your saved progress
        </h2>
        <p
          style={{
            margin: "6px 0 0",
            color: theme.text.tertiary,
            fontSize: 13,
          }}
        >
          Stored in this browser
          {store.auth.status === "signed_in"
            ? " and synced to your account"
            : " — sign in to sync across devices"}
          .
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 10,
        }}
      >
        <Stat
          value={`${completedLessons}/${lessons.length}`}
          label="Lessons complete"
        />
        <Stat
          value={`${quizzesDone}/${quizzes.length}`}
          label="Quizzes attempted"
        />
        <Stat
          value={
            mock
              ? `${mock.bestScore}/${mock.bestTotal}`
              : "—"
          }
          label="Best mock score"
          detail={mock ? `Last ${mock.lastScore}/${mock.lastTotal}` : "Not taken"}
        />
      </div>

      <div>
        <h3
          style={{
            margin: "0 0 8px",
            fontSize: 15,
            fontWeight: theme.weight.semibold,
          }}
        >
          Module checklist
        </h3>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
          {moduleItems.map((item) => (
            <li key={item.itemId}>
              <label
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  cursor: "pointer",
                  fontSize: 14.5,
                }}
              >
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={(e) =>
                    store.setChecklist(item.itemId, e.target.checked)
                  }
                  style={{ marginTop: 3 }}
                />
                <span>
                  <span style={{ fontWeight: theme.weight.medium }}>
                    {item.text}
                  </span>
                  <span
                    style={{
                      display: "block",
                      color: theme.text.tertiary,
                      fontSize: 12.5,
                    }}
                  >
                    {item.meta}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {weak.length > 0 ? (
        <div>
          <h3
            style={{
              margin: "0 0 8px",
              fontSize: 15,
              fontWeight: theme.weight.semibold,
            }}
          >
            Weak spots
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, color: theme.text.secondary }}>
            {weak.slice(0, 8).map((w) => (
              <li key={w.title}>
                {w.title} — {w.detail}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p style={{ margin: 0, color: theme.text.tertiary, fontSize: 13.5 }}>
          No weak spots yet. Low quiz or mock-domain scores will show up here.
        </p>
      )}
    </section>
  );
}

function Stat({
  value,
  label,
  detail,
}: {
  value: string;
  label: string;
  detail?: string;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        background: theme.bg.elevated,
        border: `1px solid ${theme.border.subtle}`,
        borderRadius: theme.radius.md,
        padding: "12px 14px",
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: theme.weight.semibold,
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </div>
      <div style={{ marginTop: 4, fontSize: 13, color: theme.text.secondary }}>
        {label}
      </div>
      {detail ? (
        <div style={{ marginTop: 2, fontSize: 12, color: theme.text.tertiary }}>
          {detail}
        </div>
      ) : null}
    </div>
  );
}
