// One reducer for the test API and rehearsal. The server supplies both rosters.
export function step11(prev,op,admin=false,event=null,squads){
 const r=prev?{...prev}:{state:'ready',period:1,home:0,away:0,v:0}
 r.squads=r.squads||squads||[[],[]]
 const log=r.events=(r.events||[]).slice()
 const live=r.state==='live',pause=r.state==='pause'
 if(op==='start'&&r.state==='ready')r.state='live'
 else if(op==='pause'&&live)r.state='pause'
 else if(op==='resume'&&pause)r.state='live'
 else if(op==='next'&&pause&&r.period<3){r.period++;r.state='live'}
 else if(op==='end'&&(live||pause))r.state='final'
 else if(op==='reopen'&&admin&&r.state==='final')r.state='pause'
 else if((live||pause)&&['home+','away+','home-','away-'].includes(op)){
  const side=op.slice(0,-1)
  if(op.endsWith('+')){
   if(r[side]>=99)return null
   r[side]++
   log.push({id:r.v+1,kind:'goal',side,period:r.period,time:'',player:null,assists:[]})
  }else{
   if(!r[side])return null
   r[side]--
   // A legacy 11a goal may have no event.
   const i=log.map(e=>e.kind==='goal'&&e.side===side).lastIndexOf(true)
   if(i>=0)log.splice(i,1)
  }
 }else if((live||pause)&&op==='event'&&event){
  const {id,kind,side,time,player,assists,minutes,reason}=event
  const exact=(...keys)=>Object.keys(event).sort().join()===keys.sort().join()
  const idx=log.findIndex(e=>e.id===id),old=log[idx]
  if(kind==='delete'){
   if(!old||!exact('kind','id'))return null
   if(old.kind==='goal')r[old.side]--
   log.splice(idx,1)
  }else{
   if(!['home','away'].includes(side)||typeof time!=='string'||(time!==''&&!/^\d{2}:[0-5]\d$/.test(time)))return null
   if(id!==0&&(!old||old.kind!==kind||old.side!==side))return null
   const team=r.squads[side==='home'?0:1]
   const find=num=>team.find(p=>p.num===num)
   const common=['id','kind','side','time','player']
   const e={id:old?.id??r.v+1,kind,side,time,player,period:old?.period??r.period}
   if(kind==='goal'){
    if(!old||!exact(...common,'assists')||!Array.isArray(assists)||assists.length>2||
     (player===null?assists.length:!find(player))||!assists.every(find)||new Set([player,...assists]).size!==1+assists.length)return null
    e.assists=assists
   }else if(kind==='penalty'){
    if(!exact(...common,'minutes','reason')||(player!==null&&!find(player))||!Number.isInteger(minutes)||minutes<1||minutes>60||
     typeof reason!=='string'||!reason.trim()||reason.length>80||/[\x00-\x1f\x7f]/.test(reason))return null
    e.minutes=minutes;e.reason=reason.trim()
   }else if(kind==='keeper'){
    if(!exact(...common)||(player!==null&&find(player)?.pos!=='G'))return null
   }else return null
   if(old)log[idx]=e
   else log.push(e)
  }
 }else return null
 r.v++
 return r
}
