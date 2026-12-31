// Provisional TEST rules. The same calculation runs in the desk and in the Worker.
export function standings11(games,records,extras=[],profile){
 const prelim=games.filter(g=>!g.rank),finals=games.filter(g=>g.rank)
 const frozen=finals.map(g=>records[g.no]?.eligibility).find(Boolean)
 const rules=new Map((frozen||extras).map(x=>[x.id,x.rule]))
 function table(title,fixtures,ids,offset=0,placement=false){
  const done=fixtures.filter(g=>records[g.no]?.state==='final')
  const complete=done.length===fixtures.length
  const anchor=fixtures[0].no
  const token=fixtures.map(g=>records[g.no]?.v||0).join('.')
  const signature=JSON.stringify([done.map(g=>[g.no,records[g.no].finished||0]),ids.map(id=>rules.get(id))])
  const prior=records[anchor]?.decision
  const decision=prior?.signature===signature?prior:null
  const eligible=id=>placement||!rules.has(id)
  const pending=!placement&&ids.some(id=>rules.get(id)==='pending')
  const valid=done.filter(g=>placement||g.pair.every(id=>rules.get(id)!=='exclude'))
  function totals(id,subset){
   const row={id,w:0,d:0,l:0,gf:0,ga:0,n:0,points:0,penalty:0,extra:!eligible(id)}
   for(const g of valid){
    const i=g.pair.indexOf(id)
    if(i<0||subset&&!subset.has(g.pair[1-i]))continue
    const r=records[g.no],a=i?r.away:r.home,b=i?r.home:r.away
    row.n++;row.gf+=a;row.ga+=b
    const sn=profile&&r.sn
    const win=sn?sn===(i?'away':'home'):a>b
    if(win){row.w++;row.points+=sn?profile.snWin:profile?.win??2}
    else if(a===b&&!sn){row.d++;row.points+=profile?.draw??1}
    else{row.l++;row.points+=sn?profile.snLoss:profile?.loss??0}
    if(profile?.tie==='fair')for(const e of r.events||[])if(e.kind==='penalty'&&e.side===(i?'away':'home'))row.penalty+=e.minutes
   }

   return row
  }
  const rows=ids.map(id=>totals(id))
  for(const row of rows){
   const tied=new Set(rows.filter(x=>x.extra===row.extra&&x.points===row.points).map(x=>x.id))
   const mini=totals(row.id,tied)
   const overall=[row.gf-row.ga,row.gf],head=[mini.points,mini.gf-mini.ga,mini.gf]
   row.key=[Number(!row.extra),row.points,...(profile?.tie==='diff'?[...overall,...head]:profile?.tie==='fair'?[mini.points,...overall,-row.penalty]:[...head,...overall])]
  }
  function cmp(a,b){
   for(let i=0;i<a.key.length;i++)if(a.key[i]!==b.key[i])return b.key[i]-a.key[i]
   return 0
  }
  rows.sort(cmp)
  rows.forEach((row,i)=>{
   row.block=rows.findIndex(x=>!cmp(row,x))
   row.tied=!row.extra&&rows.some(x=>x!==row&&!cmp(x,row))
   row.rank=row.extra?null:offset+row.block+1
  })
  if(decision){
   rows.sort((a,b)=>cmp(a,b)||decision.ids.indexOf(a.id)-decision.ids.indexOf(b.id))
   rows.forEach((row,i)=>{if(!row.extra)row.rank=offset+i+1})
  }
  const tie=complete&&!pending&&!decision&&rows.some(row=>row.tied)
  return {title,rows,complete,tie,pending,decision,anchor,signature,token,done:done.length,total:fixtures.length,ready:complete&&!pending&&!tie}
 }
 const groups=[...new Set(prelim.map(g=>g.phase))].sort().map(letter=>{
  const fixtures=prelim.filter(g=>g.phase===letter)
  return table('Skupina '+letter,fixtures,[...new Set(fixtures.flatMap(g=>g.pair))])
 })
 const slots=new Map()
 groups.forEach((t,i)=>{
  if(t.ready)for(const row of t.rows)if(!row.extra)slots.set(row.rank+'. ze skupiny '+'ABC'[i],row.id)
 })
 const settled=groups.every(t=>t.ready)
 const resolved=games.map(g=>{
  if(!g.rank)return g
  const pair=g.pair.map(slot=>slots.get(slot))
  const blocked=!settled||pair.some(id=>id===undefined)
  return {...g,blocked,pair:pair.map((id,i)=>id??g.pair[i])}
 })
 const bands=[]
 if(settled)for(let rank=1;rank<=groups[0].rows.length;rank++){
  const fixtures=resolved.filter(g=>g.rank===rank)
  if(fixtures.some(g=>g.blocked))continue
  bands.push(table(fixtures[0].phase,fixtures,[...new Set(fixtures.flatMap(g=>g.pair))],(rank-1)*groups.length,true))
 }
 return {groups,bands,games:resolved,frozen:!!frozen,settled,complete:bands.length===groups[0].rows.length&&bands.every(t=>t.ready)}
}
export function decision11(t,r,event){
 if(!t?.tie||!event||event.token!==t.token||typeof event.reason!=='string'||event.reason.trim().length<3||
    event.reason.length>120||/[\x00-\x1f]/.test(event.reason)||!Array.isArray(event.order)||event.order.length!==t.rows.length||
    new Set(event.order).size!==t.rows.length||!event.order.every((x,i)=>Number.isInteger(x)&&t.rows[x]?.block===t.rows[i].block))return null
 return {...r,v:r.v+1,decision:{ids:event.order.map(i=>t.rows[i].id),signature:t.signature,reason:event.reason.trim()}}
}
