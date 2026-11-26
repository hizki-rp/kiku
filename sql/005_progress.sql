-- Learning progress per account (N5 journey, today's mission, streak, goal plan): one JSON document.
-- The app merges it across devices (progress only grows) and saves it back. Run once after 004.
SET NAMES utf8mb4;
ALTER TABLE users ADD COLUMN progress MEDIUMTEXT NULL;
