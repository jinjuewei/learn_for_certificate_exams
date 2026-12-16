import {
  emptyProgress,
  type CourseProgress,
  type Env,
  type MockAttempt,
  type QuizAttempt,
} from "./types.ts";

export async function getSnapshot(
  env: Env,
  userId: string,
  courseId: string,
): Promise<CourseProgress> {
  const row = await env.DB.prepare(
    `SELECT data_json FROM progress_snapshot WHERE user_id = ? AND course_id = ?`,
  )
    .bind(userId, courseId)
    .first<{ data_json: string }>();
  if (!row?.data_json) return emptyProgress();
  try {
    const parsed = JSON.parse(row.data_json) as CourseProgress;
    return parsed?.version === 1 ? parsed : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export async function putSnapshot(
  env: Env,
  userId: string,
  courseId: string,
  data: CourseProgress,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO progress_snapshot (user_id, course_id, data_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, course_id) DO UPDATE SET
       data_json = excluded.data_json,
       updated_at = excluded.updated_at`,
  )
    .bind(userId, courseId, JSON.stringify(data), updatedAt)
    .run();
}

export async function insertQuizAttempt(
  env: Env,
  userId: string,
  courseId: string,
  pageId: string,
  attempt: QuizAttempt,
): Promise<void> {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO quiz_attempts
      (id, user_id, course_id, page_id, score, total, answers_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      attempt.id,
      userId,
      courseId,
      pageId,
      attempt.score,
      attempt.total,
      JSON.stringify(attempt.answers),
      attempt.at,
    )
    .run();
}

export async function insertMockAttempt(
  env: Env,
  userId: string,
  courseId: string,
  pageId: string,
  attempt: MockAttempt,
): Promise<void> {
  await env.DB.prepare(
    `INSERT OR IGNORE INTO mock_attempts
      (id, user_id, course_id, page_id, score, total, domain_json, time_used_ms, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      attempt.id,
      userId,
      courseId,
      pageId,
      attempt.score,
      attempt.total,
      JSON.stringify(attempt.domains),
      attempt.timeUsedMs ?? null,
      attempt.at,
    )
    .run();
}

export async function upsertLesson(
  env: Env,
  userId: string,
  courseId: string,
  pageId: string,
  completedAt: string,
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO lesson_completion (user_id, course_id, page_id, completed_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, course_id, page_id) DO UPDATE SET
       completed_at = CASE
         WHEN excluded.completed_at > lesson_completion.completed_at
         THEN excluded.completed_at ELSE lesson_completion.completed_at END`,
  )
    .bind(userId, courseId, pageId, completedAt)
    .run();
}

export async function upsertChecklist(
  env: Env,
  userId: string,
  courseId: string,
  checklist: Record<string, boolean>,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  const stmts = Object.entries(checklist).map(([itemId, done]) =>
    env.DB.prepare(
      `INSERT INTO checklist_state (user_id, course_id, item_id, done, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, course_id, item_id) DO UPDATE SET
         done = excluded.done,
         updated_at = excluded.updated_at`,
    ).bind(userId, courseId, itemId, done ? 1 : 0, updatedAt),
  );
  if (stmts.length) await env.DB.batch(stmts);
}
