import {standings11} from './standings11.mjs'
// Explicit public fields only. Never copy a record, roster, decision or team object.
export function audience11(s,now=Date.now()){
 const {games,groups,bands,complete}=standings11(s.games,s.records,s.extras,s.rules)
 const names=new Map(s.teams.map(t=>[t.id,t.label]))
 const table=t=>({title:t.title,ready:t.ready,tie:t.tie,rows:t.rows.map(x=>({
  name:names.get(x.id),rank:x.rank,n:x.n,w:x.w,d:x.d,l:x.l,gf:x.gf,ga:x.ga,points:x.points
 }))})
 return {starts:s.starts,scoring:s.rules?[s.rules.win,s.rules.draw,s.rules.loss,...(s.rules.sn==="none"?[]:[s.rules.snWin,s.rules.snLoss])]:[2,1,0],complete,groups:groups.map(table),bands:bands.map(table),games:games.map(g=>{
  const r=s.records[g.no]
  const item={no:g.no,day:g.day,start:g.start,phase:g.rank?g.phase:'Skupina '+g.phase,
   pair:g.pair.map(id=>names.get(id)||id),state:g.blocked?'pending':r?.state||'ready'}
  if(r){
   if(r.sn)item.sn=names.get(g.pair[r.sn==="away"?1:0]);item.score=[r.home,r.away];item.period=r.period
   if(r.timer&&r.state!=='final'){
    item.running=r.timer.since!=null
    item.ms=Math.min(5999999,r.timer.ms+(item.running?Math.max(0,now-r.timer.since):0))
   }
   item.goals=(r.events||[]).filter(e=>e.kind==='goal'&&e.confirmed&&e.time)
    .map(e=>({side:e.side==='home'?0:1,period:e.period,time:e.time}))
  }
  return item
 })}
}
