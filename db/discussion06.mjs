// One thread per existing note. Coordinates refer only to a frozen plan revision.
const schema=[
 'CREATE TABLE IF NOT EXISTS velin_topics06(note INTEGER PRIMARY KEY REFERENCES velin_notes06(id),section INTEGER,position INTEGER,recipient TEXT)',
 'CREATE TABLE IF NOT EXISTS velin_events06(note INTEGER REFERENCES velin_notes06(id),version INTEGER,author TEXT,stamp INTEGER,kind TEXT,body TEXT,state INTEGER,PRIMARY KEY(note,version))',
 'CREATE TABLE IF NOT EXISTS velin_reads06(note INTEGER REFERENCES velin_notes06(id),account TEXT,version INTEGER,PRIMARY KEY(note,account))'
]
const approved=`SELECT c.account FROM velin_consult06 c JOIN users u ON u.id=c.account JOIN velin_keys k ON k.account=c.account
 WHERE c.year=2027 AND u.active=1 AND k.review=0 AND k.login IS NOT NULL`
const visible='(?=1 OR n.author=? OR t.recipient=?)'
export async function discussion({db,sql,admin,id,hash,guard,rev,plan,b,reply,valid}){
 const ready=!!await db.prepare("SELECT 1 FROM sqlite_master WHERE name='velin_reads06'").first()
 const access=[Number(admin),id,id]
 if(!b){
  const recipients=admin&&plan?(await db.prepare(approved+' ORDER BY c.account').all()).results.map(x=>x.account):[]
  if(!admin&&!plan)return {notes:[],recipients}
  if(!ready){
   const notes=(await sql('SELECT id,rev,stamp,author,topic,body,state,version FROM velin_notes06 WHERE ?=1 OR author=? ORDER BY id DESC',Number(admin),id).all()).results
   return {notes:notes.map(n=>({...n,events:[],unread:admin||n.version>1})),recipients}
  }
  const scope=' FROM velin_notes06 n LEFT JOIN velin_topics06 t ON t.note=n.id '
  const [threads,events]=await db.batch([
   sql(`SELECT n.id,n.rev,n.stamp,n.author,n.topic,n.body,n.state,n.version,t.section,t.position,t.recipient,r.version AS seen
    ${scope} LEFT JOIN velin_reads06 r ON r.note=n.id AND r.account=? WHERE ${visible} ORDER BY n.id DESC`,id,...access),
   sql(`SELECT e.* ${scope} JOIN velin_events06 e ON e.note=n.id WHERE ${visible} ORDER BY e.version`,...access)
  ])
  const map=new Map(threads.results.map(n=>[n.id,{...n,events:[]}]))
  for(const event of events.results)map.get(event.note).events.push(event)
  for(const n of map.values()){
   const last=n.events.at(-1)
   n.unread=(n.seen||0)<n.version&&(last?last.author!==id:n.author!==id||n.version>1)
  }
  return {notes:[...map.values()],recipients}
 }
 const {action,section,index,body,request,recipient}=b
 const textOK=valid(body)&&body.length<=1200
 const init=async()=>{if(!ready)await db.batch(schema.map(q=>db.prepare(q)))}
 const active=`${guard} AND (SELECT MAX(rev) FROM velin_plan06)=?`
 if(action==='note'||action==='start'){
  if(!plan||b.rev!==rev)return reply(409)
  if(!Number.isInteger(section)||!plan[section]||!Number.isInteger(index)||index< -1||
   index>=plan[section].length||!textOK||typeof request!=='string'||!/^[a-f0-9-]{36}$/.test(request))return reply(400)
  if(admin&&typeof recipient!=='string')return reply(400)
  const topic=['Harmonogram a návody','Týmy v plánu','Finance','Přihlášené týmy','Společné úkoly'][section]+
   (index<0?'':' · '+plan[section][index][0]+([0,4].includes(section)?' · '+plan[section][index][1].split('\n')[0]:''))
  await init()
  const [saved]=await db.batch([
   sql(`INSERT INTO velin_notes06(rev,stamp,author,topic,body,request)
    SELECT ?,unixepoch(),?,?,?,? WHERE ${active} ${admin?'AND ? IN ('+approved+')':''} ON CONFLICT(author,request) DO NOTHING`,
    rev,id,topic,body.trim(),request,hash,id,rev,...(admin?[recipient]:[])),
   sql('INSERT INTO velin_topics06 SELECT id,?,?,? FROM velin_notes06 WHERE changes()=1 AND author=? AND request=?',section,index,admin?recipient:null,id,request)
  ])
  return reply(saved.meta.changes?201:409)
 }
 if(!['reply','decision','state','read'].includes(action)||![b.id,b.version].every(Number.isSafeInteger))return reply(400)
 if(action==='state'&&(!Number.isInteger(b.state)||b.state<0||b.state>3))return reply(400)
 if(['decision','reply'].includes(action)&&!textOK)return reply(400)
 if(!admin&&!plan)return reply(409)
 await init()
 const source=`FROM velin_notes06 n LEFT JOIN velin_topics06 t ON t.note=n.id
  WHERE n.id=? AND n.version=? AND ${visible} AND ${active}`
 const args=[b.id,b.version,...access,hash,id,rev]
 if(action==='read'){
  const saved=await sql(`INSERT INTO velin_reads06 SELECT n.id,?,n.version ${source}
   ON CONFLICT(note,account) DO UPDATE SET version=excluded.version`,id,...args).run()
  return reply(saved.meta.changes?200:409)
 }
 // Optimistic version check and append-only history in one D1 transaction.
 const state=action==='decision'?2:action==='state'?b.state:null
 const [saved]=await db.batch([
  sql(`INSERT INTO velin_events06 SELECT n.id,n.version+1,?,unixepoch(),?,?,COALESCE(?,n.state)
   ${source} ${action==='state'?'':'AND n.state<2'}`,id,action,action==='state'?'':body.trim(),state,...args),
  sql('UPDATE velin_notes06 SET state=COALESCE(?,state),version=version+1 WHERE changes()=1 AND id=? AND version=?',state,b.id,b.version)
 ])
 return reply(saved.meta.changes?200:409)
}
