;(()=>{
const $=id=>document.getElementById(id)
const node=(parent,tag,text='',cls='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n
}
const params23=new URLSearchParams(location.search),center23=params23.has('centrum')||params23.has('zkouska')
const stage23=params23.get('zkouska')
const valid23=params23.get('centrum')==='1'&&params23.getAll('centrum').length===1&&(stage23===null||params23.getAll('zkouska').length===1&&/^(hra|pauza|odklad|konec|d1)$/.test(stage23))
if(center23&&valid23){
 const back=node(document.querySelector('nav'),'a','← Centrum')
 back.href='https://hokej-test.habza.cz/centrum-2027'+(stage23?'?zkouska='+stage23:'')
 back.style.cssText='color:#9fe2ff;padding:10px;font-weight:bold'
 $('kind').textContent=stage23==='d1'?'GENERÁLKA D1 · FIKTIVNÍ TÝMY':stage23?'TEST · FIKTIVNÍ TÝMY · PEVNÝ ČAS':'TEST · CENTRUM 2027'
}
const sample=!center23&&location.hash==='#ukazka'
const local=!center23&&location.hash.startsWith('#model=')
const board=$('board'),content=$('content'),tabs=$('tabs')
const status={live:'Hraje se',pause:'Přestávka',final:'Konec',ready:'V plánu',pending:'Čeká na pořadí'}
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
let screen=null,at=0,stale=true,tab='program',timer,quiet,channel,last='',pending=false
const day=i=>new Date(Date.parse(screen.starts+'T12:00:00Z')+86400000*i).toLocaleDateString('cs-CZ',{timeZone:'UTC',weekday:'short',day:'numeric',month:'long'})
function controls(){
 document.body.classList.remove('quiet')
 clearTimeout(quiet)
 if(document.body.classList.contains('hall'))quiet=setTimeout(()=>{if(!document.querySelector('nav :focus-visible'))document.body.classList.add('quiet')},5000)
}
function mode(on){
 document.body.classList.toggle('hall',on)
 $('mode').textContent=on?'Divácký přehled':'Režim haly'
 window.scrollTo(0,0);controls()
}
mode(new URLSearchParams(location.search).get('hala')==='1')
$('mode').onclick=()=>mode(!document.body.classList.contains('hall'))
for(const type of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(type,controls)
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else{mode(true);await document.documentElement.requestFullscreen()}
 }catch{$('full').textContent='Použij režim celé obrazovky prohlížeče'}
}
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'Zmenšit':'Celá obrazovka'}
if(!document.documentElement.requestFullscreen)$('full').hidden=true
if(sample||local)$('kind').textContent=sample?'UKÁZKA · FIKTIVNÍ TÝMY':'GENERÁLKA · MÍSTNÍ MODEL'
function badge(parent,name){
 const team=node(parent,'div','','team')
 const code=name.replace(/^HC /,'').split(/\s+/).map(w=>w[0]).join('')
 node(team,'div',(code.length>1?code:name.replace(/^HC /,'')).slice(0,3).toUpperCase(),'shield')
 node(team,'div',name)
}
function focus(){
 const current=screen.games.find(g=>['live','pause'].includes(g.state))
 const finished=screen.games.filter(g=>g.state==='final')
 return current||(center23&&screen.games.find(x=>x.state==="ready"))||finished.at(-1)||screen.games[0]
}
function tick(){
 if(!screen||stale)return
 const g=focus(),out=$('time')
 if(out&&g.ms!=null)out.textContent=clock(Math.min(5999,(g.ms+(g.running?Date.now()-at:0))/1000))
}
function paint(){
 board.replaceChildren();tabs.replaceChildren();content.replaceChildren()
 if(!screen){
  node(board,'div','HOKEJ ZZS · TEST','tag')
  node(board,'h1',local?'Generálka není připojená':'Přenos zatím není spuštěný')
  node(board,'div',local?'Otevři přehled z generálky ve Velínu.':'Výsledky se zobrazí automaticky po zapnutí přenosu.','strip')
  return
 }
 if(local&&screen.complete&&screen.honor){
  const h=screen.honor
  node(board,'div','HOKEJ ZZS · 2027 · GENERÁLKA','tag')
  const award=node(board,'div','','honor11')
  node(award,'h1',h.title)
  node(award,'div','#'+h.num,'jersey11')
  node(award,'strong',h.name)
  node(award,'div',h.team)
  node(board,'div',h.detail,'strip')
 }else if(local&&screen.complete&&screen.awards){
  const winners=screen.bands.flatMap(t=>t.rows).slice(0,3)
  node(board,'div','🏆 Vítěz turnaje · 2027','tag')
  const podium=node(board,'div','','podium11')
  for(const i of [1,0,2]){
   const place=node(podium,'div','','place11')
   node(place,'b',['🥇','🥈','🥉'][i]+' '+(i+1)+'. místo')
   badge(place,winners[i].name)
  }
  node(board,'div',screen.games.length+' utkání · '+screen.games.reduce((n,g)=>n+g.score[0]+g.score[1],0)+' gólů · Děkujeme týmům i divákům!','strip')
 }else{
 const g=focus(),next=screen.games.find(x=>x.no!==g.no&&x.state==='ready')
 const desc=({delayed:'Zahájení odloženo',paused:'Turnaj přerušen',review:'Čekáme na potvrzení pořadatele',finished:'Turnaj skončil'})[screen.phase22]
 const shift=screen.changes22?.find(x=>x.no===g.no)
 node(board,'div',desc?desc:g.state==='final'?'Poslední výsledek':g.state==='ready'?'Nejbližší utkání':status[g.state],'tag')
 node(board,'div','#'+g.no+' · '+g.phase+' · '+day(g.day)+' · '+(shift?clock(shift.from)+' → ':'')+clock(g.start)+(g.period&&g.state!=='final'?' · '+g.period+'. část':''),'phase')
 const row=node(board,'div','','score')
 badge(row,g.pair[0])
 const digits=node(row,'div','','digitsWrap')
 node(digits,'div',g.score?g.score.join(' : '):'VS','digits')
 if(g.sn)node(digits,'small','Nájezdy · '+g.sn)
 if(g.ms!=null){
  node(digits,'div',clock(g.ms/1000),'timer').id='time'
  node(digits,'small',g.running?'Pomocný čas':'Čas zastaven')
 }
 badge(row,g.pair[1])
 const bar=node(board,'div','','strip')
 if(next) {node(bar,'b','Dále · '+day(next.day)+' '+clock(next.start)+'   ');node(bar,'span',next.pair.join(' – '))}
 else node(bar,'b',screen.complete?'Turnaj ukončen':'Čekáme na další výsledky')
 }
 for(const [key,title] of [['program','Program a výsledky'],['tables','Tabulky'],['goals','Góly']]){
  const btn=node(tabs,'button',title)
  btn.dataset.key=key;btn.onclick=()=>{tab=key;details()}
 }
 details()
}
function details(){
 content.replaceChildren()
 for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.key===tab))
 if(tab==='tables'){
  for(const [title,items] of [['Základní skupiny',screen.groups],[screen.complete?'Konečné pořadí':'O umístění',screen.bands]]){
   if(!items.length)continue
   node(content,'h2',title)
   const grid=node(content,'div','','grid')
   for(const t of items){
    const card=node(grid,'div','','card')
    node(card,'strong',t.title+' · '+(t.ready?'Uzavřeno':t.tie?'Shoda':'Průběžně'))
    const table=node(card,'table'),head=node(node(table,'thead'),'tr')
    for(const text of ['#','Tým','Z','V','R','P','Skóre','B'])node(head,'th',text)
    const body=node(table,'tbody')
    for(const r of t.rows){
     const tr=node(body,'tr')
     for(const x of [r.rank||'–',r.name,r.n,r.w,r.d,r.l,r.gf+':'+r.ga,r.points])node(tr,'td',x)
    }
   }
  }
  node(content,'small','Pouze ukončená utkání · V / R / P · '+screen.scoring.slice(0,3).join(' / ')+(screen.scoring.length>3?' · nájezdy '+screen.scoring.slice(3).join(' / '):''))
 }else if(tab==='goals'){
  node(content,'h2','Potvrzené časy gólů')
  const all=screen.games.filter(g=>g.goals?.length).reverse()
  if(!all.length)node(content,'p','Zatím žádné potvrzené časy gólů.')
  for(const g of all){
   const card=node(content,'div','','card')
   node(card,'strong','#'+g.no+' · '+g.pair.join(' – ')+' · '+g.score.join(' : '))
   for(const goal of g.goals.slice().reverse())node(card,'p',goal.period+'. část · '+goal.time+' · '+g.pair[goal.side])
  }
 }else{
  for(const i of [0,1,2]){
   node(content,'h2',day(i))
   const list=node(content,'div','','list')
   for(const g of screen.games.filter(x=>x.day===i)){
    const row=node(list,'div','','game'+(['live','pause'].includes(g.state)?' play':''))
    node(row,'small',clock(g.start)+' · #'+g.no)
    node(row,'span',g.pair[0]);node(row,'b',g.score?g.score.join(' : '):'–');node(row,'span',g.pair[1])
    node(row,'small',g.state==='ready'||g.state==='pending'?g.phase:g.sn?'SN · '+g.sn:status[g.state])
   }
  }
 }
}
function receive(view){
 const serial=JSON.stringify(view,(k,v)=>k==='ms'?0:v)
 const changed=serial!==last||stale
 screen=view;last=serial;at=Date.now();stale=false
 if(changed)paint()
 tick()
 $('status').className=''
 $('status').textContent=(sample?'Modelový přenos':local?'Místní generálka':view?'Spojení aktivní':'Přenos vypnutý')+' · '+new Date().toLocaleTimeString('cs-CZ')
}
function lost(){
 stale=true;$('status').className='bad'
 $('status').textContent='Spojení přerušeno · '+(at?'poslední data v '+new Date(at).toLocaleTimeString('cs-CZ'):'čekám na připojení')
 if(board.querySelector('.tag'))board.querySelector('.tag').textContent='Bez spojení · neaktuální údaje'
 if($('time'))$('time').textContent='–:–'
 if(at&&Date.now()-at>60000&&screen){screen=null;paint();board.querySelector('h1').textContent='Spojení přerušeno'}
}
async function load(){
 if(sample||pending||document.hidden)return
 if(local){channel?.postMessage('read');return}
 pending=true
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),6500)
 try{
  if(center23&&!valid23)throw Error()
  const res=await fetch('/api/zive-2027'+(center23?'?centrum=1'+(stage23?'&zkouska='+stage23:''):''),{signal:ctrl.signal,credentials:'omit',cache:'no-store'})
  if(!res.ok)throw Error()
  const view=(await res.json()).view
  if(center23&&((stage23&&!view)||(view&&view.trial!==!!stage23)))throw Error()
  receive(view)
 }catch{lost()}finally{clearTimeout(timeout);pending=false}
}
$('refresh').onclick=load
paint()
if(sample){
 const teams=['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Žraloci','Draci','Jestřábi','Bobři'].map((name,i)=>({id:String(i),label:'HC '+name}))
 const {games}=plan10({groups:3,seeds:teams.map(t=>t.id),game:50,ice:15,rest:60,days:[11,11,8].map((count,i)=>({start:i?480:540,count,after:0,pause:0}))})
 const records={1:{state:'final',home:3,away:2,period:2},2:{state:'final',home:1,away:1,period:2},3:{state:'live',period:2,home:2,away:1,timer:{ms:264000,since:Date.now()},events:[{kind:'goal',side:'home',confirmed:true,time:'03:41',period:2}]}}
 receive(audience11({games,records,teams,starts:'2027-04-19'}))
 $('refresh').hidden=true
}else{
 if(local&&window.BroadcastChannel){
  channel=new BroadcastChannel('velin11-'+location.hash.slice(7))
  channel.onmessage=e=>{if(e.data!=='read')receive(e.data.view)}
 }
 load()
 document.addEventListener('visibilitychange',load)
 window.addEventListener('online',load)
 window.addEventListener('offline',()=>{if(!local)lost()})
 setInterval(load,local?4000:10000)
}
setInterval(()=>{if(!sample&&at&&Date.now()-at>18000)lost();else tick()},500)
})()
