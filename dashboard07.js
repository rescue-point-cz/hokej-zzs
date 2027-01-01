// Organizer overview. Navigation uses the existing controls and permission-scoped data.
function dashboard07({assistant,matches10,leaderPanel08,staffDirectory07,controlCenter07,el,node,button,isMine,deadline,days,labels,openTasks,roles}){
 const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M5 3h14v18H5z M8 8l2 2 5-5 M9 15h6','M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4 M8 14h1 M14 14h1 M8 17h1','M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 7 M18 14q4 1 4 7','M2 5v15 M2 16h20v4 M2 13h20v3 M12 13V8h7q3 0 3 5 M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0','M3 5h17v15H3z M3 5l14-3v3 M15 10h7v5h-7z','M3 4h18v13H9l-6 4z M7 9h10 M7 13h6','M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15','M3 6h18 M3 12h18 M3 18h18','M5 12h14 M14 6l6 6-6 6','M9 5l7 7-7 7','M4 17h16l-2-4V9a6 6 0 0 0-12 0v4z M10 20q2 3 4 0','M5 5l14 14M5 19L19 5','M12 22Q4 14 4 9a8 8 0 0 1 16 0q0 5-8 13 M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M4 12l5 5L20 5']
const ic=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'

 const root=el('shared'),box=document.createElement('div')
 box.id='dash07';box.hidden=true;el('signed').after(box)
 const toggleWrap=el('syncToggle').parentElement
 const signed=el('signed'),actions=signed.querySelector('.syncBar')
 function privacy(){
  HokejDialog.ask({article:true,shield:true,scope:'Velín · TEST · pracovní návrh',title:'Ochrana osobních údajů (GDPR)',
   text:'Pro zkoušení používej smyšlené údaje. Do poznámek nevkládej zdravotní údaje, hesla ani osobní odkazy.',
   rows:[
    ['Účel','Příprava turnaje, rozdělení úkolů, evidence týmů, plateb a předání zkušeností.'],
    ['Údaje','Jméno účtu, role, kontakty vedoucích, přiřazení úkolů, historie změn, připomínky a údaje zadané do poznámek.'],
    ['Kdo má přístup','Záleží na roli. Spolupořadatel může číst schválené podklady včetně financí. Před sdílením zkontroluj i volný text.'],
    ['Toto zařízení','Pro návrat k práci se v prohlížeči mohou dočasně uchovat rozpracované údaje. Na sdíleném zařízení se odhlas.'],
    ['Dotazy a žádosti','S žádostí o přístup, opravu nebo výmaz se zatím obrať na pořadatele turnaje.'],
    ['Před ostrým provozem','Doplnit správce a kontakt, právní důvody, příjemce, dobu uchování a úplné informace o právech.']
   ]})
 }
 const guide=button(el('authForm'),'První přihlášení krok za krokem',()=>HokejDialog.ask({
  article:true,scope:'Velín · TEST · 2027',title:'První přihlášení',
  text:'Osobní odkaz je určený jen pro tebe. Nikomu ho nepřeposílej.',
  rows:[
   ['1. Otevři pozvánku','Otevři odkaz od pořadatele. Zkontroluj předvyplněné jméno účtu a svou roli. Pokud nesouhlasí, ozvi se pořadateli.'],
   ['2. Zvol heslo','Použij alespoň 15 znaků. Heslo si nech pro sebe. Pokud ho zadáváš na vlastním zařízení, můžeš si ho uložit do správce hesel.'],
   ['3. Potvrď účet','Pokud vidíš „Nastavit heslo“, po nastavení sděl pořadateli zobrazené označení účtu přes domluvený kontakt. Počkej na potvrzení. Volba „Aktivovat a vstoupit“ tě přihlásí rovnou.'],
   ['4. Příště','Otevři Velín, zadej jméno účtu a heslo a vyber „Přihlásit“. Na sdíleném zařízení se po práci odhlas.'],
   ['Odkaz už neplatí','Pokud už máš heslo, přihlas se běžným způsobem. Jinak požádej pořadatele o novou pozvánku.']
  ]}))
 el('entryHint').after(guide)
 button(el('authForm'),'Ochrana údajů · GDPR',privacy)
 const privacyLink=button(signed,'Ochrana údajů · GDPR',privacy)
 let navigate=()=>{},paint=()=>{}
 function select(i){section=i;paint()}
 function collapse(){
  const profile=box.querySelector('.profile07')
  if(profile)profile.setAttribute('aria-expanded','false')
  if(box.contains(actions))actions.hidden=true
 }
 actions.addEventListener('click',e=>{
  if(!box.contains(actions))return
  if(e.target===el('accounts')){
   if(!el('manage').hidden)e.stopPropagation()
   navigate(9)
  }
 },true)
 const observer=new MutationObserver(()=>{
  if(box.hidden)return
  if(section===3||section===4)select(el('lodging06')?4:3)
  if(section===6||section===7){
   const tab=el('consult06').querySelector('.nav06 [aria-pressed=true]')
   if(tab)select(tab.dataset.book==='true'?7:6)
  }
 })
 for(const id of ['teams06','consult06'])observer.observe(el(id),{childList:true,subtree:true})
 let filter='all',section=0,previous='',menuOpen=false
 function reset(){
  el('identity').after(actions);actions.hidden=false;signed.append(privacyLink)
  delete root.dataset.page;paint=navigate=()=>{}
  document.body.classList.remove('work07','simple15')
  toggleWrap.classList.remove('demo07')
  box.classList.remove('open07');box.hidden=true;box.replaceChildren();previous='';filter='all';section=0;menuOpen=false
 }
 const div=(p,c,t)=>{const a=node(p,'div',t);a.className=c;return a}
 const icon=(p,i)=>p.insertAdjacentHTML('beforeend',ic(i))
 const jump=p=>{if(p){p.scrollIntoView({block:'start'});if(p.matches('summary,button'))p.focus({preventScroll:true})}}
 let menuTrigger
 const compact=matchMedia('(max-width:1040px)')
 function setMenu(open,trigger){
  menuOpen=open&&(compact.matches||document.body.classList.contains('simple15'))
  box.classList.toggle('open07',menuOpen)
  box.querySelectorAll('[aria-controls=side07]').forEach(b=>b.setAttribute('aria-expanded',String(menuOpen)))
  if(trigger)menuTrigger=trigger
  if(menuOpen&&trigger)box.querySelector('.closeMenu07')?.focus({preventScroll:true})
 }
 function dismissMenu(){
  collapse();setMenu(false)
  if(menuTrigger?.isConnected)menuTrigger.focus({preventScroll:true})
 }
 compact.addEventListener('change',()=>{collapse();setMenu(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(box.contains(actions)&&!actions.hidden){collapse();box.querySelector('.profile07')?.focus()}else if(menuOpen)dismissMenu()}})
 function show(data,day){
  if(data.roles.includes('consultant')){reset();return}
  const signature=JSON.stringify([day,data])
  if(previous===signature)return
  previous=signature
  document.body.classList.add('work07');toggleWrap.classList.add('demo07')
  box.hidden=false;box.replaceChildren()
  const t=data.tournament,p=data.manager?data.teamPlan:null,m=p?.economy
  const simple=!!(p&&data.manager)
  document.body.classList.toggle('simple15',simple)
  const writable=['open','draft'].includes(t.phase)
  const names=['Přehled','Úkoly','Harmonogram','Týmy','Ubytování','Ekonomika','Spolupráce','Kronika']
  const personal=data.myTeams&&!data.manager
  if(personal)names[0]='Můj tým'
  const scorer=data.manager||data.roles.includes('sport')
  const links=[0,1,2,...(p?[3,13]:[]),...(scorer?[14]:[]),...(p&&writable?[4]:[]),...(m?[5]:[]),...(data.manager?[12]:[]),...(data.roles.includes('admin')?[6,7]:[])]
  const all=data.items,active=all.filter(d=>d.state!=='skipped'),done=active.filter(d=>d.state==='verified')
  const late=all.filter(d=>deadline(d)==='late')
  const cash=n=>(n/100).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' Kč'
  const dt=(s,opts={day:'numeric',month:'numeric'})=>new Date(s+'T12:00:00Z').toLocaleDateString('cs-CZ',{...opts,timeZone:'UTC'})
  names[9]='Správa účtů'
  names[14]='Zápis utkání'
  names[13]='Losovací centrum'
  names[12]='Organizační tým'
  if(simple){
   names[15]='Příprava turnaje';names[16]='Turnaj';names[17]='Podrobné kontroly'
   links.push(15,16,17)
  }
  if(!links.includes(section)&&!(section===9&&links.includes(6)))section=0
  const heading=node(box,'h2');heading.id='page07';heading.tabIndex=-1
  const related=div(box,'routes07')
  const routes={14:[13],13:[3,14],3:[13,4,5],4:[3,5],5:[3,4],6:[7],7:[6]}
  if(simple)Object.assign(routes,{1:[15,2],2:[15,1],14:[16,13],13:[16,3,14],12:[15,17],7:[15,6]})
  let painted=-1,desk,refresh15
  function highlight(){
   if(painted!==section){
    if(painted===14&&refresh15)refresh15()
    painted=section;related.replaceChildren()
    for(const n of routes[section]||[]){
     if(links.includes(n))button(related,names[n]+' →',()=>go(n))
    }
   }
   root.dataset.page=section
   if(simple)for(const b of box.querySelectorAll('[data-tile]')){
    const current=({0:day>=t.starts&&day<=t.ends||Object.values(data.desk11?.records||{}).some(r=>['live','pause'].includes(r?.state))?16:15,1:15,2:15,12:15,17:15,4:3,13:16,14:16})[section]||section
    b.setAttribute('aria-current',String(+b.dataset.tile===current))
   }
   if(section===14)desk?.()
   heading.hidden=section===0
   heading.textContent=names[section]
   box.querySelectorAll('[data-nav]').forEach(b=>b.setAttribute('aria-current',String(+b.dataset.nav===section)))
   if(section===9)signed.open=true
   const host=section>=3&&section<=7&&el(section===5?'economy06':section>=6&&section<=7?'consult06':section===3||section===4?'teams06':'')
   if(host)host.open=true
  }
  paint=highlight
  function go(i,id){
   collapse();setMenu(false)
   if(i===1||i===2){
    if(!openTasks(i===2,id))return
   }else if(i>=3&&i<=7){
    const host=el(i===5?'economy06':i>=6?'consult06':'teams06')
    if(!host||host.hidden)return
    host.open=true
    if(i===3&&el('lodging06')){
     select(4)
     if(host.querySelector('form'))HokejDialog.notify('Nejdřív dokonči úpravu ubytovatele.','red')
     else host.querySelector('[data-back-teams]')?.click()
     return
    }
    if(i===4&&!el('lodging06')){
     if(host.querySelector('form')){select(3);HokejDialog.notify('Nejdřív dokonči úpravu týmu.','red');return}
     host.querySelector('[data-beds]')?.click()
     if(!el('lodging06'))return
    }
    if(i>=6){
     const tab=host.querySelector('.nav06 [data-book="true"]')
     const target=i===7?tab:tab?.getAttribute('aria-pressed')==='true'?host.querySelector('.nav06 button'):null
     if(target&&target.getAttribute('aria-pressed')!=='true')target.click()
     if(!tab&&host.hasAttribute('aria-busy')&&!host.querySelector('.nav06')){
      select(i);window.scrollTo(0,0);return
     }
     if(i===7&&!tab){select(6);HokejDialog.notify('Kroniku otevři po načtení podkladů a uzavření náhledu.','red');return}
     i=host.querySelector('.nav06 [data-book="true"][aria-pressed=true]')?7:6
    }
   }
   select(i)
   if(id===undefined){
    window.scrollTo(0,0)
    ;(i?heading:box.querySelector('.brand15,.bar07 button:last-child'))?.focus({preventScroll:true})
   }
  }
  navigate=go
  const side=div(box,'side07');side.id='side07'
  side.setAttribute('role','navigation');side.setAttribute('aria-label','Sekce Velínu')
  const close=button(side,'Zavřít menu  ×',dismissMenu);close.className='closeMenu07'
  const brand=node(side,'a');brand.href='/';brand.title='Zpět do aplikace TEST'
  const logo=node(brand,'img');logo.width=198;logo.height=45;logo.src='https://hokej-test.habza.cz/assets/logo-hokej-zzs.svg';logo.alt='Hokej ZZS'
  const shade=button(box,'',dismissMenu);shade.className='shade07';shade.setAttribute('aria-label','Zavřít navigaci')
  const bottom=div(box,'bottom07')
  function nav(parent,i,label){
   const b=button(parent,'',()=>i===8?setMenu(!menuOpen,b):go(i))
   icon(b,i===13?2:i===12?3:i);node(b,'span',label||names[i])
   if(i===8)b.setAttribute('aria-controls','side07')
   else b.dataset.nav=i
  }
  for(const i of (simple?[0,15,3,5,16,12,17,7,6].filter(i=>links.includes(i)):links)){
   if([0,3,12].includes(i))div(side,'caption07',i===0?'Velín '+t.year:i===3?'Organizace':'Pořadatelé')
   nav(side,i)
   if(!simple&&i<4)nav(bottom,i,i===2?'Plán':'')
  }
  if(!simple)nav(bottom,8,'Více')
  highlight()
  const profile=button(side,'',()=>{
   actions.hidden=!actions.hidden
   profile.setAttribute('aria-expanded',String(!actions.hidden))
   if(!actions.hidden)side.scrollTop=side.scrollHeight
  })
  actions.id='profileActions07';actions.hidden=true
  profile.setAttribute('aria-controls',actions.id);profile.setAttribute('aria-expanded','false')
  side.append(actions);actions.prepend(privacyLink)
  profile.className='profile07';div(profile,'badge07',(data.name||data.account).slice(0,2).toUpperCase())
  const who=div(profile,'grow07',data.name||data.account)
  node(who,'small',data.roles.map(r=>roles[r]).join(', '))
  node(who,'small','Do '+new Date(data.expires*1000).toLocaleTimeString('cs-CZ'))
  icon(profile,10)
  button(side,'← Místní ukázka',()=>{setMenu(false);el('syncToggle').click()})
  const bar=div(box,'bar07')
  nav(bar,8,'Menu');div(bar,'grow07',dt(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))
  const bell=button(bar,'',()=>{go(0);filter='late';refreshRows();jump(tasks)})
  icon(bell,11);node(bell,'span','Po termínu · '+late.length)
  setMenu(menuOpen)
  if(simple){

   const home=button(bar,'',()=>go(0));home.className='brand15';home.title='Domů'
   const mark=node(home,'img')
   mark.onerror=()=>{mark.replaceWith(document.createTextNode('HOKEJ ZZS'))}
   mark.alt='Hokej ZZS';mark.src=logo.src
   node(home,'span','Domů')
   bar.prepend(home)
   box.prepend(bar)
   bell.remove()
   const extra=div(box,'extra15')
   const game=()=>{go(14);desk?.('current')}
   refresh15=front15({box,data,day,node,button,go,game,icon,div,links,dt})
   const pane=panel233(extra,data,go,node,button,matches10.stop23)
   smart145(pane,data,day,go,node,button,assistant)
   controlCenter07(extra,go)
   staffDirectory07(box,go)
   matches10.show(box,data)
   desk=matches10.desk(box,data,()=>{previous=""})
   highlight()
   return
  }
  const hero=div(box,'banner07')
  div(hero,'edition07',t.edition+'. ročník · Hokej ZZS')
  const heroTitle=div(hero,'title07',personal?'Můj ':'Velín ');node(heroTitle,'span',personal?'tým':'pořadatele')
  const sub=div(hero,'sub07')
  const period=div(sub,'');icon(period,2)
  node(period,'span',(t.starts.slice(0,7)===t.ends.slice(0,7)?Number(t.starts.slice(-2))+'.–':dt(t.starts)+' – ')+dt(t.ends,{day:'numeric',month:'long',year:'numeric'}))
  const place=div(sub,'');icon(place,13);node(place,'span',[t.arena,t.city].filter(Boolean).join(' · '))
  const left=(Date.parse(t.starts)-Date.parse(day))/86400000
  const count=div(hero,'count07')
  node(count,'b',left>0?String(left):day>t.ends?'Ukončeno':'Probíhá')
  if(left>0)node(count,'span',left===1?'den do startu':left<5?'dny do startu':'dní do startu')
  if(data.myTeams)leaderPanel08(box,data)
  const grid=div(box,'cards07')
  function card(i,title,value,total,desc,n,max,color){
   const b=button(grid,'',()=>go(i));b.style.setProperty('--tone',color)
   const top=div(b,'top07');icon(top,i);div(top,'grow07',title);icon(top,10)
   const number=div(b,'num07',String(value));if(total!=null)node(number,'span',' / '+total)
   node(b,'small',desc)
   const meter=node(b,'progress');meter.max=Math.max(1,max);meter.value=Math.max(0,Math.min(n,max));meter.setAttribute('aria-label',title)
  }
  card(1,'Ověřené úkoly',done.length,active.length,'Po termínu · '+late.length,done.length,active.length,'#67e2bc')
  if(p){
   const confirmed=p.rows.filter(r=>r.status==='confirmed')
   card(3,'Účast v plánu',confirmed.length,p.rows.length,'Přihlášky do losu · '+data.teams.filter(t=>t.status==='confirmed').length,confirmed.length,p.rows.length,'#76cbff')
   const beds=confirmed.filter(r=>['assigned','resort'].includes(r.lodging)&&r.beds!==0)
   const capacity=p.providers.reduce((s,h)=>s+h[1],0)
   const used=beds.reduce((s,r)=>s+(r.hotel?r.beds||0:0),0)
   const demand=beds.reduce((s,r)=>s+(r.beds||0),0)
   card(writable?4:3,'Obsazená lůžka',used,capacity,'Požadováno · '+demand+(beds.some(r=>r.beds==null)?' + ?':''),used,capacity,'#ffca73')
   if(m)card(5,'Startovné',cash(m.received),null,'Plán · '+cash(m.expected)+(m.unknown?' + ?':''),m.received,m.expected,'#b898ff')
  }
  if(p){const pane=panel233(box,data,go,node,button,matches10.stop23);smart145(pane,data,day,go,node,button,assistant)}
  if(data.manager)controlCenter07(box,go)
  if(data.manager)staffDirectory07(box,go)
  if(p)matches10.show(box,data)
  if(scorer){
   desk=matches10.desk(box,data,()=>{previous=""})
   if(section===14)desk()
  }
  const cols=div(box,'cols07'),tasks=div(cols,'panel07'),calendar=div(cols,'panel07')
  function title(parent,name,link,i){
   const top=div(parent,'top07');div(top,'label07 grow07',name)
   const btn=button(top,link,()=>go(i));icon(btn,9)
  }
  title(tasks,'Úkoly','Celý seznam',1);title(calendar,'Nejbližší termíny','Plán',2)
  const tabs=div(tasks,'tabs07'),rows=div(tasks,'')
  const filters={all:['Aktivní',d=>!['verified','skipped'].includes(d.state)],mine:['Moje',isMine],late:['Po termínu',d=>deadline(d)==='late'],soon:['Do 7 dnů',d=>['today','soon'].includes(deadline(d))]}
  const sorted=[...all].sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.label.localeCompare(b.label,'cs'))
  function row(parent,d,date){
   const b=button(parent,'',()=>go(date?2:1,d.id));b.className='line07'
   if(date){
    const tag=div(b,'date07');node(tag,'b',d.due.slice(-2));node(tag,'span',dt(d.due,{month:'short'}))
   }else icon(b,d.state==='verified'?14:1)
   const info=div(b,'grow07',d.label)
   node(info,'small',[d.teamLabel||d.area,d.due?dt(d.due,{year:'numeric',month:'numeric',day:'numeric'}):'Bez termínu'].filter(Boolean).join(' · '))
   const flag=deadline(d)
   if(!date)div(b,'flag07 '+flag+'07',({late:'Po termínu',today:'Dnes',soon:'Do 7 dnů'})[flag]||labels[d.state]||d.state)
   icon(b,10)
  }
  function refreshRows(expanded=false){
   rows.replaceChildren()
   const chosen=sorted.filter(filters[filter][1])
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter))
   for(const d of chosen.slice(0,expanded?chosen.length:5))row(rows,d,false)
   if(!chosen.length)node(rows,'p','Žádné úkoly v tomto výběru.')
   else if(chosen.length>5)button(rows,expanded?'Sbalit výběr':'Zobrazit všech '+chosen.length,()=>refreshRows(!expanded)).className='more07'
  }
  for(const [k,[name]] of Object.entries(filters)){
   if(k==='mine'&&!data.manager&&!data.roles.some(r=>['crew','sport','finance'].includes(r)))continue
   const b=button(tabs,name,()=>{filter=k;refreshRows()});b.dataset.filter=k
  }
  refreshRows()
  const next=sorted.filter(d=>days(d)!==null&&days(d)>=0).slice(0,4)
  for(const d of next)row(calendar,d,true)
  if(!next.length)node(calendar,'p','Žádné nadcházející termíny úkolů.')
 }
 return {show,reset,select,current:()=>section}
}

function readiness233(data){
 const rows=data.teamPlan.rows,regs=data.teams.filter(x=>x.status==='confirmed'),n=regs.length
 const plans=rows.filter(x=>x.status==='confirmed'&&!regs.some(t=>'reg:'+t.team===x.id))
 const approved=regs.filter(t=>data.sheets?.some(s=>s.id==='reg:'+t.team&&s.state==='approved'&&s.players?.length))
 const lock=data.schedule10?.lock,web=lock?.web22
 const size=[6,8,9,10,12,15,18].includes(n)
 const same=!!lock?.schedule?.games?.length&&lock.starts===data.tournament.starts&&lock.teams.length===n&&lock.teams.every(t=>regs.some(r=>r.team===t.id&&r.label===t.label))
 const released=lock?.teams.filter((t,i)=>web?.release?.[i]&&data.sheets?.some(s=>s.id==='reg:'+t.id&&s.state==='approved'&&s.rev===web.release[i])).length||0
 const active=['open','draft'].includes(data.tournament.phase)
 const ready=active&&size&&same&&approved.length===n&&!plans.length
 const reason=!active?'Ročník je uzavřený.':plans.length?'V plánu bez potvrzené přihlášky: '+plans.map(x=>x.label).join(', ')+'. Zkontroluj účast v sekci Týmy.':!size?'Pro los je potřeba 6, 8, 9, 10, 12, 15 nebo 18 potvrzených přihlášek.':lock&&!same?'Zkontroluj týmy a datum uzamčeného rozpisu.':approved.length<n?'Zkontroluj chybějící nebo neschválené soupisky.':!lock?'Dokonči losování a uzamkni rozpis.':'Přihlášky, soupisky a rozpis souhlasí.'
 const on=!!data.live11
 const center=!data.web22Test?'Nedostupné':!on||!web?.phase||web.phase==='hidden'?'Skryté':!same||!active||lock.starts!=='2027-04-19'?'Ověř stav':('Zveřejněné · soupisky '+released+'/'+n)
 return {n,plans,ready,reason,on,same,rows:[
  ['Přihlášky do losu',String(n)+(size?' · počet vyhovuje':' · ověř počet'),3],
  ['Schválené soupisky',n?approved.length+' / '+n:'Čeká na přihlášky',3],
  ['Los a rozpis',lock?same?'Uzamčeno':'Neshoda':data.schedule10?'Návrh':'Čeká na los',13],
  ['Diváci a hala',on?'Přenos zapnutý':'Přenos vypnutý',14],
  ['Turnajové centrum',center,14]
 ]}
}
function panel233(box,data,go,node,button,stop){
 const x=readiness233(data),pane=node(box,'section')
 pane.className='panel07 ready233'
 node(pane,'h3','Připravenost turnaje · '+data.tournament.year)
 const message=node(pane,'p',x.reason)
 message.style.color=x.ready?'#76e4c4':'#ffdc89'
 const list=node(pane,'div');list.className='list233'
 for(const [label,value,page] of x.rows){
  const b=button(list,'',()=>go(page))
  node(b,'span',label+' ›');node(b,'strong',value)
 }
 if(x.on&&data.roles.includes('admin')){
  const b=button(pane,'Vypnout všechny přenosy ročníku',()=>stop(data,b))
  b.className='stop233'
 }
 return pane
}

// VELÍN 14a.5. Pure projection of the manager's current TEST snapshot.
function review145(data,day,catalog){
 const tasks=data.items.filter(d=>d.state!=='skipped')
 const open=tasks.filter(d=>d.state!=='verified')
 const groups=new Map(catalog),staff=new Set((data.people||[]).filter(p=>['admin','organizer','crew','sport','finance'].includes(p.role)).map(p=>p.id))
 const profiles=new Map((data.profiles||[]).map(p=>[p.original,p]))
 const name=g=>profiles.get(g)?.name||g
 const vacant=d=>d.team==null&&!d.responsible
 const delta=d=>d.due?(Date.parse(d.due)-Date.parse(day))/86400000:Infinity
 const risk=d=>/bezpečnost|zdravotnick|rozhodčí|úpravy ledu|termín a místo|pravidla a bodování|schválit všechny soupisky|záložní režim|převzít halu|ověřit přenos|zapisovatele/i.test(d.label)
 const weight=d=>d.state==='returned'||risk(d)&&delta(d)<=14?0:delta(d)<0?1:delta(d)<=14?2:3
 const sort=(a,b)=>weight(a)-weight(b)||delta(a)-delta(b)||a.label.localeCompare(b.label,'cs')
 const priority=open.filter(d=>delta(d)<=14||risk(d)||d.state==='returned').sort(sort)
 const missing=open.filter(vacant).sort(sort)
 const suggestions=[],leads=new Map(),alerts=[]
 const lock=data.schedule10?.lock,n=data.teams.filter(t=>t.status==='confirmed').length
 const approved=data.teams.filter(t=>t.status==='confirmed'&&data.sheets?.some(s=>s.id==='reg:'+t.team&&s.state==='approved'&&s.players?.length)).length
 const tour=data.tournament
 for(const d of open){
  if(d.team!=null)continue
  const proposed=groups.get(d.area)
  if(['open','accepted','returned'].includes(d.state)&&proposed&&proposed!==d.workgroup)suggestions.push([d,(name(d.workgroup)||'Bez skupiny')+' → '+name(proposed),proposed])
  if(d.workgroup&&!staff.has(profiles.get(d.workgroup)?.lead))leads.set(d.workgroup,(leads.get(d.workgroup)||0)+1)
 }
 for(const d of tasks){
  if(d.team!=null)continue
  const flag=msg=>alerts.push([d,msg])
  if(d.state==='verified'){
   if(d.label==='Uzavřít přihlášky a zkontrolovat platby'&&!n)flag('Přihlášky jsou označené za uzavřené, ale do losu není potvrzen žádný tým. Prověř přihlášky a párování plateb.')
   if(d.label==='Schválit všechny soupisky'&&(!n||approved!==n))flag('Úkol je ověřený. Schválené soupisky potvrzených týmů: '+approved+' z '+n+'.')
   if(['Připravit rozpis utkání','Poslat týmům rozlosování a časy','Do šaten připravit rozpis utkání'].includes(d.label)&&!lock)flag('Úkol je ověřený, ale Velín nemá uzamčený rozpis. Ověř používanou verzi.')
  }else if(d.label==='Založit nový ročník'&&tour.year)flag('Ročník už ve Velínu existuje. Ověř také převzetí podkladů a rozdělení rolí.')
  else if(d.label==='Potvrdit termín a místo konání'&&tour.starts&&tour.ends&&tour.arena)flag('Termín a hala jsou vyplněné. Ověř, zda rezervaci potvrdila i hala.')
 }
 alerts.sort((a,b)=>Number(b[0].state==='verified')-Number(a[0].state==='verified'))
 const tech=!data.web22Test?'Centrum není dostupné':!lock?'Čeká na uzamčení rozpisu':!readiness233(data).same?'Neshoda rozpisu':!data.live11?'Přenos vypnutý':!lock.web22?.phase||lock.web22.phase==='hidden'?'Přenos zapnutý, centrum skryté':'Přenos i centrum zapnuté'
 const ordered=open.slice().sort(sort)
 const today=ordered.filter(d=>d.state==='submitted'||(d.team==null&&d.responsible===data.account&&(d.state==='returned'||delta(d)<=0)))
 return {ordered,today,alerts,priority,missing,suggestions,leads:[...leads].map(([g,count])=>[name(g),count]).sort((a,b)=>b[1]-a[1]),tech,
  total:tasks.length,done:tasks.length-open.length,late:open.filter(d=>delta(d)<0).length}
}
function smart145(pane,data,day,go,node,button,assistant){
 if(!data.manager)return
 const x=review145(data,day,workgroups07)
 const host=node(pane,'div');host.className='smart145'
 node(host,'h3','Chytrá kontrola příprav')
 const stats=node(host,'div');stats.className='stats145'
 for(const [title,desc] of [['Organizace',x.done+' z '+x.total+' ověřeno · '+x.late+' po termínu'],['Technika · nastavení',x.tech]]){
  const item=node(stats,'div');node(item,'small',title);node(item,'strong',desc)
 }
 const detail=(label,count,help)=>{
  const box=node(host,'details'),sum=node(box,'summary',label)
  node(sum,'b',String(count))
  node(box,'p',count?help:'Bez položek.')
  return box
 }
 const row=(box,d,note)=>{
  const b=button(box,'',()=>go(1,d.id))
  node(b,'strong',d.label+' ›')
  node(b,'small',note)
 }
 if(x.alerts.length)node(host,'p',x.alerts[0][0].label+' · '+x.alerts[0][1]).className='hint145'
 const check=detail('K prověření',x.alerts.length,'Porovnej evidenci se skutečností. Otevřením úkolu se jeho stav nezmění.')
 for(const [d,note] of x.alerts)row(check,d,note)
 const when=d=>[d.due?d.due.split('-').reverse().join('. '):'Bez termínu',d.due&&d.due<day?'Po termínu':'',d.state==='returned'?'Vráceno':'',d.teamLabel||(d.responsible?data.people?.find(p=>p.id===d.responsible)?.name||d.responsible:'Bez řešitele')].filter(Boolean).join(' · ')
 const urgent=detail('Priority a kritické úkoly',x.priority.length,'Po termínu, do 14 dnů, vrácené a klíčové provozní úkoly i s pozdějším termínem.')
 for(const d of x.priority)row(urgent,d,when(d))
 const gaps=detail('Chybí řešitel',x.missing.length,'Neuzavřené úkoly pořadatelů bez konkrétního řešitele.')
 for(const d of x.missing)row(gaps,d,when(d))
 const leaders=detail('Skupiny bez vedoucího',x.leads.length,'Jen skupiny s neuzavřenými úkoly. Číslo udává jejich počet.')
 for(const [g,count] of x.leads)node(leaders,'p',g+' · '+count)
 node(host,'h3','Chytrý pomocník pořadatele')
 const today=detail('Co mám dnes udělat',x.today.length,'Moje vrácené úkoly, dnešní a prošlé termíny a vše, co čeká na ověření pořadatelem.')
 const hint=d=>(d.state==='submitted'?'Ověřit · ':d.due===day?'Dnes · ':'')+when(d)
 for(const d of x.today)row(today,d,hint(d))
 const ordered=detail('Doporučené pořadí',x.ordered.length,'Nejprve vrácené a blízké kritické úkoly, pak ostatní po termínu a další podle data.')
 x.ordered.forEach((d,i)=>row(ordered,d,(i+1)+'. v pořadí · '+hint(d)))
 const tips=detail('Návrhy pracovních skupin',x.suggestions.length,'Podle původní oblasti úkolu. Vyber jen přesuny, které chceš zkontrolovat.')
 const canMove=['draft','open'].includes(data.tournament.phase)
 const checks=[]
 for(const [d,msg,target] of x.suggestions){
  if(canMove){
   const label=node(tips,'label');label.className='pick146'
   const input=node(label,'input');input.type='checkbox'
   node(label,'span','Vybrat · '+d.label)
   checks.push({input,d,msg,target})
  }
  row(tips,d,msg)
 }
 if(checks.length){
  const preview=node(tips,'div')
  const show=button(tips,'',()=>{
   const selected=checks.filter(c=>c.input.checked)
   if(!selected.length)return
   for(const c of checks)c.input.disabled=true
   show.hidden=true
   const title=node(preview,'h4','Náhled přesunů · '+selected.length)
   title.tabIndex=-1
   for(const {d,msg} of selected){
    node(preview,'strong',d.label)
    node(preview,'p',msg)
   }
   node(preview,'p','Změní se pouze pracovní skupina. Řešitel, stav i termín zůstanou stejné.').className='hint145'
   const cancel=button(preview,'Zpět k výběru',()=>{
    preview.replaceChildren()
    for(const c of checks)c.input.disabled=false
    show.hidden=false
    show.focus()
   })
   const confirm=button(preview,'Potvrdit přesuny ('+selected.length+')',async()=>{
    cancel.disabled=confirm.disabled=true
    const items=selected.map(({d,target})=>[d.id,d.version,target,d.workgroup??null])
    if(!await assistant.save(data,items)&&preview.isConnected){
     node(preview,'p','Uložení není potvrzené. Obnov přehled a zkontroluj historii.').role='alert'
     cancel.disabled=false
    }
   })
   confirm.className='approve146'
   title.focus()
  })
  const update=()=>{
   const count=checks.filter(c=>c.input.checked).length
   show.disabled=!count
   show.textContent='Náhled změn ('+count+')'
  }
  for(const c of checks)c.input.onchange=update
  update()
 }
 workload147({host,data,day,ordered:x.ordered,detail,node,button,row,assistant,canMove})
 rehearsal148(host,node,button)
 const history=node(host,'details')
 node(history,'summary','Historie přesunů')
 const events=node(history,'div')
 history.ontoggle=async()=>{
  if(!history.open)return
  events.textContent='Načítám…'
  try{
   const result=await assistant.history(data)
   events.textContent=result.events.length?'Posledních až 50 přesunů pomocníkem · původní názvy skupin':'Zatím žádné potvrzené přesuny pomocníkem.'
   const byId=new Map(data.items.map(d=>[d.id,d]))
   for(const e of result.events){
    const d=byId.get(e.duty)
    if(d)row(events,d,journalTime(e.created)+' · '+e.author+' · '+e.body)
   }
  }catch{events.textContent='Historii nelze načíst. Zavři ji a zkus znovu.'}
 }
}

function plan147(data,ordered,day){
 const key=s=>(s||'').trim().normalize('NFC').toLocaleLowerCase('cs')
 const groups=new Map((data.profiles||[]).map(g=>[key(g.original),g]))
 const people=new Map(),plans=[],gaps=[]
 for(const p of data.people||[]){
  if(!['admin','organizer','sport','finance','crew'].includes(p.role))continue
  if(!people.has(p.id))people.set(p.id,{id:p.id,name:p.name||p.id,manager:false,count:0,late:0,extra:0,extraLate:0})
  if(['admin','organizer'].includes(p.role))people.get(p.id).manager=true
 }
 const late=d=>Number(!!d.due&&d.due<day)
 const tasks=ordered.filter(d=>d.team==null&&['open','accepted','returned'].includes(d.state))
 for(const d of tasks){
  const p=people.get(d.responsible)
  if(p){p.count++;p.late+=late(d)}
 }
 const score=p=>p.count+p.extra+p.late+p.extraLate
 for(const d of tasks){
  if(d.responsible!=null)continue
  const g=groups.get(key(d.workgroup))
  const candidates=g?[...new Set([g.lead,...(g.members||[])])].map(id=>people.get(id))
   .filter(p=>p&&(p.manager||d.audience==='crew')):[]
  if(!candidates.length){
   gaps.push([d,!d.workgroup?'Nejdřív vyber pracovní skupinu.':(g?.name||d.workgroup)+' · '+(!g||(!g.lead&&!g.members?.length)?'Doplň vedoucího nebo členy skupiny.':'Chybí aktivní člen s oprávněním pro tento úkol.')])
   continue
  }
  candidates.sort((a,b)=>score(a)-score(b)||Number(b.id===g.lead)-Number(a.id===g.lead)||a.id.localeCompare(b.id,'cs'))
  const p=candidates[0]
  plans.push({d,g,p,late:late(d)})
  p.extra++;p.extraLate+=late(d)
 }
 return {staff:[...people.values()].sort((a,b)=>b.late-a.late||b.count-a.count||a.name.localeCompare(b.name,'cs')),plans,gaps}
}

function workload147({host,data,day,ordered,detail,node,button,row,assistant,canMove}){
 const {staff,plans,gaps}=plan147(data,ordered,day)
 const tasks=n=>n+(n===1?' úkol':n>=2&&n<=4?' úkoly':' úkolů')
 const high=(count,late)=>count>=8||late>=3
 const name=p=>p.name===p.id?p.name:p.name+' ('+p.id+')'
 node(host,'h3','Chytré rozdělení práce')
 const risk=staff.filter(p=>high(p.count,p.late))
 const loads=detail('Vytížení pořadatelů',staff.length,'Počítají se neodevzdané úkoly pořadatelů. Možné přetížení znamená alespoň 8 úkolů nebo 3 po termínu. Časovou náročnost neznáme.')
 if(staff.length)node(loads,'strong','Možné přetížení · '+risk.length)
 for(const p of staff){
  const line=node(loads,'p',name(p)+' · '+tasks(p.count)+' · '+p.late+' po termínu'+(risk.includes(p)?' · Prověř vytížení':''))
  if(risk.includes(p))line.className='hint145'
 }
 const box=detail('Návrhy řešitelů',plans.length,'Podle doporučeného pořadí vybíráme ze skupiny člověka s nejmenší zátěží. Počítáme i předchozí návrhy, prošlé úkoly dvakrát. Při shodě má přednost vedoucí.')
 const missing=detail('Bez vhodného řešitele',gaps.length,'Otevři úkol a zkontroluj skupinu nebo doplň její členy v organizačním týmu.')
 for(const [d,why] of gaps)row(missing,d,why)
 if(!plans.length){
  if(gaps.length)button(box,'Proč chybějí návrhy? Zobrazit úkoly ('+gaps.length+')',()=>{
   missing.open=true
   missing.querySelector('summary').focus()
   missing.scrollIntoView({block:'center'})
  })
  return
 }
 const form=node(box,'div')
 for(const item of plans){
  const {d,g,p}=item
  const label=node(form,'label');label.className='pick146'
  const input=node(label,'input');input.type='checkbox';input.disabled=!canMove
  item.input=input
  const text=node(label,'span',d.label)
  node(text,'small',(g.name||g.original)+' → '+name(p)+(p.id===g.lead?' · vedoucí':' · člen'))
  node(text,'small',(d.due?d.due.split('-').reverse().join('. '):'Bez termínu')+' · nyní '+tasks(p.count)+', po termínu '+p.late)
 }
 if(!canMove){node(box,'p','Ročník je uzavřený.');return}
 const preview=node(box,'div')
 const show=button(form,'',()=>{
  const selected=plans.filter(x=>x.input.checked)
  if(!selected.length)return
  form.hidden=true
  const title=node(preview,'h4','Náhled přiřazení · '+selected.length)
  title.tabIndex=-1
  const items=[]
  for(const p of staff){
   const list=selected.filter(x=>x.p===p)
   if(!list.length)continue
   const total=p.count+list.length,late=p.late+list.reduce((n,x)=>n+x.late,0)
   node(preview,'strong',name(p)+' · '+p.count+' → '+tasks(total)+' · po termínu '+late)
   if(high(total,late))node(preview,'p','Možné přetížení po přiřazení').className='hint145'
   for(const {d,g} of list){
    node(preview,'p',d.label+' · '+g.name+' · '+({open:'Čeká',accepted:'Převzato → Čeká',returned:'Vráceno → Čeká'}[d.state]))
    items.push([d.id,d.version,d.workgroup,g.rev,p.id])
   }
  }
  node(preview,'p','Nový řešitel musí úkol převzít. Stav bude Čeká, důvod vrácení zůstane v deníku. Skupina a termín se nemění.').className='hint145'
  const cancel=button(preview,'Upravit výběr',()=>{
   preview.replaceChildren();form.hidden=false;show.focus()
  })
  const confirm=button(preview,'Potvrdit přiřazení ('+items.length+')',async()=>{
   confirm.disabled=cancel.disabled=true
   if(!await assistant.distribute(data,items)&&preview.isConnected){
    node(preview,'p','Přiřazení není potvrzené. Obnov přehled a zkontroluj stav úkolů.').role='alert'
    cancel.disabled=false
   }
  })
  confirm.className='approve146'
  title.focus()
 })
 const update=()=>{
  const n=plans.filter(x=>x.input.checked).length
  show.disabled=!n
  show.textContent='Zkontrolovat přiřazení ('+n+')'
 }
 for(const x of plans)x.input.onchange=update
 update()
}

// Fixed, synthetic fixture. No workspace objects, account identifiers or write callbacks.
function scenario148(mode){
 const people=['Alex','Bára','Cyril','Dana','Ema','Filip','Gabriela','Hynek','Iva','Jonáš']
  .map((name,i)=>({name,id:'demo148-'+i,role:i===0?'organizer':'crew'}))
 const groups=[
  ['Organizace',12,[2,3,4,0]],['Sekretariát',7,[5,6,1]],['Sportovní úsek',4,[7,8]],
  ['Časomíra a stolek',4,[8,9]],['Správa výsledků',4,[9,7]],['Moderování',3,[4,6]],
  ['Média',1,[3,5]],['Ubytování',1,[1,2]],['Správa webu',1,[6,9]],['Provoz haly',1,[7,3]]
 ]
 const profiles=[],items=[]
 const task=(workgroup,label,responsible,late)=>items.push({id:'model-'+items.length,label,workgroup,
  responsible,due:late?'2026-12-30':'2027-01-15',state:'open',audience:'crew'})
 for(let i=0;i<20;i++)task(i<18?'Organizace':'Sekretariát','Původní úkol '+(i+1),people[i<18?0:1].id,i<13||i>=18)
 for(const [name,count,ids] of groups){
  const [lead,...members]=ids.map(i=>people[i].id)
  const vacant=mode==='gap'&&name==='Organizace'
  profiles.push({name,original:name,lead:vacant?null:lead,members:vacant||mode==='leads'?[]:members})
  for(let i=1;i<=count;i++)task(name,name+' · '+i,null,name==='Organizace'&&i===1)
 }
 const day='2027-01-01'
 const data={people,profiles,items,teams:[],tournament:{year:2027}}
 const {ordered}=review145(data,day,[])
 const {plans,gaps,staff}=plan147(data,ordered,day)
 const targets=new Map(plans.map(({d,p})=>[d.id,p.id]))
 const after=ordered.map(d=>targets.has(d.id)?{...d,responsible:targets.get(d.id)}:d)
 const comparison=staff.map(p=>{
  const assigned=after.filter(d=>d.responsible===p.id)
  return {...p,total:assigned.length,overdue:assigned.filter(d=>d.due<day).length}
 })
 return {profiles,plans,gaps,comparison}
}

function rehearsal148(host,node,button){
 const panel=node(host,'details')
 node(panel,'summary','Generálka organizačního týmu · 14a.8')
 node(panel,'p','SIMULACE · 10 fiktivních lidí, 10 skupin a 58 úkolů. Vše probíhá jen v této kartě. Nic se neukládá.').className='hint145'
 node(panel,'p','Vyber scénář. Pomocník rozdělí 38 volných úkolů. Původních 20 zůstane u svých řešitelů.')
 const controls=node(panel,'div')
 const result=node(panel,'div')
 const labels=[['full','Celý tým'],['leads','Jen vedoucí'],['gap','Organizace bez obsazení']]
 function run(mode,title){
  result.replaceChildren()
  const {profiles,plans,gaps,comparison}=scenario148(mode)
  const heading=node(result,'h4','Výsledek simulace · '+title)
  heading.tabIndex=-1
  const high=(n,l)=>n>=8||l>=3
  const summary=node(result,'div');summary.className='stats145'
  const stat=(label,value)=>{
   const card=node(summary,'div')
   node(card,'small',label);node(card,'strong',value)
  }
  stat('Přiřazeno celkem','20 → '+(20+plans.length))
  stat('Bez řešitele','38 → '+gaps.length)
  stat('Možné přetížení · počet lidí',comparison.filter(p=>high(p.count,p.late)).length+' → '+comparison.filter(p=>high(p.total,p.overdue)).length)
  if(gaps.length)node(result,'p','Ve skupině Organizace chybí vedoucí i členové. Jejích '+gaps.length+' úkolů zůstalo volných.').className='hint145'
  node(result,'p','Před → po · upozornění od 8 úkolů nebo 3 po termínu. Přiřazení samo o sobě neřeší zpoždění.')
  const cards=node(result,'div');cards.className='stats145'
  for(const p of comparison){
   const card=node(cards,'div')
   node(card,'small',p.name+(high(p.total,p.overdue)?' · Prověř vytížení':''))
   node(card,'strong',p.count+' → '+p.total)
   node(card,'div','Po termínu '+p.late+' → '+p.overdue)
  }
  const roster=node(result,'details')
  node(roster,'summary','Obsazení a rozdělení podle skupin')
  const name=id=>comparison.find(p=>p.id===id)?.name
  for(const g of profiles){
   const line=node(roster,'p')
   node(line,'strong',g.name)
   node(line,'div','Vedoucí · '+(name(g.lead)||'chybí'))
   if(g.members.length)node(line,'div','Členové · '+g.members.map(name).join(', '))
   const counts=new Map()
   for(const {p,g:group} of plans)if(group===g)counts.set(p.name,(counts.get(p.name)||0)+1)
   node(line,'div','Nově přiděleno · '+([...counts].map(([n,k])=>n+' ('+k+')').join(', ')||'0'))
  }
  heading.focus()
 }
 for(const [mode,title] of labels)button(controls,title,()=>run(mode,title))
 button(controls,'Vymazat výsledek simulace',()=>result.replaceChildren())
}

// VELÍN 15. All routes use the same permission-scoped snapshot and existing editors.
function stages15(tasks){
 const steps=[
  ['Přebírám pořadatelství','Převezmi zkušenosti a potvrď termín s halou.',[1,2]],
  ['Zajišťuji zázemí','Domluv rozpočet, led, pobyt a partnery.',[3,4,29,30,31,32]],
  ['Zvu účastníky','Připrav pravidla, přihlášky a platby.',[5,6,7,8,11,12,14,33]],
  ['Připravuji turnaj','Zajisti lidi, ceny, bezpečnost a společný program.',[9,10,13,17,18,19,34,35,36,37,38,39,40,41,42,43,44,46,47,48]],
  ['Dokončuji přípravy','Zkontroluj soupisky, rozpis, materiál a provoz v hale.',[15,16,20,21,22,23,24,25,26,45,49,50,51,52,53,54,55,56,57,58,59,60,61]],
  ['Zahajuji turnaj','Převezmi halu a přivítej týmy.',[27,28]]
 ].map(([title,hint,ids])=>({title,hint,ids,rows:[]}))
 for(const d of tasks){
  if(d.state==='skipped')continue
  const i=Number(String(d.template).replace(/^g/,''))
  const step=d.team!=null?steps[['stay','roster'].includes(d.template)?3:d.template==='arrival'?5:2]:steps.find(s=>s.ids.includes(i))||steps[3]
  step.rows.push(d)
 }
 return steps
}
function match15(s){
 if(!s?.games?.length)return {}
 const games=standings11(s.games,s.records,s.extras,s.rules).games
 const state=g=>s.records[g.no]?.state
 const current=games.find(g=>['live','pause'].includes(state(g)))
 const upcoming=games.filter(g=>!state(g)||state(g)==='ready')
 return {current,next:upcoming[0],finished:games.every(g=>state(g)==='final'),games}
}
function front15({box,data,day,node,button,go,game,icon,div,links,dt}){
 const t=data.tournament,s=data.desk11,readiness=readiness233(data)
 let {current,next,finished}=match15(s)
 const x=review145(data,day,workgroups07)
 const date=d=>d?dt(d,{day:'numeric',month:'numeric',year:'numeric'}):'Bez termínu'
 const when=d=>[d.teamLabel,d.state==='returned'?'Vráceno':d.state==='submitted'?'Ke kontrole':d.due&&d.due<day?'Po termínu':'',date(d.due)].filter(Boolean).join(' · ')
 const link=(p,text,i)=>{if(links.includes(i))return button(p,text,()=>go(i))}
 const home=div(box,'home15')
 const hero=div(home,'hero15')
 node(hero,'strong',(t.arena||t.city)+' '+t.year)
 node(hero,'span',dt(t.starts,{day:'numeric',month:'numeric'})+' – '+dt(t.ends,{day:'numeric',month:'long',year:'numeric'})+' · '+t.city)
 const guide=div(box,'guide15')
 const turn=div(box,'turn15')
 const row=(p,d,primary=false)=>{
  const b=button(p,'',()=>go(1,d.id));b.className=primary?'step15 prime15':'step15'
  icon(b,d.state==='verified'?14:d.due&&d.due<day?2:1)
  const info=node(b,'span',d.label)
  node(info,'small',when(d)+(primary&&d.template==='g2'?' · Ověř časy ledu u správce haly.':''))
  if(primary)node(b,'b',d.state==='submitted'?'Zkontrolovat →':'Ukázat postup →')
  else icon(b,10)
 }
 const transfer=p=>{
  node(p,'p','Uzavři výsledky a vyúčtování. Zapiš, co se osvědčilo a co má příští pořadatel udělat jinak.')
  const tools=div(p,'tools15')
  link(tools,'Výsledky',14);link(tools,'Vyúčtování',5)
  if(links.includes(7)){
   link(tools,'Otevřít kroniku',7)
   node(p,'small','V kronice zvol Převzít do přípravy a ověř cílový ročník. Přeneseš doporučení nebo návod k úkolu.')
  }else node(p,'small','Podklady pro další ročník předej správci, který je uloží do kroniky.')
 }
 const live=p=>{
  const card=div(p,'paper15')
  const label=g=>g.blocked?'Čeká na pořadí':g.pair.map(id=>s.teams.find(v=>v.id===id)?.label||id).join(' – ')
  const time=g=>date10d(s.starts,g.day)+' · '+[Math.floor(g.start/60),g.start%60].map(n=>String(n).padStart(2,'0')).join(':')
  if(current){
   const r=s.records[current.no]
   node(card,'h3',(r.state==='pause'?'Přestávka':'Právě se hraje')+' · '+r.period+'. část')
   const score=div(card,'score15')
   for(const v of [current.pair[0],null,current.pair[1]])node(score,v===null?'b':'span',v===null?r.home+' : '+r.away:s.teams.find(a=>a.id===v)?.label||v)
  }else node(card,'h3',finished?'Dohráno':next?'Nejbližší utkání':'Před prvním zápasem')
  if(next)node(card,'p',(current?'Následuje · ':'')+time(next)+' · '+label(next))
  if(!s?.games?.length){
   node(card,'p',readiness.reason)
   link(card,!readiness.n||readiness.plans.length?'Otevřít týmy':'Losování a rozpis',!readiness.n||readiness.plans.length?3:13).className='cta15'
  }else if(finished)transfer(card)
  else button(card,current?'Zapisovatelský stolek →':'Otevřít zápis utkání →',game).className='cta15'
 }
 const content=div(home,'content15')
 const drawHome=()=>{
 if(current||day>=t.starts&&day<=t.ends||finished)live(content)
 else if(day>t.ends){
  const card=div(content,'paper15')
  node(card,'h3','Předání ročníku');transfer(card)
 }else{
  const card=div(content,'paper15')
  node(card,'h3','Co zařídit teď')
  const first=x.ordered.filter(d=>d.state==='submitted'||(d.team==null&&(!d.responsible||d.responsible===data.account)))
  const list=[...new Set([...first,...x.ordered])].slice(0,3)
  list.forEach((d,i)=>row(card,d,i===0))
  if(!list.length)node(card,'p',x.total?'Všechny aktivní úkoly jsou ověřené.':'Zkontroluj seznam úkolů před zahájením příprav.')
  const footer=div(card,'foot15')
  node(footer,'small','Ověřeno '+x.done+' z '+x.total+' · Po termínu '+x.late)
  link(footer,'Všechny úkoly →',15)
 }
 }
 drawHome()
 const tiles=div(box,'tiles15')
 for(const [i,name,k] of [[15,'Příprava',1],[3,'Týmy',3],[5,'Ekonomika',5],[16,'Turnaj',13]]){
  if(!links.includes(i))continue
  const b=link(tiles,'',i);b.dataset.tile=i
  if(i===16)b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H2v1c0 3 2 5 5 5M18 5h4v1c0 3-2 5-5 5M12 14v6m-5 1h10"/></svg>')
  else icon(b,k)
  node(b,'span',name)
 }
 const tools=div(guide,'tools15')
 link(tools,'Seznam úkolů',1);link(tools,'Harmonogram',2);link(tools,'Organizační tým',12);link(tools,'Podrobné kontroly',17)
 const stats=div(guide,'paper15')
 node(stats,'h3','Ověřeno '+x.done+' z '+x.total+' · Po termínu '+x.late)
 node(stats,'p','Otevři etapu a vyber úkol. Najdeš u něj postup, cíl a tipy z praxe.')
 const meter=node(stats,'progress');meter.max=x.total||1;meter.value=x.done;meter.setAttribute('aria-label','Ověřené úkoly')
 if(x.alerts.length)link(stats,'K prověření · '+x.alerts.length+' →',17)
 let opened=false
 for(const [i,step] of stages15(data.items).entries()){
  const rows=step.rows.sort((a,b)=>Number(a.state==='verified')-Number(b.state==='verified')||(a.due||'9999').localeCompare(b.due||'9999'))
  const count=rows.filter(d=>d.state==='verified').length
  const group=node(guide,'details')
  const summary=node(group,'summary',(i+1)+'. '+step.title)
  node(summary,'small',count+' / '+rows.length)
  if(!opened&&count<rows.length){group.open=true;opened=true}
  node(group,'p',step.hint)
  const actions=div(group,'tools15')
  for(const [name,id] of [[['Kronika',7]],[['Ubytování',4],['Rozpočet',5]],[['Přihlášky',3]],[['Pořadatelé',12]],[['Soupisky',3],['Losování',13]],[['Turnaj',16]]][i])link(actions,name,id)
  for(const d of rows)row(group,d)
 }
 const last=node(guide,'details')
 node(last,'summary','7. Předávám štafetu')
 transfer(last)
 const schedule=div(turn,'schedule15')
 live(schedule)
 const nav=div(turn,'tools15')
 link(nav,'Losování a rozpis',13);link(nav,'Zápisy a výsledky',14);link(nav,'Kontakty',12)
 const checklist=div(turn,'paper15')
 node(checklist,'h3','Připravenost turnaje')
 for(const [title,value,page] of readiness.rows)link(checklist,title+' · '+value+' ›',page)
 if(!readiness.ready&&s)node(checklist,'p',readiness.reason)
 if(data.live11&&data.roles.includes('admin'))link(checklist,'Správa přenosů a nouzové vypnutí',17)
 return ()=>{
  ;({current,next,finished}=match15(s))
  content.replaceChildren();schedule.replaceChildren()
  drawHome();live(schedule)
 }
}
