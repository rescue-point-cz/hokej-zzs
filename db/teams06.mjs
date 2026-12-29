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
const accommodation={lodging:'unknown',hotel:''}
const blank={...accommodation,club:'',history:'',lead:'',contact:'',billing:'',status:'expected',roster:'waiting',players:null,beds:null,meals:null,kind:'regular',rule:'pending',feeMode:'standard',fee:null}
const regStatus=r=>({confirmed:'confirmed',cancelled:'out',pending:'talk'}[r.status]||'expected')
export async function register06(db,teams){
 const installed=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_teams06'").first()
 const last=installed?await db.prepare('SELECT rev,body FROM velin_teams06 ORDER BY rev DESC LIMIT 1').first():null
 const {items,rate}=last?JSON.parse(last.body):{items:[],rate:18000}
 const rows=items.map(x=>({...accommodation,...x}))
 // Registration IDs control account access. Never change them via planning.
 for(const t of teams){
  const id='reg:'+t.team
  let row=rows.find(x=>x.id===id)
  if(!row){
   // A later registration replaces a uniquely matching planning placeholder.
   const candidates=rows.filter(x=>!x.id.startsWith('reg:')&&norm(x.label)===norm(t.label))
   if(candidates.length===1&&teams.filter(r=>norm(r.label)===norm(t.label)).length===1){
    row=candidates[0];row.id=id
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
 const confirmed=active.filter(x=>x.status==='confirmed')
 const amount=x=>x.feeMode==='standard'?rate:x.feeMode==='waived'?0:x.fee
 const sum=confirmed.reduce((n,x)=>n+(amount(x)??0),0)
 const unknown=confirmed.filter(x=>amount(x)==null).length
 const plan=active.map(x=>[x.label,[states[x.status],x.kind==='extra'?'Doplňkový · bez postupu a cen · '+rules[x.rule]:'Řádný','Soupiska · '+rosters[x.roster],'Ubytování · '+lodgingModes[x.lodging],...['Hráči','Lůžka','Jídla'].map((s,i)=>s+' '+([x.players,x.beds,x.meals][i]??'—'))].join(' · ')])
 const cash=n=>n.toLocaleString('cs-CZ')+' Kč'
 const finance=[['Plán startovného · '+cash(sum),'Potvrzeno '+confirmed.length+' · neurčená sazba '+unknown+' · úhrady nejsou součástí plánu.'],...confirmed.map(x=>['Startovné · '+x.label,amount(x)==null?'K dohodě':amount(x)===0?'Osvobozeno':cash(amount(x))])]
 return {rev:last?.rev||0,rate,rows:active,history:history06,blank,states,rosters,rules,lodgingModes,plan,finance}
}
export async function save06(db,actor,hash,b){
 const teams=(await db.prepare('SELECT team,label,status FROM registrations WHERE year=2027 ORDER BY label,team').all()).results
 const p=await register06(db,teams)
 if(b.rev!==p.rev)return 409
 let rate=p.rate,items=p.rows
 const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 if(b.rate!==undefined){
  if(!integer(b.rate,1000000)||!b.rate)return 400
  rate=b.rate
 }else{
  const x=b.row
  if(!x||Object.keys(x).sort().join()!==Object.keys({...blank,id:'',label:''}).sort().join())return 400
  for(const [k,max] of Object.entries({id:160,hotel:100,label:80,club:80,lead:80,contact:120,billing:180,history:40})){
   if(typeof x[k]!=='string'||x[k]!==x[k].trim()||x[k].length>max||/[\x00-\x1f]/.test(x[k]))return 400
  }
  if(b.link){
   const reg=items.find(t=>t.id===b.link&&t.id.startsWith('reg:'))
   const planned=items.find(t=>t.id===x.id&&!t.id.startsWith('reg:'))
   if(!reg||!planned||reg.history&&reg.history!==x.history)return 409
   if(Object.keys(blank).some(k=>!['status','history'].includes(k)&&reg[k]!==blank[k]))return 409
   items=items.filter(t=>t!==planned)
   x.id=reg.id;x.label=reg.label;x.status=reg.status
  }
  const prev=items.find(t=>t.id===x.id)
  if(x.id&&!prev)return 409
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
 await setupTeams06(db)
 const result=await db.prepare(`INSERT INTO velin_teams06(rev,stamp,author,body)
 SELECT ?,unixepoch(),?,? WHERE (SELECT COALESCE(MAX(rev),0) FROM velin_teams06)=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
 AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles r ON r.account=u.id
 WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND r.year=2027 AND r.role IN ('admin','organizer'))`)
 .bind(p.rev+1,actor.id,JSON.stringify({rate,items}),p.rev,hash,actor.id).run()
 return result.meta.changes?200:409
}

export async function setupTeams06(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS velin_teams06(rev INTEGER PRIMARY KEY,stamp INTEGER NOT NULL,author TEXT NOT NULL,body TEXT NOT NULL)').run()
}
