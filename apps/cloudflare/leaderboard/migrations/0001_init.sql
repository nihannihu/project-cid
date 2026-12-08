-- Migration 0001: Initialize Project CID Global Leaderboard in Cloudflare D1
CREATE TABLE IF NOT EXISTS leaderboard_runs (
  id TEXT PRIMARY KEY,
  officer_name TEXT NOT NULL,
  rank TEXT NOT NULL,
  mode TEXT NOT NULL,
  grade TEXT NOT NULL,
  credibility INTEGER NOT NULL,
  resources_saved INTEGER NOT NULL,
  elapsed_seconds INTEGER NOT NULL,
  first_try INTEGER NOT NULL,
  squad_code TEXT,
  completed_at TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_created ON leaderboard_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_pillar ON leaderboard_runs(first_try DESC, credibility DESC, elapsed_seconds ASC);

INSERT OR IGNORE INTO leaderboard_runs (
  id, officer_name, rank, mode, grade, credibility, resources_saved, elapsed_seconds, first_try, squad_code, completed_at, created_at
) VALUES
  ('seed-1', 'DCP R. Sawant', 'DCP Special Crime', 'hardcore', 'S', 100, 5, 3840, 1, 'MUM-0091', '2026-12-06', 1765000001000),
  ('seed-2', 'Meera_Forensics', 'ACP Special Crime', 'hardcore', 'S', 100, 4, 4120, 1, 'BLR-7742', '2026-12-07', 1765000002000),
  ('seed-3', 'Pune_NightWatch', 'Senior PI', 'hardcore', 'S', 95, 4, 3290, 1, 'PUN-2104', '2026-12-07', 1765000003000),
  ('seed-4', 'Vikram_221B', 'Senior PI', 'hardcore', 'A', 85, 3, 4680, 0, 'LDN-3308', '2026-12-05', 1765000004000),
  ('seed-5', 'Ananya_SCB', 'Inspector', 'inspector', 'A', 90, 2, 2910, 1, NULL, '2026-12-08', 1765000005000);
