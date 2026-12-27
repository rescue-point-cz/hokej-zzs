// Local conversion for a reviewed 2027 snapshot only. Never assign rights from client data.
export function plan(snapshot) {
 const v=snapshot['hokej-zzs-11b-demo-2027-v1']
 const app=snapshot['hokej-zzs-local-teams-v1']??[]
 const years=snapshot['hokej-zzs-local-years-v1']??[]
 const pending=[]
 if(!v||v.version!==2||v.start!=='2027-04-19'||!Array.isArray(v.tasks)||!Array.isArray(v.teams)) throw Error('Review Velín version/date')
 for(const y of years) pending.push({type:'review-year',...y,city:y.year===2025?'Klášterec nad Ohří':y.city})
 if(snapshot['hokej-zzs-prep-checklist-v1'])pending.push({type:'review-checklist',data:snapshot['hokej-zzs-prep-checklist-v1']})
 const rows=[]
 function add(table,...values){rows.push([table,values.map(x=>x??null)])}
 const norm=s=>s.normalize('NFC').trim().toLocaleLowerCase('cs')
 const seen=new Set()
 for(const t of v.teams){
  const id='2027-'+t.code.toUpperCase()
  if(seen.has(norm(t.name)))throw Error('Duplicate team')
  seen.add(norm(t.name))
  const match=app.filter(a=>a.year===2027&&norm(a.name)===norm(t.name))
  const status=t.yes?'confirmed':'pending'
  if(match.length>1||match.some(a=>a.status!==status))throw Error('Conflicting registration')
  add('teams',id,t.name)
  // Historical counters and approval are not a verified list of players.
  add('registrations',2027,id,t.code,t.name,match[0]?.leader,t.color,status,0,t.players,t.fee,0,1)
  if(t.roster)pending.push({type:'review-roster',id,oldState:t.roster})
  add('accommodation_orders',2027,id,'total',t.beds??0)
  add('meal_orders',2027,id,'total','total',t.food??0)
  if(t.paid)add('payments',2027,id,id,t.fee??v.fee,'unverified',null)
 }
 for(const t of app)if(t.year!==2027||!seen.has(norm(t.name)))pending.push({type:'unmatched',data:t})
 v.tasks.forEach((t,i)=>add('tasks',2027,'t'+i,null,t.name,t.days,t.owner,t.person,t.memo,t.how,t.goal,t.tip,t.ownTip,
  t.skip?4:t.done?3:Number(t.stage??0),t.estimate,t.actual,1))
 ;(v.entries??[]).forEach((e,i)=>add('budget_items',2027,'b'+i,e.name,e.kind,e.estimate,e.actual,1))
 return {rows,pending,fee:v.fee??null,count:v.planCount??null}
}
export async function importLocal(db,snapshot){
 const p=plan(snapshot)
 const batch=[db.prepare(`INSERT INTO imports(year,source) VALUES(2027,
 (SELECT 'local-v2' FROM tournaments WHERE year=2027 AND phase='draft' AND version=1
 AND NOT EXISTS(SELECT 1 FROM registrations WHERE year=2027)
 AND NOT EXISTS(SELECT 1 FROM tasks WHERE year=2027)
 AND NOT EXISTS(SELECT 1 FROM budget_items WHERE year=2027)))`),db.prepare("UPDATE tournaments SET fee=?,plan_count=?,version=version+1 WHERE year=2027").bind(p.fee,p.count)]
 for(const [table,values] of p.rows)batch.push(db.prepare('INSERT INTO '+table+' VALUES('+values.map(()=>'?').join(',')+')').bind(...values))
 await db.batch(batch)
 return p.pending
}
