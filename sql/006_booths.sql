-- Saved booths: a booth stays (with its name, level and privacy) after everyone leaves or the realtime server restarts.
-- Who is inside, chat and the song queue stay in the socket server's memory, as before. Run once after 005.
SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS booths (
  id          CHAR(8)      NOT NULL PRIMARY KEY,
  owner_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(40)  NOT NULL,
  level       ENUM('N5','N4','N3','N2','N1','Any') NOT NULL DEFAULT 'N5',
  color       CHAR(7)      NOT NULL DEFAULT '#E11D2B',
  private     TINYINT(1)   NOT NULL DEFAULT 0,
  invite      CHAR(6)      NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
