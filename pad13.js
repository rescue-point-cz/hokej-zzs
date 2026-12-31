function padKey13(data,s,no){
 return 'hokej13.2027.'+encodeURIComponent(data.account)+'.'+s.rev+'.'+no
}
function practice13(){
 return ['Ledoví medvědi','Rysi'].map((team,i)=>{
  const nums=i?[1,2,4,6,8,11,13,15,17,19,20,24,28,35,55,88]:[1,3,5,7,9,10,12,14,16,18,21,23,26,33,44,81]
  const names=i?'Čech Marek Malý Liška Černý Bláha Šimek Polák Kovář Vlček Němec Kohout Janda Beran Ježek Vlk':'Led Král Novák Veselý Nový Adámek Mráz Jelínek Říha Holý Dvořák Sníh Vaněk Havel Matějka Bílý'
  return nums.map((num,j)=>({num,pos:j===0||j===13?'G':j<7?'D':'F',captain:j===2,name:names.split(' ')[j]}))
 })
}
function pad13(args){
 const {data,s,m,sim,practice,board}=args
 if((!sim||practice)&&navigator.locks?.request){
  const key=practice?'hokej13.demo':padKey13(data,s,m.no)
  return navigator.locks.request(key,{ifAvailable:true},lock=>{
   if(!board.isConnected)return
   if(!lock&&!args.retried){setTimeout(()=>pad13({...args,retried:true}),80);return}
   if(!lock){alert('Tento zápas je otevřený v jiném okně. Nejdřív tam zavři stolek.');if(args.recovered)args.close(true);return}
   return new Promise(release=>openPad13(args,release))
  })
 }
 return openPad13(args,()=>{})
}
function openPad13({board,data,s,m,pair,sim,call,node,button,close,practice=false,recovered=false},release){
 const wrap=node(board,'section');wrap.className='pad13'
 wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Zapisovatelský stolek')
 const key=practice?'hokej13.demo':padKey13(data,s,m.no)
 const sides=['home','away'],teams=pair.map(x=>x.replace(/^HC /,''))
 const part=(p,c,t='')=>{const el=node(p,'div',t);el.className=c;return el}
 const btn=(p,t,fn,c='')=>{const b=button(p,t,fn);b.className=c;return b}
 const title=e=>({goal:'Gól',penalty:'Trest',keeper:'Brankář',delete:'Odebrat'})[e.kind]
 const player=(i,n)=>r.squads[i].find(x=>x.num===n)
 const name=(i,n)=>n==null?'—':'#'+n+' '+(player(i,n)?.name||'').split(' ').pop()
 const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 let r=s.records[m.no],queue=[],draft=null,raw=null,fault='',sending=false,again=0,paintTime,notice,guard=0
 let seal=null,tools=false,cacheReady=false,checkRemote=recovered
 const periods=()=>s.rules?.periods||3
 const section=n=>periods()===1?'hrací doba':n+'. '+(periods()===2?'poločas':'třetina')
 const ending=n=>periods()===2?n+'. poločas':n+'. třetinu'
 // A local match never extends the server session or authorizes an API request.
 let until=recovered?data.matchUntil||0:0,isolated=null,needsLogin=false
 const signed=()=>!needsLogin&&Date.now()<data.expires*1000
 const local=()=>!sim&&!!seal&&Date.now()<until*1000
 const valid=()=>wrap.isConnected&&(signed()||local())
 function isolate(event){
  if(!wrap.isConnected||recovered||isolated||!local())return
  if(event.type==='velin-session-expired')needsLogin=true
  isolated=document.createElement('div')
  isolated.id='match14'
  const host=node(isolated,'section');host.className='desk11'
  document.body.append(isolated);host.append(wrap)
  close=()=>location.replace('/velin-2027')
  status()
 }
 const loginHint='Přihlas se do Velínu stejným účtem a otevři stolek tohoto utkání. Pak se změny odešlou.'
 const save=()=>{
  if(sim&&!practice)return true
  try{
   if(localStorage.getItem(key)!==raw)throw Error()
   if(!sim&&r.state==='final'&&!queue.length)seal=null
   const value=practice?{r,draft,rules:s.rules}:queue.length||draft||seal?{queue,draft,v:r.v}:null
   if(seal){
    const {squads,eligibility,...base}=s.records[m.no]
    value.seal=seal;value.base=base
   }
   const next=value?JSON.stringify(value):null
   if(next)localStorage.setItem(key,next);else localStorage.removeItem(key)
   raw=next;return true
  }catch{fault='Změna v jiném okně nebo nedostupná paměť. Obnov zápis.';return false}
 }
 try{
  if(!sim||practice)raw=localStorage.getItem(key)
  if(raw){
   const saved=JSON.parse(raw)
   draft=saved.draft
   if(practice){
    r=saved.r
    if(saved.rules)s.rules=saved.rules
   }
   else{
    seal=saved.seal||null
    // On signed-in re-entry keep only the original deadline, never renew on reload.
    if(!recovered&&seal?.mode===14&&Number.isSafeInteger(seal.expires))until=Math.min(seal.expires,Math.floor(Date.now()/1000)+14400)
    queue=saved.queue
    if(!queue.length&&!draft&&!recovered&&saved.v<r.v)saved.v=r.v
    if(queue.length&&queue[0].packet.id===r.padId&&queue[0].v+1===r.v)queue.shift()
    for(const a of queue){
     const next=a.v===r.v&&padStep13(r,a.packet,s.rules,m)
     if(!next)throw Error()
     r=next
    }
    if(saved.v!==r.v)throw Error()
    save()
   }
  }
 }catch{fault='Jiná verze zápisu. Místní změny čekají na kontrolu.'}
 function status(){
  if(!notice)return
  notice.textContent=fault|| (sim?(practice?'Generálka · v zařízení':'Generálka · do zavření'):
   queue.length?(sending?'Ukládám':'V zařízení')+' · '+queue.length: navigator.onLine?'✓ Synchronizováno':'Offline · v zařízení')
  if(!fault&&!queue.length&&!sim&&checkRemote)notice.textContent=navigator.onLine?'V zařízení · ověřuji spojení':'Offline · uloženo v zařízení'
  if(!fault&&practice)notice.textContent=navigator.onLine?'Generálka · v zařízení':'Offline · generálka'
  if(!fault&&local()&&!signed()){
   const mins=Math.ceil((until*1000-Date.now())/60000)
   notice.textContent='Jen zápas · '+(mins<=15?'zbývá '+mins+' min':'v zařízení '+queue.length)+' · '+(navigator.onLine?'přihlásit pro odeslání':'offline')
  }
  notice.classList.toggle('warn13',!!fault||!sim&&(!signed()||!navigator.onLine||queue.length>0))
 }
 async function flush(){
  if(!valid()||!signed()||fault||sim||sending||(!queue.length&&!checkRemote)||!navigator.onLine||Date.now()<again)return
  if(localStorage.getItem(key)!==raw){fault='Zápis se změnil v jiném okně. Obnov data.';draw();return}
  sending=true;status()
  const a=queue[0]
  try{
   if(!a){
    const snapshot=await call()
    if(!valid())return
    const server=snapshot.desk11?.records?.[m.no]
    if(snapshot.account!==data.account||snapshot.desk11?.rev!==s.rev||server?.v!==s.records[m.no].v)throw 409
    checkRemote=false
    return
   }
   let res
   try{
    res=await call({action:'record11',account:data.account,rev:s.rev,game:m.no,v:a.v,op:'pad13',event:a.packet})
   }catch(code){
    if(code!==409||!signed())throw code
    // A disconnected client may have missed the acknowledgement for its own write.
    const snapshot=await call()
    if(snapshot.account!==data.account||snapshot.desk11?.rev!==s.rev)throw code
    res={record:snapshot.desk11.records[m.no]}
   }
   if(!valid())return
   if(res.record?.padId!==a.packet.id||res.record.v!==a.v+1)throw 409
   checkRemote=false;queue.shift();s.records[m.no]=res.record
   if(!queue.length)r=res.record
   save()
  }catch(code){
   if(code===401&&local())needsLogin=true
   else if([400,401,403,409].includes(code))fault='Zápis pozastaven · obnov data a zkontroluj změny'
   again=Date.now()+5000
  }finally{sending=false;status();if(valid()&&fault)draw()}
  if(valid()&&!fault&&queue.length)void flush()
 }
 function commit(op,value=null){
  if(!valid()||fault)return
  if(!sim&&localStorage.getItem(key)!==raw){fault='Místní zápis se změnil. Obnov data.';draw();return}
  const packet={op,value,id:uid(),at:Date.now()}
  const next=practice&&op==='start'?step11(r,'start'):padStep13(r,packet,s.rules,m)
  if(!next){notice.textContent='Zkontroluj čas části a údaje';return}
  const before=r,old=draft
  if(!sim)queue.push({v:r.v,packet})
  r=next;draft=op==='verifyTimes'?{kind:'review',sn:old.sn}:null
  if(!save()){r=before;draft=old;if(!sim)queue.pop()}
  else if(sim)s.records[m.no]=r
  guard=op==='event'?Date.now()+300:0
  draw();void flush()
 }
 function edit(d){if(!valid())return;draft=d;save();draw()}
 function displayTime(){
  return format11(Math.min(elapsed11(r),s.rules?s.rules.minutes*60000:Infinity))
 }
 function start(i,kind){
  if(draft||Date.now()<guard)return
  edit({kind,i,id:0,time:format11(elapsed11(r)),nums:[],minutes:2,reason:'',confirmed:false})
 }
 function pick(i,num){
  if(!draft||draft.i!==i)return
  const a=draft.nums
  if(a.includes(num))a.splice(a.indexOf(num),1)
  else if(draft.kind!=='goal')draft.nums=[num]
  else if(a.length<3)a.push(num)
  edit(draft)
 }
 function last(e=r.events.at(-1)){
  if(!e)return
  edit({...e,i:sides.indexOf(e.side),nums:[e.player,...e.assists||[]].filter(n=>n!=null)})
 }
 function review(){
  if(r.state==='live')commit('pause')
  if(!fault&&r.state==='pause')edit({kind:'review',sn:null})
 }
 function summary(){
  paintTime=null
  const done=r.state==='final',sn=done?r.sn:draft.sn
  const remaining=pendingTimes13(r,s.rules)
  const batch=!done&&draft.batch&&remaining.length>0
  const shootout=r.home===r.away&&needsSN12(s.rules,m)
  const pane=part(wrap,'summary13')
  const head=part(pane,'sumTop13')
  part(head,'',done?'Utkání ukončeno':batch?'Kontrola časů gólů':'Kontrola před uzavřením')
  const score=part(head,'sumScore13')
  part(score,'home',pair[0]);part(score,'',r.home+' : '+r.away);part(score,'away',pair[1])
  if(shootout&&!batch){
   part(head,'hint13',sn?'Vítěz nájezdů · '+pair[sides.indexOf(sn)]:'Samostatné nájezdy · vyber vítěze')
   if(!done){
    const row=part(head,'line13')
    sides.forEach((side,i)=>btn(row,teams[i],()=>edit({kind:'review',sn:side}),side===sn?'yes13':''))
   }
  }
  const list=part(pane,'sumLog13')
  const unknown=r.events.filter(e=>e.kind==='goal'&&!e.confirmed).length
  if(batch)part(head,'hint13','Porovnej uvedené časy s oficiální časomírou v hale. Potvrzení zápas neuzavře.')
  else if(unknown){
   const row=part(head,'line13')
   part(row,'hint13','Nepotvrzené časy gólů · '+unknown)
   if(!done&&remaining.length)btn(row,'Ověřit časy hromadně ('+remaining.length+')',()=>edit({...draft,batch:true}))
   if(!done&&unknown>remaining.length)part(head,'hint13','Chybějící nebo neplatné časy oprav jednotlivě.')
  }
  if(!batch&&!done&&s.rules&&elapsed11(r)<s.rules.minutes*60000)part(head,'hint13','Před koncem hrací doby · ověř konec v hale.')
  for(const kind of batch?['goal']:['goal','penalty']){
   const events=batch?remaining:r.events.filter(e=>e.kind===kind)
   part(list,'sumLabel13',(kind==='goal'?'Góly a asistence':'Tresty')+' · '+events.length)
   for(const e of events){
    const i=sides.indexOf(e.side)
    const row=part(list,'sumRow13')
    part(row,'',e.period+'. · '+(e.time||'—'))
    const text=part(row,'')
    part(text,sides[i],teams[i]+' · '+(e.player==null?'Bez čísla':name(i,e.player)))
    if(kind==='penalty')part(text,'',e.minutes+' min · '+e.reason)
    else{
     part(text,'',e.assists?.length?'Asistence · '+e.assists.map(n=>name(i,n)).join(', '):'Bez asistence')
     if(!e.confirmed&&!batch)part(text,'hint13',done?'Čas nepotvrzen':'Ověř čas')
    }
    if(!done)btn(row,'Opravit',()=>last(e))
   }
  }
  const foot=part(pane,'line13')
  if(batch){
   btn(foot,'Zrušit',()=>edit({kind:'review',sn}))
   btn(foot,'Potvrdit ověřené časy ('+remaining.length+')',()=>commit('verifyTimes',remaining.length),'yes13')
  }else if(done){
   const state=part(foot,'')
   paintTime=()=>{state.textContent=sim?'Generálka · výsledek se neodesílá':queue.length?'Uzavřeno v zařízení · čeká na odeslání':'Výsledek uložen v TESTU'}
   paintTime()
   btn(foot,'Zavřít přehled',()=>wrap.querySelector('.bar13 button:last-child').click())
  }else{
   btn(foot,'Zpět k opravě',()=>edit(null))
   const confirm=btn(foot,'Potvrdit výsledek a uzavřít zápis',()=>commit('end',sn||null),'yes13')
   confirm.disabled=shootout&&!sn
  }
 }
 function form(p){
  const d=draft
  if(r.state==='ready'){
   part(p,'hint13',summary12(s.rules))
   const l=node(p,'label'),c=node(l,'input');c.type='checkbox';c.checked=needsSN12(s.rules,m)
   l.append(' Při remíze zkusit nájezdy')
   c.onchange=()=>{s.rules={...s.rules,sn:c.checked?'all':'none'};save();draw()}
   btn(p,'Zahájit utkání',()=>commit('start'),'yes13')
   return
  }
  if(!d){
   const e=r.events.at(-1)
   part(p,'hint13',e?e.time+' · '+title(e)+' · '+teams[sides.indexOf(e.side)]+' '+name(sides.indexOf(e.side),e.player):'Vyber gól nebo trest u týmu.')
   const row=part(p,'line13')
   btn(row,'Srovnat čas',()=>edit({kind:'clock',time:displayTime()}))
   if(r.state==='pause')btn(row,'Pokračovat',()=>commit('resume'))
   if(e)btn(row,'↶ Opravit poslední událost',()=>last())
   if(r.period>=periods())btn(p,'Ukončit utkání',review,'end13')
   else if(r.state==='live')btn(p,'Ukončit '+ending(r.period),()=>commit('pause'),'yes13')
   else btn(p,'Zahájit '+ending(r.period+1),()=>edit({kind:'next'}),'yes13')
   return
  }
  const line=part(p,'line13')
  if(['next','delete'].includes(d.kind)){
   part(line,'',d.kind==='next'?'Zahájit '+ending(r.period+1)+'?':'Odebrat událost ze zápisu?')
   btn(p,'Potvrdit',()=>d.kind==='next'?commit('next'):commit('event',{kind:'delete',id:d.id}),'yes13')
   btn(p,'Zrušit',()=>edit(null));return
  }
  part(line,'head13',d.kind==='clock'?'Čas v hale':title(d)+' · '+teams[d.i])
  const t=node(line,'input');t.value=d.time;t.maxLength=5;t.setAttribute('aria-label','Čas MM:SS')
  t.oninput=()=>{d.time=t.value;d.confirmed=false;save();if(check)check.checked=false}
  let check
  const [n,...assists]=d.nums||[]
  if(d.kind==='goal'){
   part(p,'','Střelec · '+(n==null?'Vyber vpravo →':name(d.i,n)))
   part(p,'hint13','Asistence · '+(assists.map(x=>name(d.i,x)).join(', ')||'Vyber vpravo nebo vynech'))
   const l=node(p,'label');check=node(l,'input');check.type='checkbox';check.checked=!!d.confirmed
   l.append(' Čas ověřen v hale');check.onchange=()=>{d.confirmed=check.checked;save()}
  }else if(d.kind==='penalty'){
   const row=part(p,'line13')
   part(row,'',n==null?'Hráč →':'#'+n)
   for(const v of [1,2,5,10,20])btn(row,v+'′',()=>edit({...d,minutes:v}),d.minutes===v?'yes13':'')
   const reason=node(p,'select');reason.setAttribute('aria-label','Provinění')
   for(const v of new Set(['','Podražení','Hákování','Držení','Sekání','Nedovolené bránění','Hrubost','Vysoká hůl','Krosček','Napadení','Příliš mnoho hráčů','Nesportovní chování',d.reason]))reason.add(new Option(v||'Vyber provinění',v))
   reason.value=d.reason;reason.onchange=()=>edit({...d,reason:reason.value})
  }else if(d.kind==='keeper')part(p,'',name(d.i,n))
  const actions=part(p,'line13')
  btn(actions,'Zrušit',()=>edit(null))
  if(d.id)btn(actions,'Odebrat',()=>edit({kind:'delete',id:d.id}))
  const ok=btn(actions,d.id?'Uložit':d.kind==='goal'?'Potvrdit gól':d.kind==='clock'?'Nastavit':'Potvrdit trest',()=>{
   if(!/^\d{2}:[0-5]\d$/.test(d.time)){notice.textContent='Zadej čas MM:SS';return}
   if(s.rules&&d.time>format11(s.rules.minutes*60000)){notice.textContent='Čas mimo limit · oprav podle haly';return}
   if(d.kind==='clock')return commit('setClock',d.time)
   const e={kind:d.kind,id:d.id,time:d.time,side:sides[d.i],player:n??null}
   if(d.kind==='goal')Object.assign(e,{assists,confirmed:d.confirmed})
   if(d.kind==='penalty')Object.assign(e,{minutes:d.minutes,reason:d.reason})
   commit('event',e)
  },'yes13')
  ok.disabled=d.kind!=='clock'&&(n==null||d.kind==='penalty'&&!d.reason)
 }
 function safety(){
  paintTime=null
  const p=part(wrap,'review13 safe13')
  part(p,'head13','Záchrana zápisu · utkání #'+m.no)
  part(p,'',pair.join(' – ')+' · '+r.home+' : '+r.away)
  part(p,'',sim?'Zkušební zápas zůstává v tomto zařízení.':'Čeká na odeslání · '+queue.length)
  if(!sim&&!signed())part(p,'warn13',loginHint)
  if(!fault&&(practice||!sim)&&r.state!=='final'){
   const note=part(p,'hint13','Kontroluji dostupnost offline…')
   cache13().then(ok=>{
    if(!note.isConnected)return
    cacheReady=ok
    if(!ok){note.textContent='Offline spuštění není připravené. Připoj zařízení a obnov Velín.';return}
    if(practice){note.textContent='Generálka je připravená offline.';return}
    if(local()){
     note.textContent='Připraveno offline do '+new Date(until*1000).toLocaleString('cs-CZ')
     return
    }
    if(recovered||!signed()){note.textContent='Novou přípravu spusť po přihlášení ve Velínu.';return}
    note.textContent='Připrav toto utkání na 4 hodiny. Po vypršení přihlášení pokračuješ jen v zápase.'
    pin13(p,true,async code=>{
     const matchUntil=Math.floor(Date.now()/1000)+14400
     const copy=await protect13(code,key,{data:{account:data.account,expires:data.expires,matchUntil},m:{no:m.no,rank:m.rank},rules:s.rules,pair,rev:s.rev,squads:r.squads})
     if(!valid()||!signed()||!note.isConnected||fault||recovered)throw Error()
     seal={...copy,mode:14}
     until=save()?matchUntil:0
     draw()
    })
   })
   const link=node(p,'a','Offline stolek · odkaz pro návrat')
   link.href=rescuePath13
   link.onclick=e=>{e.preventDefault();if(!cacheReady||(!practice&&!local())){note.textContent='Nejdřív dokonči přípravu.';return}
    if(confirm('Přejít na offline stolek v tomto zařízení?'))location.assign(rescuePath13)}
   part(p,'','Po zavření otevři Velín na stejném zařízení ve stejném prohlížeči a zvol Offline stolek. Po skončení přihlášení se změny ukládají jen zde. Pro odeslání otevři utkání znovu po přihlášení.')
  }
  btn(p,'Stáhnout nouzovou zálohu · JSON',()=>export13({m,pair,r,s,queue,draft,sim}),'yes13')
  part(p,'','Záloha obsahuje skóre, čas, události a čísla dresů. Slouží pro ruční kontrolu.')
  btn(p,'Zpět k zápisu',()=>{tools=false;draw()})
 }
 function draw(){
  wrap.replaceChildren()
  const bar=part(wrap,'bar13')
  part(bar,'brand13','HOKEJ ZZS')
  part(bar,'','ZAPISOVATEL · #'+m.no)
  notice=part(bar,'');notice.setAttribute('role','status');status()
  if(typeof export13==='function')btn(bar,tools?'Zápis':'Záloha',()=>{tools=!tools;draw()})
  if(tools){safety();return}
  btn(bar,'Zpět',()=>{
   if(!fault&&(queue.length||sending)){
    if(!confirm('V zařízení čeká na odeslání '+queue.length+' změn. Odejdeš ze stolku? '+(signed()?'Synchronizace se obnoví po otevření.':loginHint)))return
    wrap.remove();close(true);return
   }
   if(!fault&&draft){notice.textContent='Nejdřív dokonči nebo zruš změnu';return}
   wrap.remove();close(!!fault)
  })
  if(fault){
   const log=part(wrap,'review13')
   part(log,'',fault+' · Nic dalšího se neodesílá. Vrať se zpět a obnov Velín.')
   for(const {packet} of queue){
    const e=packet.value
    part(log,'',packet.op==='event'?[title(e),e.time,e.side,e.player,e.assists?.join(', '),e.minutes,e.reason].join(' · '):packet.op+' '+(e||''))
   }
   if(draft)part(log,'','Rozpracováno · '+draft.kind+' '+(draft.time||'')+' '+(draft.nums||[]))
   if(!sending&&raw)btn(log,'Zahodit místní kopii…',()=>{
    if(confirm('Opravdu zahodit neodeslané změny z tohoto zařízení?')&&localStorage.getItem(key)===raw){
     localStorage.removeItem(key);wrap.remove();close(true)
    }
   })
   paintTime=null;return
  }
  if(r.state==='final'||draft?.kind==='review'){summary();return}
  const left=part(wrap,'left13')
  const score=part(left,'score13')
  teams.forEach((name,i)=>part(score,'club13 '+sides[i],name))
  part(score,'big13',r.home+' : '+r.away)
  const period=part(score,'period13')
  const caption=r.state==='ready'?'Před utkáním':section(r.period)+(r.state==='pause'?(r.period===periods()?' · Pauza':' · Přestávka'):'')
  const timer=part(score,'time13')
  const out=part(timer,'')
  const run=r.timer?.since!=null
  const pause=btn(timer,run?'Ⅱ':'▶',()=>commit(run?'stopClock':'runClock'))
  pause.setAttribute('aria-label',run?'Zastavit čas':'Spustit čas');pause.disabled=r.state!=='live'||!!draft
  const warning=part(score,'limit13 warn13')
  part(warning,'','Čas vypršel · ověř v hale')
  const over=part(warning,'')
  const controls=part(left,'actions13')
  for(const kind of ['goal','penalty'])sides.forEach((side,i)=>{
   const b=btn(controls,kind==='goal'?'+ GÓL':'+ TREST',()=>start(i,kind),side+' '+kind)
   b.setAttribute('aria-label',b.textContent+' '+teams[i])
   b.disabled=r.state==='ready'||!!draft||!r.squads[i].length
  })
  form(part(left,'form13'+(draft?' editing13':'')))
  const right=part(wrap,'right13'),counters=[]
  r.squads.forEach((players,i)=>{
   const section=part(right,'team13 '+sides[i])
   part(section,'head13',pair[i])
   if(!players.length){part(section,'','Bez schválené soupisky · použij běžný zápis');return}
   const grid=part(section,'grid13')
   grid.style.setProperty('--cols',players.length>20?6:players.length>16?5:4)
   for(const x of [...players].sort((a,b)=>a.num-b.num)){
    const index=draft?.i===i?draft.nums?.indexOf(x.num):-1
    const b=btn(grid,'',()=>pick(i,x.num))
    b.disabled=draft?.i!==i||draft.kind==='keeper'&&x.pos!=='G'
    b.setAttribute('aria-pressed',String(index>=0))
    b.setAttribute('aria-label',teams[i]+' '+x.num+' '+x.name)
    node(b,'strong',String(x.num))
    node(b,'small',x.name.split(' ').pop())
    const badge=node(b,'span',index>=0?(draft.kind==='goal'?['G','A1','A2'][index]:'✓'):x.pos==='G'?'B':x.captain?'C':'')
    const penalties=r.events.filter(e=>e.kind==='penalty'&&e.player===x.num&&e.side===sides[i]&&e.time)
    if(penalties.length&&index<0)counters.push({badge,base:badge.textContent,penalties})
   }
  })
  paintTime=()=>{
   const elapsed=elapsed11(r),limit=s.rules?.minutes*60000
   const expired=elapsed>=limit
   out.textContent=format11(expired?limit:elapsed)
   out.className=expired?'warn13':''
   period.textContent=caption
   warning.hidden=!expired
   score.classList.toggle('expired13',expired)
   if(expired)over.textContent='Překročeno o '+format11(elapsed-limit)
   for(const {badge,base,penalties} of counters){
    let left=0
    for(const e of penalties){
     const [a,b]=e.time.split(':').map(Number)
     if(e.period!==r.period&&!limit)continue
     left=Math.max(left,(a*60+b+60*e.minutes)*1000-Math.min(elapsed,limit||Infinity)-(r.period-e.period)*(limit||0))
    }
    badge.textContent=left?'~'+format11(left):base
   }
  }
  paintTime()
 }
 if(practice&&!fault)save()
 window.addEventListener('velin-session-pausing',isolate)
 window.addEventListener('velin-session-expired',isolate)
 draw();void flush()
 let lastMinute=null
 const ticker=setInterval(()=>{
  if(!valid()){clearInterval(ticker);wrap.remove();if(recovered||isolated)close(true);return}
  if(!signed()&&local()&&lastMinute!==Math.ceil((until*1000-Date.now())/60000)){
   lastMinute=Math.ceil((until*1000-Date.now())/60000);status()
  }
  paintTime?.();if(!fault&&(queue.length||checkRemote))void flush()
 },400)
 const changed=e=>{
  if(e.key!==key&&e.key!==null)return
  if(valid()&&localStorage.getItem(key)!==raw){
   if(recovered||isolated){wrap.remove();close(true);return}
   fault='Místní zápis změnilo jiné okno. Obnov data.';draw()
  }
 }
 window.addEventListener('storage',changed)
 const online=()=>{again=0;status();void flush()}
 const lost=()=>{if(!sim)checkRemote=true;status()}
 window.addEventListener('online',online);window.addEventListener('offline',lost)
 const obs=new MutationObserver(()=>{
  if(wrap.isConnected)return
  window.removeEventListener('velin-session-pausing',isolate)
  window.removeEventListener('velin-session-expired',isolate);isolated?.remove()
  release();window.removeEventListener('storage',changed);obs.disconnect();clearInterval(ticker);window.removeEventListener('online',online);window.removeEventListener('offline',lost)
 })
 obs.observe(document.body,{childList:true,subtree:true})
}
