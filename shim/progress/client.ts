import {
  addMockAttempt,
  addQuizAttempt,
  markLessonComplete,
  mergeProgress,
} from "./merge.ts";
import {
  emptyProgress,
  type CourseProgress,
  type MockAttempt,
  type PageMeta,
  type QuizAttempt,
} from "./types.ts";

const STORAGE_PREFIX = "lfce-progress:v1:";

type AuthState =
  | { status: "unknown" }
  | { status: "signed_out" }
  | { status: "signed_in"; email: string }
  | { status: "error"; message: string };

type Listener = () => void;

function storageKey(courseId: string) {
  return `${STORAGE_PREFIX}${courseId}`;
}

function readLocal(courseId: string): CourseProgress {
  if (typeof localStorage === "undefined") return emptyProgress();
  try {
    const raw = localStorage.getItem(storageKey(courseId));
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as CourseProgress;
    return parsed?.version === 1 ? parsed : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

function writeLocal(courseId: string, progress: CourseProgress) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(storageKey(courseId), JSON.stringify(progress));
}

function newId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function apiFetch(
  path: string,
  init?: RequestInit,
): Promise<Response | null> {
  try {
    const res = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers || {}),
      },
      redirect: "manual",
    });
    // Access redirect / opaque → treat as signed out
    if (res.type === "opaqueredirect" || res.status === 0) return null;
    if (res.status >= 300 && res.status < 400) return null;
    return res;
  } catch {
    return null;
  }
}

class ProgressStore {
  courseId: string;
  pageMeta: PageMeta | null;
  progress: CourseProgress = emptyProgress();
  auth: AuthState = { status: "unknown" };
  syncing = false;
  private listeners = new Set<Listener>();

  constructor(courseId: string, pageMeta: PageMeta | null) {
    this.courseId = courseId;
    this.pageMeta = pageMeta;
    this.progress = readLocal(courseId);
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private setProgress(next: CourseProgress) {
    this.progress = next;
    writeLocal(this.courseId, next);
    this.emit();
  }

  async init() {
    this.progress = readLocal(this.courseId);
    this.emit();
    await this.refreshAuthAndSync();
  }

  async refreshAuthAndSync() {
    const me = await apiFetch("/api/me");
    if (!me) {
      this.auth = { status: "signed_out" };
      this.emit();
      return;
    }
    if (me.status === 401) {
      this.auth = { status: "signed_out" };
      this.emit();
      return;
    }
    if (!me.ok) {
      this.auth = { status: "error", message: `Auth failed (${me.status})` };
      this.emit();
      return;
    }
    let email = "";
    try {
      const body = (await me.json()) as { email?: string };
      email = body.email || "";
    } catch {
      this.auth = { status: "signed_out" };
      this.emit();
      return;
    }
    this.auth = { status: "signed_in", email };
    this.emit();
    await this.pullAndMerge();
  }

  async pullAndMerge() {
    if (this.auth.status !== "signed_in") return;
    this.syncing = true;
    this.emit();
    const res = await apiFetch(
      `/api/progress?course_id=${encodeURIComponent(this.courseId)}`,
    );
    if (!res || !res.ok) {
      this.syncing = false;
      this.emit();
      return;
    }
    const body = (await res.json()) as { progress?: CourseProgress };
    const remote = body.progress?.version === 1 ? body.progress : emptyProgress();
    const local = readLocal(this.courseId);
    const merged = mergeProgress(local, remote);
    this.setProgress(merged);
    // Push merged back so server keeps local-only attempts.
    await apiFetch(
      `/api/progress?course_id=${encodeURIComponent(this.courseId)}`,
      { method: "PUT", body: JSON.stringify({ progress: merged }) },
    );
    this.syncing = false;
    this.emit();
  }

  private async postAction(payload: unknown) {
    if (this.auth.status !== "signed_in") return;
    await apiFetch(
      `/api/progress?course_id=${encodeURIComponent(this.courseId)}`,
      { method: "POST", body: JSON.stringify(payload) },
    );
  }

  recordQuiz(pageId: string, score: number, total: number, answers: Record<string, string[]>) {
    const attempt: QuizAttempt = {
      id: newId(),
      score,
      total,
      answers,
      at: new Date().toISOString(),
    };
    this.setProgress(addQuizAttempt(this.progress, pageId, attempt));
    void this.postAction({ action: "quiz", pageId, attempt });
  }

  recordMock(
    pageId: string,
    score: number,
    total: number,
    domains: MockAttempt["domains"],
    timeUsedMs?: number | null,
  ) {
    const attempt: MockAttempt = {
      id: newId(),
      score,
      total,
      domains,
      timeUsedMs: timeUsedMs ?? null,
      at: new Date().toISOString(),
    };
    this.setProgress(addMockAttempt(this.progress, pageId, attempt));
    void this.postAction({ action: "mock", pageId, attempt });
  }

  completeLesson(pageId: string) {
    this.setProgress(markLessonComplete(this.progress, pageId));
    void this.postAction({
      action: "lesson",
      pageId,
      completedAt: this.progress.lessons[pageId]?.completedAt,
    });
  }

  setChecklist(itemId: string, done: boolean) {
    const checklist = { ...this.progress.checklist, [itemId]: done };
    this.setProgress({ ...this.progress, checklist });
    void this.postAction({ action: "checklist", checklist: { [itemId]: done } });
  }

  signInUrl() {
    const ret =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : "/";
    return `/api/login?return=${encodeURIComponent(ret)}`;
  }
}

let singleton: ProgressStore | null = null;

export function getPageMeta(): PageMeta | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { __LFCE_PAGE__?: PageMeta }).__LFCE_PAGE__ || null;
}

export function getProgressStore(): ProgressStore {
  if (typeof window === "undefined") {
    return new ProgressStore("unknown", null);
  }
  const meta = getPageMeta();
  const courseId = meta?.courseId || "unknown";
  if (!singleton || singleton.courseId !== courseId) {
    singleton = new ProgressStore(courseId, meta);
    void singleton.init();
  }
  return singleton;
}

/** Called from quiz/mock pages after Submit (injected at build time). */
export function recordPageAttempt(payload: {
  score: number;
  total: number;
  answers: Record<string, string[]>;
  domains?: MockAttempt["domains"];
  timeUsedMs?: number | null;
}) {
  const store = getProgressStore();
  const meta = getPageMeta();
  if (!meta) return;
  if (meta.kind === "quiz") {
    store.recordQuiz(meta.pageId, payload.score, payload.total, payload.answers);
    return;
  }
  if (meta.kind === "mock" || meta.kind === "mock_exam") {
    store.recordMock(
      meta.pageId,
      payload.score,
      payload.total,
      payload.domains || [],
      payload.timeUsedMs,
    );
  }
}

if (typeof window !== "undefined") {
  (
    window as unknown as {
      __LFCE_PROGRESS__?: { recordPageAttempt: typeof recordPageAttempt };
    }
  ).__LFCE_PROGRESS__ = { recordPageAttempt };
}

export type { ProgressStore };
