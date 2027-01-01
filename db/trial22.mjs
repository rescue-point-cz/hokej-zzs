import {plan10} from './draw10.mjs'
import {step11} from './score11.mjs'
import {standings11} from './standings11.mjs'
import {audience11} from './audience11.mjs'
// Stateless rehearsal, only fictitious input. No database or session is passed here.
export function trial22(stage,live=false){
 const teams=['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Draci','Jestřábi','Bobři','Žraloci'].map((x,i)=>({label:'HC '+x,id:'m'+String(i).padStart(2,'0')}))
 const {games}=plan10({groups:3,seeds:teams.map(t=>t.id),game:45,ice:15,rest:30,days:[9,9,12].map((count,i)=>({count,start:i?540:570,after:0,pause:0}))})
 const records={},desk={starts:'2027-04-19',teams,games,records}
 for(const g of games){
  if(stage==='odklad'||stage!=='konec'&&g.no>10)break
  const pair=standings11(games,records).games[g.no-1].pair
  let r=step11(null,'start')
  r=step11(r,pair[0]<pair[1]?'home+':'away+')
  if(g.no===10&&stage!=='konec'){if(stage==='pauza')r=step11(r,'pause')}
  else r=step11(r,'end')
  if(live){
   Object.assign(r.events[0],{confirmed:true,time:'03:41'})
   if(r.state!=='final')r.timer={ms:264000,since:null}
  }
  records[g.no]=r
 }
 const view=audience11(desk)
 if(!live)for(const g of view.games){delete g.ms;delete g.running}
 return {trial:true,phase:({odklad:'delayed',hra:'running',pauza:'paused',konec:'finished'})[stage],rev:1,version:1,
 teams:teams.map(({label},i)=>({label,players:i===0?[{name:'Ukázkový hráč',role:'Útočník',number:26}]:[]})),
 changes:games.filter(g=>g.day===0).map(g=>({no:g.no,from:g.start-30,to:g.start})),view}
}
