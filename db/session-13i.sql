-- TEST 2027, after 13e. Reapplying does not duplicate history.
CREATE TABLE IF NOT EXISTS duty_journal(
 id INTEGER PRIMARY KEY,
 year INTEGER NOT NULL, duty TEXT NOT NULL,
 action TEXT NOT NULL, actor TEXT REFERENCES users, author TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 body TEXT CHECK(body IS NULL OR length(body) BETWEEN 1 AND 400),
 audit_id INTEGER UNIQUE REFERENCES audit_log(id),
 request_id TEXT, assignee TEXT, workgroup TEXT,
 FOREIGN KEY(year,duty) REFERENCES duties(year,id),
 UNIQUE(year,duty,actor,request_id),
 CHECK((action='comment' AND body IS NOT NULL AND actor IS NOT NULL AND request_id IS NOT NULL AND audit_id IS NULL)
 OR (action IN ('assign','accepted','submitted','returned','verified','skipped') AND audit_id IS NOT NULL AND request_id IS NULL))
) STRICT;
CREATE INDEX IF NOT EXISTS duty_timeline ON duty_journal(year,duty,id);

-- Older assignments have no reliable snapshot of the previous destination.
INSERT INTO duty_journal(year,duty,action,actor,author,created_at,audit_id,body)
 SELECT a.year,a.object_id,substr(a.action,8),a.actor,n.name,a.created_at,a.id,
 CASE WHEN a.action='duties.returned' AND d.return_reason IS NOT NULL AND
 a.id=(SELECT max(x.id) FROM audit_log x WHERE x.year=a.year AND x.object_id=a.object_id AND x.action='duties.returned')
 THEN d.return_reason END
 FROM audit_log a JOIN duties d ON d.year=a.year AND d.id=a.object_id
 LEFT JOIN velin_names n ON n.year=a.year AND n.account=a.actor
 WHERE a.year=2027 AND a.action IN ('duties.assign','duties.accepted','duties.submitted','duties.returned','duties.verified','duties.skipped')
 ORDER BY a.id ON CONFLICT(audit_id) DO NOTHING;

CREATE TRIGGER IF NOT EXISTS duty_snapshot_13i AFTER INSERT ON audit_log
 WHEN NEW.year=2027 AND NEW.action IN ('duties.assign','duties.accepted','duties.submitted','duties.returned','duties.verified','duties.skipped')
 BEGIN
 INSERT INTO duty_journal(year,duty,action,actor,author,created_at,audit_id,body,assignee,workgroup)
 SELECT d.year,d.id,substr(NEW.action,8),NEW.actor,n.name,NEW.created_at,NEW.id,
 CASE WHEN NEW.action='duties.returned' THEN d.return_reason END,
 CASE WHEN NEW.action='duties.assign' THEN COALESCE(p.name,d.responsible,'Bez řešitele') END,
 CASE WHEN NEW.action='duties.assign' THEN d.workgroup END
 FROM duties d LEFT JOIN velin_names n ON n.year=d.year AND n.account=NEW.actor
 LEFT JOIN velin_names p ON p.year=d.year AND p.account=d.responsible
 WHERE d.year=NEW.year AND d.id=NEW.object_id;
 END;

CREATE TRIGGER IF NOT EXISTS duty_comment_13i AFTER INSERT ON duty_journal WHEN NEW.action='comment'
 BEGIN
 INSERT INTO audit_log(year,actor,action,object_id) VALUES(NEW.year,NEW.actor,'duties.comment',NEW.duty);
 END;
