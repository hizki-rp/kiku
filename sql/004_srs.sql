-- Spaced repetition for saved words (My words). due_at is a unix time in seconds; 0 = due now.
-- Run once after 003. Words already marked learned come back in a week instead of all at once.
SET NAMES utf8mb4;
ALTER TABLE saved_words
  ADD COLUMN due_at        INT UNSIGNED      NOT NULL DEFAULT 0,
  ADD COLUMN interval_days FLOAT             NOT NULL DEFAULT 0,
  ADD COLUMN ease          FLOAT             NOT NULL DEFAULT 2.5,
  ADD COLUMN reps          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN lapses        SMALLINT UNSIGNED NOT NULL DEFAULT 0;
UPDATE saved_words SET interval_days = 7, reps = 2, due_at = UNIX_TIMESTAMP() + 7 * 86400 WHERE known = 1;
