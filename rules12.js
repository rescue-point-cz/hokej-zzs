function editor12({section,node,button,p,locked,teams,draft,render,update,guide,demo}){
 const wrap=section()
 wrap.classList.add('rules12')
 const box=node(wrap,'details')
 box.open=!!draft.open12
 box.ontoggle=()=>{if(box.isConnected)draft.open12=box.open}
 node(box,'summary','Pravidla turnaje · 2027'+(locked?' · uzamčeno':''))
 const status=node(wrap,'small')
 const system=p.groups+' × '+teams.length/p.groups+' týmů · každý s každým · '+(p.groups===2?'dvojice o umístění':'trojice o umístění')
 node(box,'h3','Herní systém a postup')
 node(box,'p',system+'. Počet vychází z přihlášek a volby skupin v losování. Stejné příčky se potkají v jednom pásmu, body se nepřenášejí.')
 const key=node(box,'div');key.className='route12'
 for(let i=0;i<teams.length/p.groups;i++)node(key,'span',(i+1)+'. ze skupin → '+(i*p.groups+1)+'.–'+(i+1)*p.groups+'. místo')
 const r=p.rules
 function refresh(){
  status.textContent=summary12(r)
  if(!r)return
  try{
   check12(r,p.game)
   const left=p.game-r.periods*r.minutes-(r.periods-1)*r.interval-r.warmup
   status.textContent+=' · rezerva '+left+' min bez rolby'
   status.className='ok10'
  }catch(e){status.textContent=e.message;status.className='warn10'}
 }
 if(!locked){
  node(box,'p','Pracovní návrh pro TEST. Ze Zlína 2026 přebíráme varianty času. Remízy, nájezdy a ocenění musí potvrdit pořadatel.')
  const controls=node(box,'div');controls.className='tools10'
  function change(profile){
   if(r&&!confirm('Nahradit nastavení pravidel? Los a časy na ledě zůstanou stejné.'))return
   if(profile)p.rules=profile
   else delete p.rules
   draft.open12=true;draft.dirty=true
   if(guide){guide.checked=false;guide.exports.clear()}
   render()
  }
  button(controls,'3 × 12 min čistého',()=>change(preset12('clean')))
  button(controls,'2 × 20 min · závěr čistě',()=>change(preset12()))
  if(r)button(controls,'Původní režim',()=>change())
  const storageKey='velin-test-2027-rules-v1'
  const cache=node(box,'div');cache.className='tools10'
  const message=node(box,'small');message.setAttribute('role','status')
  button(cache,'Načíst vlastní vzor',()=>{
   try{
    const saved=localStorage.getItem(storageKey)
    if(!saved){message.textContent='V tomto prohlížeči ještě není uložený vzor.';return}
    const profile=JSON.parse(saved)
    check12(profile,120)
    change(profile)
   }catch{message.textContent='Vzor nelze načíst. Vyber některou variantu výše.'}
  })
  if(r)button(cache,'Uložit vzor v prohlížeči',()=>{
   try{
    check12(r,p.game)
    if(!Number.isInteger(p.game))throw Error('Zkontroluj blok bez rolby.')
   }catch(e){message.textContent=e.message;return}
   try{
    if(localStorage.getItem(storageKey)&&!confirm('Přepsat vlastní vzor pro rok 2027 v tomto prohlížeči?'))return
    localStorage.setItem(storageKey,JSON.stringify(r))
    message.textContent='Vzor je uložený jen v tomto prohlížeči. Týmy, los ani rozpis neobsahuje.'
   }catch{message.textContent='Prohlížeč nepovolil uložení vzoru.'}
  })
  node(box,'small',demo?'Změny jsou jen v modelu. Po uzamčení modelového losu je vyzkoušej v Zápisu utkání.':'Pravidla uložíš spolu s návrhem rozpisu. Potvrzením losu se uzamknou.')
 }
 if(!r){node(box,'p',locked?'Los byl potvrzen v původním režimu.':'Pro vlastní konfiguraci vyber variantu hrací doby.');refresh();return refresh}
 let grid
 function group(label){node(box,'h3',label);grid=node(box,'div');grid.className='fields12'}
 const inputs={}
 function field(k,name,choices,max){
  const l=node(grid,'label',name)
  const numeric=typeof choices==='number'
  const f=inputs[k]=node(l,numeric?'input':'select')
  f.name=k
  if(numeric){f.type='number';f.min=choices;f.max=max;f.step=1}
  else for(const [v,title] of Object.entries(choices))f.add(new Option(title,v))
  f.value=r[k]
  f.oninput=()=>{
   r[k]=numeric?f.valueAsNumber:typeof r[k]==='boolean'?f.value==='true':f.value
   draft.dirty=true
   if(guide){guide.checked=false;guide.exports.clear()}
   sync();update()
  }
 }
 function sync(){
  for(const [k,f] of Object.entries(inputs))f.disabled=!!locked||k==='last'&&r.clock!=='mixed'||['snWin','snLoss'].includes(k)&&r.sn==='none'
 }
 group('Hrací doba · minuty')
 field('periods','Části',1,3);field('minutes','Délka části',1,60);field('interval','Přestávka',0,30)
 field('warmup','Rozbruslení',0,30);field('clock','Čas',{clean:'Čistý',running:'Hrubý',mixed:'Hrubý se závěrem čistě'});field('last','Čistý závěr utkání',1,60)
 group('Bodování a samostatné nájezdy')
 field('win','Výhra',1,10);field('draw','Remíza',1,9);field('loss','Prohra',0,8)
 field('sn','Nájezdy při remíze',{none:'Bez nájezdů',finals:'Pouze o umístění',all:'Ve všech zápasech'})
 field('snWin','Výhra po nájezdech',1,10);field('snLoss','Prohra po nájezdech',0,9)
 node(box,'small','Nájezdy určují vítěze a body. Skóre ze hry a statistiky střelců zůstávají beze změny.')
 group('Při rovnosti bodů')
 field('tie','Pořadí kritérií',{fair:'Vzájemné body → rozdíl → góly → méně TM',mini:'Minitabulka → celkový rozdíl → góly',diff:'Celkový rozdíl → góly → minitabulka'})
 node(box,'small','Při úplné shodě zapíše správce rozhodnutí a důvod, například výsledek losu.')
 group('Individuální ocenění')
 field('shooter','Střelec',{goals:'Góly',points:'Góly, pak body',off:'Neudělovat'})
 field('leader','Produktivita',{goals:'Body, pak góly',points:'Body',off:'Neudělovat'})
 for(const [k,name] of [['keeper','Brankář'],['mvp','MVP']])field(k,name,{true:'Volí pořadatel',false:'Neudělovat'})
 sync();refresh()
 return refresh
}
