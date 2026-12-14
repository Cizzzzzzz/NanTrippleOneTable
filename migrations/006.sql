-- Publisher requests are hints only. The updater trusts the signed channel and the pinned publisher key.
CREATE TABLE delivery_requests (
  game TEXT PRIMARY KEY REFERENCES publisher_keys(game),
  issued INTEGER NOT NULL, requested INTEGER NOT NULL, pending INTEGER NOT NULL CHECK(pending IN (0,1))
) STRICT;
CREATE TABLE delivery_channel (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  generation INTEGER NOT NULL, digest TEXT NOT NULL, checked INTEGER NOT NULL
) STRICT;
CREATE TABLE delivery_jobs (
  game TEXT PRIMARY KEY, generation INTEGER NOT NULL, target TEXT NOT NULL, state TEXT NOT NULL,
  updated INTEGER NOT NULL, retry INTEGER, detail TEXT NOT NULL
) STRICT;
