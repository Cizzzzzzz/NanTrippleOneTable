ALTER TABLE applications ADD COLUMN bundle TEXT;
CREATE TABLE bundles(
 id TEXT PRIMARY KEY, game TEXT NOT NULL, version TEXT NOT NULL, files TEXT NOT NULL CHECK(json_valid(files)),
 UNIQUE(game,version), FOREIGN KEY(game,version) REFERENCES releases(game,version)
) STRICT;
CREATE TABLE save_counters(
 uid TEXT NOT NULL REFERENCES users(id), game TEXT NOT NULL, revision INTEGER NOT NULL,
 PRIMARY KEY(uid,game)
) STRICT;
INSERT INTO save_counters SELECT uid,game,max(revision) FROM saves GROUP BY uid,game;
