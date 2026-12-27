CREATE TABLE venues(id TEXT PRIMARY KEY, city TEXT NOT NULL, arena TEXT) STRICT;
CREATE TABLE tournaments(
 year INTEGER PRIMARY KEY CHECK(year BETWEEN 2000 AND 2199), edition INTEGER UNIQUE,
 venue TEXT NOT NULL REFERENCES venues, starts TEXT, ends TEXT, timezone TEXT NOT NULL DEFAULT 'Europe/Prague',
 phase TEXT NOT NULL DEFAULT 'draft' CHECK(phase IN ('draft','open','live','archive')),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN(0,1)),
 fee INTEGER CHECK(fee>=0), plan_count INTEGER CHECK(plan_count BETWEEN 1 AND 999),
 version INTEGER NOT NULL DEFAULT 1,
 CHECK(starts IS NULL OR (date(starts) IS starts AND substr(starts,1,4)=CAST(year AS TEXT))),
 CHECK(ends IS NULL OR (date(ends) IS ends AND starts IS NOT NULL AND ends>=starts))
) STRICT;
CREATE TABLE teams(id TEXT PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name))>0)) STRICT;
CREATE TABLE registrations(
 year INTEGER REFERENCES tournaments, team TEXT REFERENCES teams, code TEXT NOT NULL COLLATE NOCASE,
 label TEXT NOT NULL, leader_contact TEXT, color TEXT, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','confirmed','withdrawn')),
 roster INTEGER NOT NULL DEFAULT 0 CHECK(roster BETWEEN 0 AND 2), estimated_players INTEGER CHECK(estimated_players BETWEEN 0 AND 100),
 fee INTEGER CHECK(fee>=0), published INTEGER NOT NULL DEFAULT 0 CHECK(published IN(0,1)),
 version INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(year,team), UNIQUE(year,code), UNIQUE(year,label),
 CHECK(length(trim(code)) BETWEEN 1 AND 4 AND length(trim(label))>0),
 CHECK(published=0 OR status='confirmed')
) STRICT;
CREATE TABLE users(id TEXT PRIMARY KEY, subject TEXT NOT NULL UNIQUE CHECK(length(trim(subject))>0),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1))) STRICT;
CREATE TABLE role_assignments(
 id INTEGER PRIMARY KEY, account TEXT NOT NULL REFERENCES users, year INTEGER NOT NULL REFERENCES tournaments,
 role TEXT NOT NULL CHECK(role IN ('admin','organizer','finance','sport','leader')),
 team TEXT, CHECK((role='leader')=(team IS NOT NULL)),
 FOREIGN KEY(year,team) REFERENCES registrations(year,team)) STRICT;
CREATE UNIQUE INDEX one_assignment ON role_assignments(account,year,role,ifnull(team,''));
CREATE TABLE players(id TEXT PRIMARY KEY, full_name TEXT NOT NULL CHECK(length(trim(full_name))>0)) STRICT;
CREATE TABLE roster_entries(
 year INTEGER, team TEXT, player TEXT REFERENCES players, jersey INTEGER CHECK(jersey BETWEEN 0 AND 999),
 position TEXT, version INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(year,team,player), UNIQUE(year,team,jersey),
 FOREIGN KEY(year,team) REFERENCES registrations(year,team)) STRICT;
CREATE TABLE accommodation_orders(year INTEGER,team TEXT,night TEXT,beds INTEGER NOT NULL CHECK(beds BETWEEN 0 AND 200),
 PRIMARY KEY(year,team,night), FOREIGN KEY(year,team) REFERENCES registrations(year,team),
 CHECK(night='total' OR date(night) IS night)) STRICT;
CREATE TABLE meal_orders(year INTEGER,team TEXT,day TEXT,meal TEXT, portions INTEGER NOT NULL CHECK(portions>=0),
 PRIMARY KEY(year,team,day,meal), FOREIGN KEY(year,team) REFERENCES registrations(year,team),
 CHECK((day='total' AND meal='total') OR (date(day) IS day AND meal IN('breakfast','lunch','dinner')))) STRICT;
CREATE TABLE audit_log(id INTEGER PRIMARY KEY, year INTEGER NOT NULL REFERENCES tournaments, actor TEXT REFERENCES users,
 action TEXT NOT NULL, object_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
CREATE INDEX audit_year ON audit_log(year,id);
CREATE TABLE imports(year INTEGER PRIMARY KEY REFERENCES tournaments,source TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
