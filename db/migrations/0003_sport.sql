CREATE TABLE match_groups(year INTEGER REFERENCES tournaments,id TEXT,label TEXT NOT NULL,PRIMARY KEY(year,id)) STRICT;
CREATE TABLE matches(year INTEGER REFERENCES tournaments,id TEXT,group_id TEXT,home TEXT NOT NULL,away TEXT NOT NULL,
 starts_at TEXT,home_score INTEGER CHECK(home_score>=0),away_score INTEGER CHECK(away_score>=0),
 state TEXT NOT NULL DEFAULT 'scheduled' CHECK(state IN('scheduled','live','final')),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN(0,1)),version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(year,id),CHECK(home<>away),CHECK((home_score IS NULL)=(away_score IS NULL)),
 CHECK(state!='final' OR home_score IS NOT NULL),
 FOREIGN KEY(year,group_id) REFERENCES match_groups(year,id),
 FOREIGN KEY(year,home) REFERENCES registrations(year,team),FOREIGN KEY(year,away) REFERENCES registrations(year,team)) STRICT;
CREATE TABLE match_events(year INTEGER,game TEXT,id TEXT,team TEXT NOT NULL,player TEXT,
 kind TEXT NOT NULL CHECK(kind IN('goal','assist','penalty','save')),seconds INTEGER CHECK(seconds>=0),
 PRIMARY KEY(year,game,id),FOREIGN KEY(year,game) REFERENCES matches(year,id),
 FOREIGN KEY(year,team) REFERENCES registrations(year,team),
 FOREIGN KEY(year,team,player) REFERENCES roster_entries(year,team,player)) STRICT;
CREATE INDEX event_stats ON match_events(year,team,player,kind);
CREATE TRIGGER check_side BEFORE INSERT ON match_events
 WHEN NOT EXISTS(SELECT 1 FROM matches WHERE year=NEW.year AND id=NEW.game AND NEW.team IN(home,away))
 BEGIN SELECT RAISE(ABORT,'invalid match side'); END;
CREATE TRIGGER check_side_update BEFORE UPDATE ON match_events
 WHEN NOT EXISTS(SELECT 1 FROM matches WHERE year=NEW.year AND id=NEW.game AND NEW.team IN(home,away))
 BEGIN SELECT RAISE(ABORT,'invalid match side'); END;
CREATE TRIGGER lock_sides BEFORE UPDATE OF home,away ON matches
 WHEN EXISTS(SELECT 1 FROM match_events WHERE year=OLD.year AND game=OLD.id AND team NOT IN(NEW.home,NEW.away))
 BEGIN SELECT RAISE(ABORT,'existing events'); END;
