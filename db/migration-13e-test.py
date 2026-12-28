"""Fresh in-memory SQLite fixture with the 13d TEST guard names."""
import sqlite3
from pathlib import Path
db = sqlite3.connect(':memory:')
db.execute('PRAGMA foreign_keys=ON')
for file in sorted(Path('migrations').glob('*.sql')):
    db.executescript(file.read_text())
sql = Path('session-13d.sql').read_text()
for action in ('INSERT','UPDATE'):
    old = 'duty_'+action+'_guard'
    sql = sql.replace('CREATE TRIGGER '+old+' ', 'CREATE TRIGGER '+old+'_v2 ')
db.executescript(sql)
db.executescript("""
INSERT INTO users(id,subject) VALUES ('radek','mock:admin'),('test-petr','mock:crew');
INSERT INTO role_assignments(account,year,role) VALUES ('radek',2027,'admin');
INSERT INTO velin_crew(account,year) VALUES ('test-petr',2027);
INSERT INTO duties(year,id,template) SELECT 2027,id,id FROM duty_templates WHERE audience<>'leader';
UPDATE duties SET state='verified',checked_by='radek' WHERE rowid IN (SELECT rowid FROM duties LIMIT 2);
UPDATE duties SET responsible='test-petr' WHERE rowid=(SELECT min(rowid) FROM duties);
""")
def snapshot():
    return db.execute('SELECT id,responsible,checked_by,state,version FROM duties ORDER BY id').fetchall()
before=snapshot()
assert len(before)==61 and sum(d[3]=='verified' for d in before)==2
db.executescript(Path('session-13e.sql').read_text())
assert snapshot()==before
assert dict(db.execute('SELECT account,name FROM velin_names'))=={'test-petr':'Petr','radek':'Radek'}
assert db.execute('PRAGMA foreign_key_check').fetchall()==[]
assert db.execute('PRAGMA quick_check').fetchone()==('ok',)
print('PASS 13e migration, names and 61 tasks including 2 verified')
