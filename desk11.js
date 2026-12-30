function desk11({box,data,invalidate,node,button,call,model}){
 const host=node(box,'section');host.className='desk11'
 const actual=data.desk11,admin=data.roles.includes('admin')
 let sim=null,shown=null,selected=1,day=0,busy=false,error='',stale=false
 const part=(parent,style,text='')=>{const el=node(parent,'div',text);el.className=style;return el}
 const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
 const statuses={ready:'Připraveno',live:'Hraje se',pause:'Přestávka',final:'Ukončeno'}
 function trial(){
  const lock=model()
  const teams=lock?.teams||['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Žraloci','Draci','Jestřábi','Bobři'].map((name,i)=>({id:'m'+i,label:'HC '+name}))
  const games=lock?.schedule.games||plan10({groups:3,seeds:teams.map(t=>t.id),game:50,ice:15,rest:60,days:[11,11,8].map((count,i)=>({start:i?480:540,count,after:0,pause:0}))}).games
  sim={teams,games,starts:lock?.starts||data.tournament.starts,records:{},linked:!!lock}
  reset()
 }
 function reset(){day=0;selected=1;error='';render()}
 function render(){
  const s=sim||actual
  host.replaceChildren()
  const top=part(host,'panel07')
  const head=part(top,'row11')
  node(head,'strong',sim?'GENERÁLKA · '+(s.linked?'MODEL Z LOSOVÁNÍ':'FIKTIVNÍ TÝMY'):s?'TEST · UZAMČENÝ ROZPIS V'+s.rev:'TEST · ČEKÁ SE NA LOS')
  button(head,sim?'Ukončit generálku':'Vyzkoušet zápis',async()=>{
   if(!sim)return trial()
   if(Object.keys(sim.records).length&&!await HokejDialog.ask({title:'Ukončit generálku?',text:'Zkušební výsledky se smažou.',ok:'Ukončit',cancel:'Zpět'}))return
   sim=null;reset()
  })
  node(top,'small',sim?'Zkouška zůstane jen tady. Ukončením nebo obnovením stránky se smaže.':!s?'Pro zápis přihlášených týmů nejprve potvrď a uzamkni rozpis v Losovacím centru. Zatím můžeš vyzkoušet modelový zápis.':'Každou změnu ukládáme do TESTU. První zahájené utkání trvale zablokuje odemčení tohoto rozpisu.')
  if(!s)return
  const label=id=>s.teams.find(t=>t.id===id)?.label||id
  const tabs=part(top,'days11')
  for(const d of [0,1,2]){
   const games=s.games.filter(x=>x.day===d)
   const btn=button(tabs,date10d(s.starts,d)+' · '+games.length,()=>{day=d;selected=games[0].no;error='';render()})
   btn.setAttribute('aria-pressed',String(day===d))
  }
  const m=s.games.find(x=>x.no===selected)
  const r=s.records[m.no]||{state:'ready',v:0,home:0,away:0,period:1}
  const board=part(host,'panel07 rink11')
  const line=part(board,'row11')
  node(line,'strong','#'+m.no+' · '+(m.rank?m.phase:'Skupina '+m.phase)+' · '+clock(m.start)+'–'+clock(m.end))
  node(line,'b',m.rank?'Čeká na pořadí':statuses[r.state]+(r.v?' · '+r.period+'. část':''))
  const pair=m.pair.map(label)
  const scores=part(board,'scores11')
  const active=!m.rank&&(r.state==='live'||r.state==='pause')
  for(const [i,key] of ['home','away'].entries()){
   const team=part(scores,'team11')
   node(team,'small',i?'HOSTÉ':'DOMÁCÍ')
   node(team,'h3',pair[i])
   node(team,'strong',m.rank?'–':r[key])
   if(active){
    const row=part(team,'adjust11')
    const minus=button(row,'−1',()=>act(key+'-'))
    minus.disabled=!r[key];minus.setAttribute('aria-label','Odečíst gól · '+pair[i])
    const plus=button(row,'+ Gól',()=>act(key+'+'))
    plus.disabled=r[key]>=99;plus.setAttribute('aria-label','Přidat gól · '+pair[i])
   }
  }
  const controls=part(board,'row11 controls11')
  const other=s.games.find(g=>g.no!==m.no&&['live','pause'].includes(s.records[g.no]?.state))
  const action=(title,op)=>button(controls,title,()=>act(op))
  if(m.rank)node(controls,'small','Zápis se otevře po určení obou týmů v postupovém klíči.')
  else if(!sim&&!['open','draft'].includes(data.tournament.phase))node(controls,'small','Ročník je uzavřen.')
  else if(other&&!active){
   button(controls,'Přejít na rozehrané utkání č. '+other.no,()=>{day=other.day;selected=other.no;render();boardScroll()})
  }
  else if(!r.v)action('Zahájit utkání','start')
  else if(active){
   if(r.state==='live')action('Přestávka','pause')
   else{
    action('Pokračovat','resume')
    if(r.period<3)action('Začít '+(r.period+1)+'. část','next')
   }
   action('Ukončit utkání','end').className='finish11'
  }else if(admin||sim)action('Otevřít pro opravu','reopen')
  const note=node(board,'small',error||(!sim&&stale?'Zkontroluj uložený stav tlačítkem Obnovit.':m.rank?'':r.v?(sim?'V modelu':'Uloženo v TESTU')+' · změna '+r.v:'Zkontroluj oba týmy před zahájením.'))
  note.setAttribute('role','status')
  if(error)note.className='issue11'
  const list=part(host,'panel07 list11')
  node(list,'h3','Utkání dne · '+date10d(s.starts,day))
  for(const g of s.games.filter(x=>x.day===day)){
   const result=s.records[g.no]
   const row=button(list,'',()=>{selected=g.no;error='';render();boardScroll()})
   row.setAttribute('aria-pressed',String(g.no===m.no))
   node(row,'small','#'+g.no+' · '+clock(g.start))
   node(row,'span',g.pair.map(label).join(' – '))
   node(row,'b',result?result.home+' : '+result.away+' · '+statuses[result.state]:g.rank?g.phase:'Skupina '+g.phase)
  }
  if(busy||(!sim&&(stale||!['open','draft'].includes(data.tournament.phase))))board.querySelectorAll('button').forEach(b=>b.disabled=true)
  async function act(op){
   if(busy||(!sim&&stale))return
   const next=step11(r,op,admin||!!sim)
   if(!next)return
   const ask={start:'Zahájit utkání?',end:'Potvrdit konečný výsledek?',reopen:'Otevřít zápis pro opravu?','home-':'Odečíst gól domácím?','away-':'Odečíst gól hostům?',next:'Zahájit další část?'}[op]
   if(ask&&!await HokejDialog.ask({scope:sim?'Generálka · bez uložení':'Zápis utkání · TEST',title:ask,text:pair[0]+'  '+next.home+' : '+next.away+'  '+pair[1]+(op==='start'&&!sim?' · Po zahájení už nelze odemknout rozpis.':''),ok:'Potvrdit',cancel:'Zrušit'}))return
   if(!board.isConnected||busy||document.hidden||data.expires*1000<=Date.now())return
   error=''
   if(sim){s.records[m.no]=next;render();if(op==='start')boardScroll();return}
   busy=true;host.querySelectorAll('button').forEach(b=>b.disabled=true)
   note.textContent='Ukládám…'
   try{
    const reply=await call({action:'record11',account:data.account,game:m.no,rev:s.rev,v:r.v,op})
    s.records[m.no]=reply.record
    if(!model()&&host.isConnected)box.querySelector('.matches10 .unlock11')?.remove()
   }catch(e){
    invalidate();stale=true;error=(e===409?'Zápis nebo rozpis se změnil.':'Uložení se nepodařilo ověřit.')+' Klikni na Obnovit a zkontroluj skóre.'
   }finally{busy=false;if(host.isConnected){render();if(op==='start')boardScroll()}}
  }
 }
 function boardScroll(){host.querySelector('.rink11')?.scrollIntoView({block:'start'})}
 return ()=>{if(!shown){shown=true;render()}}
}
