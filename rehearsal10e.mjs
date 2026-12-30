// Independent cross-check of the preview, including every possible finishing slot.
export function inspect10e(plan,schedule){
 const {groups,games}=schedule
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 check(groups.length===3&&groups.every(ids=>ids.length===4)&&new Set(groups.flat()).size===12&&plan.seeds.every(id=>groups.flat().includes(id)),'Zkontroluj rozdělení dvanácti týmů.')
 check(games.length===30&&games.filter(m=>!m.rank).length===18,'Nesouhlasí počet utkání.')
 const minutes=m=>m.day*1440
 for(const [i,m] of games.entries()){
  const prev=games[i-1]
  check(m.no===i+1&&m.end-m.start===plan.game&&m.end+plan.ice<=1440&&
   (!prev||minutes(m)+m.start>=minutes(prev)+prev.end+plan.ice),'Kolize na ledě u utkání č. '+(i+1))
 }
 const paths=[]
 for(const [j,teams] of groups.entries()){
  for(const id of teams){
   const basic=games.filter(m=>!m.rank&&m.pair.includes(id))
   check(basic.length===3&&teams.every(other=>other===id||basic.some(m=>m.pair.includes(other))),'Ve skupině chybí soupeř.')
   for(let rank=1;rank<=4;rank++){
    const slot=rank+'. ze skupiny '+'ABC'[j]
    const finals=games.filter(m=>m.rank===rank&&m.pair.includes(slot))
    check(finals.length===2&&groups.every((_,k)=>k===j||finals.some(m=>m.pair.includes(rank+'. ze skupiny '+'ABC'[k]))),'Chybí utkání o umístění.')
    const list=[...basic,...finals].map((m,index,all)=>{
     const prev=all[index-1],gap=prev?minutes(m)+m.start-minutes(prev)-prev.end:null
     check(!prev||gap>=plan.rest,'Krátká pauza před utkáním č. '+m.no)
     return {m,gap,rival:m.pair.find(x=>x!==(m.rank?slot:id))}
    })
    paths.push({id,rank,list})
   }
  }
 }
 const gaps=paths.flatMap(row=>row.list.slice(1).map(item=>item.gap))
 const overnight=games.slice(1).filter((m,i)=>m.day!==games[i].day).map(m=>1440+m.start-games[m.no-2].end)
 return {paths,min:Math.min(...gaps),night:Math.min(...overnight)}
}
