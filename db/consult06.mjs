// Isolated additions to HOKEJ_TEST. Only an authenticated admin initializes them.
export async function ready(db){
 return !!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='view' AND name='velin_access06'").first()
}
export async function setup(db){
 await db.batch([
  "CREATE TABLE IF NOT EXISTS velin_consult06(account TEXT PRIMARY KEY REFERENCES users(id),year INTEGER NOT NULL CHECK(year=2027))",
  "CREATE TABLE IF NOT EXISTS velin_plan06(rev INTEGER PRIMARY KEY,stamp INTEGER NOT NULL,author TEXT NOT NULL,body TEXT)",
  "CREATE TABLE IF NOT EXISTS velin_notes06(id INTEGER PRIMARY KEY,rev INTEGER NOT NULL REFERENCES velin_plan06(rev),stamp INTEGER NOT NULL,author TEXT NOT NULL,topic TEXT NOT NULL,body TEXT NOT NULL,state INTEGER NOT NULL DEFAULT 0 CHECK(state BETWEEN 0 AND 3),version INTEGER NOT NULL DEFAULT 1,request TEXT NOT NULL,UNIQUE(author,request))",
  "CREATE VIEW IF NOT EXISTS velin_access06 AS SELECT account,year,role,team FROM velin_roles UNION ALL SELECT account,year,'consultant',NULL FROM velin_consult06"
 ].map(q=>db.prepare(q)))
}
