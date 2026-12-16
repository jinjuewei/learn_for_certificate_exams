import assert from "node:assert/strict";
import test from "node:test";
import {
  addQuizAttempt,
  markLessonComplete,
  mergeProgress,
} from "../shim/progress/merge.ts";
import { emptyProgress } from "../shim/progress/types.ts";
// Node --experimental-strip-types requires .ts extensions in the module graph.

test("mergeProgress unions quiz attempts by id and keeps best", () => {
  const local = emptyProgress();
  local.quizzes.p1 = {
    attempts: [
      {
        id: "a",
        score: 6,
        total: 10,
        answers: { q1: ["A"] },
        at: "2026-01-01T00:00:00.000Z",
      },
    ],
    bestScore: 6,
    bestTotal: 10,
    lastScore: 6,
    lastTotal: 10,
    lastAt: "2026-01-01T00:00:00.000Z",
  };

  const remote = emptyProgress();
  remote.quizzes.p1 = {
    attempts: [
      {
        id: "a",
        score: 6,
        total: 10,
        answers: { q1: ["A"] },
        at: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "b",
        score: 9,
        total: 10,
        answers: { q1: ["B"] },
        at: "2026-01-02T00:00:00.000Z",
      },
    ],
    bestScore: 9,
    bestTotal: 10,
    lastScore: 9,
    lastTotal: 10,
    lastAt: "2026-01-02T00:00:00.000Z",
  };

  const merged = mergeProgress(local, remote);
  assert.equal(merged.quizzes.p1.attempts.length, 2);
  assert.equal(merged.quizzes.p1.bestScore, 9);
  assert.equal(merged.quizzes.p1.lastScore, 9);
});

test("markLessonComplete is idempotent with earlier timestamps", () => {
  let p = emptyProgress();
  p = markLessonComplete(p, "lesson-1", "2026-01-02T00:00:00.000Z");
  p = markLessonComplete(p, "lesson-1", "2026-01-01T00:00:00.000Z");
  assert.equal(p.lessons["lesson-1"].completedAt, "2026-01-02T00:00:00.000Z");
});

test("addQuizAttempt appends and updates best/last", () => {
  let p = emptyProgress();
  p = addQuizAttempt(p, "quiz-1", {
    id: "1",
    score: 5,
    total: 10,
    answers: {},
    at: "2026-01-01T00:00:00.000Z",
  });
  p = addQuizAttempt(p, "quiz-1", {
    id: "2",
    score: 8,
    total: 10,
    answers: {},
    at: "2026-01-03T00:00:00.000Z",
  });
  assert.equal(p.quizzes["quiz-1"].bestScore, 8);
  assert.equal(p.quizzes["quiz-1"].lastScore, 8);
  assert.equal(p.quizzes["quiz-1"].attempts.length, 2);
});
