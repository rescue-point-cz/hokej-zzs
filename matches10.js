function matchPlanner10({node,button,call,refresh}){
 let draft=null
 function reset(){draft=null}
 function show(box,source){
  const host=node(box,'section');host.className='matches10'
  const saved=source.schedule10,rev=saved?.rev||0
  const actual=source.teams.filter(x=>x.status==='confirmed').map(x=>({id:x.team,label:x.label}))
  const sizes=[3,2].filter(g=>Number.isInteger(actual.length/g)&&actual.length/g>=3&&actual.length/g<=6)
  const model=['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Žraloci','Draci','Jestřábi','Bobři'].map((label,i)=>({id:'m'+i,label:'HC '+label}))
  const stamp=JSON.stringify([source.account,actual.map(t=>t.id).sort(),rev])
  const compatible=saved&&saved.plan.seeds.length===actual.length&&actual.every(t=>saved.plan.seeds.includes(t.id))
  const writable=['open','draft'].includes(source.tournament.phase)
  const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
  const date=i=>new Date(Date.parse(source.tournament.starts+'T12:00:00Z')+i*86400000).toLocaleDateString('cs-CZ',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'})
  function distribute(p){
   const n=p.seeds.length,g=p.groups,total=n*(n/g+g-2)/2
   const first=total===30?11:Math.round(total/3)
   p.days.forEach((d,i)=>{d.count=i===2?total-2*first:first;d.after=0;d.pause=0})
  }
  function init(demo){
   const p={seeds:(demo?model:actual).map(t=>t.id),groups:demo?3:sizes[0],game:50,ice:15,rest:60,
    days:[540,480,480].map(start=>({start}))}
   distribute(p)
   draft={stamp,demo,p:!demo&&compatible?JSON.parse(JSON.stringify(saved.plan)):p,dirty:false}
  }
  const changed=draft&&draft.stamp!==stamp&&draft.dirty
  if(!draft||draft.stamp!==stamp)init(!sizes.length)
  function render(){
   host.replaceChildren()
   const {p,demo}=draft
   const teams=demo?model:actual
   const label=id=>teams.find(t=>t.id===id).label
   const section=()=>{const e=node(host,'div');e.className='panel07';return e}
   const top=section()
   const toolbar=node(top,'div');toolbar.className='tools10'
   node(toolbar,'strong',demo?'GENERÁLKA · 12 fiktivních týmů':'PŘIHLÁŠKY · '+teams.length+' týmů')
   if(sizes.length)button(toolbar,demo?'Použít přihlášky':'Zkusit generálku',()=>{
    if(draft.dirty&&!confirm('Zahodit rozpracovaný návrh?'))return
    init(!demo);render()
   })
   node(top,'p',demo?'Model se nikam neukládá. Potvrzených přihlášek pro rok 2027 je '+actual.length+'.':'Interní návrh pro potvrzené přihlášky. Uložení nic nezveřejní ani nerozešle.')
   if(!sizes.length)node(top,'small','Pro vlastní rozpis je potřeba 6, 8, 9, 10, 12, 15 nebo 18 potvrzených přihlášek. Dvě nebo tři stejně velké skupiny po 3 až 6 týmech.')
   if(changed)node(top,'p','Přihlášky nebo uložená verze se změnily. Zkontroluj nové rozdělení.').className='warn10'
   if(saved&&!compatible)node(top,'p','Uložená verze už neodpovídá přihláškám. Po novém nasazení ulož nový návrh.').className='warn10'
   const extra=demo?[]:source.teamPlan.rows.filter(t=>t.kind==='extra'&&teams.some(x=>'reg:'+x.id===t.id))
   if(extra.length)node(top,'p','Doplňkové týmy · '+extra.map(t=>t.label).join(', ')+'. Do utkání o umístění dosaď jen oprávněné týmy podle pravidel ročníku.').className='warn10'
   const seedBox=section()
   node(seedBox,'h3','Nasazení a skupiny')
   node(seedBox,'p','Vzor Zlín 2026 · pořadí podle ratingu nastav ručně. Výchozí seznam není rating. Skupiny se plní střídavě zleva a zprava. Výběrem jiného týmu prohodíš dvě pozice.')
   const tools=node(seedBox,'div');tools.className='tools10'
   const groupCount=node(node(tools,'label','Počet skupin '),'select')
   for(const g of demo?[3,2]:sizes)groupCount.add(new Option(String(g),g))
   groupCount.value=p.groups
   groupCount.onchange=()=>{p.groups=Number(groupCount.value);distribute(p);draft.dirty=true;render()}
   button(tools,'Náhodně rozlosovat',()=>{
    for(let i=p.seeds.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[p.seeds[i],p.seeds[j]]=[p.seeds[j],p.seeds[i]]
    }
    draft.dirty=true;render()
   })
   button(tools,!demo&&compatible?'Načíst uložené':'Obnovit vzor',()=>{
    if(draft.dirty&&!confirm('Zahodit úpravy rozpisu?'))return
    init(demo);render()
   })
   const grid=node(seedBox,'div');grid.className='groups10'
   const columns=Array.from({length:p.groups},(_,j)=>{
    const col=node(grid,'div');node(col,'b','Skupina '+'ABC'[j]);return col
   })
   p.seeds.forEach((id,i)=>{
    const r=Math.floor(i/p.groups),j=r%2?p.groups-1-i%p.groups:i%p.groups
    const l=node(columns[j],'label')
    node(l,'span',i+1)
    const s=node(l,'select');s.setAttribute('aria-label','Nasazení '+(i+1))
    for(const t of teams)s.add(new Option(t.label,t.id))
    s.value=id
    s.onchange=()=>{
     const k=p.seeds.indexOf(s.value)
     p.seeds[k]=id;p.seeds[i]=s.value;draft.dirty=true;render()
    }
   })
   const timing=section()
   node(timing,'h3','Časy na jedné ledové ploše')
   node(timing,'p','Blok zahrnuje rozbruslení, hru a přestávky. Úprava ledu následuje po každém zápase. Časy jsou místní, délky v minutách.')
   function input(parent,key,title,obj,min,max,time=false){
    const l=node(parent,'label',title)
    const f=node(l,'input');f.name=key;f.type=time?'time':'number'
    f.required=true
    if(!time){f.min=min;f.max=max}
    f.value=time?clock(obj[key]):obj[key]
    f.oninput=()=>{
     obj[key]=time?f.valueAsNumber/60000:f.valueAsNumber
     draft.dirty=true
     update()
    }
   }
   const duration=node(timing,'div');duration.className='dur10'
   input(duration,'game','Blok bez rolby',p,10,120)
   input(duration,'ice','Rolba',p,0,45)
   input(duration,'rest','Min. odpočinek',p,0,240)
   node(timing,'p','Rozděl zápasy do tří dnů. Pro delší pauzu zadej pořadí zápasu v daném dni a délku pauzy navíc. Nula znamená bez pauzy.')
   p.days.forEach((day,i)=>{
    const line=node(timing,'div');line.className='day10'
    node(line,'b',date(i))
    input(line,'start','Začátek',day,0,0,true)
    input(line,'count','Zápasů',day,1,100)
    input(line,'after','Pauza po',day,0,100)
    input(line,'pause','Pauza (min)',day,0,360)
   })
   const board=section()
   const info=node(board,'div');info.setAttribute('role','status')
   const result=node(board,'div')
   const bar=node(board,'div');bar.className='tools10'
   const note=node(bar,'span');note.setAttribute('role','status')
   let schedule,generation=0
   const pdf=button(bar,'Rozpis do PDF',async()=>{
    const version=generation
    const active=()=>host.isConnected&&generation===version&&source.expires*1000>Date.now()&&!document.hidden
    pdf.disabled=true;note.textContent='Připravuji PDF…'
    const paper=node(document.body,'div');paper.className='print07 drawPaper10';paper.setAttribute('aria-hidden','true')
    try{
     await document.fonts.ready
     if(!active())throw Error()
     const report=tournamentPaper07(paper,{title:'ROZPIS UTKÁNÍ',event:'Hokej ZZS 2027 · Kapka Resort',dates:demo?'GENERÁLKA · FIKTIVNÍ TÝMY':'INTERNÍ NÁVRH · '+(draft.dirty||!compatible?'neuloženo':'verze '+rev)})
     report.cards([['TÝMY',teams.length,'blue07'],['UTKÁNÍ',schedule.games.length,'green07'],['BLOK S ROLBOU',(p.game+p.ice)+' min','blue07']])
     report.table('Rozdělení týmů',['Skupina','Nasazení','Tým'],schedule.groups.flatMap((ids,j)=>ids.map(id=>['ABC'[j],p.seeds.indexOf(id)+1,label(id)])))
     if(extra.length)report.note('U doplňkových týmů ověř pravidla postupu.')
     p.days.forEach((day,i)=>{
      report.page()
      report.table(date(i)+' · začátek a konec bloku bez rolby',['Čas','Fáze','Domácí','Hosté'],schedule.games.filter(m=>m.day===i).map(m=>['#'+m.no+'   '+clock(m.start)+'–'+clock(m.end),phase(m),...pair(m)]))
     })
     const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-rozpis-'+(demo?'MODEL-':'')+'TEST.pdf',active)
     if(!file||!active())throw Error()
     const a=node(bar,'a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();a.remove()
     setTimeout(()=>URL.revokeObjectURL(a.href),60000);note.textContent='PDF připraveno.'
    }catch{note.textContent='Zkus export znovu.'}finally{paper.remove();pdf.disabled=false}
   })
   const save=!demo&&writable?button(bar,'Uložit návrh',async()=>{
    if(save.disabled||!schedule)return
    if(saved&&!confirm('Nahradit uložený návrh verze '+rev+'?'))return
    save.disabled=true;note.textContent='Ukládám…'
    try{
     host.querySelectorAll('input,button,select').forEach(e=>e.disabled=true)
     await call({action:'saveSchedule',account:source.account,plan:p,rev})
     if(!host.isConnected)return
     note.textContent='Uloženo. Obnov přehled pro načtení nové verze.';draft.dirty=false
     await refresh()
    }catch(e){note.textContent=e===409?'Data se změnila. Obnov přehled.':'Uložení se nepodařilo ověřit.';host.querySelectorAll('input,button,select').forEach(e=>e.disabled=false)}
   }):null
   const phase=m=>m.rank?m.phase:'Skupina '+m.phase
   const pair=m=>m.rank?m.pair:m.pair.map(label)
   function update(){
    generation++;result.replaceChildren();note.textContent='';info.className='warn10';pdf.disabled=true
    if(save)save.disabled=true
    try{schedule=plan10(p)}catch(e){schedule=null;info.textContent=e.message;return}
    const {games,preliminary}=schedule
    info.className='ok10'
    info.textContent=games.length+' utkání · '+preliminary+' ve skupinách + '+(games.length-preliminary)+' o umístění · '+(p.seeds.length/p.groups+p.groups-2)+' na tým'
    node(result,'p','Hadové nasazení · tým na stejném místě v každé skupině hraje o stejné pásmo umístění. Čas konce bloku nezahrnuje rolbu.')
    for(let i=1;i<=2;i++){
     const prior=games.filter(m=>m.day===i-1).at(-1),first=games.find(m=>m.day===i)
     const gap=1440+first.start-prior.end
     if(gap<600)node(result,'p',date(i)+' · mezi posledním a prvním utkáním je méně než 10 hodin. Prověř odpočinek týmů.').className='warn10'
    }
    if(!demo)node(result,'small',compatible?'Uložená verze '+rev+(draft.dirty?' · neuložené úpravy':''):'Neuložený návrh')
    p.days.forEach((day,i)=>{
     const matches=games.filter(m=>m.day===i)
     node(result,'h3',date(i)+' · '+matches.length+' utkání · led do '+clock(matches.at(-1).end+p.ice))
     matches.forEach((m,k)=>{
      if(day.pause&&day.after===k)node(result,'small','Přestávka navíc · '+day.pause+' min')
      if(m.extra)node(result,'small','Rezerva pro odpočinek · '+m.extra+' min')
      const row=node(result,'div');row.className='game10'
      node(row,'small','#'+m.no+' · '+phase(m))
      node(row,'b',clock(m.start)+'–'+clock(m.end))
      for(const team of pair(m))node(row,'span',team)
     })
    })
    pdf.disabled=false
    if(save)save.disabled=false
   }
   update()
  }
  render()
 }
 return {show,reset}
}
