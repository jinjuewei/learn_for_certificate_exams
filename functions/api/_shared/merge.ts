import {
  emptyProgress,
  type CourseProgress,
  type MockAttempt,
  type QuizAttempt,
} from "./types.ts";

function maxIso(a?: string, b?: string): string {
  if (!a) return b || new Date(0).toISOString();
  if (!b) return a;
  return a >= b ? a : b;
}

function mergeQuizEntry(
  a?: CourseProgress["quizzes"][string],
  b?: CourseProgress["quizzes"][string],
): CourseProgress["quizzes"][string] | undefined {
  if (!a) return b;
  if (!b) return a;
  const byId = new Map<string, QuizAttempt>();
  for (const attempt of [...a.attempts, ...b.attempts]) {
    byId.set(attempt.id, attempt);
  }
  const attempts = [...byId.values()].sort((x, y) =>
    x.at < y.at ? -1 : x.at > y.at ? 1 : 0,
  );
  const best = attempts.reduce(
    (acc, cur) => (cur.score > acc.score ? cur : acc),
    attempts[0],
  );
  const last = attempts[attempts.length - 1];
  return {
    attempts,
    bestScore: best.score,
    bestTotal: best.total,
    lastScore: last.score,
    lastTotal: last.total,
    lastAt: last.at,
  };
}

function mergeMockEntry(
  a?: CourseProgress["mocks"][string],
  b?: CourseProgress["mocks"][string],
): CourseProgress["mocks"][string] | undefined {
  if (!a) return b;
  if (!b) return a;
  const byId = new Map<string, MockAttempt>();
  for (const attempt of [...a.attempts, ...b.attempts]) {
    byId.set(attempt.id, attempt);
  }
  const attempts = [...byId.values()].sort((x, y) =>
    x.at < y.at ? -1 : x.at > y.at ? 1 : 0,
  );
  const best = attempts.reduce(
    (acc, cur) => (cur.score > acc.score ? cur : acc),
    attempts[0],
  );
  const last = attempts[attempts.length - 1];
  return {
    attempts,
    bestScore: best.score,
    bestTotal: best.total,
    lastScore: last.score,
    lastTotal: last.total,
    lastAt: last.at,
  };
}

/** Merge two progress documents. Attempts are unioned by id; lessons OR; checklist OR. */
export function mergeProgress(
  local: CourseProgress | null | undefined,
  remote: CourseProgress | null | undefined,
): CourseProgress {
  const a = local && local.version === 1 ? local : emptyProgress();
  const b = remote && remote.version === 1 ? remote : emptyProgress();

  const lessons: CourseProgress["lessons"] = { ...a.lessons };
  for (const [pageId, value] of Object.entries(b.lessons)) {
    const existing = lessons[pageId];
    lessons[pageId] = {
      completedAt: maxIso(existing?.completedAt, value.completedAt),
    };
  }

  const quizIds = new Set([
    ...Object.keys(a.quizzes),
    ...Object.keys(b.quizzes),
  ]);
  const quizzes: CourseProgress["quizzes"] = {};
  for (const id of quizIds) {
    const merged = mergeQuizEntry(a.quizzes[id], b.quizzes[id]);
    if (merged) quizzes[id] = merged;
  }

  const mockIds = new Set([...Object.keys(a.mocks), ...Object.keys(b.mocks)]);
  const mocks: CourseProgress["mocks"] = {};
  for (const id of mockIds) {
    const merged = mergeMockEntry(a.mocks[id], b.mocks[id]);
    if (merged) mocks[id] = merged;
  }

  const checklist: Record<string, boolean> = { ...a.checklist };
  for (const [itemId, done] of Object.entries(b.checklist)) {
    checklist[itemId] = Boolean(checklist[itemId] || done);
  }

  return { version: 1, lessons, quizzes, mocks, checklist };
}

export function addQuizAttempt(
  progress: CourseProgress,
  pageId: string,
  attempt: QuizAttempt,
): CourseProgress {
  const next = mergeProgress(progress, emptyProgress());
  const existing = next.quizzes[pageId];
  const attempts = [...(existing?.attempts || [])];
  if (!attempts.some((a) => a.id === attempt.id)) attempts.push(attempt);
  attempts.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  const best = attempts.reduce(
    (acc, cur) => (cur.score > acc.score ? cur : acc),
    attempts[0],
  );
  const last = attempts[attempts.length - 1];
  next.quizzes[pageId] = {
    attempts,
    bestScore: best.score,
    bestTotal: best.total,
    lastScore: last.score,
    lastTotal: last.total,
    lastAt: last.at,
  };
  return next;
}

export function addMockAttempt(
  progress: CourseProgress,
  pageId: string,
  attempt: MockAttempt,
): CourseProgress {
  const next = mergeProgress(progress, emptyProgress());
  const existing = next.mocks[pageId];
  const attempts = [...(existing?.attempts || [])];
  if (!attempts.some((a) => a.id === attempt.id)) attempts.push(attempt);
  attempts.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  const best = attempts.reduce(
    (acc, cur) => (cur.score > acc.score ? cur : acc),
    attempts[0],
  );
  const last = attempts[attempts.length - 1];
  next.mocks[pageId] = {
    attempts,
    bestScore: best.score,
    bestTotal: best.total,
    lastScore: last.score,
    lastTotal: last.total,
    lastAt: last.at,
  };
  return next;
}

export function markLessonComplete(
  progress: CourseProgress,
  pageId: string,
  at = new Date().toISOString(),
): CourseProgress {
  const next = mergeProgress(progress, emptyProgress());
  const prev = next.lessons[pageId]?.completedAt;
  next.lessons[pageId] = { completedAt: maxIso(prev, at) };
  return next;
}
