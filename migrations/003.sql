-- Each release owns a complete rule copy, including releases based on a public template.
CREATE TABLE engines(
 game TEXT NOT NULL, version TEXT NOT NULL, worker TEXT NOT NULL, contract TEXT NOT NULL CHECK(json_valid(contract)),
 paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1)), PRIMARY KEY(game,version),
 FOREIGN KEY(game,version) REFERENCES releases(game,version)
) STRICT;
CREATE TABLE templates(
 name TEXT PRIMARY KEY, worker TEXT NOT NULL, contract TEXT NOT NULL CHECK(json_valid(contract))
) STRICT;
CREATE TABLE publisher_keys(
 game TEXT PRIMARY KEY, public_key TEXT NOT NULL UNIQUE
) STRICT;
ALTER TABLE matches ADD COLUMN views TEXT CHECK(views IS NULL OR json_valid(views));
