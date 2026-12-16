import type { ApiData } from "./_middleware.ts";
import {
  getSnapshot,
  insertMockAttempt,
  insertQuizAttempt,
  putSnapshot,
  upsertChecklist,
  upsertLesson,
} from "./_shared/db.ts";
import {
  addMockAttempt,
  addQuizAttempt,
  markLessonComplete,
  mergeProgress,
} from "./_shared/merge.ts";
import {
  emptyProgress,
  type CourseProgress,
  type Env,
  type MockAttempt,
  type QuizAttempt,
} from "./_shared/types.ts";

function requireCourseId(url: URL): string {
  const courseId = url.searchParams.get("course_id") || "";
  if (!courseId || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(courseId)) {
    throw new Response(JSON.stringify({ error: "Invalid course_id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  return courseId;
}

export const onRequestGet: PagesFunction<Env, string, ApiData> = async ({
  request,
  env,
  data,
}) => {
  try {
    const courseId = requireCourseId(new URL(request.url));
    const progress = await getSnapshot(env, data.identity.email, courseId);
    return Response.json({ progress, email: data.identity.email });
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }
};

/** PUT body: { progress: CourseProgress } — merge client snapshot with server. */
export const onRequestPut: PagesFunction<Env, string, ApiData> = async ({
  request,
  env,
  data,
}) => {
  try {
    const courseId = requireCourseId(new URL(request.url));
    const body = (await request.json()) as { progress?: CourseProgress };
    const incoming = body.progress?.version === 1 ? body.progress : emptyProgress();
    const remote = await getSnapshot(env, data.identity.email, courseId);
    const merged = mergeProgress(incoming, remote);
    await putSnapshot(env, data.identity.email, courseId, merged);

    // Mirror structured rows for lessons/checklist from merged snapshot.
    for (const [pageId, value] of Object.entries(merged.lessons)) {
      await upsertLesson(
        env,
        data.identity.email,
        courseId,
        pageId,
        value.completedAt,
      );
    }
    await upsertChecklist(env, data.identity.email, courseId, merged.checklist);

    return Response.json({ progress: merged });
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }
};

/**
 * POST actions:
 * { action: "quiz", pageId, attempt }
 * { action: "mock", pageId, attempt }
 * { action: "lesson", pageId, completedAt? }
 * { action: "checklist", checklist: Record<string, boolean> }
 */
export const onRequestPost: PagesFunction<Env, string, ApiData> = async ({
  request,
  env,
  data,
}) => {
  try {
    const courseId = requireCourseId(new URL(request.url));
    const body = (await request.json()) as {
      action?: string;
      pageId?: string;
      attempt?: QuizAttempt | MockAttempt;
      completedAt?: string;
      checklist?: Record<string, boolean>;
    };
    const userId = data.identity.email;
    let progress = await getSnapshot(env, userId, courseId);

    if (body.action === "quiz" && body.pageId && body.attempt) {
      const attempt = body.attempt as QuizAttempt;
      progress = addQuizAttempt(progress, body.pageId, attempt);
      await insertQuizAttempt(env, userId, courseId, body.pageId, attempt);
      await putSnapshot(env, userId, courseId, progress);
      return Response.json({ progress });
    }

    if (body.action === "mock" && body.pageId && body.attempt) {
      const attempt = body.attempt as MockAttempt;
      progress = addMockAttempt(progress, body.pageId, attempt);
      await insertMockAttempt(env, userId, courseId, body.pageId, attempt);
      await putSnapshot(env, userId, courseId, progress);
      return Response.json({ progress });
    }

    if (body.action === "lesson" && body.pageId) {
      const at = body.completedAt || new Date().toISOString();
      progress = markLessonComplete(progress, body.pageId, at);
      await upsertLesson(env, userId, courseId, body.pageId, at);
      await putSnapshot(env, userId, courseId, progress);
      return Response.json({ progress });
    }

    if (body.action === "checklist" && body.checklist) {
      progress = {
        ...progress,
        checklist: { ...progress.checklist, ...body.checklist },
      };
      await upsertChecklist(env, userId, courseId, body.checklist);
      await putSnapshot(env, userId, courseId, progress);
      return Response.json({ progress });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    if (err instanceof Response) return err;
    throw err;
  }
};
