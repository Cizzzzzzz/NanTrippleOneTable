CREATE TABLE users(
 id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL,
 name TEXT NOT NULL, avatar INTEGER NOT NULL, created INTEGER NOT NULL
) STRICT;
CREATE TABLE sessions(
 digest TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
) STRICT;
CREATE INDEX sessions_uid ON sessions(uid);
CREATE TABLE friends(
 sender TEXT NOT NULL REFERENCES users(id), recipient TEXT NOT NULL REFERENCES users(id),
 accepted INTEGER NOT NULL DEFAULT 0, CHECK(sender<>recipient), PRIMARY KEY(sender,recipient)
) STRICT;
CREATE UNIQUE INDEX friend_pair ON friends(min(sender,recipient),max(sender,recipient));
CREATE TABLE releases(
 game TEXT NOT NULL, version TEXT NOT NULL, manifest TEXT NOT NULL CHECK(json_valid(manifest)),
 digest TEXT NOT NULL, active INTEGER NOT NULL, published INTEGER NOT NULL, PRIMARY KEY(game,version)
) STRICT;
CREATE UNIQUE INDEX current_release ON releases(game) WHERE active=1;
CREATE TABLE applications(
 id TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES users(id), manifest TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')), created INTEGER NOT NULL
) STRICT;
CREATE TABLE game_owners(game TEXT PRIMARY KEY, author TEXT NOT NULL REFERENCES users(id)) STRICT;
CREATE TABLE rooms(
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, host TEXT NOT NULL REFERENCES users(id),
 game TEXT, version TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL, closed INTEGER,
 FOREIGN KEY(game,version) REFERENCES releases(game,version)
) STRICT;
CREATE TABLE members(
 uid TEXT PRIMARY KEY REFERENCES users(id), room TEXT NOT NULL REFERENCES rooms(id),
 seat INTEGER CHECK(seat>0), ready INTEGER NOT NULL DEFAULT 0, joined INTEGER NOT NULL,
 seen INTEGER NOT NULL, UNIQUE(room,seat)
) STRICT;
CREATE TABLE invites(
 id TEXT PRIMARY KEY, digest TEXT UNIQUE, room TEXT NOT NULL REFERENCES rooms(id),
 sender TEXT NOT NULL REFERENCES users(id), target TEXT REFERENCES users(id), expires INTEGER NOT NULL,
 remaining INTEGER NOT NULL CHECK(remaining>=0)
) STRICT;
CREATE INDEX invites_room ON invites(room);
CREATE TABLE requests(
 room TEXT NOT NULL REFERENCES rooms(id), uid TEXT NOT NULL REFERENCES users(id),
 expires INTEGER NOT NULL, PRIMARY KEY(room,uid)
) STRICT;
CREATE TABLE chat(
 id INTEGER PRIMARY KEY, room TEXT NOT NULL REFERENCES rooms(id), uid TEXT NOT NULL REFERENCES users(id),
 text TEXT NOT NULL, created INTEGER NOT NULL
) STRICT;
CREATE INDEX room_chat ON chat(room,id);
CREATE TABLE matches(
 id TEXT PRIMARY KEY, room TEXT NOT NULL REFERENCES rooms(id), game TEXT NOT NULL, version TEXT NOT NULL,
 state TEXT NOT NULL CHECK(json_valid(state)), window INTEGER NOT NULL DEFAULT 1,
 created INTEGER NOT NULL, ended INTEGER, reason TEXT,
 FOREIGN KEY(game,version) REFERENCES releases(game,version)
) STRICT;
CREATE UNIQUE INDEX single_match ON matches(room) WHERE ended IS NULL;
CREATE TABLE participants(
 match TEXT NOT NULL REFERENCES matches(id), uid TEXT NOT NULL REFERENCES users(id),
 seat INTEGER NOT NULL, controller TEXT, session TEXT, score INTEGER,
 PRIMARY KEY(match,uid), UNIQUE(match,seat)
) STRICT;
CREATE INDEX history ON participants(uid);
CREATE TABLE receipts(
 match TEXT NOT NULL, uid TEXT NOT NULL, command TEXT NOT NULL, fingerprint TEXT NOT NULL,
 ack TEXT NOT NULL, PRIMARY KEY(match,uid,command),
 FOREIGN KEY(match,uid) REFERENCES participants(match,uid)
) STRICT;
CREATE TABLE saves(
 uid TEXT NOT NULL REFERENCES users(id), game TEXT NOT NULL, slot TEXT NOT NULL, revision INTEGER NOT NULL,
 data TEXT NOT NULL CHECK(json_valid(data)), updated INTEGER NOT NULL, PRIMARY KEY(uid,game,slot)
) STRICT;
