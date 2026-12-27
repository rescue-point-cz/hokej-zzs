CREATE TABLE task_templates(id TEXT PRIMARY KEY, name TEXT NOT NULL, days INTEGER NOT NULL, owner TEXT NOT NULL,
 instructions TEXT, goal TEXT, tip TEXT) STRICT;
CREATE TABLE tasks(
 year INTEGER REFERENCES tournaments,id TEXT, template TEXT REFERENCES task_templates, name TEXT NOT NULL,
 days INTEGER NOT NULL CHECK(days BETWEEN 0 AND 730),owner TEXT NOT NULL,person TEXT,memo TEXT,
 instructions TEXT,goal TEXT,tip TEXT,own_tip TEXT, stage INTEGER NOT NULL DEFAULT 0 CHECK(stage BETWEEN 0 AND 4),
 estimate INTEGER CHECK(estimate>=0), actual INTEGER CHECK(actual>=0), version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(year,id), UNIQUE(year,template)) STRICT;
CREATE INDEX task_stage ON tasks(year,stage,days);
CREATE TABLE sponsors(id TEXT PRIMARY KEY, name TEXT NOT NULL) STRICT;
CREATE TABLE budget_items(year INTEGER REFERENCES tournaments,id TEXT, name TEXT NOT NULL,
 kind INTEGER NOT NULL CHECK(kind IN(0,1,2)),estimate INTEGER CHECK(estimate>=0),actual INTEGER CHECK(actual>=0),
 version INTEGER NOT NULL DEFAULT 1,PRIMARY KEY(year,id)) STRICT;
CREATE TABLE sponsorships(year INTEGER,item TEXT,sponsor TEXT NOT NULL REFERENCES sponsors,
 PRIMARY KEY(year,item),FOREIGN KEY(year,item) REFERENCES budget_items(year,id)) STRICT;
CREATE TABLE payments(year INTEGER,id TEXT,team TEXT NOT NULL,amount INTEGER CHECK(amount>=0),
 state TEXT NOT NULL CHECK(state IN('paid','reversed','unverified')),paid_at TEXT,
 PRIMARY KEY(year,id),FOREIGN KEY(year,team) REFERENCES registrations(year,team),
 CHECK(amount IS NOT NULL OR state='unverified')) STRICT;
CREATE INDEX payments_team ON payments(year,team,state);
CREATE VIEW costs AS SELECT year,'task' AS source,id,estimate,actual FROM tasks WHERE stage<>4
 UNION ALL SELECT year,'item',id,estimate,actual FROM budget_items WHERE kind=2;
