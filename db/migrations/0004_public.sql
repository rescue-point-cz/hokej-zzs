CREATE TABLE publications(
 year INTEGER,team TEXT,player TEXT,purpose TEXT CHECK(purpose IN('card','stats')),
 display_name TEXT NOT NULL CHECK(length(trim(display_name)) BETWEEN 1 AND 70),
 basis TEXT NOT NULL CHECK(basis IN('consent','legitimate_interest')),
 evidence_ref TEXT NOT NULL CHECK(length(trim(evidence_ref))>0),notice_ref TEXT NOT NULL CHECK(length(trim(notice_ref))>0),
 reviewer TEXT NOT NULL REFERENCES users, approved_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 revoked_at INTEGER, CHECK(expires_at>approved_at),
 PRIMARY KEY(year,team,player,purpose), FOREIGN KEY(year,team,player) REFERENCES roster_entries(year,team,player)) STRICT;
CREATE VIEW public_teams AS
 SELECT r.year,r.team,r.code,r.label FROM registrations r JOIN tournaments t USING(year)
 WHERE t.published=1 AND t.phase<>'draft' AND r.status='confirmed' AND r.published=1;
CREATE VIEW public_matches AS
 SELECT m.year,m.id,m.home,m.away,m.starts_at,m.state,m.home_score,m.away_score
 FROM matches m JOIN public_teams h ON (h.year,h.team)=(m.year,m.home)
 JOIN public_teams a ON (a.year,a.team)=(m.year,m.away) WHERE m.published=1;
CREATE VIEW eligible_internal AS
 SELECT p.year,p.team,p.player,p.display_name,p.purpose FROM publications p
 JOIN public_teams USING(year,team) JOIN registrations r USING(year,team)
 WHERE r.roster=2 AND p.revoked_at IS NULL AND p.approved_at<=unixepoch() AND p.expires_at>unixepoch();
CREATE VIEW public_cards AS
 SELECT e.year,t.label AS team,e.display_name,r.jersey,r.position FROM eligible_internal e
 JOIN roster_entries r USING(year,team,player) JOIN public_teams t USING(year,team)
 WHERE e.purpose='card';
CREATE VIEW public_stats AS
 SELECT e.year,t.label AS team,e.display_name,
 sum(CASE WHEN x.kind='goal' THEN 1 ELSE 0 END) AS goals,
 sum(CASE WHEN x.kind='assist' THEN 1 ELSE 0 END) AS assists
 FROM eligible_internal e JOIN public_teams t USING(year,team)
 JOIN match_events x USING(year,team,player) JOIN public_matches m ON (m.year,m.id)=(x.year,x.game)
 WHERE e.purpose='stats' AND m.state IN('live','final')
 GROUP BY e.year,e.team,e.player,e.display_name,t.label;
CREATE TRIGGER review_insert BEFORE INSERT ON publications
 WHEN NOT EXISTS(SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
 WHERE a.year=NEW.year AND a.role IN('admin','organizer') AND u.active=1 AND u.id=NEW.reviewer)
 BEGIN SELECT RAISE(ABORT,'invalid reviewer'); END;
CREATE TRIGGER review_update BEFORE UPDATE ON publications
 WHEN NEW.revoked_at IS NULL AND NOT EXISTS(SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
 WHERE a.year=NEW.year AND a.role IN('admin','organizer') AND u.active=1 AND u.id=NEW.reviewer)
 BEGIN SELECT RAISE(ABORT,'invalid reviewer'); END;
