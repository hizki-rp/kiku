-- Weekly booths ("every Friday 20:00"): minutes into the week in UTC, 0 = Sunday 00:00 UTC. NULL = no set time.
-- The app shows it in each person's own time zone. Run once after 006; it only adds a column, existing booths keep NULL.
ALTER TABLE booths ADD COLUMN meets SMALLINT UNSIGNED NULL DEFAULT NULL;
