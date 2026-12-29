-- Pouze D1 HOKEJ_TEST. Každé potvrzení přidá snímek veřejného kontaktu.
CREATE TABLE IF NOT EXISTS web_organizer_versions (
 year INTEGER NOT NULL REFERENCES tournaments(year),
 revision INTEGER NOT NULL CHECK(revision>0),
 leader TEXT,
 name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
 actor TEXT NOT NULL, created INTEGER NOT NULL DEFAULT (unixepoch()),
 PRIMARY KEY(year,revision)
);
CREATE INDEX IF NOT EXISTS web_organizer_lookup ON web_organizer_versions(year,leader,revision);
