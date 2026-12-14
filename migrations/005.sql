-- Compatibility: leave release, participant, room and match identities intact.
CREATE TABLE game_ops(
 game TEXT PRIMARY KEY, mode TEXT NOT NULL CHECK(mode IN ('online','draining','maintenance','offline')),
 revision INTEGER NOT NULL DEFAULT 0, deadline INTEGER, notice TEXT NOT NULL DEFAULT '',
 target TEXT, job TEXT, cleaned INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO game_ops(game,mode,revision)
 SELECT game,CASE WHEN max(active)=1 THEN 'online' ELSE 'offline' END,1 FROM releases GROUP BY game;
CREATE TABLE release_checks(
 game TEXT NOT NULL, version TEXT NOT NULL, digest TEXT NOT NULL, compatibility TEXT,
 verified INTEGER, exposed INTEGER, cover TEXT, PRIMARY KEY(game,version),
 FOREIGN KEY(game,version) REFERENCES releases(game,version)
) STRICT;
-- Previous versions were published under v1. Recheck before any future promotion.
INSERT INTO release_checks(game,version,digest,exposed)
 SELECT game,version,digest,published FROM releases;
UPDATE release_checks AS c SET cover=(
  SELECT json_extract(e.value,'$.sha256') FROM bundles b
  JOIN resource_packs p ON p.bundle=b.id, json_each(p.manifest,'$.entries') e
  WHERE b.game=c.game AND b.version=c.version AND json_extract(e.value,'$.path')='boot/cover.webp'
);
CREATE TABLE deployment_events(
 seq INTEGER PRIMARY KEY, game TEXT NOT NULL, revision INTEGER NOT NULL, kind TEXT NOT NULL,
 created INTEGER NOT NULL, actor TEXT NOT NULL, request TEXT, details TEXT NOT NULL,
 UNIQUE(game,request)
) STRICT;
CREATE INDEX deployment_history ON deployment_events(game,seq);
CREATE INDEX bound_rooms ON rooms(game,id) WHERE closed IS NULL;
CREATE INDEX live_matches_game ON matches(game,room) WHERE ended IS NULL;
ALTER TABLE matches ADD COLUMN termination TEXT;
-- Runtime configuration used by the local operator process when its environment is incomplete.
CREATE TABLE release_site(singleton INTEGER PRIMARY KEY CHECK(singleton=1), origin TEXT NOT NULL) STRICT;
