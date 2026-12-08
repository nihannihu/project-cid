-- Migration 0002: Remove seeded dummy leaderboard records so only real player runs remain
DELETE FROM leaderboard_runs WHERE id LIKE 'seed-%';
