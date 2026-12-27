CREATE TABLE test_probe(id INTEGER PRIMARY KEY CHECK(id=1),marker TEXT NOT NULL CHECK(marker='13c-ok'),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP) STRICT;
CREATE TABLE duty_templates(id TEXT PRIMARY KEY, label TEXT NOT NULL, audience TEXT NOT NULL CHECK(audience IN('leader','organizer','crew')), area TEXT NOT NULL, parent TEXT REFERENCES task_templates) STRICT;
INSERT INTO duty_templates
 SELECT id,name,CASE WHEN owner='Hlavní pořadatel' THEN 'organizer' ELSE 'crew' END,owner,id FROM task_templates;
INSERT INTO duty_templates VALUES
 ('contact','Potvrdit kontakt za tým','leader','Vedoucí týmu','g14'),
 ('registration','Potvrdit účast týmu','leader','Vedoucí týmu','g12'),
 ('payment','Zajistit platbu startovného','leader','Vedoucí týmu','g12'),
 ('roster','Odevzdat soupisku','leader','Vedoucí týmu','g17'),
 ('stay','Upřesnit ubytování a stravu','leader','Vedoucí týmu','g19'),
 ('arrival','Potvrdit čas příjezdu','leader','Vedoucí týmu','g22');
CREATE TABLE duties(year INTEGER REFERENCES tournaments,id TEXT,template TEXT NOT NULL REFERENCES duty_templates,
 team TEXT, responsible TEXT REFERENCES users, workgroup TEXT, due TEXT,
 state TEXT NOT NULL DEFAULT 'open' CHECK(state IN('open','accepted','submitted','verified','returned','skipped')),
 checked_by TEXT REFERENCES users, version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(year,id), FOREIGN KEY(year,team) REFERENCES registrations(year,team),
 CHECK(state<>'verified' OR checked_by IS NOT NULL)) STRICT;
CREATE UNIQUE INDEX one_duty ON duties(year,template,ifnull(team,''));
CREATE INDEX duties_person ON duties(year,responsible,state);
CREATE INDEX duties_team ON duties(year,team,state);
CREATE TRIGGER duty_INSERT_guard BEFORE INSERT ON duties
 WHEN NOT EXISTS(SELECT 1 FROM duty_templates d WHERE d.id=NEW.template
 AND (d.audience='leader')=(NEW.team IS NOT NULL)
 AND (NEW.responsible IS NULL OR EXISTS(
  SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.responsible
  AND ((a.role='leader' AND a.team=NEW.team) OR (NEW.team IS NULL AND a.role<>'leader')))))
 OR (NEW.checked_by IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.checked_by AND a.role IN('admin','organizer')))
 BEGIN SELECT RAISE(ABORT,'invalid assignment'); END;
CREATE TRIGGER duty_UPDATE_guard BEFORE UPDATE ON duties
 WHEN NOT EXISTS(SELECT 1 FROM duty_templates d WHERE d.id=NEW.template
 AND (d.audience='leader')=(NEW.team IS NOT NULL)
 AND (NEW.responsible IS NULL OR EXISTS(
  SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.responsible
  AND ((a.role='leader' AND a.team=NEW.team) OR (NEW.team IS NULL AND a.role<>'leader')))))
 OR (NEW.checked_by IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM role_assignments a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.checked_by AND a.role IN('admin','organizer')))
 BEGIN SELECT RAISE(ABORT,'invalid assignment'); END;
