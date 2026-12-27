CREATE TABLE velin_sessions (
 digest TEXT PRIMARY KEY CHECK(length(digest)=64),
 account TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
) STRICT;
CREATE INDEX velin_session_expiry ON velin_sessions(expires_at);
CREATE INDEX velin_by_account ON velin_sessions(account);
CREATE TABLE velin_keys(
 account TEXT PRIMARY KEY REFERENCES users ON DELETE CASCADE,
 revision TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))), review_policy INTEGER NOT NULL DEFAULT 0 CHECK(review_policy IN (0,1)),
 review INTEGER NOT NULL DEFAULT 0 CHECK(review IN (0,1)),
 failures INTEGER NOT NULL DEFAULT 0, retry_after INTEGER NOT NULL DEFAULT 0,
 invite TEXT UNIQUE, until_at INTEGER, login TEXT UNIQUE,
 CHECK(invite IS NULL OR length(invite)=64),
 CHECK(login IS NULL OR length(login)=64),
 CHECK((invite IS NULL)=(until_at IS NULL)),
 CHECK(invite IS NULL OR login IS NULL)
) STRICT;
CREATE TABLE velin_crew(
 account TEXT REFERENCES users ON DELETE CASCADE,
 year INTEGER REFERENCES tournaments,
 PRIMARY KEY(account,year)
) STRICT;
CREATE VIEW velin_roles AS SELECT account,year,role,team FROM role_assignments
 UNION ALL SELECT account,year,'crew',NULL FROM velin_crew;
DROP TRIGGER duty_INSERT_guard;
DROP TRIGGER duty_UPDATE_guard;
CREATE TRIGGER duty_INSERT_guard BEFORE INSERT ON duties
 WHEN NOT EXISTS(SELECT 1 FROM duty_templates d WHERE d.id=NEW.template
 AND (d.audience='leader')=(NEW.team IS NOT NULL)
 AND (NEW.responsible IS NULL OR EXISTS(
  SELECT 1 FROM velin_roles a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.responsible
  AND ((a.role='leader' AND a.team=NEW.team) OR (NEW.team IS NULL AND a.role<>'leader')))))
 OR (NEW.checked_by IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM velin_roles a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.checked_by AND a.role IN('admin','organizer')))
 BEGIN SELECT RAISE(ABORT,'invalid assignment'); END;
CREATE TRIGGER duty_UPDATE_guard BEFORE UPDATE ON duties
 WHEN NOT EXISTS(SELECT 1 FROM duty_templates d WHERE d.id=NEW.template
 AND (d.audience='leader')=(NEW.team IS NOT NULL)
 AND (NEW.responsible IS NULL OR EXISTS(
  SELECT 1 FROM velin_roles a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.responsible
  AND ((a.role='leader' AND a.team=NEW.team) OR (NEW.team IS NULL AND a.role<>'leader')))))
 OR (NEW.checked_by IS NOT NULL AND NOT EXISTS(
  SELECT 1 FROM velin_roles a JOIN users u ON a.account=u.id
  WHERE a.year=NEW.year AND u.active=1 AND a.account=NEW.checked_by AND a.role IN('admin','organizer')))
 BEGIN SELECT RAISE(ABORT,'invalid assignment'); END;
CREATE TRIGGER velin_release AFTER UPDATE OF active ON users WHEN NEW.active=0 AND OLD.active=1
 BEGIN UPDATE duties SET responsible=NULL,version=version+1 WHERE year=2027 AND responsible=NEW.id AND state NOT IN ('verified','skipped'); END;
CREATE TRIGGER velin_admin_recovery AFTER UPDATE OF invite ON velin_keys
 WHEN NEW.invite IS NOT NULL AND EXISTS(SELECT 1 FROM role_assignments WHERE account=NEW.account AND year=2027 AND role='admin')
 BEGIN DELETE FROM velin_sessions WHERE account=NEW.account; INSERT INTO audit_log(year,actor,action,object_id) VALUES(2027,NULL,'auth.admin_recovery',NEW.account); END;

CREATE TABLE velin_config(id INTEGER PRIMARY KEY CHECK(id=1),salt TEXT NOT NULL) STRICT;
INSERT INTO velin_config VALUES(1,lower(hex(randomblob(32))));
