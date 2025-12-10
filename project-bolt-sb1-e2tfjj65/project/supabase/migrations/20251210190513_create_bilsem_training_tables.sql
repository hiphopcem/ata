/*
  # BILSEM Brain Training Progress Tracking

  1. New Tables
    - `exercise_sessions`
      - `id` (uuid, primary key)
      - `exercise_type` (text) - Type of exercise (pattern, different, matrix, rotation, memory, analogy)
      - `difficulty` (int) - Difficulty level 1-5
      - `score` (int) - Score achieved
      - `total_questions` (int) - Total questions in session
      - `correct_answers` (int) - Number of correct answers
      - `time_spent_seconds` (int) - Time spent on session
      - `created_at` (timestamp)

    - `daily_stats`
      - `id` (uuid, primary key)
      - `date` (date, unique) - The date
      - `total_exercises` (int) - Total exercises completed
      - `total_correct` (int) - Total correct answers
      - `total_time_seconds` (int) - Total time spent
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Allow public access for this demo (no auth required for child-friendly app)
*/

-- Exercise sessions table
CREATE TABLE IF NOT EXISTS exercise_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_type text NOT NULL,
  difficulty int NOT NULL DEFAULT 1,
  score int NOT NULL DEFAULT 0,
  total_questions int NOT NULL DEFAULT 0,
  correct_answers int NOT NULL DEFAULT 0,
  time_spent_seconds int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE exercise_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read exercise_sessions"
  ON exercise_sessions
  FOR SELECT
  TO anon
  USING (created_at > now() - interval '30 days');

CREATE POLICY "Allow public insert exercise_sessions"
  ON exercise_sessions
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Daily stats table
CREATE TABLE IF NOT EXISTS daily_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date UNIQUE NOT NULL DEFAULT CURRENT_DATE,
  total_exercises int NOT NULL DEFAULT 0,
  total_correct int NOT NULL DEFAULT 0,
  total_time_seconds int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read daily_stats"
  ON daily_stats
  FOR SELECT
  TO anon
  USING (date > CURRENT_DATE - interval '30 days');

CREATE POLICY "Allow public insert daily_stats"
  ON daily_stats
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow public update daily_stats"
  ON daily_stats
  FOR UPDATE
  TO anon
  USING (date = CURRENT_DATE)
  WITH CHECK (date = CURRENT_DATE);
