// One reducer for the test API and rehearsal. The server supplies both rosters.
export function step11(prev,op,admin=false,event=null,squads,now=Date.now()){
 const r=prev?{...prev}:{state:'ready',period:1,home:0,away:0,v:0}
 r.squads=r.squads||squads||[[],[]]
 const log=r.events=(r.events||[]).slice()
 const live=r.state==='live',pause=r.state==='pause'
 const elapsed=elapsed11(r,now)
 if(op==='stopClock'&&live&&r.timer?.since!=null)r.timer={ms:elapsed,since:null}
 else if(op==='runClock'&&live&&r.timer?.since==null)r.timer={ms:elapsed,since:now}
 else if(op==='setClock'&&(live||pause)&&validTime11(event)){
  const [mm,ss]=event.split(':').map(Number)
  r.timer={ms:(60*mm+ss)*1000,since:r.timer?.since!=null?now:null}
 }
 else if(op==='start'&&r.state==='ready')r.state='live'
 else if(op==='pause'&&live)r.state='pause'
 else if(op==='resume'&&pause)r.state='live'
 else if(op==='next'&&pause&&r.period<3){r.period++;r.state='live'}
 else if(op==='end'&&(live||pause))r.state='final'
 else if(op==='reopen'&&admin&&r.state==='final'){r.state='pause';delete r.sn}
 else if((live||pause)&&['home+','away+','home-','away-'].includes(op)){
  const side=op.slice(0,-1)
  if(op.endsWith('+')){
   if(r[side]>=99)return null
   if(event!==null&&!validTime11(event))return null
   const captured=event??(r.timer?format11(elapsed):'')
   r[side]++
   log.push({id:r.v+1,kind:'goal',side,period:r.period,time:captured,captured,confirmed:false,player:null,assists:[]})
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
    if(!old||!(exact(...common,'assists')||exact(...common,'assists','confirmed')&&typeof event.confirmed==='boolean')||!Array.isArray(assists)||assists.length>2||
     (player===null?assists.length:!find(player))||!assists.every(find)||new Set([player,...assists]).size!==1+assists.length)return null
    if(event.confirmed&&!time)return null
    e.captured=old.captured||''
    e.confirmed=event.confirmed??(time===old.time&&!!old.confirmed)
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
 if(op==='start'||op==='next')r.timer={ms:0,since:now}
 if(op==='pause'||op==='end'||op==='reopen')r.timer={ms:elapsed,since:null}
 if(op==='resume')r.timer={ms:elapsed,since:now}
 r.v++
 return r
}

function validTime11(t){return typeof t==='string'&&/^\d{2}:[0-5]\d$/.test(t)}
export function elapsed11(r,now=Date.now()){
 const {ms=0,since=null}=r.timer||{}
 return Math.min(5999999,ms+(since===null?0:Math.max(0,now-since)))
}
export function format11(ms){
 const s=Math.floor(ms/1000)
 return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}

// A missing profile identifies an earlier schedule, whose scoring must not change.
export function preset12(mode='standard'){
 return {periods:mode==='clean'?3:2,minutes:mode==='clean'?12:20,clock:mode==='clean'?'clean':'mixed',last:4,
  warmup:3,interval:1,win:3,draw:1,loss:0,sn:'none',snWin:2,snLoss:1,tie:'fair',
  shooter:'goals',leader:'goals',keeper:true,mvp:true}
}
export function check12(r,block){
 if(r===undefined)return
 const int=(k,min,max)=>Number.isInteger(r[k])&&r[k]>=min&&r[k]<=max
 if(!r||Object.keys(r).length!==Object.keys(preset12()).length||!Object.keys(preset12()).every(k=>Object.hasOwn(r,k))||
  !int('periods',1,3)||!int('minutes',1,60)||!int('interval',0,30)||!int('warmup',0,30)||
  !['clean','running','mixed'].includes(r.clock)||!int('last',1,60)||(r.clock==='mixed'&&r.last>r.minutes)||
  !['fair','mini','diff'].includes(r.tie)||!['none','finals','all'].includes(r.sn)||
  !['goals','points','off'].includes(r.shooter)||!['goals','points','off'].includes(r.leader)||
  typeof r.keeper!=='boolean'||typeof r.mvp!=='boolean')throw Error('Zkontroluj části, časy a možnosti pravidel.')
 if(!['win','draw','loss','snWin','snLoss'].every(k=>int(k,0,10))||r.win<=r.draw||r.draw<=r.loss||
    (r.sn!=='none'&&(r.win<r.snWin||r.snWin<=r.snLoss||r.snLoss<r.loss)))throw Error('Body musí klesat od výhry k prohře. Zkontroluj i body za nájezdy.')
 const total=r.periods*r.minutes+(r.periods-1)*r.interval+r.warmup
 if(total>block)throw Error('Hra s přestávkami a rozbruslením vyžaduje alespoň '+total+' min. Prodluž blok bez rolby.')
}
export function needsSN12(r,m){return r?.sn==='all'||(r?.sn==='finals'&&!!m.rank)}
export function finish12(r,m,prev,op,event){
 if(!r)return op!=='end'||event==null
 if(op==='next'&&prev?.period>=r.periods)return false
 if(op==='end')return prev?.home===prev?.away&&needsSN12(r,m)?['home','away'].includes(event):event==null
 const time=op==='setClock'||op==='home+'||op==='away+'?event:op==='event'?event?.time:null
 if(typeof time==='string'&&time){
  const [a,b]=time.split(':').map(Number)
  if(a*60+b>r.minutes*60)return false
 }
 return true
}
export function summary12(r){
 if(!r)return 'Původní režim · body 2 / 1 / 0 · bez nájezdů'
 return r.periods+' × '+r.minutes+' min · '+(r.clock==='clean'?'čistý čas':r.clock==='running'?'hrubý čas':'hrubý čas, poslední '+r.last+' min čistě')+
  ' · rozbruslení '+r.warmup+' min · přestávka '+r.interval+' min · V/R/P '+[r.win,r.draw,r.loss].join('/')+
  (r.sn==='none'?' · bez nájezdů':' · nájezdy '+(r.sn==='all'?'vždy při remíze':'o umístění')+' '+r.snWin+'/'+r.snLoss)
}

export function pendingTimes13(r,rules){
 return (r.events||[]).filter(e=>e.kind==='goal'&&!e.confirmed&&validTime11(e.time)&&
  (!rules||e.time<=format11(rules.minutes*60000)))
}

// One version per confirmed pad action, including a goal with its scorer.
export function padStep13(prev,packet,rules,game,now=Date.now()){
 if(!prev||!['live','pause'].includes(prev.state)||!packet||Object.keys(packet).sort().join()!=='at,id,op,value')return null
 const {id,op,value,at}=packet
 if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||prev.padId===id||!Number.isSafeInteger(at)||at<0||at>now+120000)return null
 if(op==='verifyTimes'){
  if(prev.state!=='pause'||prev.period!==(rules?.periods||3))return null
  const goals=pendingTimes13(prev,rules)
  // The version check on the report binds this count to the exact reviewed snapshot.
  if(!goals.length||value!==goals.length)return null
  const selected=new Set(goals)
  return {...prev,v:prev.v+1,padId:id,events:prev.events.map(e=>selected.has(e)?{...e,confirmed:true}:e)}
 }
 if(!['event','stopClock','runClock','setClock','pause','resume','next','end'].includes(op)||!finish12(rules,game,prev,op,value))return null
 if(op==='event'&&(!value||typeof value!=='object'))return null
 if(op==='end'){
  if(prev.state!=='pause'||prev.period!==(rules?.periods||3))return null
 }else if(op!=='event'&&op!=='setClock'&&value!==null)return null
 let base=prev,e=value
 if(op==='event'&&e.kind==='goal'&&e.id===0){
  if(!['home','away'].includes(e.side)||!validTime11(e.time)||e.player===null)return null
  const raised=step11(prev,e.side+'+',false,e.time,undefined,at)
  if(!raised)return null
  base={...raised,v:prev.v}
  e={...e,id:raised.v}
 }
 const result=step11(base,op,false,e,undefined,at)
 if(result&&op==='end'){
  result.finished=result.v
  if(value)result.sn=value
 }
 return result?{...result,padId:id}:null
}
