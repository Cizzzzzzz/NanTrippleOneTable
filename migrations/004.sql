-- Public metadata only. No image, audio or font bytes in SQLite.
CREATE TABLE resource_packs(
 bundle TEXT PRIMARY KEY REFERENCES bundles(id),
 manifest TEXT NOT NULL CHECK(json_valid(manifest))
) STRICT;
CREATE TABLE resource_objects(
 game TEXT NOT NULL, name TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes>0),
 PRIMARY KEY(game,name)
) STRICT;
