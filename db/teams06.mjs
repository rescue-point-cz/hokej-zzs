import {economy06,changeLedger} from './economy06.mjs'
// Archive keys and documented appearances from the four HOKEJ ZZS rosters.
// No season-specific terms, participation or contacts carry over.
export const history06=[
 {"key": "bohemia", "label": "HC Bohemia", "years": [2024, 2025, 2026]},
 {"key": "bratislava", "label": "HC Bratislava", "years": [2023, 2024, 2025, 2026]},
 {"key": "jihocesky", "label": "HC Jihočeský kraj", "years": [2023, 2025, 2026]},
 {"key": "jihomoravsky", "label": "HC Jihomoravský kraj", "years": [2023, 2024, 2025, 2026]},
 {"key": "moravskoslezsky", "label": "HC Moravskoslezský kraj", "years": [2023, 2024, 2025, 2026]},
 {"key": "mz", "label": "HC MZ Team", "years": [2025]},
 {"key": "olomoucky", "label": "HC Olomoucký kraj", "years": [2023, 2024, 2025, 2026]},
 {"key": "pardubicky", "label": "HC Pardubický kraj", "years": [2023, 2025, 2026]},
 {"key": "praha", "label": "HC Hlavní město Praha", "years": [2023, 2024, 2025, 2026]},
 {"key": "ustecky", "label": "HC Ústecký kraj", "years": [2023, 2024, 2025, 2026]},
 {"key": "vysocina", "label": "HC Vysočina", "years": [2023, 2024, 2025, 2026]},
 {"key": "zlin-b", "label": "ZZS Zlín B", "years": [2026]},
 {"key": "zlinsky", "label": "HC Zlínský kraj", "years": [2023, 2024, 2025, 2026]},
]
const states={expected:'Předpokládaná účast',asked:'Osloven',talk:'V jednání',confirmed:'Potvrzen',no:'Neúčast',out:'Odstoupil'}
const rosters={waiting:'Čeká se',sent:'Dodána',approved:'Schválena'}
const rules={pending:'K dohodě',include:'Výsledky započítat',exclude:'Pro postup výsledky odečíst'}
const norm=s=>s.toLocaleLowerCase('cs').normalize('NFC').trim().replace(/^(hc|zzs) +/,'').replace(/\s+/g,' ')
const lodgingModes={unknown:'Zatím neurčeno',own:'Tým samostatně',suggested:'Tým podle doporučení',assigned:'Rozděluje pořadatel',resort:'Společný hotel / resort'}
const accommodation={locked:false,lodging:'unknown',hotel:''}

// A leader receives a projected view, never the organizer's planning row.
const contact08={captain:'',captainContact:'',alternate:'',alternateContact:''}
const blank={...contact08,...accommodation,club:'',history:'',lead:'',contact:'',deputy:'',deputyContact:'',billing:'',status:'expected',roster:'waiting',players:null,beds:null,meals:null,kind:'regular',rule:'pending',feeMode:'standard',fee:null}
const regStatus=r=>({confirmed:'confirmed',withdrawn:'out',cancelled:'out',pending:'talk'}[r.status]||'expected')
const inScope=t=>t.status==='confirmed'&&['assigned','resort'].includes(t.lodging)&&t.beds!==0
export async function register06(db,teams){
 const installed=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_teams06'").first()
 const last=installed?await db.prepare('SELECT rev,body FROM velin_teams06 ORDER BY rev DESC LIMIT 1').first():null
 const {items,rate,providers=[],ledger=[]}=last?JSON.parse(last.body):{items:[],rate:18000}
 const rows=items.map(x=>({...blank,...x}))
 // Registration IDs control account access. Never change them via planning.
 for(const t of teams){
  const id='reg:'+t.team
  let row=rows.find(x=>x.id===id)
  if(!row){
   // A later registration replaces a uniquely matching planning placeholder.
   const candidates=rows.filter(x=>!x.id.startsWith('reg:')&&norm(x.label)===norm(t.label))
   if(candidates.length===1&&teams.filter(r=>norm(r.label)===norm(t.label)).length===1){
    row=candidates[0];for(const e of ledger)if(e.team===row.id)e.team=id
    row.id=id
   }
  }
  if(!row){
   const match=history06.find(h=>norm(h.label)===norm(t.label))
   const history=match&&!rows.some(x=>x.history===match.key)?match.key:''
   row={...blank,id,history};rows.push(row)
  }
  row.label=t.label;row.status=regStatus(t)
 }
 const active=rows.filter(x=>!x.id.startsWith('reg:')||teams.some(t=>'reg:'+t.team===x.id))
 const plan=active.map(x=>[x.label,[states[x.status],x.kind==='extra'?'Doplňkový · bez postupu a cen · '+rules[x.rule]:'Řádný','Soupiska · '+rosters[x.roster],'Ubytování · '+lodgingModes[x.lodging],...['Hráči','Lůžka','Jídla'].map((s,i)=>s+' '+([x.players,x.beds,x.meals][i]??'—'))].join(' · ')])
 const {report:finance,summary:economy}=economy06(active,rate,ledger)
 return {rev:last?.rev||0,rate,providers,rows:active,ledger,economy,history:history06,blank,states,rosters,rules,lodgingModes,plan,finance}
}
export async function save06(db,actor,hash,b){
 const teams=(await db.prepare('SELECT team,label,status FROM registrations WHERE year=2027 ORDER BY label,team').all()).results
 const p=await register06(db,teams)
 if(b.rev!==p.rev)return 409
 const ledger=p.ledger
 let rate=p.rate,items=p.rows,providers=p.providers
 const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 if(b.action==='saveFinance'){
  if(b.entry?.task!==undefined){
   const id=b.entry.task
   if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return 400
   if(!await db.prepare('SELECT 1 FROM duties WHERE year=2027 AND team IS NULL AND id=?').bind(id).first())return 400
  }
  const code=changeLedger(ledger,items,b)
  if(code!==200)return code
 }else if(b.action==='removeFinance'){
  const index=ledger.findIndex(e=>e.id===b.id)
  if(index<0)return 409
  ledger.splice(index,1)
 }else if(b.action==='saveLodging'){
  const list=b.providers,allocation=b.allocation
  if(!Array.isArray(list)||list.length>60||!Array.isArray(allocation))return 400
  const names=new Set()
  providers=[]
  for(const entry of list){
   if(!Array.isArray(entry)||entry.length!==2)return 400
   const [name,capacity]=entry
   if(typeof name!=='string'||!name||name!==name.trim()||name.length>100||/[\x00-\x1f]/.test(name)||
      !integer(capacity,9999)||!capacity)return 400
   const key=name.normalize('NFC').toLowerCase().replace(/\s+/g,' ')
   if(names.has(key))return 422
   names.add(key);providers.push([name,capacity])
  }
  const eligible=new Map(items.filter(inScope).map(x=>[x.id,x]))
  const used=providers.map(()=>0)
  for(const slot of allocation){
   if(!Array.isArray(slot)||slot.length!==4)return 400
   const [id,index,lock,unlock]=slot,t=eligible.get(id)
   if(!t)return 409
   if(typeof lock!=='boolean'||typeof unlock!=='boolean'||(index!==-1&&!integer(index,list.length-1)))return 400
   const hotel=index===-1?'':providers[index][0]
   if(t.locked&&!unlock&&(!lock||hotel!==t.hotel))return 409
   if(lock&&!hotel)return 400
   if(hotel){
    if(!t.beds)return 400
    used[index]+=t.beds
    if(used[index]>providers[index][1])return 422
   }
   t.hotel=hotel;t.locked=lock;eligible.delete(id)
  }
  if(eligible.size)return 409
 }else if(b.rate!==undefined){
  if(!integer(b.rate,1000000)||!b.rate)return 400
  rate=b.rate
 }else{
  const x=b.row
  if(!x||Object.keys(x).sort().join()!==Object.keys({...blank,id:'',label:''}).sort().join())return 400
  for(const [k,max] of Object.entries({id:160,hotel:100,label:80,club:80,lead:80,contact:120,deputy:80,deputyContact:120,billing:180,history:40})){
   if(typeof x[k]!=='string'||x[k]!==x[k].trim()||x[k].length>max||/[\x00-\x1f]/.test(x[k]))return 400
  }
  if(b.link){
   const reg=items.find(t=>t.id===b.link&&t.id.startsWith('reg:'))
   const planned=items.find(t=>t.id===x.id&&!t.id.startsWith('reg:'))
   if(!reg||!planned||reg.history&&reg.history!==x.history)return 409
   if(Object.keys(blank).some(k=>!['status','history'].includes(k)&&reg[k]!==blank[k]))return 409
   items=items.filter(t=>t!==planned)
   for(const e of ledger)if(e.team===x.id)e.team=reg.id
   x.id=reg.id;x.label=reg.label;x.status=reg.status
  }
  const prev=items.find(t=>t.id===x.id)
  if(x.id&&!prev)return 409
  // Legacy external lists may be reset to waiting before starting a named roster.
  if(x.id.startsWith('reg:')&&x.roster!==prev.roster){
   if(x.roster!=='waiting'||prev.status!=='confirmed'||(await sheets09(db,actor,true)).some(s=>s.id===x.id))return 409
  }
  if(Object.keys(contact08).some(k=>x[k]!== (prev?.[k]??contact08[k])))return 409
  if(x.locked!==(prev?.locked??false))return 400
  if(prev?.locked&&(x.hotel!==prev.hotel||x.lodging!==prev.lodging||x.beds!==prev.beds||x.status!==prev.status))return 409
  if(x.id.startsWith('reg:')&&(x.label!==prev.label||x.status!==prev.status))return 409
  if(typeof x.lodging!=='string'||!Object.hasOwn(lodgingModes,x.lodging))return 400
  if([x.status,x.roster,x.rule].some(k=>typeof k!=='string'))return 400
  if(!norm(x.label)||!Object.hasOwn(states,x.status)||!Object.hasOwn(rosters,x.roster)||!Object.hasOwn(rules,x.rule)||
   !['regular','extra'].includes(x.kind)||(x.kind==='regular'&&x.rule!=='pending')||
   !['standard','custom','waived','unknown'].includes(x.feeMode)||
   (x.feeMode==='custom'?(!integer(x.fee,1000000)||!x.fee):x.fee!==null)||
   [x.players,x.beds,x.meals].some(n=>n!==null&&!integer(n,999))||
   (x.history&&!history06.some(h=>h.key===x.history)))return 400
  if(items.some(t=>t.id!==x.id&&(norm(t.label)===norm(x.label)||(x.history&&t.history===x.history))))return 422
  if(prev)Object.assign(prev,x)
  else {if(items.length>=120)return 400;items.push({...x,id:crypto.randomUUID()})}
 }
 if(b.action==='saveTeam'){
  for(const [name,cap] of providers){
   const assigned=items.filter(x=>inScope(x)&&x.hotel===name)
   if(assigned.some(x=>!x.beds)||assigned.reduce((n,x)=>n+x.beds,0)>cap)return 422
  }
 }
 await setupTeams06(db)
 const result=await db.prepare(`INSERT INTO velin_teams06(rev,stamp,author,body)
 SELECT ?,unixepoch(),?,? WHERE (SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
 AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles r ON r.account=u.id
 WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND r.year=2027 AND r.role IN ('admin','organizer'))`)
 .bind(p.rev+1,actor.id,JSON.stringify({rate,items,providers,ledger}),p.rev,hash,actor.id).run()
 return result.meta.changes?200:409
}

export async function setupTeams06(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS velin_teams06(rev INTEGER PRIMARY KEY,stamp INTEGER NOT NULL,author TEXT NOT NULL,body TEXT NOT NULL)').run()
}

// Registration is separate from editing a plan. The conditional writes run in one D1 batch.
export async function register08(db,actor,hash,b){
 const confirm=b.action==='confirmTeam'
 if(typeof b.id!=='string'||!b.id||typeof b.code!=='string'||!/^[A-Z0-9]{1,4}$/.test(b.code))return 400
 const teams=(await db.prepare('SELECT team,label,status,code FROM registrations WHERE year=2027 ORDER BY label,team').all()).results
 const p=await register06(db,teams)
 const t=p.rows.find(x=>x.id===b.id)
 if(!t||b.rev!==p.rev||b.label!==t.label||b.status!==t.status||confirm!==t.id.startsWith('reg:'))return 409
 const linked=teams.find(r=>'reg:'+r.team===t.id)
 if(confirm&&(!linked||linked.status!=='pending'||linked.code.toUpperCase()!==b.code))return 409
 if(!confirm&&(!['expected','asked','talk','confirmed'].includes(t.status)||teams.some(r=>r.code.toUpperCase()===b.code||norm(r.label)===norm(t.label))))return 422
 const id=confirm?linked.team:crypto.randomUUID()
 const state=confirm||t.status==='confirmed'?'confirmed':'pending'
 t.status=state==='confirmed'?'confirmed':'talk'
 if(!confirm){
  t.id='reg:'+id
  for(const entry of p.ledger)if(entry.team===b.id)entry.team=t.id
 }
 for(const [name,capacity] of p.providers){
  const atHotel=p.rows.filter(x=>inScope(x)&&x.hotel===name)
  if(atHotel.some(x=>!x.beds)||atHotel.reduce((n,x)=>n+x.beds,0)>capacity)return 422
 }
 await setupTeams06(db)
 const guard=`(SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
 AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles r ON r.account=u.id
 WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND r.year=2027 AND r.role IN ('admin','organizer'))`
 const args=[p.rev,hash,actor.id]
 const writes=confirm?[
  db.prepare(`UPDATE registrations SET status='confirmed',version=version+1
   WHERE year=2027 AND team=? AND status='pending' AND label=? AND upper(code)=? AND ${guard}`)
   .bind(id,t.label,b.code,...args)
 ]:[
  db.prepare(`INSERT INTO teams(id,name) SELECT ?,? WHERE ${guard}
   AND NOT EXISTS(SELECT 1 FROM registrations WHERE year=2027 AND (code=? OR label=?))`)
   .bind(id,t.label,...args,b.code,t.label),
  db.prepare("INSERT INTO registrations(year,team,code,label,status) SELECT 2027,?,?,?,? WHERE changes()=1")
   .bind(id,b.code,t.label,state)
 ]
 const body=JSON.stringify({rate:p.rate,items:p.rows,providers:p.providers,ledger:p.ledger})
 writes.push(db.prepare('INSERT INTO velin_teams06(rev,stamp,author,body) SELECT ?,unixepoch(),?,? WHERE changes()=1').bind(p.rev+1,actor.id,body))
 writes.push(db.prepare('INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,?,? WHERE changes()=1').bind(actor.id,b.action,id))
 const results=await db.batch(writes)
 return results[0].meta.changes===1?200:409
}

async function leaderRows08(db,account){
 const regs=(await db.prepare(`SELECT team,label,status,code FROM registrations WHERE year=2027 ORDER BY label,team`).all()).results
 const ids=new Set((await db.prepare("SELECT team FROM velin_roles WHERE role='leader' AND year=2027 AND account=?").bind(account).all()).results.map(r=>r.team))
 return {plan:await register06(db,regs),selected:regs.filter(r=>ids.has(r.team)&&r.status==='confirmed')}
}
export async function leaderView08(db,account){
 const {plan,selected}=await leaderRows08(db,account)
 return selected.map(r=>{
  const id='reg:'+r.team
  const t=plan.rows.find(x=>x.id===id)
  const {due,paid,status}=plan.economy.fees.find(x=>x.id===id)
  const contacts=Object.fromEntries(Object.keys(contact08).map(k=>[k,t[k]]))
  return {id,code:r.code,label:r.label,history:t.history,rev:plan.rev,contacts,players:t.players,beds:t.beds,meals:t.meals,
   lodging:t.lodging,lodgingModes,locked:!!(t.locked||t.hotel),roster:rosters[t.roster],rosterKey:t.roster,approved:t.roster==='approved',
   fee:{due,paid,status}}
 })
}
export async function saveLeader08(db,actor,hash,b){
 const {plan:p,selected}=await leaderRows08(db,actor.id)
 const reg=selected.find(r=>'reg:'+r.team===b.id)
 if(!reg)return 403
 if(b.rev!==p.rev)return 409
 const row=p.rows.find(t=>t.id===b.id)
 const contacts=b.contacts
 if(!contacts||Object.keys(contacts).sort().join()!==Object.keys(contact08).sort().join())return 400
 for(const key of Object.keys(contact08)){
  const s=contacts[key]
  if(typeof s!=='string'||s!==s.trim()||s.length>(key.endsWith('Contact')?120:80)||/[\x00-\x1f\x7f]/.test(s))return 400
 }
 const {players,beds,meals,lodging}=b
 if([players,beds,meals].some(n=>n!==null&&(!Number.isInteger(n)||n<0||n>999))||
    typeof lodging!=='string'||!Object.hasOwn(lodgingModes,lodging))return 400
 if((row.locked||row.hotel)&&(row.beds!==beds||row.lodging!==lodging))return 409
 if(row.roster==='approved'&&players!==row.players)return 409
 if(!row.locked&&!row.hotel&&['own','suggested'].includes(lodging)&&beds!==0)return 400
 Object.assign(row,contacts,{players,beds,meals,lodging})
 await setupTeams06(db)
 const body=JSON.stringify({rate:p.rate,items:p.rows,providers:p.providers,ledger:p.ledger})
 const [saved]=await db.batch([
  db.prepare(`INSERT INTO velin_teams06(rev,stamp,author,body)
   SELECT ?,unixepoch(),?,? WHERE (SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
    JOIN registrations r ON r.year=a.year AND r.team=a.team JOIN tournaments v ON v.year=r.year
    WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND a.year=2027 AND a.role='leader'
    AND a.team=? AND r.status='confirmed' AND v.phase='open')`)
   .bind(p.rev+1,actor.id,body,p.rev,hash,actor.id,reg.team),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'saveMyTeam',? WHERE changes()=1").bind(actor.id,reg.team)
 ])
 return saved.meta.changes===1?200:409
}

// Private lineups are kept out of planning snapshots and consultant exports.
export async function sheets09(db,actor,manager){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_rosters09'").first())return []
 const rows=await db.prepare(`SELECT s.team,s.rev,s.body FROM velin_rosters09 s
 JOIN registrations r ON r.team=s.team AND r.year=2027 AND r.status='confirmed'
 WHERE ?=1 OR EXISTS(SELECT 1 FROM velin_roles a WHERE a.account=? AND a.role='leader' AND a.year=2027 AND a.team=s.team)`)
 .bind(manager?1:0,actor.id).all()
 return rows.results.map(r=>({id:'reg:'+r.team,rev:r.rev,...JSON.parse(r.body)}))
}
export async function saveSheet09(db,actor,hash,b,manager){
 const {op,id,players,note}=b
 const review=['approve','return'].includes(op)
 if(!review&&!['draft','submit'].includes(op))return 400
 if(!manager&&review)return 403
 const {plan:p,selected}=await leaderRows08(db,actor.id)
 if(!manager&&!selected.some(r=>'reg:'+r.team===id))return 403
 const row=p.rows.find(t=>t.id===id&&id.startsWith('reg:')&&t.status==='confirmed')
 if(!row||p.rev!==b.rev)return 409
 const old=(await sheets09(db,actor,manager)).find(t=>t.id===id)
 if((old?.rev??0)!==b.version)return 409
 const state=old?.state??'draft'
 if(review?(op==='approve'?state!=='sent':!['sent','approved'].includes(state)):!['draft','returned'].includes(state))return 409
 if(!old&&row.roster!=='waiting')return 409
 if(typeof note!=='string'||note.length>300||note!==note.trim()||/[\x00-\x1f\x7f]/.test(note)||(op==='return')!==!!note)return 400
 if(!Array.isArray(players)||players.length>60||review&&players.length||op==='submit'&&!players.length)return 400
 const draft=op==='draft'
 const numbers=new Set()
 let captains=0
 for(const x of players){
  if(!x||Object.keys(x).sort().join()!=='captain,name,num,pos'||typeof x.name!=='string'||!x.name||x.name!==x.name.trim()||
   x.name.length>80||/[\x00-\x1f\x7f]/.test(x.name)||
   (!(draft&&x.num===null)&&(!Number.isInteger(x.num)||x.num<0||x.num>99||numbers.has(x.num)))||
   (!(draft&&x.pos==='')&&!['G','D','F'].includes(x.pos))||typeof x.captain!=='boolean'||(x.captain&&++captains>1))return 400
  numbers.add(x.num)
 }
 const next={players:review?old.players:players,state:({draft:'draft',submit:'sent',approve:'approved',return:'returned'})[op],
  note:op==='draft'?old?.note||'':note}
 row.roster=['approved','sent'].includes(next.state)?next.state:'waiting'
 await setupTeams06(db)
 await db.prepare('CREATE TABLE IF NOT EXISTS velin_rosters09(team TEXT PRIMARY KEY,rev INTEGER NOT NULL,body TEXT NOT NULL)').run()
 const team=id.slice(4)
 const [saved]=await db.batch([
  db.prepare(`INSERT INTO velin_teams06(rev,stamp,author,body)
   SELECT ?,unixepoch(),?,? WHERE (SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?
   AND COALESCE((SELECT rev FROM velin_rosters09 WHERE team=?),0)=?
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
    JOIN registrations r ON r.year=a.year JOIN tournaments v ON v.year=r.year
    WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND a.year=2027
    AND ${manager?"a.role IN ('admin','organizer')":"a.role='leader' AND a.team=r.team"}
    AND r.team=? AND r.status='confirmed' AND v.phase='open')`)
   .bind(p.rev+1,actor.id,JSON.stringify({rate:p.rate,items:p.rows,providers:p.providers,ledger:p.ledger}),p.rev,team,b.version,hash,actor.id,team),
  db.prepare('INSERT OR REPLACE INTO velin_rosters09(team,rev,body) SELECT ?,?,? WHERE changes()=1').bind(team,b.version+1,JSON.stringify(next)),
  db.prepare('INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,?,? WHERE changes()=1').bind(actor.id,'roster09-'+op,team)
 ])
 return saved.meta.changes===1?200:409
}
