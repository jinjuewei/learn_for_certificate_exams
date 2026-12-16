-- Per-user course progress snapshot (merged local + remote state).
CREATE TABLE IF NOT EXISTS progress_snapshot (
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, course_id)
);

-- Append-only quiz attempts (every submit kept; snapshot stores best/last).
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  page_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_lookup
  ON quiz_attempts (user_id, course_id, page_id, created_at);

-- Append-only mock exam attempts.
CREATE TABLE IF NOT EXISTS mock_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  page_id TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  domain_json TEXT NOT NULL,
  time_used_ms INTEGER,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mock_attempts_lookup
  ON mock_attempts (user_id, course_id, page_id, created_at);

-- Lesson completion flags.
CREATE TABLE IF NOT EXISTS lesson_completion (
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  page_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, course_id, page_id)
);

-- Hub checklist toggles (module-level / custom items).
CREATE TABLE IF NOT EXISTS checklist_state (
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, course_id, item_id)
);
