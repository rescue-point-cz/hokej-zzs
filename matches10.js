function matchPlanner10({node,button,call,refresh}){
 let draft=null
 function reset(){draft=null}
 function show(box,source){
  const host=node(box,'section');host.className='matches10'
  const saved=source.schedule10,rev=saved?.rev||0
  const actual=source.teams.filter(x=>x.status==='confirmed').map(x=>({id:x.team,label:x.label}))
  const sizes=[3,2].filter(g=>Number.isInteger(actual.length/g)&&actual.length/g>=3&&actual.length/g<=6)
  const pool=['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Žraloci','Draci','Jestřábi','Bobři','Lvi','Medvědi severu','Kobry','Havrani','Blesky','Losi'].map((label,i)=>({id:'m'+i,label:'HC '+label}))
  const model=pool.slice(0,12)
  const stamp=JSON.stringify([source.account,actual.map(t=>t.id).sort(),rev])
  const compatible=saved&&saved.plan.seeds.length===actual.length&&actual.every(t=>saved.plan.seeds.includes(t.id))
  const writable=['open','draft'].includes(source.tournament.phase)
  const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
  function distribute(p){
   const n=p.seeds.length,g=p.groups,total=n*(n/g+g-2)/2
   const first=total===30?11:Math.round(total/3)
   p.days.forEach((d,i)=>{d.count=i===2?total-2*first:first;d.after=0;d.pause=0})
  }
  function init(demo){
   const p={seeds:(demo?model:actual).map(t=>t.id),groups:demo?3:sizes[0],game:50,ice:15,rest:60,
    days:[540,480,480].map(start=>({start}))}
   distribute(p)
   draft={stamp,demo,p:!demo&&(compatible||saved?.lock)?JSON.parse(JSON.stringify(saved.plan)):p,dirty:false}
  }
  const changed=draft&&draft.stamp!==stamp&&draft.dirty
  if(!draft||draft.stamp!==stamp)init(!sizes.length&&!saved?.lock)
  function render(){
   host.replaceChildren()
   const {p,demo}=draft
   const locked=demo?draft.simLock:saved?.lock
   const teams=locked?locked.teams:demo?pool.slice(0,p.seeds.length):actual
   const date=i=>date10d(locked?.starts||source.tournament.starts,i)
   const label=id=>teams.find(t=>t.id===id).label
   const section=()=>{const e=node(host,'div');e.className='panel07';return e}
   const top=section()
   const toolbar=node(top,'div');toolbar.className='tools10'
   node(toolbar,'strong',demo?'GENERÁLKA · '+teams.length+' fiktivních týmů':'PŘIHLÁŠKY · '+teams.length+' týmů')
   if(!draft.guide&&(sizes.length||saved?.lock))button(toolbar,demo?'Použít přihlášky':'Zkusit generálku',()=>{
    if(draft.dirty&&!confirm('Zahodit rozpracovaný návrh?'))return
    init(!demo);render()
   })
   if(draft.guide)node(top,'small','Zkouška s fiktivními týmy. Po ukončení se vrátíš k původnímu rozpisu. Obnovení stránky zkoušku smaže.')
   else node(top,'p',demo?'Model se neodesílá. Vlastní vzor pravidel můžeš uložit v prohlížeči. Potvrzených přihlášek pro rok 2027 je '+actual.length+'.':locked?'Los i časy jsou uzamčené. Potvrzení nic nezveřejňuje.':'Interní návrh pro potvrzené přihlášky. Uložení nic nezveřejní ani nerozešle.')
   if(!draft.guide&&!sizes.length)node(top,'small','Pro vlastní rozpis je potřeba 6, 8, 9, 10, 12, 15 nebo 18 potvrzených přihlášek. Dvě nebo tři stejně velké skupiny po 3 až 6 týmech.')
   if(changed)node(top,'p','Přihlášky nebo uložená verze se změnily. Zkontroluj nové rozdělení.').className='warn10'
   if(locked&&!demo&&(locked.starts!==source.tournament.starts||!compatible||teams.some(t=>!actual.some(a=>a.id===t.id&&a.label===t.label))))node(top,'p','Přihlášky nebo datum se liší od potvrzené verze. Protokol zachovává původní stav.').className='warn10'
   if(saved&&!compatible&&!locked&&!demo)node(top,'p','Uložená verze už neodpovídá přihláškám. Po novém nasazení ulož nový návrh.').className='warn10'
   const extra=demo?[]:source.teamPlan.rows.filter(t=>t.kind==='extra'&&teams.some(x=>'reg:'+x.id===t.id))
   if(extra.length)node(top,'p','Doplňkové týmy · '+extra.map(t=>t.label).join(', ')+'. Do utkání o umístění dosaď jen oprávněné týmy podle pravidel ročníku.').className='warn10'
   const modes={
    free:'Čistý los',snake:'Hadové nasazení',last:'Výsledky 2026',
    rating:'Historický rating',pots:'Losovací koše',live:'Ruční los z misek',custom:'Vlastní sestavení'
   }
   const hints={
    free:'Všechny týmy losuješ z jednoho společného koše bez ohledu na výsledky.',
    snake:'Seřaď týmy od nejsilnějšího. První řada jde od A, druhá v opačném směru a tak dál.',
    last:'Předvyplněno podle závěrečných tabulek Zlína 2026. Zkontroluj pořadí a zařazení nováčků. Použije se hadové nasazení.',
    rating:'Pracovní výpočet pro nasazení týmů. Pravidla ratingu pro rok 2027 zatím nejsou schválená.',
    pots:'Seřaď týmy podle výkonnosti. Z každého koše se náhodně vylosuje jeden tým do každé skupiny.',
    live:'Připrav stejně složené misky. Po každém tahu vyber vylosovaný tým. Skupiny se střídají od A v každém kole.',
    custom:'Vyber tým v libovolné skupině. Oba týmy si vymění místa.'
   }
   // Final standings, Zlín 2026 (site/standings.cjs). Only match linked archive IDs.
   const last=['moravskoslezsky','bratislava','jihomoravsky','bohemia','vysocina','praha','jihocesky','zlinsky','olomoucky','zlin-b','pardubicky','ustecky']
   const place=id=>demo?(Number(id.slice(1))<12?(Number(id.slice(1))*5+2)%12+1:0):last.indexOf(source.teamPlan.rows.find(t=>t.id==='reg:'+id)?.history)+1
   const guide=draft.guide
   function toGuide(){
    host.querySelector('.walkE')?.scrollIntoView({block:'start',behavior:'instant'})
   }
   function startGuide(){
    const previous=guide?guide.previous:draft
    init(true)
    draft.guide={previous,checked:false,exports:new Set()}
    draft.state={mode:'rating',order:model.map(t=>t.id),picks:null,pending:true}
    render();toGuide()
   }
   function quitGuide(){
    draft=guide.previous;render();host.scrollIntoView({block:'start'})
   }
   if(!guide){
    button(toolbar,'Spustit kompletní generálku',startGuide).className='primary10'
   }
   const walk=guide?section():null
   function progress(){
    if(!guide)return
    walk.replaceChildren();walk.className='panel07 walkE'
    const step=mode==='rating'?0:state.pending?1:!guide.checked?2:!locked?3:guide.exports.size<2?4:5
    const names=['Rating','Losování','Kontrola','Potvrzení','Oba PDF soubory']
    const head=node(walk,'div');head.className='tools10'
    node(head,'strong',step===5?'Generálka dokončena':'Kompletní generálka · krok '+(step+1)+' z 5')
    button(head,'Ukončit generálku',quitGuide).className='secondary10'
    const steps=node(walk,'div');steps.className='stepsE'
    names.forEach((name,i)=>{
     const item=node(steps,'span',(i<step?'✓ ':i+1+'. ')+name)
     item.className=i<step?'pastE':i===step?'nowE':''
     if(i===step)item.setAttribute('aria-current','step')
    })
    node(walk,'p',[
     'Zkontroluj pořadí podle ratingu. Můžeš změnit váhy ročníků. Potom vyber, jak rozdělíš týmy ze čtyř košů.',
     'Zkontroluj koše a spusť slavnostní los. Po dvanáctém tahu zvol Převzít do rozpisu.',
     'Zkontroluj skupiny a časy. Pak prověř všech 48 možností postupu a délku odpočinku.',
     'Kontrola proběhla. Prohlédni si zápasy vybraného týmu a potvrď modelový los.',
     'Model je uzamčený. Vytvoř protokol i rozpis. Můžeš také zkusit odemčení pro opravu.',
     '12 týmů · 30 utkání · 48 ověřených možností postupu. Oba soubory PDF byly vytvořeny. Nic se neodeslalo.'
    ][step])
    const links=node(walk,'div');links.className='tools10'
    if(step===0){
     for(const [value,name] of [['pots','Automatický los z košů'],['live','Ruční los z misek']]){
      button(links,name,()=>{method.value=value;method.onchange();toGuide()})
     }
    }
    if(step===1&&!state.stage)button(links,'Zpět k ratingu',()=>{method.value='rating';method.onchange();toGuide()})
    if(step===2)button(links,'Přejít ke kontrole',()=>review.scrollIntoView({block:'center'}))
    if(step===3)button(links,'Přejít k potvrzení',()=>protocol.scrollIntoView({block:'center'}))
    if(step>=4){
     for(const [key,name] of [['protocol','Protokol'],['schedule','Rozpis']]){
      const target=key==='protocol'?protocolPdf:pdf
      button(links,(guide.exports.has(key)?'✓ ':'')+name+' · PDF',()=>{
       target.scrollIntoView({block:'center'});if(!target.disabled)target.click()
      })
     }
     button(links,'Nová generálka',startGuide).className='secondary10'
    }
   }
   const refresh12=editor12({section,node,button,p,locked,teams,draft,render,update:()=>{if(state.pending){refresh12();return}update()},guide,demo})
   const seedBox=section()
   const setup=node(seedBox,'div');setup.className='drawSetup'
   node(setup,'h3','Losování a nasazení')
   const fields=node(setup,'div');fields.className='drawModes'
   const method=node(node(fields,'label','Způsob rozdělení'),'select')
   for(const [key,name] of Object.entries(modes))method.add(new Option(name,key))
   if(demo&&!guide&&!locked){
    const count=node(node(fields,'label','Počet týmů v modelu'),'select')
    for(const n of [6,8,9,10,12,15,18])count.add(new Option(String(n),n))
    count.value=teams.length
    count.onchange=()=>{
     if(!confirm('Změnit počet týmů? Obnoví se modelový los a rozložení zápasů do dnů.')){count.value=teams.length;return}
     const n=Number(count.value)
     p.seeds=pool.slice(0,n).map(t=>t.id)
     p.groups=[9,12,15,18].includes(n)?3:2
     delete p.draw;delete draft.state;draft.dirty=true;distribute(p);render()
    }
   }
   const groupCount=node(node(fields,'label','Počet skupin'),'select')
   for(const g of demo?[3,2].filter(x=>Number.isInteger(teams.length/x)&&teams.length/x>=3&&teams.length/x<=6):sizes)groupCount.add(new Option(String(g),g))
   groupCount.value=p.groups
   groupCount.disabled=groupCount.options.length===1
   const g=p.groups
   const state=draft.state??={mode:p.draw?.mode||'free',order:(p.draw?.order||p.seeds).slice(),picks:null,pending:false}
   if(guide&&!state.cfg)state.order=rating10b(state.order,{weights:[3,2,1,0],bonus:1,keys:state.order.map(id=>last[place(id)-1]),manual:false}).map(r=>r.id)
   const {mode,order,picks}=state
   method.value=mode
   if(guide)fields.remove()

   const rerender=()=>{
    draft.dirty=true;render()
    if(state.picks||picks){
     const target=host.querySelector(state.picks?'.drawSetup .ok10':'.groups10')
     target?.scrollIntoView({block:'center',behavior:'instant'})
    }
   }
   // Store the mapping used for the draw. A later archive link must not silently reseed it.
   const linked=id=>demo?last[place(id)-1]||'':source.teamPlan.rows.find(t=>t.id==='reg:'+id)?.history||''
   const original=p.draw?.rating
   const cfg=state.cfg??={
    weights:original?.weights.slice()||[3,2,1,0],bonus:original?.bonus??1,
    manual:original?.manual??(!guide&&mode==='rating'&&!original),enabled:!!original||mode==='rating',
    links:new Map(order.map((id,i)=>[id,original?.keys[i]??linked(id)]))
   }
   const settings=ids=>({weights:cfg.weights.slice(),bonus:cfg.bonus,manual:cfg.manual,keys:ids.map(id=>cfg.links.get(id))})
   function recalc(){
    if(!cfg.manual)state.order=rating10b(state.order,settings(state.order)).map(row=>row.id)
    state.pending=true;rerender()
   }
   function apply(mode,ids){
    if(guide){guide.checked=false;guide.exports.clear()}
    p.seeds=ids.slice()
    p.draw={mode,order:mode==='custom'?ids.slice():order.slice()}
    if(cfg.enabled&&['rating','pots','live'].includes(mode))p.draw.rating=settings(order)
    if(mode==='custom')cfg.enabled=false
    state.mode=mode;state.picks=null;state.pending=false
    if(mode==='custom')state.order=ids.slice()
    rerender()
   }
   function abandon(){
    return !picks||!picks.length||confirm('Zrušit rozpracované tahy?')
   }
   method.onchange=()=>{
    if(!abandon()){method.value=mode;return}
    state.mode=method.value;state.picks=null;state.pending=true
    state.archive=false
    if(state.mode==='rating'){
     if(!cfg.enabled)cfg.manual=false
     cfg.enabled=true;return recalc()
    }
    if(!['live','pots'].includes(state.mode))cfg.enabled=false
    if(state.mode==='last')state.order=teams.map(t=>t.id).sort((a,b)=>(place(a)||99)-(place(b)||99))
    if(state.mode==='custom')return apply('custom',p.seeds)
    rerender()
   }
   groupCount.onchange=()=>{
    if(!confirm('Změnit počet skupin a obnovit počty zápasů a pauzy? Původní los se zruší.')){groupCount.value=g;return}
    p.groups=Number(groupCount.value);distribute(p);delete p.draw
    state.picks=null;state.pending=mode!=='custom'
    if(mode==='custom')return apply(mode,p.seeds)
    rerender()
   }
   node(setup,'p',hints[mode])
   if(mode==='last'){
    const missing=order.filter(id=>!place(id))
    if(demo)node(setup,'small','Generálka používá smyšlené pořadí.')
    if(missing.length)node(setup,'p','Bez výsledku 2026 · zařaď ručně · '+missing.map(label).join(', ')).className='warn10'
   }
   const bowls=['pots','live'].includes(mode)
   if(mode==='rating'){
    const panel=node(setup,'div');panel.className='rating10b'
    const controls=node(panel,'div');controls.className='weights10b'
    function field(name,value,fn){
     const select=node(node(controls,'label',name),'select')
     for(let i=0;i<=10;i++)select.add(new Option(String(i),i))
     select.value=value
     select.onchange=()=>{fn(Number(select.value));recalc()}
     return select
    }
    cfg.weights.forEach((v,i)=>{
     const select=field('Váha '+(2026-i),v,n=>cfg.weights[i]=n)
     select.options[0].disabled=!!v&&cfg.weights.filter(Boolean).length===1
    })
    field('Bonus za účast',cfg.bonus,n=>cfg.bonus=n)
    node(panel,'p','Za 1. místo je 12 bodů, za každé další o bod méně. Body násobíme váhou ročníku a přičteme bonus za každou započtenou účast. Váha 0 ročník vynechá.')
    const explain=node(panel,'details')
    node(explain,'summary','Odkud jsou výsledky a jak řešíme shodu?')
    node(explain,'p','Zlín 2026 má úplné pořadí. V Klášterci 2025 mají oba bronzoví 3. místo. U neznámých pořadí dělíme body rovnoměrně podle pásma 5.–8. v roce 2025, 4.–9. v Karviné 2024 a 5.–10. v Blansku 2023. Jde o odhad. Účast vychází z archivních soupisek.')
    node(explain,'p','Při rovnosti rozhoduje lepší umístění od nejnovějšího započteného ročníku. Pokud shoda trvá, pořadí podle ID je předběžné. Můžeš jej upravit ručně. Týmy bez propojení mají 0 bodů.')
    const fmt=n=>n.toLocaleString('cs-CZ')
    function table(rows,getLabel){
     const list=node(panel,'div');list.className='scores10b'
     const years=cfg.weights.map((w,j)=>w?j:null).filter(j=>j!==null)
     const line=(values,header=false)=>{
      const row=node(list,'div');row.className='line10b'+(header?' header10b':'')
      row.style.setProperty('--years',years.length)
      values.forEach((value,i)=>{
       const cell=node(row,i===0||i===values.length-1?'b':'span')
       if(!header&&i>0&&i<values.length-1)node(cell,'small',i===values.length-2?'Účast':String(2026-years[i-1]))
       cell.append(value)
      })
     }
     line(['Tým',...years.map(j=>(2026-j)+' × '+cfg.weights[j]),'Účast','Body'],true)
     rows.forEach(({id,key,total,count,parts},index)=>{
      const tie=rows.some(t=>t.id!==id&&t.total===total&&years.every(j=>parts[j].rank===t.parts[j].rank))
      line([(index+1)+'. '+getLabel(id)+(!key?' · bez propojení':tie?' · shoda':''),
       ...years.map(j=>{
        const {place,points}=parts[j]
        if(!place)return '—'
        return (Array.isArray(place)?place.join('.–')+'.*':place+'.')+' → '+fmt(points)
       }),count+' × '+cfg.bonus,fmt(total)+' b.'])
     })
    }
    if(demo)node(panel,'p',state.archive?'Archiv HOKEJ ZZS · pouze náhled. Pro losování se vrať k modelu.':'Generálka · fiktivní týmy mají pro ukázku přiřazené výsledky archivních týmů.').className='warn10'
    if(!demo&&order.some(id=>cfg.links.get(id)!==linked(id))){
     node(panel,'p','Propojení s archivem se od uložení změnilo. Zobrazuje se původní výpočet.').className='warn10'
     button(panel,'Převzít aktuální propojení',()=>{cfg.links=new Map(order.map(id=>[id,linked(id)]));recalc()})
    }
    const nav=node(panel,'div');nav.className='tools10'
    if(demo&&!guide)button(nav,state.archive?'Zpět k modelu':'Ukázat archiv HOKEJ ZZS',()=>{state.archive=!state.archive;render()}).className='secondary10'
    if(!state.archive)button(nav,cfg.manual?'Seřadit podle bodů':'Zadat vlastní pořadí',()=>{cfg.manual=!cfg.manual;recalc()}).className='secondary10'
    const keys=archive10b.map(a=>a[0])
    if(state.archive)table(rating10b(keys,{...settings(order),keys}),id=>source.teamPlan.history.find(x=>x.key===id)?.label||id)
    else table(rating10b(order,settings(order)),label)
    node(panel,'small','Umístění → body po vynásobení váhou. Hvězdička označuje průměr za celé pásmo. Pomlčka znamená bez doložené účasti.')
    if(state.archive)return
    if(!guide||cfg.manual)node(panel,'p',cfg.manual?'Vlastní pořadí · tabulka bodů je orientační. Nasazení uprav dole.':'Pro nasazení podle bodů zvol Použít pořadí. Pro los z misek nebo košů přepni způsob rozdělení. Pořadí se přenese.').className='ok10'
   }
   if(bowls&&cfg.enabled)node(setup,'small',cfg.manual?'Koše podle vlastního pořadí.':'Koše podle historického ratingu. Ruční výměna přepne na vlastní pořadí.')
   if(picks){
    const status=node(setup,'p','Tah '+(picks.length+1)+' z '+order.length+' · miska '+(1+Math.floor(picks.length/g))+' → skupina '+'ABC'[picks.length%g])
    status.className='ok10';status.setAttribute('role','status')
   }
   if(!['free','custom'].includes(mode)&&(mode!=='rating'||cfg.manual)){
    const list=node(setup,'div');list.className='pots10'
    for(let i=0;i<order.length;i+=g){
     if(picks&&(i>picks.length||i+g<=picks.length))continue
     const pot=node(list,'div');pot.className='pot10'
     node(pot,'b',bowls?(1+i/g)+'. koš':'Nasazení '+(i+1)+'–'+(i+g))
     const active=picks&&i<=picks.length&&picks.length<i+g
     if(active)pot.classList.add('active10')
     order.slice(i,i+g).forEach((id,j)=>{
      if(picks){
       const at=picks.indexOf(id)
       if(at>=0)node(pot,'div','ABC'[at%g]+' · '+label(id)).className='picked10'
       else if(active)button(pot,label(id),()=>{
        if(!pot.isConnected||picks.includes(id))return
        picks.push(id)
        if(picks.length===order.length)return apply('live',picks.map((_,k)=>picks[slot10(k,g)]))
        rerender()
       }).className='pick10 secondary10'
       else node(pot,'p',label(id))
       return
      }
      const l=node(pot,'label',i+j+1)
      const s=node(l,'select');s.setAttribute('aria-label','Pořadí '+(i+j+1))
      for(const t of teams)s.add(new Option(t.label+(mode==='last'?' · '+(place(t.id)?place(t.id)+'.':'bez pořadí'):''),t.id))
      s.value=id
      s.onchange=()=>{
       const k=order.indexOf(s.value)
       if(cfg.enabled)cfg.manual=true
       order[k]=id;order[i+j]=s.value;state.pending=true;rerender()
      }
     })
    }
   }
   const stageKey=JSON.stringify([mode,order,g,picks,p.seeds,p.draw])
   if(state.stage?.key!==stageKey)state.stage=null
   function present(replay){
    const sequence=ids=>ids.map((_,k)=>ids[slot10(k,g)])
    if(!replay&&!state.stage){
     const queue=mode==='live'?[]:sequence(shuffle10(order,mode==='free'?order.length:g))
     state.stage={key:stageKey,queue,ids:picks?.slice()||[]}
    }
    const session=replay?{ids:[],queue:sequence(p.seeds)}:state.stage
    stage10c({host,node,button,order,g,label,linked,demo,mode,session,replay,
     leave:()=>{if(!replay)render()},
     finish:ids=>{state.stage=null;apply(mode,ids);if(guide)toGuide();else host.querySelector('.groups10')?.scrollIntoView({block:'center'})}
    })
   }
   if(['free','live','pots'].includes(mode)||(!state.pending&&p.draw)){
    const launch=node(setup,'div');launch.className='launchC'
    node(launch,'strong','Slavnostní losování')
    node(launch,'small','Pro televizor a projektor · nové rozdělení převezmeš až po posledním tahu. Zpět zachová průběh do změny nastavení nebo opuštění stránky.')
    node(launch,'small','Video · H skryje ovládání, klepnutí do obrazu ho vrátí. Ruční tahy klávesami 1–3 podle pořadí zbývajících týmů. Při skrytém ovládání odhalíš automatický los mezerníkem.')
    const bar=node(launch,'div');bar.className='tools10'
    if(!locked&&['free','live','pots'].includes(mode)){
     button(bar,state.stage?'Pokračovat v losování':'Spustit slavnostní los',()=>present(false)).className='primary10'
     if(state.stage)button(bar,'Zahodit průběh',()=>{
      if(confirm('Zahodit rozpracované slavnostní losování?')){state.stage=null;render()}
     }).className='secondary10'
    }
    if(!state.pending&&p.draw)button(bar,'Přehrát rozdělení',()=>present(true)).className='secondary10'
   }
   const tools=node(setup,'div');tools.className='tools10'
   if(mode==='live'&&!picks&&!state.pending&&p.draw?.mode==='live'){
    button(tools,'Opravit poslední tah',()=>{
     state.picks=p.seeds.map((_,k)=>p.seeds[slot10(k,g)]).slice(0,-1)
     state.pending=true;rerender()
    }).className='secondary10'
   }
   if(picks){
    button(tools,'Vrátit poslední tah',()=>{picks.pop();rerender()}).disabled=!picks.length
    button(tools,'Zrušit tahy',()=>{if(abandon()){state.picks=null;rerender()}}).className='secondary10'
   }else if(mode!=='custom'){
    const run=mode==='free'?'Náhodně rozlosovat':mode==='live'?'Začít tahat':mode==='pots'?'Losovat z košů':'Použít pořadí'
    button(tools,run,()=>{
     if(mode==='live'){if(!state.pending&&p.draw?.mode==='live'&&!confirm('Zahájit nový los z misek?'))return;state.pending=true;state.picks=[];rerender();return}
     apply(mode,mode==='free'?shuffle10(order,order.length):mode==='pots'?shuffle10(order,g):order)
    }).className='primary10'
   }
   button(tools,!demo&&(compatible||saved?.lock)?'Načíst uložené':'Obnovit vzor',()=>{
    if(draft.dirty&&!confirm('Zahodit úpravy rozpisu?'))return
    init(demo);render()
   }).className='secondary10'
   if(guide){
    tools.remove()
    if(!state.pending)setup.remove()
    if(state.pending){progress();return}
   }
   if(state.pending){
    node(setup,'small',picks?'Po posledním tahu se sestaví rozpis.':'Dokonči rozdělení pro zobrazení skupin a rozpisu.')
    if(picks){
     const preview=node(seedBox,'div');preview.className='groups10'
     for(let j=0;j<g;j++){
      const col=node(preview,'div');node(col,'b','Skupina '+'ABC'[j])
      for(let k=j;k<order.length;k+=g)node(col,'p',picks[k]?label(picks[k]):'—')
     }
    }
    return
   }
   const title=p.draw?modes[p.draw.mode]+(p.draw.rating?.manual?' · vlastní pořadí':''):'Výchozí rozdělení bez losu'
   node(seedBox,'h3','Skupiny · '+title)
   node(seedBox,'small',guide?'Skupiny ze slavnostního losování.':'Číslo označuje pozici v rozpisu. Ruční výměna týmů přepne na vlastní sestavení.')
   const grid=node(seedBox,'div');grid.className='groups10'
   const columns=Array.from({length:p.groups},(_,j)=>{
    const col=node(grid,'div');node(col,'b','Skupina '+'ABC'[j]);return col
   })
   p.seeds.forEach((id,i)=>{
    const r=Math.floor(i/p.groups),j=r%2?p.groups-1-i%p.groups:i%p.groups
    const l=node(columns[j],'label')
    node(l,'span',i+1)
    const s=node(l,'select');s.disabled=!!guide;s.setAttribute('aria-label','Nasazení '+(i+1))
    for(const t of teams)s.add(new Option(t.label,t.id))
    s.value=id
    s.onchange=()=>{
     const k=p.seeds.indexOf(s.value)
     const ids=p.seeds.slice()
     ids[k]=id;ids[i]=s.value;apply('custom',ids)
    }
   })
   if(locked){
    setup.remove()
    seedBox.querySelector('small')?.remove()
    const preview=node(seedBox,'div');preview.className='groups10'
    grid.replaceWith(preview)
    locked.schedule.groups.forEach((ids,i)=>{
     const col=node(preview,'div');node(col,'b','Skupina '+'ABC'[i])
     ids.forEach((id,j)=>node(col,'p','ABC'[i]+(j+1)+' · '+label(id)))
    })
    button(seedBox,'Přehrát rozdělení',()=>present(true))
   }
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
     if(guide){guide.checked=false;guide.exports.clear()}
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
   if(locked)timing.remove()
   const board=section()
   const info=node(board,'div');info.setAttribute('role','status')
   const result=node(board,'div')
   const bar=node(board,'div');bar.className='tools10'
   const note=node(bar,'span');note.setAttribute('role','status')
   let schedule,generation=0
   const pdf=button(bar,'Rozpis do PDF',async()=>{
    const version=generation
    const active=()=>bar.isConnected&&generation===version&&source.expires*1000>Date.now()&&!document.hidden
    pdf.disabled=true;note.textContent='Připravuji PDF…'
    const paper=node(document.body,'div');paper.className='print07 drawPaper10';paper.setAttribute('aria-hidden','true')
    try{
     await document.fonts.ready
     if(!active())throw Error()
     const report=tournamentPaper07(paper,{title:'ROZPIS UTKÁNÍ',event:'Hokej ZZS 2027 · Kapka Resort',dates:locked?code+' · POTVRZENO':demo?'GENERÁLKA · FIKTIVNÍ TÝMY':'INTERNÍ NÁVRH · '+(draft.dirty||!compatible?'neuloženo':'verze '+rev)})
     report.cards([['TÝMY',teams.length,'blue07'],['UTKÁNÍ',schedule.games.length,'green07'],['BLOK S ROLBOU',(p.game+p.ice)+' min','blue07']])
     if(p.rules)report.note(summary12(p.rules))
     report.table('Rozdělení týmů · '+title,['Skupina','Pozice','Tým'],schedule.groups.flatMap((ids,j)=>ids.map(id=>['ABC'[j],p.seeds.indexOf(id)+1,label(id)])))
     if(p.draw?.rating){
      const {weights,bonus}=p.draw.rating
      report.note('Rating · váhy '+weights.map((w,i)=>(2026-i)+' × '+w).join(', ')+' · bonus za účast '+bonus)
     }
     if(extra.length)report.note('U doplňkových týmů ověř pravidla postupu.')
     p.days.forEach((day,i)=>{
      report.page()
      report.table(date(i)+' · začátek a konec bloku bez rolby',['Čas','Fáze','Domácí','Hosté'],schedule.games.filter(m=>m.day===i).map(m=>['#'+m.no+'   '+clock(m.start)+'–'+clock(m.end),phase(m),...pair(m)]))
     })
     const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-rozpis-'+(demo?'MODEL-':'')+'TEST.pdf',active)
     if(!file||!active())throw Error()
     const a=node(bar,'a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();a.remove()
     setTimeout(()=>URL.revokeObjectURL(a.href),60000);note.textContent='PDF připraveno.'
     if(guide&&locked){guide.exports.add('schedule');progress();toGuide()}
    }catch{note.textContent='Zkus export znovu.'}finally{paper.remove();pdf.disabled=false}
   })
   const save=!demo&&!locked&&writable?button(bar,'Uložit návrh',async()=>{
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
   const protocol=section();host.insertBefore(protocol,board)
   protocol.classList.add('protocolD')
   const caption=node(protocol,'h3')
   const status=node(protocol,'p')
   const actions=node(protocol,'div');actions.className='tools10'
   const feedback=node(protocol,'small');feedback.setAttribute('role','status')
   const admin=source.roles.includes('admin')
   const version=demo?(draft.simRev||0):rev
   const code=(demo?'MODEL-':'LOS-')+'2027-'+version
   const ordered=p.seeds.map(id=>({id,label:label(id)}))
   const valid=()=>protocol.isConnected&&source.expires*1000>Date.now()&&!document.hidden
   const snapshot=()=>({rules:p.rules,starts:source.tournament.starts,teams:ordered,schedule})
   async function download(e,old){
    const btn=e.currentTarget,gen=generation
    btn.disabled=true;feedback.textContent='Připravuji protokol…'
    try{
     const active=()=>valid()&&gen===generation
     const item=old?await call({action:'protocol10',rev:old,account:source.account}):{lock:locked||snapshot(),plan:p}
     await export10d({node,bar:actions,active,...item,code:old?'ARCHIV-2027-'+old:locked?code:demo?'MODEL-NAHLED':'NAVRH-'+rev,modes,clock,archive:!!old})
     if(guide&&locked&&active()){guide.exports.add('protocol');progress();toGuide()}
     feedback.textContent='Protokol připraven.'
    }catch{feedback.textContent='Protokol nelze načíst. Obnov přehled a zkus to znovu.'}
    finally{if(valid()&&gen===generation)btn.disabled=false}
   }
   const protocolPdf=button(actions,'Protokol do PDF',e=>download(e))
   const edits=()=>!demo&&(!compatible||draft.dirty)
   const log=demo?draft.events:saved?.events
   if(log?.length){
    const details=node(protocol,'details')
    node(details,'summary','Historie potvrzení a oprav · posledních '+log.length)
    for(const entry of log){
     const line=node(details,'div');line.className='tools10'
     node(line,'span','V'+entry.rev+' · '+stamp10d(entry.stamp)+' · '+entry.actor+' · '+(entry.operation==='lockSchedule'?'Potvrzeno':'Odemčeno · '+entry.reason))
     if(!demo&&entry.operation==='lockSchedule'&&entry.rev!==rev)button(line,'PDF verze '+entry.rev,e=>download(e,entry.rev))
    }
   }
   let why=null
   if(locked&&!demo&&Object.keys(source.desk11?.records||{}).length)node(protocol,'p','Zápis utkání už začal. Rozpis zůstává uzamčený.')
   else if(locked&&(demo||admin&&writable)){
    const details=node(protocol,'details');details.className='unlock11';node(details,'summary','Odemknout pro opravu')
    why=node(node(details,'label','Důvod opravy · 5 až 240 znaků'),'input')
    why.maxLength=240;why.autocomplete='off'
    button(details,'Odemknout los',()=>transition(false))
   }
   const confirmDraw=!locked&&(demo||admin&&writable)?button(actions,'Zkontrolovat a potvrdit',()=>transition(true)):null
   async function transition(locking){
    const gen=generation
    const reason=why?.value.trim()||''
    if(!locking&&reason.length<5){feedback.textContent='Doplň důvod opravy alespoň pěti znaky.';why.focus();return}
    if(locking&&guide&&!guide.checked)return
    if(locking&&(!schedule||!p.draw||edits()||state.stage))return
    const rows=[['Pravidla',summary12(p.rules)],['Metoda',title],...schedule.groups.map((ids,i)=>['Skupina '+'ABC'[i],ids.map(label).join(' · ')]),
     ...p.days.map((d,i)=>[date(i),d.count+' utkání · '+clock(schedule.games.find(m=>m.day===i).start)+' až '+clock(schedule.games.filter(m=>m.day===i).at(-1).end+p.ice)+' včetně rolby'])]
    if(extra.length)rows.push(['Doplňkové týmy',extra.map(t=>t.label).join(', ')+' · ověř postup'])
    const ok=await HokejDialog.ask({article:true,scope:demo?'GENERÁLKA · BEZ ULOŽENÍ':'VELÍN · TEST · '+code,
     title:locking?'Potvrdit a uzamknout los?':'Odemknout pro opravu?',
     text:locking?'Zkontroluj skupiny a časy. Uzamkne se rozdělení i harmonogram. Nic se nezveřejní ani neodešle.':'Původní potvrzení zůstane v historii. Po opravě bude nutné los znovu potvrdit.',
     rows:locking?rows:[['Důvod',reason]],ok:locking?'Potvrdit a uzamknout':'Potvrdit odemčení',cancel:'Zrušit'})
    if(!ok||!valid()||gen!==generation)return
    if(demo){
     const at=Math.floor(Date.now()/1000)
     if(guide){guide.exports.clear();if(!locking)guide.checked=false}
     draft.simRev=version+1
     draft.simLock=locking?{...snapshot(),by:'Modelový pořadatel',at}:null
     draft.events=[{actor:'Generálka',rev:version+1,stamp:at,operation:locking?'lockSchedule':'unlockSchedule',reason},...(log||[])].slice(0,20)
     render();if(guide)toGuide();else host.querySelector('.protocolD')?.scrollIntoView({block:'center'});return
    }
    const enabled=[...host.querySelectorAll('button:enabled,input:enabled,select:enabled')]
    enabled.forEach(el=>el.disabled=true)
    feedback.textContent='Ověřuji verzi…'
    try{
     await call({account:source.account,rev,...(locking?{action:'lockSchedule',teams:ordered,starts:source.tournament.starts}:{action:'unlockSchedule',reason})})
     feedback.textContent='Změna potvrzena. Obnov přehled pro načtení verze.'
     await refresh()
     document.querySelector('.matches10 .protocolD')?.scrollIntoView({block:'center'})
    }catch(e){
     feedback.textContent=e===409?'Návrh nebo přihlášky se změnily. Obnov přehled.':'Změnu se nepodařilo ověřit. Obnov přehled.'
     enabled.forEach(el=>el.disabled=false)
    }
   }
   const review=guide?section():null
   if(guide)host.insertBefore(review,protocol)
   function reviewSchedule(){
    if(!guide)return
    review.replaceChildren()
    review.className='panel07 reviewE'
    node(review,'h3','Kontrola rozpisu')
    if(!schedule){
     node(review,'p',info.textContent).className='warn10'
     return
    }
    if(!guide.checked){
     node(review,'p','12 týmů × 4 možná umístění. Prověříme soupeře, kolize na ledě a odpočinek v každé variantě.')
     button(review,'Prověřit 48 možností',()=>{
      guide.checked=true;reviewSchedule();refreshProtocol();progress()
      review.scrollIntoView({block:'start'})
     })
     return
    }
    let report
    try{report=inspect10e(p,schedule)}catch(e){
     guide.checked=false;node(review,'p',e.message).className='warn10';return
    }
    node(review,'p','✓ 48 možností · 5 utkání na tým · bez kolizí · nejkratší odpočinek '+report.min+' min').className='ok10'
    if(report.night<600)node(review,'p','Mezi koncem a začátkem hracích dnů zbývá méně než 10 hodin. Prověř večerní a ranní časy.').className='warn10'
    node(review,'small','Vyber tým a jeho hypotetické umístění. Výsledky zápasů se tím nemění.')
    const filters=node(review,'div');filters.className='filtersE'
    const team=node(node(filters,'label','Modelový tým'),'select')
    teams.forEach(t=>team.add(new Option(t.label,t.id)))
    team.value=guide.team||teams[0].id
    const rank=node(node(filters,'label','Umístění ve skupině'),'select')
    for(let i=1;i<=4;i++)rank.add(new Option(i+'. místo',i))
    rank.value=guide.rank||1
    const rows=node(review,'div');rows.className='routeE'
    function route(){
     guide.team=team.value;guide.rank=Number(rank.value)
     rows.replaceChildren()
     const path=report.paths.find(r=>r.id===guide.team&&r.rank===guide.rank)
     for(const {m,gap,rival} of path.list){
      const row=node(rows,'div');row.className='game10'
      node(row,'small','#'+m.no+' · '+date(m.day))
      node(row,'b',clock(m.start)+'–'+clock(m.end))
      node(row,'span',m.rank?rival:label(rival))
      node(row,'small',gap===null?'První zápas':'Pauza '+Math.floor(gap/60)+' h '+gap%60+' min')
     }
    }
    team.onchange=rank.onchange=route;route()
   }
   function refreshProtocol(){
    const validDraw=!!schedule&&!!p.draw&&!state.stage&&(!guide||guide.checked)
    protocolPdf.disabled=!validDraw
    if(confirmDraw)confirmDraw.disabled=!validDraw||edits()
    caption.textContent=locked?'Uzamčeno · '+code:'Protokol losování'
    status.textContent=locked?'Potvrzeno · '+stamp10d(locked.at)+' · '+locked.by+' · '+title:
     guide&&!guide.checked?'Nejdřív prověř možnosti postupu.':state.stage?'Dokonči nebo zahoď slavnostní los.':!p.draw?'Nejdřív proveď losování nebo zvol vlastní sestavení.':!schedule?'Oprav časy rozpisu.':
     demo?'Generálka · potvrzení platí jen v modelu.':edits()?'Před potvrzením ulož návrh pod rozpisem.':!admin?'Potvrdit a odemknout může správce.':!writable?'Ročník je uzavřen.':'Připraveno ke kontrole · návrh verze '+rev
    status.className=locked?'ok10':'warn10'
   }
   const phase=m=>m.rank?m.phase:'Skupina '+m.phase
   const pair=m=>m.rank?m.pair:m.pair.map(label)
   function update(){
    generation++;result.replaceChildren();note.textContent='';info.className='warn10';pdf.disabled=true
    if(save)save.disabled=true
    refresh12()
    try{check12(p.rules,p.game);schedule=locked?.schedule||plan10(p)}catch(e){schedule=null;info.textContent=e.message}
    reviewSchedule();refreshProtocol();progress()
    if(!schedule)return
    const {games,preliminary}=schedule
    info.className='ok10'
    info.textContent=games.length+' utkání · '+preliminary+' ve skupinách + '+(games.length-preliminary)+' o umístění · '+(p.seeds.length/p.groups+p.groups-2)+' na tým'
    node(result,'p',title+' · tým na stejném místě v každé skupině hraje o stejné pásmo umístění. Čas konce bloku nezahrnuje rolbu.')
    for(let i=1;i<=2;i++){
     const prior=games.filter(m=>m.day===i-1).at(-1),first=games.find(m=>m.day===i)
     const gap=1440+first.start-prior.end
     if(gap<600)node(result,'p',date(i)+' · mezi posledním a prvním utkáním je méně než 10 hodin. Prověř odpočinek týmů.').className='warn10'
    }
    if(!demo&&!locked)node(result,'small',compatible?'Uložená verze '+rev+(draft.dirty?' · neuložené úpravy':''):'Neuložený návrh')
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
 return {show,reset,stop23:(data,b)=>stop233(data,b,call,node),desk:(box,data,invalidate)=>desk11({box,data,invalidate,node,button,call,model:()=>draft?.demo?draft.simLock:null})}
}
