// Aggregate the latest version only. The roster has no permanent player ID.
export function stats11(games,records,filter='',live=false){
 const rows=new Map(),summary={games:0,goals:0,unknown:0,unconfirmed:0,empty:0,noKeeper:0,teamMinutes:0}
 for(const g of games){
  const r=records[g.no]
  if(!r||g.blocked||(!live&&r.state!=='final')||(filter&&!g.pair.includes(filter)))continue
  summary.games++
  const lineups=g.pair.map((team,i)=>{
   const players=new Map()
   for(const p of r.squads?.[i]||[]){
    const key=JSON.stringify([team,p.num,p.name.normalize('NFC').trim().toLowerCase()])
    if(!rows.has(key))rows.set(key,{team,num:p.num,name:p.name,sheets:0,goals:0,assists:0,points:0,minutes:0,keeper:false,appearances:0,against:0})
    const row=rows.get(key)
    row.sheets++
    if(p.pos==='G')row.keeper=true
    players.set(p.num,row)
   }
   return players
  })
  const seen=new Set(),goalies=[],remaining=[r.home,r.away]
  for(const e of r.events||[]){
   const i=e.side==='home'?0:1,player=lineups[i].get(e.player)
   const own=!filter||filter===g.pair[i],opponent=!filter||filter===g.pair[1-i]
   if(e.kind==='keeper'){
    goalies[i]=e.player===null?null:player
    if(player&&!seen.has(player)){seen.add(player);player.appearances++}
   }else if(e.kind==='penalty'){
    if(player)player.minutes+=e.minutes
    else if(own)summary.teamMinutes+=e.minutes
   }else if(e.kind==='goal'){
    remaining[i]--
    if(own){summary.goals++;if(!player)summary.unknown++;if(!e.confirmed)summary.unconfirmed++}
    if(player){player.goals++;player.points++}
    for(const n of e.assists){
     const x=lineups[i].get(n)
     if(x){x.assists++;x.points++}
    }
    const keeper=goalies[1-i]
    if(keeper)keeper.against++
    else if(opponent){if(keeper===null)summary.empty++;else summary.noKeeper++}
   }
  }
  remaining.forEach((n,i)=>{
   if(!filter||filter===g.pair[i]){summary.goals+=n;summary.unknown+=n;summary.unconfirmed+=n}
   if(!filter||filter===g.pair[1-i])summary.noKeeper+=n
  })
 }
 const players=[...rows.values()].filter(x=>!filter||filter===x.team)
 const order=(a,b)=>a.name.localeCompare(b.name,'cs')||a.num-b.num
 players.sort((a,b)=>b.points-a.points||b.goals-a.goals||order(a,b))
 const keepers=players.filter(x=>x.keeper).sort((a,b)=>b.appearances-a.appearances||order(a,b))
 return {players,keepers,summary}
}
