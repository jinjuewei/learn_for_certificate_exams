export type QuizAttempt = {
  id: string;
  score: number;
  total: number;
  answers: Record<string, string[]>;
  at: string;
};

export type MockAttempt = {
  id: string;
  score: number;
  total: number;
  domains: Array<{
    id: string;
    label?: string;
    correct: number;
    total: number;
  }>;
  timeUsedMs?: number | null;
  at: string;
};

export type CourseProgress = {
  version: 1;
  lessons: Record<string, { completedAt: string }>;
  quizzes: Record<
    string,
    {
      attempts: QuizAttempt[];
      bestScore: number;
      bestTotal: number;
      lastScore: number;
      lastTotal: number;
      lastAt: string;
    }
  >;
  mocks: Record<
    string,
    {
      attempts: MockAttempt[];
      bestScore: number;
      bestTotal: number;
      lastScore: number;
      lastTotal: number;
      lastAt: string;
    }
  >;
  checklist: Record<string, boolean>;
};

export type PageMeta = {
  courseId: string;
  pageId: string;
  kind: string;
  title?: string;
  lessonNumber?: string | null;
  file?: string;
};

export function emptyProgress(): CourseProgress {
  return {
    version: 1,
    lessons: {},
    quizzes: {},
    mocks: {},
    checklist: {},
  };
}
