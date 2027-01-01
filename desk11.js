function desk11({box,data,invalidate,node,button,call,model}){
 const host=node(box,'section');host.className='desk11'
 let actual=data.desk11,cloud=false
 const admin=data.roles.includes('admin')
 const saveGame=async b=>{
  if(!cloud)return call(b)
  const out=await call({...b,action:'practice23',seq:actual.seq})
  actual.seq=out.seq
  return out
 }
 async function enter23(){
  if(busy)return
  busy=true
  try{
   const out=await call({action:'practice23',op:'read',account:data.account})
   actual=out.desk;cloud=true;stale=false;reset()
  }catch{node(host,'p','Generálku nelze načíst. Obnov stránku.')}
  finally{busy=false;if(cloud)render()}
 }
 async function finish23(){
  if(busy||!await HokejDialog.ask({title:'Dohrát 29 modelových utkání?',scope:'Generálka D1',text:'První výsledek zůstane uložený. Ostatní zápasy doplní model v oddělené tabulce TESTU.',ok:'Dohrát',cancel:'Zpět'}))return
  busy=true
  try{await saveGame({op:'finishDemo',rev:actual.rev,account:data.account})}
  catch{node(host,'p','Dohrání se nepodařilo. Ověř uložená data.');busy=false;return}
  busy=false;await enter23()
 }
 let tickId,filter11='',live11=false,tables=false,sim=null,shown=null,selected=1,day=0,busy=false,error='',stale=false
 const part=(parent,style,text='')=>{const el=node(parent,'div',text);el.className=style;return el}
 const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
 const statuses={ready:'Připraveno',live:'Hraje se',pause:'Přestávka',final:'Ukončeno'}
 function trial(guided=false){
  const lock=model()
  const teams=lock?.teams||['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Žraloci','Draci','Jestřábi','Bobři'].map((name,i)=>({id:'m'+i,label:'HC '+name}))
  const games=lock?.schedule.games||plan10({groups:3,seeds:teams.map(t=>t.id),game:50,ice:15,rest:60,days:[11,11,8].map((count,i)=>({start:i?480:540,count,after:0,pause:0}))}).games
  sim={teams,games,rules:lock?.rules,starts:lock?.starts||data.tournament.starts,records:{},linked:!!lock}
  if(!guided)reset()
 }
 function demoSquads(g){
  return g.pair.map(id=>{
   const index=sim.teams.findIndex(x=>x.id===id)
   const names=index===0?['Robin Led','Patrik Mráz','Adam Vítr','Sam Sníh','Tomáš Les','Alex Hora']:
    ['Petr','Karel','Leo','Jan','Dan','Matěj'].map(name=>name+' '+['Led','Polár','Rys','Sokol','Vlk','Orel','Panter','Tygr','Žralok','Drak','Jestřáb','Bobr','Lev','Sever','Kobra','Havran','Blesk','Los'][index])
   return names.map((name,i)=>({name,num:[1,30,7,12,23,0][i],pos:i<2?'G':i<4?'D':'F'}))
  })
 }
 function sample(g,result){
  const events=[]
  const add=event=>events.push({...event,id:-events.length-1,period:1})
  const sides=['home','away']
  for(const side of sides)add({kind:'keeper',side,player:1,time:'00:00'})
  for(let i=0;i<Math.max(result.home,result.away);i++)for(const [j,side] of sides.entries()){
   if(i>=result[side])continue
   const numbers=[0,7,12,23],k=(g.no+i+j)%4
   add({kind:'goal',side,time:'0'+(2*i+1+j)+':15',confirmed:true,player:numbers[k],assists:[numbers[(k+1)%4]]})
  }
  add({kind:'penalty',side:sides[g.no%2],time:'09:10',player:7,minutes:2,reason:'Hákování'})
  if(sim.rules)events.forEach(e=>{if(e.time>format11(sim.rules.minutes*60000))e.time=format11(sim.rules.minutes*60000)})
  return {...result,events,squads:demoSquads(g)}
 }
 // Local, fictional tournament. Every snapshot owns its records and shares only immutable results.
 let tour=null,autoId
 function stopTour(){clearTimeout(autoId);autoId=null}
 function startTour(){
  trial(true)
  const frames=[{records:{},text:'Připraveno k prvnímu buly',no:1}]
  const strength=[4,8,2,11,5,0,9,1,7,3,10,6,14,16,12,15,13,17]
  let records={}
  for(const g of sim.games){
   const match=g.rank?standings11(sim.games,records,[],sim.rules).games.find(x=>x.no===g.no):g
   const [a,b]=match.pair.map(id=>strength[sim.teams.findIndex(t=>t.id===id)])
   const low=g.no%3,high=low+1+g.no%2
   const sheet=sample(match,{home:a<b?high:low,away:a<b?low:high})
   const goals=sheet.events.filter(e=>e.kind==='goal')
   let r
   function apply(op,event){
    r=step11(r,op,true,event,sheet.squads,0)
    if(!r)throw Error('Chyba modelu utkání '+g.no)
   }
   function frame(text,ms){
    records={...records,[g.no]:{...r,timer:{ms,since:null}}}
    frames.push({records,text,no:g.no})
   }
   apply('start')
   if(g.rank)r.eligibility=[]
   for(const side of ['home','away'])apply('event',{kind:'keeper',id:0,side,time:'00:00',player:1})
   frame(g.no===1?'První buly':'Úvodní buly',0)
   const duration=(sim.rules?.minutes||15)*60000,periods=sim.rules?.periods||2
   for(let part=1;part<=periods;part++){
    if(part>1){
     apply('pause');frame('Přestávka',duration)
     apply('next');frame('Začíná '+part+'. část',0)
    }
    const batch=goals.slice(Math.floor((part-1)*goals.length/periods),Math.floor(part*goals.length/periods))
    for(const [i,{side,player,assists}] of batch.entries()){
     const ms=Math.floor(duration*(i+1)/(batch.length+2)/1000)*1000,time=format11(ms)
     apply(side+'+',time)
     apply('event',{kind:'goal',id:r.v,side,time,player,assists,confirmed:true})
     frame('Gól · '+(side==='home'?'domácí':'hosté')+' · #'+player+' · asistence #'+assists[0],ms)
    }
    if(part===1){
     apply('event',{id:0,kind:'penalty',side:'away',time:format11(duration*.9),player:7,minutes:2,reason:'Hákování'})
     frame('Hákování · hosté · #7 · 2 min',duration*.9)
    }
   }
   apply('end');r.finished=g.no
   frame('Konec utkání',duration)
  }
  const split=frames.findIndex(f=>f.no===sim.games.find(g=>g.rank).no)-1
  tour={frames,split,i:0}
  filter11='';live11=true;tables=true;error='';render()
 }
 function moveTour(i,play=false){
  stopTour()
  if(!tour||!host.isConnected)return
  tour.i=i
  sim.records=tour.frames[i].records
  tour.awards=false
  if(i<tour.frames.length-1)tour.ceremony=null
  if(play&&i!==tour.split&&i<tour.frames.length-1)
   autoId=setTimeout(()=>moveTour(i+1,true),1200)
  render()
 }
 function preview11(){
  const view=audience11(sim)
  if(tour?.awards&&view.complete)view.awards=true
  const c=tour?.ceremony
  if(view.complete&&c?.show!=null)view.honor=c.announced[c.show]
  return view
 }
 function honors11(panel,players,keepers,leaders,label){
  const best=Math.max(0,...players.map(p=>p.goals))
  const rules=sim.rules
  let shooters=players.filter(p=>best&&p.goals===best)
  if(rules?.shooter==='points')shooters=shooters.filter(p=>p.points===shooters[0].points)
  const active=players.filter(p=>!p.keeper||p.appearances)
  const categories=[
   ['Nejlepší střelec',shooters,p=>p.goals+' G',rules?.shooter==='points'?'Góly, pak body':'Nejvíc gólů'],
   ['Nejproduktivnější hráč',leaders,p=>p.goals+' G + '+p.assists+' A = '+p.points+' b.',rules?.leader==='points'?'Nejvíc bodů':'Body, při shodě rozhodují góly'],
   ['Nejlepší brankář',keepers.filter(p=>p.appearances),p=>'Utkání '+p.appearances+' · Inkasováno '+p.against,'Volba pořadatele z nasazených brankářů'],
   ['Nejužitečnější hráč turnaje',active,p=>p.keeper?'Brankář · utkání '+p.appearances:p.goals+' G + '+p.assists+' A','Volba pořadatele · MVP']
  ]
  const ceremony=tour.ceremony??={choices:[],announced:[],show:null}
  const section=part(panel,'honors11')
  node(section,'h3','Individuální ocenění')
  node(section,'small','Výběr vidíš jen ty. Tlačítkem Vyhlásit ukážeš ocenění v místní generálce a přidáš ho do PDF.')
  const grid=part(section,'honorGrid11')
  categories.forEach(([title,list,info,rule],i)=>{
   if(rules&&[rules.shooter==='off',rules.leader==='off',!rules.keeper,!rules.mvp][i])return
   const card=part(grid,'honorCard11')
   const on=ceremony.show===i
   const automatic=i<2&&list.length===1
   const pick=automatic?0:ceremony.choices[i]
   const player=list[pick]
   const describe=p=>'#'+p.num+' '+p.name+' · '+label(p.team)
   node(card,'strong',title)
   node(card,'small',i<2&&list.length>1?'Shoda · vyber z '+list.length+' hráčů se stejným výsledkem':rule)
   if(!list.length){node(card,'span','Bez kandidátů');return}
   if(automatic)node(card,'b',describe(player))
   else{
    const select=node(card,'select')
    select.setAttribute('aria-label',title)
    select.add(new Option('Vybrat hráče…',''))
    list.forEach((p,k)=>select.add(new Option(describe(p),k)))
    select.value=String(pick??'')
    select.disabled=on
    select.onchange=()=>{
     ceremony.choices[i]=select.value===''?undefined:Number(select.value)
     ceremony.announced[i]=null
     render()
    }
   }
   node(card,'span',player?info(player):'Zatím nevybráno')
   const action=button(card,on?'Skrýt ocenění':ceremony.announced[i]?'Znovu vyhlásit':'Vyhlásit',()=>{
    if(on)ceremony.show=null
    else{
     ceremony.announced[i]={title,name:player.name,team:label(player.team),num:player.num,detail:info(player)}
     ceremony.show=i
     tour.awards=false
    }
    render()
   })
   action.disabled=!player
   if(on)card.classList.add('present11')
  })
  if(!grid.children.length)section.remove()
  return ceremony.announced.filter(Boolean)
 }
 function recap11(panel,row,chart,label){
  const source=sim
  const {games,groups,bands}=chart
  const {players,keepers,summary}=stats11(games,source.records)
  const places=bands.flatMap(t=>t.rows).sort((a,b)=>a.rank-b.rank)
  const total=id=>groups.concat(bands).flatMap(t=>t.rows).filter(x=>x.id===id)
    .reduce((a,x)=>({w:a.w+x.w,d:a.d+x.d,l:a.l+x.l,gf:a.gf+x.gf,ga:a.ga+x.ga}),{w:0,d:0,l:0,gf:0,ga:0})
  const scorers=players.filter(p=>p.goals>0||p.assists>0)
  const leaders=scorers.filter(p=>p.points===scorers[0].points&&(source.rules?.leader==='points'||p.goals===scorers[0].goals))
  const describe=p=>p.name+' · '+label(p.team)
  const summaryBox=part(panel,'recap11')
  node(summaryBox,'strong','Souhrn generálky · '+summary.games+' utkání · '+summary.goals+' gólů')
  node(summaryBox,'span','Vítěz · '+label(places[0].id))
  if(leaders.length)node(summaryBox,'span','V čele bodování · '+leaders.map(describe).join(', ')+' · '+leaders[0].points+' b.')
  const announced=honors11(panel,players,keepers,leaders,label)
  diplomas11({panel,places,announced,label,node,button,starts:source.starts})
  const status=node(summaryBox,'small')
  status.setAttribute('role','status')
  const download=button(row,'Výsledky do PDF',async()=>{
   const active=()=>download.isConnected&&source===sim&&source.records===tour?.frames.at(-1).records
   if(!active()||download.disabled)return
   download.disabled=true;status.textContent='Připravuji výsledkovou listinu…'
   const paper=node(document.body,'div')
   paper.className='print07 recapPaper11';paper.setAttribute('aria-hidden','true')
   try{
    await document.fonts.ready
    if(!active())return
    const doc=tournamentPaper07(paper,{title:'VÝSLEDKY TURNAJE',event:'Hokej ZZS 2027 · Kapka Resort',dates:'GENERÁLKA · FIKTIVNÍ TÝMY'})
    const record=x=>[x.w+' / '+x.d+' / '+x.l,x.gf+' : '+x.ga]
    doc.cards([['TÝMY',places.length,'blue07'],['UTKÁNÍ',summary.games,'green07'],['GÓLY',summary.goals,'blue07']])
    doc.table('Konečné pořadí',['Tým','V / R / P','Skóre','Místo'],places.map(x=>[label(x.id),...record(total(x.id)),x.rank+'.']))
    doc.note('Bilance a skóre zahrnují celý turnaj. O pořadí rozhodují zápasy o umístění v jednotlivých pásmech.')
    doc.page()
    const table=t=>doc.table(t.title,['Tým','V / R / P','Skóre','Body'],t.rows.map(x=>[x.rank+'. '+label(x.id),...record(x),x.points]))
    groups.forEach(table)
    doc.note(summary12(source.rules))
    doc.page()
    bands.forEach(table)
    doc.note('V každém pásmu začínají týmy s nulou bodů. Číslo před názvem týmu označuje výsledné umístění.')
    const startResults=paper.children.length
    for(const finals of [false,true]){
     doc.page()
     for(const day of [0,1,2]){
      const matches=games.filter(g=>!!g.rank===finals&&g.day===day)
      if(!matches.length)continue
      doc.table(date10d(source.starts,day)+' · '+(finals?'O umístění':'Základní skupiny'),['Utkání','Domácí','Hosté','Skóre'],matches.map(g=>{
       const r=source.records[g.no]
       return ['#'+g.no+'   '+clock(g.start)+'   '+g.phase,...g.pair.map(label),r.home+' : '+r.away]
      }))
     }
    }
    for(const page of Array.from(paper.children).slice(startResults))page.classList.add('matchesPaper11')
    doc.page()
    const cutoff=scorers[9]
    const best=scorers.filter((p,i)=>i<10||p.points===cutoff.points&&p.goals===cutoff.goals)
    doc.table('Kanadské bodování · první desítka včetně shod',['Hráč a tým','Góly','Asistence','Body'],best.map(p=>[describe(p),p.goals,p.assists,p.points]))
    doc.page()
    doc.table('Nasazení brankáři',['Brankář a tým','Utkání','Inkasováno','Dres'],keepers.filter(p=>p.appearances).map(p=>[describe(p),p.appearances,p.against,'#'+p.num]))
    doc.note('Nasazení se počítá jednou za utkání. Bez počtu střel nelze určit úspěšnost zákroků.')
    if(announced.length){
     doc.page()
     doc.table('Vyhlášená individuální ocenění',['Ocenění','Hráč','Tým','Dres'],announced.map(x=>[x.title,x.name,x.team,'#'+x.num]))
     for(const x of announced)doc.note(x.title+' · '+x.name+' · '+x.detail)
    }
    const pages=doc.finish()
    const file=await pdfFile(pages,'Hokej-ZZS-2027-vysledky-GENERALKA-TEST.pdf',active)
    if(!active())return
    const a=node(summaryBox,'a','Stáhnout PDF znovu')
    const url=URL.createObjectURL(file)
    a.href=url;a.download=file.name;a.click()
    status.textContent='PDF je připravené. '
    setTimeout(()=>{URL.revokeObjectURL(url);a.remove();download.disabled=false;status.textContent=''},60000)
   }catch{
    status.textContent='PDF se nepodařilo vytvořit. Zkus to znovu.'
    download.disabled=false
   }finally{paper.remove()}
  })
 }
 function guide(top,chart,label){
  const {frames,i,split,awards}=tour,end=frames.length-1
  const f=frames[i],g=chart.games.find(x=>x.no===f.no),r=f.records[f.no]
  const panel=part(top,'tour11')
  const count=Object.values(f.records).filter(x=>x.state==='final').length
  const stage=awards?'Vyhlášení vítěze':i===end?'Konečné pořadí':i===split?'Skupiny dohrány':g.rank?g.phase:'Skupina '+g.phase
  const header=part(panel,'row11')
  node(header,'strong',stage)
  node(header,'b',count+' / '+chart.games.length+' utkání')
  part(part(panel,'progress11c'),'').style.width=count/chart.games.length*100+'%'
  if(awards){
   for(const x of chart.bands.flatMap(t=>t.rows).slice(0,3))
    part(panel,'medal11',['🥇','🥈','🥉'][x.rank-1]+' '+label(x.id))
  }else{
   node(panel,'small',date10d(sim.starts,g.day)+' · '+clock(g.start)+' · #'+g.no+(r?' · '+r.period+'. část · '+format11(r.timer.ms):''))
   const score=part(panel,'tourScore')
   node(score,'span',label(g.pair[0]));node(score,'b',r?r.home+' : '+r.away:'VS');node(score,'span',label(g.pair[1]))
   part(panel,'moment11',i===split?'Zkontroluj postupový klíč pod tabulkami.':f.text)
  }
  const row=part(panel,'row11')
  const action=(title,fn)=>button(row,title,fn)
  if(i===end&&!awards)action('Vyhlásit vítěze',()=>{if(tour.ceremony)tour.ceremony.show=null;tour.awards=true;render()}).classList.add('go11')
  if(i===end&&chart.complete)recap11(panel,row,chart,label)
  if(i<end){
   action(autoId?'Pozastavit':!i?'Vhodit první buly':i===split?'Spustit boje o umístění':'Přehrát',()=>autoId?moveTour(i):moveTour(i+1,true)).classList.add('go11')
   action('Další událost',()=>moveTour(i+1))
   action(i<split?'Dohrát skupiny':'Dohrát turnaj',()=>moveTour(i<split?split:end))
  }
  if(i)action(awards?'Zpět k výsledkům':'Krok zpět',()=>moveTour(awards?i:i-1))
  if(i)action('Od začátku',()=>moveTour(0))
  node(panel,'small',sim.teams.length+' fiktivních týmů · 3 dny · zrychlený čas. Přehrávání se zastaví po skupinách a před vyhlášením.')
 }
 let stream,streamKey
 function closeStream(){
  if(!stream)return
  stream.postMessage({view:null});stream.close();stream=null
 }
 function centerControls22(parent){
  const lock=data.schedule10?.lock
  if(!lock)return
  const w=lock.web22||{phase:'hidden',version:0,release:[]}
  const pane=node(parent,'details');pane.id='settings22'
  node(pane,'summary','WEB 22 · Turnajové centrum · TEST')
  if(!data.live11){node(pane,'p','Nejdřív zapni přenos v TESTU. Po vypnutí se zruší i zveřejnění soupisek.');return}
  const phase=node(pane,'select');phase.setAttribute('aria-label','Stav centra')
  for(const [key,title] of Object.entries({hidden:'Skrýt pouze centrum',scheduled:'Zveřejnit rozpis',delayed:'Odložit start',running:'Turnaj probíhá',paused:'Přerušení po zastavení hry',finished:'Konečné výsledky'}))node(phase,'option',title).value=key
  phase.value=w.phase
  const hint=node(pane,'p','Samostatný přenos pro diváky a halu zůstane zapnutý. Pro úplné vypnutí použij tlačítko Vypnout všechny přenosy ročníku.')
  const hintState=()=>{hint.hidden=phase.value!=='hidden'}
  phase.addEventListener('change',hintState);hintState()
  node(pane,'p','Zveřejnění schválených soupisek je dobrovolné. Zaškrtni pouze týmy s povolením zveřejnit jméno, číslo a pozici. Změna verze vyžaduje nový souhlas.')
  const boxes=actual.teams.map((team,i)=>{
   const sheet=(data.sheets||[]).find(x=>x.id==='reg:'+team.id&&x.state==='approved')
   if(!sheet)return null
   const label=node(pane,'label');label.style.display='block'
   const c=node(label,'input');c.type='checkbox';c.checked=sheet.rev===w.release[i]
   label.append(' '+team.label+' · verze '+sheet.rev)
   return {c,rev:sheet.rev}
  })
  node(pane,'p','Změna posune vybrané utkání i všechna následující téhož dne. Při odkladu zvol zápas č. 1. Před přerušením pozastav zápas u stolku.')
  const sel=node(pane,'select');sel.setAttribute('aria-label','Od zápasu')
  node(sel,'option','Časy beze změny').value='0'
  for(const g of actual.games)if(!actual.records[g.no])node(sel,'option','#'+g.no+' · '+(g.day+19)+'. 4. · '+clock(g.start)).value=g.no
  const time=node(pane,'input');time.type='time';time.setAttribute('aria-label','Nový začátek')
  const feedback=node(pane,'p');feedback.role='status'
  const save=button(pane,'Uložit pro WEB 22',async()=>{
   if(busy||!pane.isConnected)return
   const no=phase.value==='hidden'?0:+sel.value,minute=no?time.valueAsNumber/60000:0
   if(!Number.isInteger(minute)){feedback.textContent='Vyber čas.';return}
   const release=phase.value==='hidden'?[]:boxes.map(x=>x?.c.checked?x.rev:0)
   const body={action:'web22',account:data.account,rev:actual.rev,version:w.version,phase:phase.value,release,no,minute}
   const text=phase.selectedOptions[0].textContent+(phase.value==='hidden'?' · Samostatný přenos poběží dál.':'')+' · Soupisky ke zveřejnění '+release.filter(Boolean).length+(no?' · Od #'+no+' posun do konce dne, nový začátek '+time.value:'')
   save.disabled=true
   try{
    if(!await HokejDialog.ask({title:'Potvrdit nastavení webu?',scope:'HOKEJ ZZS · TEST',text,ok:'Uložit',cancel:'Zrušit'})||!pane.isConnected||busy){save.disabled=false;return}
    await call(body)
    location.reload()
   }catch{feedback.textContent='Změna nebyla potvrzena. Obnov stránku, zkontroluj stav utkání, odpočinek, posun a verze soupisek.'}
  })
 }

 function screens(top){
  const row=part(top,'row11 relay11')
  function link(text,url){
   const el=node(row,'a',text)
   el.target='_blank';el.rel='noopener noreferrer';el.href=url
  }
  if(sim){
   if(!window.BroadcastChannel){node(row,'small','Pro živou generálku použij prohlížeč s podporou sdílení mezi kartami.');return}
   if(!stream){
    streamKey=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
    const channel=stream=new BroadcastChannel('velin11-'+streamKey)
    channel.onmessage=e=>{
     if(e.data!=='read')return
     if(!host.isConnected||!sim||data.expires*1000<=Date.now()){closeStream();return}
     channel.postMessage({view:preview11()})
    }
   }
   stream.postMessage({view:preview11()})
   link('Diváci · generálka','/zive-2027#model='+streamKey)
   link('Hala · generálka','/zive-2027?hala=1#model='+streamKey)
   node(row,'small','Model se přenáší jen mezi kartami stejného prohlížeče.')
   return
  }
  closeStream()
  link('Pro diváky','/zive-2027')
  link('Obrazovka v hale','/zive-2027?hala=1')
  if(!actual){link('Ukázka přenosu','/zive-2027#ukazka');return}
  node(row,'small',data.live11?'Přenos v TESTU zapnutý':'Přenos v TESTU vypnutý')
  if(admin){
   if(data.live11){
    const off=button(row,'Vypnout všechny přenosy ročníku',()=>{if(!busy)stop233(data,off,call,node,()=>busy)})
    off.className='stop233'
    return
   }
   const toggle=button(row,'Zapnout přenos',async()=>{
    if(busy||!await HokejDialog.ask({title:'Zapnout přenos v TESTU?',scope:'HOKEJ ZZS · TEST',text:'Diváci a hala uvidí týmy, rozpis, výsledky, potvrzené časy gólů a tabulky. Centrum a soupisky se zveřejňují zvlášť.',ok:'Zapnout',cancel:'Zrušit'})||!row.isConnected||busy)return
    toggle.disabled=true
    try{
     const reply=await call({action:'broadcast11',rev:actual.rev,enabled:true,account:data.account})
     if(reply.enabled!==true)throw Error()
     location.reload()
    }catch{invalidate();node(row,'small','Změnu nelze ověřit. Obnov přehled.')}
   })
  }
 }
 function reset(){filter11='';live11=false;tables=false;day=0;selected=1;error='';render()}
 function render(){
  clearInterval(tickId)
  const s=sim||actual
  host.replaceChildren()
  const top=part(host,'panel07')
  const head=part(top,'row11')
  if(cloud){
   node(head,'strong','GENERÁLKA D1 · 12 FIKTIVNÍCH TÝMŮ')
   button(head,'Načíst z D1',enter23)
   button(head,'Odejít z generálky',()=>location.reload())
   if(s.records[1]?.state==='final'&&Object.keys(s.records).length===1)button(head,'Dohrát 29 utkání modelem',finish23)
   node(top,'small','Oddělený zápis v TESTU. Vkládej jen fiktivní údaje. Přenos je dostupný na odkazu generálky.')
   const a=node(top,'a','Turnajové centrum · generálka D1 ↗')
   a.href='https://hokej-test.habza.cz/centrum-2027?zkouska=d1';a.target='_blank';a.rel='noopener';a.style.color='#95deff'
  }else{
  if(!sim&&admin&&data.web22Test&&!actual)button(head,'Cloudová generálka · D1',enter23).classList.add('go11')
  node(head,'strong',sim?'GENERÁLKA · '+(s.linked?'MODEL Z LOSOVÁNÍ':'FIKTIVNÍ TÝMY'):s?'TEST · UZAMČENÝ ROZPIS V'+s.rev:'TEST · ČEKÁ SE NA LOS')
  button(head,sim?'Ukončit generálku':'Vyzkoušet zápis',async()=>{
   if(!sim)return trial()
   stopTour();if(tour)render()
   if(Object.keys(sim.records).length&&!await HokejDialog.ask({title:'Ukončit generálku?',text:'Zkušební výsledky se smažou.',ok:'Ukončit',cancel:'Zpět'}))return
   tour=null;sim=null;reset()
  })
  if(!sim)button(head,'Generálka celého turnaje',startTour).classList.add('go11')
  node(top,'small',sim?'Zkouška zůstane jen tady. Ukončením nebo obnovením stránky se smaže.':!s?'Pro zápis přihlášených týmů nejprve potvrď a uzamkni rozpis v Losovacím centru. Zatím můžeš vyzkoušet modelový zápis.':'Každou změnu ukládáme do TESTU. První zahájené utkání trvale zablokuje odemčení tohoto rozpisu.')
  if(!cloud&&!tour&&typeof pad13==='function'){
   if(!sim){
    let saved=false
    try{saved=!!localStorage.getItem('hokej13.demo')}catch{}
    button(head,saved?'Pokračovat u stolku · generálka':'Vyzkoušet stolek · iPad',()=>{
     const practice={records:{1:{state:'ready',v:0,period:1,home:0,away:0,events:[],squads:practice13()}},rules:s?.rules||preset12('clean')}
     pad13({board:top,data,s:practice,m:{no:1},pair:['HC Ledoví medvědi','HC Rysi'],sim:true,call,node,button,practice:true,close:()=>render()})
    }).classList.add('go11')
    if(saved)button(head,'Smazat zkoušku stolku',()=>{
     if(confirm('Smazat pouze zkušební zápas Medvědi – Rysi?')){localStorage.removeItem('hokej13.demo');render()}
    })
    for(const g of s?.games||[]){
     try{
      if(localStorage.getItem(padKey13(data,s,g.no)))button(head,'Místní zápis · #'+g.no,()=>{tables=false;selected=g.no;day=g.day;render();host.querySelector('.open13')?.click()})
     }catch{}
    }
   }
  }
  if(!sim&&!cloud&&data.manager){
   const practice=node(top,'details')
   node(practice,'summary','Vyzkoušet nanečisto')
   const group=part(practice,'row11')
   for(const b of [...head.querySelectorAll('button')]){
    if(!b.textContent.startsWith('Místní zápis'))group.append(b)
   }
  }
  screens(top)
  if(admin&&data.web22Test&&actual&&!sim)centerControls22(top)
  }
  if(!s)return
  const label=id=>s.teams.find(t=>t.id===id)?.label||id
  const chart=standings11(s.games,s.records,s.extras,s.rules)
  const games11=chart.games
  if(s.rules)node(top,'p',summary12(s.rules))
  if(tour)guide(top,chart,label)
  const nav=part(top,'row11 nav11c')
  for(const [i,title] of ['Zápis','Tabulky a postup','Statistiky hráčů'].entries()){
   if(tour&&!i)continue
   const tab=button(nav,title,()=>{if(tour)stopTour();tables=i===2?2:!!i;render()})
   tab.setAttribute('aria-pressed',String(Number(tables)===i))
  }
  if(sim&&!tour&&!Object.keys(s.records).length){
   button(nav,'Doplnit modelové výsledky',()=>{
    for(const g of s.games.filter(x=>!x.rank)){
     const [a,b]=g.pair.map(id=>s.teams.findIndex(x=>x.id===id))
     s.records[g.no]=sample(g,{home:a<b?3:1,away:a<b?1:3,v:1,finished:1,state:'final',period:s.rules?.periods||2})
    }
    tables=true;render()
   })
  }
  if(sim&&!tour&&chart.settled&&games11.filter(g=>g.rank).every(g=>!g.blocked&&!s.records[g.no])){
   button(nav,'Dohrát model o umístění',()=>{
    for(const g of games11.filter(g=>g.rank)){
     const [a,b]=g.pair.map(id=>s.teams.findIndex(x=>x.id===id))
     s.records[g.no]=sample(g,{home:a<b?4:2,away:a<b?2:4,v:1,finished:1,state:'final',period:s.rules?.periods||2,eligibility:[]})
    }
    tables=true;render()
   })
  }
  function showGame(g){
   day=g.day;selected=g.no;tables=false;error='';render();boardScroll()
  }
  if(tables===2){
   const wrap=part(host,'panel07 tables11c stats11d')
   const filters=part(wrap,'row11')
   const club=node(node(filters,'label','Tým'),'select')
   club.add(new Option('Všechny týmy',''))
   s.teams.forEach(t=>club.add(new Option(t.label,t.id)))
   club.value=filter11
   club.onchange=()=>{filter11=club.value;render()}
   const scope=node(node(filters,'label','Utkání'),'select')
   scope.add(new Option('Jen ukončená','closed'));scope.add(new Option('Včetně rozehraných','live'))
   scope.value=live11?'live':'closed'
   scope.onchange=()=>{live11=scope.value==='live';render()}
   const {players,keepers,summary:q}=stats11(games11,s.records,filter11,live11)
   const tiles=part(wrap,'tiles11d')
   for(const [text,n] of [['Utkání',q.games],['Góly',q.goals],['Bez střelce',q.unknown],['Čas k ověření',q.unconfirmed]]){
    const tile=part(tiles,'');node(tile,'small',text);node(tile,'strong',n)
   }
   if(!q.games)node(wrap,'p','Zatím žádné zápasy ve výběru. Zkus zahrnout rozehraná utkání.')
   function statsTable(title,headers,rows,values){
    const card=part(wrap,'table11c')
    node(card,'h3',title)
    if(!rows.length){node(card,'small','Pro tento výběr nejsou k dispozici hráči ze soupisek.');return}
    const table=node(card,'table'),head=node(node(table,'thead'),'tr')
    for(const text of headers)node(head,'th',text)
    const body=node(table,'tbody')
    let rank=0
    rows.forEach((p,i)=>{
     if(!i||p.points!==rows[i-1].points||p.goals!==rows[i-1].goals)rank=i+1
     const tr=node(body,'tr')
     node(tr,'td',rows===players?rank+'.':'#'+p.num)
     const who=node(tr,'td',(rows===players?'#'+p.num+' · ':'')+p.name)
     node(who,'small',label(p.team))
     for(const value of values(p))node(tr,'td',value)
    })
   }
   statsTable('Kanadské bodování',['#','Hráč','G','A','TM','B'],players,p=>[p.goals,p.assists,p.minutes,p.points])
   node(wrap,'small','B = góly + asistence. Při shodě rozhodují góly. TM = trestné minuty. Týmové tresty mimo hráče · '+q.teamMinutes+' min.')
   statsTable('Brankáři',['Dres','Brankář','Nasazení','Inkasováno'],keepers,p=>[p.appearances,p.appearances?p.against:'–'])
   node(wrap,'p','Góly do prázdné branky · '+q.empty+'  /  Bez určeného brankáře · '+q.noKeeper)
   node(wrap,'small','Nasazení počítáme jednou za utkání podle zápisů střídání. Rozhoduje pořadí zápisů. Bez evidence střel nelze spočítat úspěšnost zákroků.')
   node(wrap,'small','Hráče spojujeme podle týmu, jména a čísla dresu. Změna čísla vytvoří samostatný řádek.')
   return
  }
  if(tables){
   const wrap=part(host,'panel07 tables11c')
   node(wrap,'h3',chart.complete?'Konečné pořadí':chart.settled?'Utkání o umístění':'Základní skupiny')
   const count=games11.filter(g=>s.records[g.no]?.state==='final').length
   node(wrap,'strong','Ukončeno '+count+' z '+games11.length+' utkání · TEST')
   node(wrap,'p',summary12(s.rules)+' · Počítají se pouze ukončená utkání.')
   const rules=node(wrap,'details')
   node(rules,'summary','Jak rozhoduje shoda a kdo postupuje?')
   node(rules,'p',s.rules?.tie==='fair'?'Vzájemné body, celkový rozdíl, vstřelené góly, méně trestných minut a nakonec los správce.':s.rules?.tie==='diff'?'Celkový rozdíl, vstřelené góly, následně vzájemná minitabulka a rozhodnutí správce.':'Při rovnosti bodů rozhodují vzájemné zápasy všech týmů se stejným počtem bodů. Porovnáváme body, rozdíl skóre a vstřelené góly v této minitabulce. Pak celkový rozdíl skóre a vstřelené góly. Úplnou shodu řeší správce po dohrání celé skupiny.')
   node(rules,'p','Týmy na stejném místě ve skupinách hrají mezi sebou. Každé pásmo začíná s nulou bodů. Doplňkové týmy nepostupují. Po zahájení bojů o umístění se základní skupiny uzamknou.')
   if(error||stale)node(wrap,'p',error||'Obnov přehled.').className='issue11'
   const progress=part(wrap,'progress11c')
   part(progress,'').style.width=count/games11.length*100+'%'
   const groups=part(wrap,'grid11c')
   function showTable(t,grid){
    const card=part(grid,'table11c')
    node(card,'h3',t.title+' · '+t.done+'/'+t.total)
    node(card,'small',t.pending?'Vyřeš pravidlo doplňkového týmu v Týmech.':t.tie?'Shoda · čeká na rozhodnutí správce':t.ready?'Pořadí určeno':'Průběžné pořadí')
    const table=node(card,'table')
    const head=node(node(table,'thead'),'tr')
    for(const c of ['#','Tým','Z','V','R','P','Skóre',...(s.rules?.tie==='fair'?['TM']:[]),'B'])node(head,'th',c)
    const body=node(table,'tbody')
    t.rows.forEach(x=>{
     const tr=node(body,'tr')
     const extra=x.extra?' · mimo postup':''
     for(const c of [x.extra?'–':x.rank+'.',label(x.id)+extra,x.n,x.w,x.d,x.l,x.gf+':'+x.ga,...(s.rules?.tie==='fair'?[x.penalty]:[]),x.points])node(tr,'td',c)
     if(x.tied&&!t.decision)tr.className='tie11c'
    })
    if(t.decision)node(card,'small','Rozhodnutí · '+t.decision.reason)
    if(t.tie&&(admin||sim)&&!stale&&(sim||['open','draft'].includes(data.tournament.phase))){
     const details=node(card,'details')
     node(details,'summary','Rozhodnout shodu')
     const picks=t.rows.map((x,i)=>{
      if(!x.tied)return null
      const select=node(node(details,'label','Pořadí v tabulce · '+(i+1)+'. místo'),'select')
      select.add(new Option('Vyber tým',''))
      t.rows.forEach((y,j)=>{if(x.block===y.block)select.add(new Option(label(y.id),j))})
      return select
     })
     const why=node(node(details,'label','Důvod rozhodnutí'),'input');why.maxLength=120
     const msg=node(details,'small')
     button(details,'Potvrdit pořadí',async()=>{
      const event={token:t.token,order:picks.map((p,i)=>p?p.value===''?-1:Number(p.value):i),reason:why.value}
      const record=s.records[t.anchor],next=decision11(t,record,event)
      if(!next){msg.textContent='Vyber každý tým jednou a zadej důvod alespoň třemi znaky.';return}
      if(!await HokejDialog.ask({title:'Potvrdit pořadí?',text:event.order.map(i=>label(t.rows[i].id)).join(' · ')+' — '+why.value,ok:'Potvrdit',cancel:'Zrušit'})||!card.isConnected||busy)return
      if(sim){s.records[t.anchor]=next;render();return}
      busy=true;host.querySelectorAll('button').forEach(b=>b.disabled=true)
      try{
       const reply=await saveGame({action:'record11',account:data.account,game:t.anchor,rev:s.rev,v:record.v,op:'order',event})
       s.records[t.anchor]=reply.record
      }catch{invalidate();stale=true;error='Rozhodnutí nelze ověřit. Obnov přehled.'}
      finally{busy=false;if(host.isConnected)render()}
     })
    }
   }
   for(const t of chart.groups)showTable(t,groups)
   if(chart.bands.length){
    node(wrap,'h3',chart.complete?'Pořadí podle umístění':'Tabulky o umístění')
    const bands=part(wrap,'grid11c')
    chart.bands.forEach(t=>showTable(t,bands))
   }
   node(wrap,'h3','Postupový klíč')
   node(wrap,'small',!chart.settled?'Zápis se otevře po dohrání a určení pořadí všech skupin.':games11.some(g=>g.blocked)?'V některém pásmu chybí oprávněný tým. Dotčené zápasy zůstávají uzavřené.':'Výběrem dvojice otevřeš zápis utkání.')
   for(const g of games11.filter(x=>x.rank)){
    const row=button(wrap,'',()=>showGame(g))
    row.className='pair11c'
    if(tour)row.disabled=true
    const result=s.records[g.no]
    node(row,'small','#'+g.no+' · '+g.phase+' · '+date10d(s.starts,g.day)+' '+clock(g.start))
    node(row,'span',g.pair.map(label).join(' – '))
    node(row,'strong',result?result.home+' : '+result.away+(result.sn?' · SN '+label(g.pair[result.sn==='home'?0:1]):'')+' · '+statuses[result.state]:g.blocked?'Čeká':tour?'V plánu':'Zápis →')
   }
   return
  }
  const tabs=part(top,'days11')
  for(const d of [0,1,2]){
   const games=games11.filter(x=>x.day===d)
   const btn=button(tabs,date10d(s.starts,d)+' · '+games.length,()=>{day=d;selected=games[0].no;error='';render()})
   btn.setAttribute('aria-pressed',String(day===d))
  }
  const m=games11.find(x=>x.no===selected)
  const r=s.records[m.no]||{state:'ready',v:0,home:0,away:0,period:1}
  const board=part(host,'panel07 rink11')
  const line=part(board,'row11')
  node(line,'strong','#'+m.no+' · '+(m.rank?m.phase:'Skupina '+m.phase)+' · '+clock(m.start)+'–'+clock(m.end))
  node(line,'b',m.blocked?'Čeká na pořadí':statuses[r.state]+(r.v?' · '+r.period+'. část':''))
  const pair=m.pair.map(label)
  if(r.sn)node(board,'strong','Na nájezdy vyhrál '+pair[r.sn==='home'?0:1])
  const active=!m.blocked&&(r.state==='live'||r.state==='pause')
  if(active){
   const bar=part(board,'timer11d')
   const group=part(bar,'')
   const running=r.timer?.since!=null
   node(group,'small','Pomocný čas · '+(running?'běží':'stojí'))
   const output=node(group,'strong')
   function tick(){
    if(!output.isConnected){clearInterval(tickId);return}
    const elapsed=elapsed11(r),profile=s.rules
    output.textContent=format11(elapsed)
    if(profile){
     const left=profile.minutes*60000-elapsed
     const clean=profile.clock==='clean'||profile.clock==='mixed'&&r.period===profile.periods&&left<=profile.last*60000
     group.firstChild.textContent=left<=0?'Čas části vypršel · ověř v hale':(clean?'Čistý čas':'Hrubý čas')+' · '+(running?'běží':'stojí')
    }
   }
   tick()
   if(running)tickId=setInterval(tick,250)
   if(r.state==='live')button(bar,running?'Zastavit čas':'Spustit čas',()=>act(running?'stopClock':'runClock'))
   const adjust=part(board,'clockSet11d row11')
   adjust.hidden=true
   button(bar,'Srovnat čas',()=>{
    adjust.hidden=!adjust.hidden
    if(!adjust.hidden){field.value=format11(elapsed11(r));field.focus()}
   })
   const field=node(node(adjust,'label','Odehráno v části · MM:SS'),'input')
   field.maxLength=5
   const warning=node(adjust,'small')
   button(adjust,'Nastavit čas',()=>{
    if(!/^\d{2}:[0-5]\d$/.test(field.value)){warning.textContent='Zadej např. 03:42.';return}
    act('setClock',field.value)
   })
  }
  const scores=part(board,'scores11')
  for(const [i,key] of ['home','away'].entries()){
   const team=part(scores,'team11')
   node(team,'small',i?'HOSTÉ':'DOMÁCÍ')
   node(team,'h3',pair[i])
   node(team,'strong',m.blocked?'–':r[key])
   if(active){
    const row=part(team,'adjust11')
    const minus=button(row,'−1',()=>act(key+'-'))
    minus.disabled=!r[key];minus.setAttribute('aria-label','Odečíst gól · '+pair[i])
    const plus=button(row,'+ Gól',()=>act(key+'+',r.timer?format11(elapsed11(r)):undefined))
    plus.disabled=r[key]>=99;plus.setAttribute('aria-label','Přidat gól · '+pair[i])
   }
  }
  const controls=part(board,'row11 controls11')
  const other=s.games.find(g=>g.no!==m.no&&['live','pause'].includes(s.records[g.no]?.state))
  const action=(title,op)=>button(controls,title,()=>act(op))
  if(m.blocked)node(controls,'small','Zápis se otevře po určení obou týmů v postupovém klíči.')
  else if(!sim&&!['open','draft'].includes(data.tournament.phase))node(controls,'small','Ročník je uzavřen.')
  else if(other&&!active){
   button(controls,'Přejít na rozehrané utkání č. '+other.no,()=>{day=other.day;selected=other.no;render();boardScroll()})
  }
  else if(!r.v){
   action('Zahájit utkání','start')
   if(!cloud&&!tour&&typeof pad13==='function')button(controls,'Zahájit u stolku · iPad',()=>act('start',undefined,true)).className='go11'
  }
  else if(active){
   if(r.state==='live')action('Přestávka','pause')
   else{
    action('Pokračovat','resume')
    if(r.period<(s.rules?.periods||3))action('Začít '+(r.period+1)+'. část','next')
   }
   if(needsSN12(s.rules,m)&&r.home===r.away){
    node(controls,'small','Při remíze vyber vítěze nájezdů. Gól do statistik nepřidávej.')
    pair.forEach((name,i)=>button(controls,'Vyhrál na nájezdy · '+name,()=>act('end',i?'away':'home')))
   }else action('Ukončit utkání','end').className='finish11'
  }else if(chart.frozen&&!m.rank)node(controls,'small','Skupiny jsou po zahájení bojů o umístění uzamčené.')
  else if(admin||sim)action('Otevřít pro opravu','reopen')
  if(!cloud&&!sim&&!m.blocked&&!r.v)node(board,'small','Při zahájení se zafixují schválené soupisky. Bez nich nepůjde později doplnit jména hráčů.').className='issue11'
  const note=node(board,'small',error||(!sim&&stale?'Zkontroluj uložený stav tlačítkem Obnovit.':m.blocked?'':r.v?(sim?'V modelu':'Uloženo v TESTU')+' · změna '+r.v:'Zkontroluj oba týmy před zahájením.'))
  note.setAttribute('role','status')
  if(error)note.className='issue11'
  if(!cloud&&!tour&&typeof pad13==='function'&&!m.blocked&&r.v){
   let pending=false
   try{pending=!sim&&!!localStorage.getItem(padKey13(data,s,m.no))}catch{}
   if(active||pending||r.state==='final'){
    if(pending)board.querySelectorAll('button').forEach(b=>b.disabled=true)
    const open=button(controls,'Stolek · iPad',()=>pad13({board,data,s,m,pair,sim,call,node,button,close:bad=>{
     if(bad&&!sim){invalidate();stale=true;error='Obnov zápis a zkontroluj místní změny.'}
     render()
    }}))
    open.className='open13 go11'
    if(pending)return
   }
  }
  eventsPanel()
  function eventsPanel(){
   if(!r.v||m.blocked)return
   const panel=part(board,'events11')
   const editable=active&&!busy&&(sim||(!stale&&['open','draft'].includes(data.tournament.phase)))
   const list=r.events||[],sides=['home','away']
   const name=(side,num)=>{
    const p=r.squads?.[sides.indexOf(side)].find(x=>x.num===num)
    return p?'#'+num+' '+p.name:''
   }
   const current={},descriptions=[]
   for(const e of list){
    const who=name(e.side,e.player)
    let text
    if(e.kind==='keeper'){
     current[e.side]=who||'Prázdná branka'
     text=current[e.side]
    }else if(e.kind==='goal'){
     const goalie=current[e.side==='home'?'away':'home']
     text=(who||'Střelec neuveden')+(e.assists.length?' · Asistence '+e.assists.map(n=>name(e.side,n)).join(', '):'')+' · '+(goalie?'Proti · '+goalie:'Brankář neuveden')
    }else text=(who||'Týmový trest')+' · '+e.minutes+' min · '+e.reason
    descriptions.push(text)
   }
   const tools=part(panel,'row11')
   node(tools,'h3','Zápis utkání')
   if(editable){
    button(tools,'+ Trest',()=>form('penalty'))
    button(tools,'Brankář',()=>form('keeper'))
   }
   const editor=part(panel,'editor11')
   const latest=list[list.length-1]
   if(editable&&latest?.kind==='goal'&&latest.player===null){
    const quick=button(board,'Střelec a asistence',()=>form('goal',latest))
    quick.className='quick11';controls.before(quick)
   }
   for(const [i,side] of sides.entries()){
    const players=r.squads?.[i]||[]
    node(panel,'small',pair[i]+' · '+(current[side]||'Brankář neurčen')+' · '+list.filter(e=>e.side===side&&e.kind==='penalty').reduce((n,e)=>n+e.minutes,0)+' trest. min')
    if(!players.length)node(panel,'small','Bez schválené soupisky při zahájení. K dispozici je skóre a týmový trest.').className='issue11'
   }
   node(panel,'h3','Průběh utkání')
   node(panel,'small','Nejnovější zápis je nahoře. Brankáře určuje pořadí zápisů. Čas je údaj ze hry.')
   if(!list.length)node(panel,'small',r.home+r.away?(sim?'Modelové skóre bez podrobností.':'Starší skóre bez podrobností.'):'Zatím bez událostí.')
   const titles={goal:'Gól',penalty:'Trest',keeper:'Brankář'}
   for(let i=list.length-1;i>=0;i--){
    const e=list[i],item=part(panel,'item11 '+e.kind)
    node(item,'strong',e.period+'. část · '+(e.time||'–:–')+' · '+titles[e.kind]+' · '+pair[sides.indexOf(e.side)])
    if(e.kind==='goal')node(item,'small',(e.confirmed?'Čas potvrzen podle haly':'Čas k ověření')+(e.captured&&e.captured!==e.time?' · při zápisu '+e.captured:''))
    node(item,'p',descriptions[i])
    if(editable){
     const bar=part(item,'row11')
     button(bar,e.kind==='goal'&&e.player===null?'Doplnit střelce':'Upravit',()=>form(e.kind,e))
     if(e.kind==='goal'&&!e.confirmed&&e.time)button(bar,'Potvrdit čas '+e.time,()=>act('event',{kind:'goal',id:e.id,player:e.player,assists:e.assists,side:e.side,time:e.time,confirmed:true}))
     button(bar,'Odebrat',()=>act('event',{kind:'delete',id:e.id}))
    }
   }
   function form(kind,old){
    editor.replaceChildren()
    const f=node(editor,'form')
    node(f,'h3',titles[kind]+' · '+(old?.period||r.period)+'. část')
    function select(parent,label,options,value){
     const el=node(node(parent,'label',label),'select')
     for(const [v,t] of options)el.add(new Option(t,String(v)))
     el.value=value??''
     return el
    }
    const side=select(f,'Tým',sides.map((s,i)=>[s,pair[i]]),old?.side||'home')
    side.disabled=!!old
    const time=node(node(f,'label','Čas v části · nepovinný'),'input')
    time.placeholder='MM:SS';time.maxLength=5;time.value=old?.time||''
    let official
    if(kind==='goal'){
     const choice=node(f,'label');choice.className='official11d'
     official=node(choice,'input');official.type='checkbox';official.checked=!!old.confirmed
     node(choice,'span','Čas souhlasí s oficiální časomírou'+(old.captured?' · zachyceno '+old.captured:''))
     time.oninput=()=>{official.checked=false}
    }
    const fields=part(f,'fields11')
    const msg=node(f,'small');msg.setAttribute('role','alert');msg.className='issue11'
    const buttons=part(f,'row11')
    button(buttons,'Zrušit úpravu',()=>editor.replaceChildren())
    node(buttons,'button','Uložit událost').type='submit'
    let player,a,b,minutes,reason
    function players(){
     fields.replaceChildren();msg.textContent=''
     const team=(r.squads?.[sides.indexOf(side.value)]||[]).filter(p=>kind!=='keeper'||p.pos==='G')
     const opts=team.slice().sort((x,y)=>x.num-y.num).map(p=>[p.num,name(side.value,p.num)])
     player=select(fields,{goal:'Střelec',penalty:'Potrestaný hráč',keeper:'Brankář'}[kind],[['',{goal:'Neuveden',penalty:'Týmový trest',keeper:'Prázdná branka'}[kind]],...opts],old?.player)
     if(!team.length)node(fields,'small',kind==='keeper'?'Na soupisce chybí brankář.':'Chybí schválená soupiska.')
     if(kind==='goal'){
      a=select(fields,'1. asistence',[['','Bez asistence'],...opts],old.assists[0])
      b=select(fields,'2. asistence',[['','Bez asistence'],...opts],old.assists[1])
     }
     if(kind==='penalty'){
      minutes=node(node(fields,'label','Délka trestu v minutách'),'input')
      minutes.type='number';minutes.min=1;minutes.max=60;minutes.value=old?.minutes||2
      reason=node(node(fields,'label','Provinění'),'input');reason.maxLength=80;reason.placeholder='Např. podrážení';reason.value=old?.reason||''
     }
    }
    f.oninput=()=>{msg.textContent=''}
    side.onchange=players;players()
    f.onsubmit=ev=>{
     ev.preventDefault()
     const event={id:old?.id||0,kind,side:side.value,time:time.value.trim(),player:player.value===''?null:Number(player.value)}
     if(event.time&&!/^\d{2}:[0-5]\d$/.test(event.time)){msg.textContent='Čas zadej ve formátu MM:SS, například 04:32.';return}
     if(official?.checked&&!event.time){msg.textContent='Nejdřív doplň čas gólu.';return}
     if(official)event.confirmed=official.checked
     if(kind==='goal')event.assists=[a.value,b.value].filter(Boolean).map(Number)
     if(kind==='penalty'){event.minutes=Number(minutes.value);event.reason=reason.value.trim()}
     if(!finish12(s.rules,m,r,'event',event)){msg.textContent='Čas je mimo délku části.';return}
     if(!step11(r,'event',admin||!!sim,event)){
      msg.textContent=kind==='goal'?'Asistence vyžaduje střelce. Každého hráče vyber jen jednou.':'Zkontroluj hráče, délku trestu a provinění.'
      return
     }
     act('event',event)
    }
    side.disabled?time.focus():side.focus()
    editor.scrollIntoView({block:'start'})
   }
  }
  const list=part(host,'panel07 list11')
  node(list,'h3','Utkání dne · '+date10d(s.starts,day))
  for(const g of games11.filter(x=>x.day===day)){
   const result=s.records[g.no]
   const row=button(list,'',()=>{selected=g.no;error='';render();boardScroll()})
   row.setAttribute('aria-pressed',String(g.no===m.no))
   node(row,'small','#'+g.no+' · '+clock(g.start))
   node(row,'span',g.pair.map(label).join(' – '))
   node(row,'b',result?result.home+' : '+result.away+(result.sn?' · SN '+label(g.pair[result.sn==='home'?0:1]):'')+' · '+statuses[result.state]:g.rank?g.phase:'Skupina '+g.phase)
  }
  if(busy||(!sim&&(stale||!['open','draft'].includes(data.tournament.phase))))board.querySelectorAll('button').forEach(b=>b.disabled=true)
  async function act(op,event,openPad=false){
   if(busy||(!sim&&stale))return
   const squads=sim?demoSquads(m):undefined
   if(!finish12(s.rules,m,r,op,event)){note.textContent='Čas je mimo délku části. Srovnej ho podle oficiální časomíry.';return}
   const next=step11(r,op,admin||!!sim,event,squads)
   if(!next)return
   if(op==='end'){next.finished=next.v;if(event)next.sn=event}
   if(m.rank&&op==='start')next.eligibility=[]
   const ask=event?.kind==='delete'?'Odebrat událost ze zápisu?':{start:'Zahájit utkání?',end:event?'Vítěz nájezdů · '+pair[event==='home'?0:1]+'?':'Potvrdit konečný výsledek?',reopen:'Otevřít zápis pro opravu?','home-':'Odečíst gól domácím?','away-':'Odečíst gól hostům?',next:'Zahájit další část?'}[op]
   if(ask&&!await HokejDialog.ask({scope:sim?'Generálka · bez uložení':'Zápis utkání · TEST',title:ask,text:(op==='end'&&r.events?.some(e=>e.kind==='goal'&&!e.confirmed)?'Některé časy gólů nejsou potvrzené. ':'')+pair[0]+'  '+next.home+' : '+next.away+'  '+pair[1]+(op==='start'&&m.rank?' · Základní skupiny se uzamknou.':'')+(op==='start'&&!sim&&!cloud?' · Před zahájením zkontroluj schválení soupisek. Potom už nelze změnit soupisky tohoto zápasu ani odemknout rozpis.':''),ok:'Potvrdit',cancel:'Zrušit'}))return
   if(!board.isConnected||busy||document.hidden||data.expires*1000<=Date.now())return
   error=''
   if(sim){if(op==='start'||op==='next')next.timer.since=Date.now();if(op==='end')next.timer={ms:elapsed11(r),since:null};s.records[m.no]=next;render();if(op==='start'||op.endsWith('+')||(event&&event.kind!=='delete'))boardScroll();if(openPad)host.querySelector('.open13')?.click();return}
   busy=true;host.querySelectorAll('button').forEach(b=>b.disabled=true)
   note.textContent='Ukládám…'
   try{
    const reply=await saveGame({action:'record11',account:data.account,game:m.no,rev:s.rev,v:r.v,...(m.rank&&op==='start'?{op:'advance',event:m.pair}:{op,event})})
    s.records[m.no]=reply.record
    if(!cloud&&!model()&&host.isConnected)box.querySelector('.matches10 .unlock11')?.remove()
   }catch(e){
    invalidate();stale=true;error=(e===409?'Zápis nebo rozpis se změnil.':'Uložení se nepodařilo ověřit.')+' Klikni na Obnovit a zkontroluj skóre.'
   }finally{busy=false;if(host.isConnected){render();if(op==='start'||op.endsWith('+')||(event&&event.kind!=='delete'))boardScroll();if(openPad&&!stale)host.querySelector('.open13')?.click()}}
  }
 }
 function boardScroll(){host.querySelector('.rink11')?.scrollIntoView({block:'start'})}
 return mode=>{
  if(!shown){shown=true;render()}
  if(mode!=='current'||busy||stale)return
  if(sim||cloud){HokejDialog.notify('Nejdřív ukonči generálku.');return}
  const {current,next}=match15(actual)
  const target=current||next
  if(!target)return
  day=target.day;selected=target.no;tables=false;render()
  if(current&&host.querySelector('.open13'))host.querySelector('.open13').click()
  else boardScroll()
 }
}

async function stop233(data,b,call,node,busy=()=>false){
 if(!data.live11||!data.roles.includes('admin')||!data.desk11||b.disabled||busy())return
 b.disabled=true
 try{
  const ok=await HokejDialog.ask({title:'Vypnout všechny přenosy ročníku?',scope:'VELÍN · TEST',text:'Po další aktualizaci se skryje centrum, divácký přehled i tabule v hale. Zveřejnění soupisek se zruší. Zápisy zůstanou uložené. Oddělená generálka D1 poběží dál.',ok:'Vypnout vše',cancel:'Zrušit'})
  if(!ok||!b.isConnected||busy()){b.disabled=false;return}
  const out=await call({action:'broadcast11',rev:data.desk11.rev,enabled:false,account:data.account})
  if(out.enabled!==false)throw Error()
  location.reload()
 }catch{node(b.parentElement,'p','Vypnutí se nepodařilo ověřit. Obnov stránku a zkontroluj přenos.').setAttribute('role','alert')}
}
