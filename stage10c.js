// The presentation owns a temporary copy. Only a completed draw can replace a local draft.
function stage10c({host,node,button,order,g,label,linked,demo,mode,session,replay,finish,leave}){
 const curtain=node(host,'div')
 const screen=node(curtain,'dialog')
 screen.className='stage10c'
 screen.setAttribute('aria-label','Slavnostní losování Hokej ZZS')
 const box=(parent,cl,text='')=>{const el=node(parent,'div',text);el.className=cl;return el}
 const cmd=(parent,text,fn,cl='')=>{const b=button(parent,text,fn);b.className=cl;return b}
 const root=box(screen,'rinkC')
 const top=box(root,'mastC')
 const brand=box(top,'brandC')
 const logo=node(brand,'img');logo.src='https://hokej-test.habza.cz/assets/logo-hokej-zzs.svg';logo.alt='HOKEJ ZZS'
 logo.onerror=()=>{logo.remove();brand.textContent='HOKEJ ZZS'}
 box(top,'eventC','KAPKA RESORT   /   19.–21. DUBNA 2027')
 const actions=box(top,'actionsC')
 let owner=false,closed=false,timer,locked=false
 const full=cmd(actions,'Celá obrazovka',async()=>{
  try{
   if(document.fullscreenElement){await document.exitFullscreen();return}
   await curtain.requestFullscreen()
   if(!closed&&screen.showModal){screen.close();screen.showModal()}
   owner=true
   if(closed&&document.fullscreenElement)await document.exitFullscreen()
  }catch{full.hidden=true}
 })
 if(!document.fullscreenEnabled)full.hidden=true
 const resize=()=>{full.textContent=document.fullscreenElement?'Zmenšit':'Celá obrazovka'}
 resize();document.addEventListener('fullscreenchange',resize)
 const watch=new MutationObserver(()=>{if(!screen.isConnected)close()})
 watch.observe(document.body,{childList:true,subtree:true})
 function close(){
  if(closed)return
  closed=true;watch.disconnect();clearTimeout(timer)
  document.removeEventListener('fullscreenchange',resize)
  if(owner&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(screen.open)screen.close()
  curtain.remove()
 }
 const back=()=>{close();leave()}
 const toggle=()=>{root.classList.toggle('cleanC');h.focus({preventScroll:true})}
 cmd(actions,'Skrýt ovládání',toggle)
 root.addEventListener('click',e=>{
  if(!locked&&root.classList.contains('cleanC')&&!e.target.closest('button'))toggle()
 })
 cmd(actions,'Zpět',back)
 screen.oncancel=e=>{e.preventDefault();back()}
 const ids=session.ids,n=order.length
 const manual=!replay&&mode==='live'
 const headline=box(root,'headC')
 const flag=box(headline,'flagC',(demo?'GENERÁLKA':'TEST')+'   /   '+(replay?'PŘEHRÁNÍ':manual?'RUČNÍ LOS':mode==='pots'?'LOSOVACÍ KOŠE':'ČISTÝ LOS'))
 const h=node(headline,'h1');h.tabIndex=-1
 const count=box(headline,'countC')
 const meter=box(root,'meterC'),fill=box(meter,'')
 const board=box(root,'boardC');board.style.setProperty('--gc',g)
 const dock=box(root,'dockC')
 const live=box(root,'announceC');live.setAttribute('role','status')
 const codes={moravskoslezsky:'MSK',bratislava:'BA',jihomoravsky:'JMK',bohemia:'BOH',vysocina:'VYS',praha:'PHA',jihocesky:'JČK',zlinsky:'ZLK',olomoucky:'OLK','zlin-b':'ZLB',pardubicky:'PAK',ustecky:'ULK',mz:'MZ'}
 const badges=['LM','PL','RYS','SOK','VLK','ORL','PAN','TYG','ŽRA','DRA','JES','BOB']
 const colors=['#c52f46','#087b73','#265cb4','#a52656','#d47513','#006c98','#733686','#bb3643','#008d88','#3251a6','#9f4d15','#297640']
 function crest(parent,id){
  const k=demo?Number(id.slice(1)):Object.keys(codes).indexOf(linked(id))
  const emblem=box(parent,'crestC')
  emblem.setAttribute('aria-hidden','true')
  emblem.style.setProperty('--inkC',colors[(k<0?order.indexOf(id):k)%colors.length])
  node(emblem,'b',demo?badges[k]:codes[linked(id)]||label(id).replace(/^HC\s+/i,'').slice(0,3).toUpperCase())
 }
 function paint(last=false){
  const i=ids.length,done=i===n,group='ABC'[i%g]
  root.classList.toggle('doneC',done)
  h.textContent=done?'Rozlosování skupin':'Slavnostní losování'
  count.textContent=i+' / '+n
  fill.style.width=i/n*100+'%'
  board.replaceChildren();dock.replaceChildren()
  for(let j=0;j<g;j++){
   const col=box(board,'poolC'+(!done&&i%g===j?' nextC':''))
   const cap=box(col,'capC');node(cap,'b','ABC'[j]);node(cap,'span','Skupina '+'ABC'[j])
   for(let pos=j;pos<n;pos+=g){
    const row=box(col,'slotC')
    const id=ids[pos]
    if(id!==undefined){
     crest(row,id);node(row,'span',label(id))
     if(pos===i-1&&last)row.classList.add('landC')
    }else{
     row.classList.add('emptyC')
     node(row,'b','ABC'[j]+(1+Math.floor(pos/g)))
     if(pos===i)node(row,'span','Na řadě')
    }
   }
  }
  const msg=box(dock,'statusC')
  node(msg,'small',done?'VŠECHNY TÝMY ROZDĚLENY':(replay||mode==='free'?'TAH '+(i+1):'KOŠ '+(1+Math.floor(i/g))+' / '+n/g))
  node(msg,'b',done?'Losování dokončeno':'Skupina '+group)
  const controls=box(dock,'controlsC')
  if(done){
   if(!replay)cmd(controls,'Převzít do rozpisu',()=>{
    if(locked)return
    const seeds=ids.map((_,k)=>ids[slot10(k,g)])
    close();finish(seeds)
   },'goldC')
   else cmd(controls,'Ukončit přehrání',back,'goldC')
  }else if(manual){
   const start=i-i%g
   for(const id of order.slice(start,start+g))if(!ids.includes(id))cmd(controls,label(id),()=>pick(id),'choiceC')
  }else cmd(controls,'Odhalit tým',()=>pick(session.queue[i]),'goldC')
  if(i)cmd(controls,'Vrátit tah',()=>{if(!locked){ids.pop();paint()}},'undoC')
  if(done||replay)cmd(controls,'Od začátku',()=>{
   if(!locked&&(replay||confirm('Zrušit všechny tahy této ukázky?'))){ids.length=0;paint()}
  })
  if(root.classList.contains('cleanC'))h.focus({preventScroll:true})
  else controls.querySelector('button')?.focus({preventScroll:true})
  if(matchMedia('(max-width:680px)').matches&&last){
   board.querySelector('.landC')?.scrollIntoView({block:'center'})
  }
 }
 function pick(id){
  if(locked||closed||ids.includes(id)||!order.includes(id))return
  const i=ids.length
  if(manual&&Math.floor(order.indexOf(id)/g)!==Math.floor(i/g))return
  locked=true;ids.push(id)
  const reveal=box(screen,'revealC')
  const card=box(reveal,'cardC')
  box(card,'tagC','SKUPINA  '+'ABC'[i%g])
  crest(card,id);node(card,'strong',label(id))
  live.textContent=label(id)+' · skupina '+'ABC'[i%g]
  const target=board.children[i%g]
  target.classList.add('targetC')
  timer=setTimeout(()=>{
   reveal.remove();locked=false;paint(true)
  },matchMedia('(prefers-reduced-motion: reduce)').matches?300:1750)
 }
 screen.onkeydown=e=>{
  if(e.key==='Escape')return
  if(locked||e.repeat){e.preventDefault();return}
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key.toLowerCase()==='h'){e.preventDefault();toggle();return}
  if(root.classList.contains('cleanC')&&e.code==='Space'&&!manual&&ids.length<n){
   e.preventDefault();pick(session.queue[ids.length]);return
  }
  if(/^[123]$/.test(e.key)){
   const b=dock.querySelectorAll('.choiceC')[Number(e.key)-1]
   if(b){e.preventDefault();b.click()}
  }
 }
 if(screen.showModal)screen.showModal()
 else screen.setAttribute('open','')
 paint()
}
