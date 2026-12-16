export type Env = {
  DB: D1Database;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Must be exactly "1" AND only used with wrangler pages dev. */
  DEV_AUTH_BYPASS?: string;
  DEV_USER_EMAIL?: string;
};

export type AccessIdentity = {
  email: string;
  sub?: string;
};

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

export function emptyProgress(): CourseProgress {
  return {
    version: 1,
    lessons: {},
    quizzes: {},
    mocks: {},
    checklist: {},
  };
}
