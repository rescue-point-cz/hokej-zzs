// Chronicle and handover drafts never update duties, registrations or a published plan.
const schema=[
 `CREATE TABLE IF NOT EXISTS velin_lessons06(
 id INTEGER PRIMARY KEY, author TEXT NOT NULL, stamp INTEGER NOT NULL, year INTEGER NOT NULL,
 venue TEXT, area TEXT, title TEXT, success TEXT, problem TEXT, solution TEXT, tip TEXT,
 thread INTEGER, event INTEGER, request TEXT, version INTEGER DEFAULT 1,
 UNIQUE(author,request), UNIQUE(author,thread,event))`,
 `CREATE TABLE IF NOT EXISTS velin_handover06(
 id INTEGER PRIMARY KEY, year INTEGER NOT NULL, source TEXT NOT NULL, origin INTEGER NOT NULL,
 title TEXT NOT NULL, instructions TEXT NOT NULL, area TEXT NOT NULL, author TEXT, stamp INTEGER,
 done INTEGER DEFAULT 0, version INTEGER DEFAULT 1, UNIQUE(year,source))`
]
export async function chronicle({db,sql,b,id,hash,admin,guard,plan,rev,valid,reply}){
 const int=Number.isSafeInteger
 const year=y=>int(y)&&y>=2000&&y<=2100
 const text=(s,n)=>valid(s)&&s.length<=n
 const ready=!!await db.prepare("SELECT 1 FROM sqlite_master WHERE name='velin_handover06'").first()
 const init=async()=>{if(!ready)await db.batch(schema.map(q=>db.prepare(q)))}
 const permitted=guard+(admin?'':' AND (SELECT MAX(rev) FROM velin_plan06)=?')
 const auth=admin?[hash,id]:[hash,id,rev]
 if(!admin&&(!plan||b.rev!==rev))return reply(409)
 if(b.action==='book'){
  const lessons=ready?(await sql(`SELECT * FROM velin_lessons06 WHERE (?=1 OR author=?) AND ${permitted} ORDER BY year DESC,id DESC`,Number(admin),id,...auth).all()).results:[]
  const drafts=ready&&admin?(await sql(`SELECT * FROM velin_handover06 WHERE ${guard} ORDER BY year DESC,id DESC`,...auth).all()).results:[]
  const duties=admin?(await sql(`SELECT d.id,t.label,t.area,r.label AS club,p.instructions FROM duties d JOIN duty_templates t ON d.template=t.id
   LEFT JOIN registrations r ON r.year=d.year AND d.team=r.team LEFT JOIN task_templates p ON p.id=t.parent
   WHERE d.year=2027 AND ${guard} ORDER BY t.label,d.id`,...auth).all()).results:[]
  return reply(200,{account:id,lessons,drafts,duties})
 }
 const saved=async stmt=>reply((await stmt.run()).meta.changes?200:409)
 if(b.action==='lesson'){
  const fields=['venue','area','title','success','problem','solution','tip']
  if(!year(b.year)||fields.some((k,i)=>typeof b[k]!=='string'||b[k].length>[100,80,240,900,900,900,1200][i]||
    (b[k].trim()&&!valid(b[k])))||!b.title.trim()||!b.tip.trim()||!b.area.trim()||
    typeof b.request!=='string'||!/^[a-f0-9-]{36}$/.test(b.request))return reply(400)
  const values=fields.map(k=>b[k].trim())
  if(b.id!=null){
   if(!int(b.id)||!int(b.version)||!ready)return reply(409)
   return saved(sql(`UPDATE velin_lessons06 SET year=?,venue=?,area=?,title=?,success=?,problem=?,solution=?,tip=?,stamp=unixepoch(),version=version+1
    WHERE id=? AND version=? AND author=? AND ${permitted}`,b.year,...values,b.id,b.version,id,...auth))
  }
  if(b.thread!=null){
   if(!int(b.thread)||!int(b.event)||!await db.prepare("SELECT 1 FROM sqlite_master WHERE name='velin_events06'").first())return reply(400)
   const event=await sql(`SELECT 1 FROM velin_events06 e JOIN velin_notes06 n ON n.id=e.note LEFT JOIN velin_topics06 t ON t.note=n.id
    WHERE e.kind='decision' AND e.note=? AND e.version=? AND (?=1 OR n.author=? OR t.recipient=?)`,b.thread,b.event,Number(admin),id,id).first()
   if(!event)return reply(409)
  }
  await init()
  return saved(sql(`INSERT INTO velin_lessons06(author,stamp,year,venue,area,title,success,problem,solution,tip,thread,event,request)
   SELECT ?,unixepoch(),?,?,?,?,?,?,?,?,?,?,? WHERE ${permitted} ON CONFLICT DO NOTHING`,
   id,b.year,...values,b.thread??null,b.thread==null?null:b.event,b.request,...auth))
 }
 if(!admin)return reply(403)
 if(b.action==='handover'){
  if(!year(b.year)||b.year<2027||!text(b.title,240)||!text(b.instructions,5000))return reply(400)
  let origin,source,area
  if(b.type==='lesson'&&int(b.source)&&ready){
   const item=await sql('SELECT year,area,version FROM velin_lessons06 WHERE id=?',b.source).first()
   if(!item||item.version!==b.version)return reply(409)
   origin=item.year;area=item.area;source='lesson:'+b.source
  }else if(b.type==='task'&&text(b.source,200)){
   const task=await sql('SELECT t.area FROM duties d JOIN duty_templates t ON d.template=t.id WHERE d.year=2027 AND CAST(d.id AS TEXT)=?',b.source).first()
   if(!task)return reply(409)
   origin=2027;area=task.area;source='task:'+b.source
  }else return reply(400)
  if(b.year<=origin)return reply(400)
  await init()
  return saved(sql(`INSERT INTO velin_handover06(year,source,origin,title,instructions,area,author,stamp)
   SELECT ?,?,?,?,?,?,?,unixepoch() WHERE ${guard} ${b.type==='lesson'?'AND EXISTS(SELECT 1 FROM velin_lessons06 WHERE id=? AND version=?)':''}
   ON CONFLICT DO NOTHING`,b.year,source,origin,b.title.trim(),b.instructions.trim(),area||'Organizace',id,...auth,...(b.type==='lesson'?[b.source,b.version]:[])))
 }
 if(!ready||!int(b.id)||!int(b.version))return reply(409)
 const where='WHERE id=? AND version=? AND '+guard,args=[b.id,b.version,...auth]
 if(b.action==='checkDraft')return saved(sql('UPDATE velin_handover06 SET done=1-done,version=version+1 '+where,...args))
 if(b.action==='removeDraft')return saved(sql('DELETE FROM velin_handover06 '+where,...args))
 return reply(400)
}
