function chronicle06({parent,node,button,admin,send,stamp,decision,openThread}){
 const root=node(parent,'div');root.className='bookH'
 let filters={}
 let data,mode='Kronika',year=2028,busy=false
 const areas=['Organizace','Ubytování','Stravování','Sport','Led a stadion','Finance','Doprava','Zdravotní zajištění','Komunikace','Ostatní']
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const info=node(root,'p','Načítám kroniku…');info.setAttribute('aria-live','polite')
 const page=node(root,'div')
 function field(container,label,name,value='',limit=100,kind='text'){
  const wrap=node(container,'label',label)
  const el=node(wrap,kind==='long'?'textarea':Array.isArray(kind)?'select':'input')
  if(Array.isArray(kind))for(const item of kind)el.add(new Option(item,item))
  else if(kind==='long'){el.rows=3;wrap.className='wideH'}
  else el.type=kind
  el.name=name;el.maxLength=limit;el.value=value
  if(kind==='number'){el.min=2000;el.max=2100;el.required=true}
  return el
 }
 async function load(change){
  if(busy||!root.isConnected)return
  busy=true;info.textContent=change?'Ukládám…':'Načítám…'
  const controls=[...page.querySelectorAll('input,textarea,button,select')].filter(e=>!e.disabled)
  controls.forEach(e=>e.disabled=true)
  let written=false
  try{
   if(change){await send(change);written=true;if(change.action==='lesson')delete filters.Kronika}
   if(!root.isConnected)return
   data=await send({action:'book'})
   if(!root.isConnected)return
   info.textContent=change?'Uloženo.':''
   if(decision){
    const d=decision;decision=null
    const exists=data.lessons.find(l=>l.author===data.account&&l.thread===d.thread&&l.event===d.event)
    if(exists)info.textContent='Toto rozhodnutí už máš v kronice.'
    edit(exists||d)
   }else view()
  }catch(e){
   if(!root.isConnected)return
   info.textContent=written?'Uloženo. Načtení se nezdařilo, obnov přehled.':e===409?'Položka už byla převzata nebo se změnila. Obnov přehled.':e===400?'Zkontroluj ročník a vyplnění polí.':'Kroniku se nepodařilo načíst nebo uložit. Zkontroluj připojení.'
   if(written)page.replaceChildren()
  }finally{busy=false;controls.forEach(e=>e.disabled=false)}
 }
 function form(title,save){
  page.replaceChildren()
  const f=node(page,'form')
  node(f,'h3',title)
  const grid=node(f,'div');grid.className='gridH'
  const ops=node(f,'div');ops.className='toolsG'
  const submit=node(ops,'button','Uložit');submit.type='submit';submit.className='red'
  button(ops,'Zrušit',()=>{info.textContent='';view()})
  f.onsubmit=e=>{
   e.preventDefault()
   if(!busy&&f.reportValidity())save(Object.fromEntries(new FormData(f)))
  }
  return grid
 }
 function edit(l={}){
  const request=crypto.randomUUID()
  const g=form(l.id?'Upravit zkušenost':'Nová zkušenost',v=>{
   mode='Kronika'
   load({...v,action:'lesson',year:Number(v.year),request,id:l.id,version:l.version,thread:l.thread,event:l.event})
  })
  field(g,'Ročník','year',l.year||2027,4,'number')
  field(g,'Místo konání','venue',l.venue)
  field(g,'Oblast','area',l.area||areas[0],80,areas)
  field(g,'Název zkušenosti *','title',l.title,240).required=true
  field(g,'Co se osvědčilo','success',l.success,900,'long')
  field(g,'Problém','problem',l.problem,900,'long')
  field(g,'Jak jsme ho vyřešili','solution',l.solution,900,'long')
  field(g,'Doporučení pro příště *','tip',l.tip,1200,'long').required=true
  node(g,'p','Zápis uvidíš ty a správce. Vynech osobní a kontaktní údaje.').className='wideH'
  g.querySelector('[name=title]').focus()
 }
 function transfer(item,type){
  const task=type==='task',origin=task?2027:item.year
  const g=form('Převzít do přípravy',v=>{
   mode='Příprava';year=Number(v.year)
   load({...v,action:'handover',year,type,source:task?String(item.id):item.id,version:item.version})
  })
  field(g,'Cílový ročník','year',Math.max(year,origin+1),4,'number').min=Math.max(2027,origin+1)
  field(g,'Název úkolu *','title',task?item.label:item.title,240).required=true
  field(g,'Postup pro nový ročník *','instructions',task?item.instructions||item.label:item.tip,5000,'long').required=true
  node(g,'p','Vznikne samostatná pracovní kopie bez termínu a přiřazení. Původní záznam zůstane beze změny.').className='wideH'
  g.querySelector('[name=year]').focus()
 }
 function view(){
  page.replaceChildren()
  const nav=node(page,'div');nav.className='toolsG'
  for(const name of admin?['Kronika','Převzít úkol','Příprava']:['Kronika']){
   button(nav,name,()=>{mode=name;info.textContent='';view()}).setAttribute('aria-pressed',String(mode===name))
  }
  if(mode==='Příprava'){
   node(page,'p','Soukromý seznam správce. Zaškrtnutí značí dokončenou přípravu. Živý harmonogram se nemění.')
   const years=[...new Set([year,2027,2028,...data.drafts.map(d=>d.year)])].sort()
   const pick=field(page,'Ročník přípravy','targetYear',year,4,years)
   pick.onchange=()=>{year=Number(pick.value);view()}
   const list=data.drafts.filter(d=>d.year===year)
   node(page,'h3','Připraveno '+list.filter(d=>d.done).length+' z '+list.length)
   if(!list.length)node(page,'p','Vyber zkušenost v kronice nebo použij Převzít úkol.')
   for(const d of list){
    const row=node(page,'article')
    node(row,'small',d.area+' · '+(d.source.startsWith('lesson:')?'Zkušenost':'Úkol')+' z roku '+d.origin)
    node(row,'h4',(d.done?'✓ ':'')+d.title);node(row,'p',d.instructions)
    const ref={id:d.id,version:d.version}
    button(row,d.done?'Vrátit k přípravě':'Označit jako připravené',()=>load({...ref,action:'checkDraft'}))
    button(row,'Odebrat z přípravy',async()=>{
     if(await HokejDialog.ask({scope:'Velín · TEST',title:'Odebrat pracovní kopii?',text:d.title+' · '+d.year+'. Zdroj zůstane v evidenci.',ok:'Odebrat'}))await load({...ref,action:'removeDraft'})
    })
   }
   return
  }
  const task=mode==='Převzít úkol',items=task?data.duties:data.lessons
  node(page,'p',task?'Vyber úkol z harmonogramu 2027. Do přípravy se přenese název a návod.':admin?'Vidíš své zápisy i návrhy konzultantů. Z rozhodnutí můžeš vytvořit zkušenost na kartě Rozhodnutí.':'Tvé zkušenosti uvidíš ty a správce.')
  if(!task){
   const stats=node(page,'div');stats.className='counts07'
   for(const text of ['Zkušenosti · '+items.length,'Ročníky · '+new Set(items.map(l=>l.year)).size,'Z rozhodnutí · '+items.filter(l=>l.thread).length])node(stats,'span',text)
  }
  if(!task)button(page,'＋ Přidat zkušenost',()=>edit()).className='red'
  const g=node(page,'div');g.className='gridH'
  const q=field(g,'Hledat','search','',160,'search')
  const category=field(g,'Oblast','category','Všechny',80,['Všechny',...new Set(items.map(l=>l.area).filter(Boolean))])
  const yr=task?null:field(g,'Ročník','filterYear','Všechny',10,['Všechny',...new Set(items.map(l=>l.year))])
  const who=!task&&admin?field(g,'Autor','authorFilter','Všichni',100,['Všichni',...new Set(items.map(l=>l.author))]):null
  const source=!task?field(g,'Zdroj','sourceFilter','Vše',50,['Vše','Z rozhodnutí','Samostatný zápis']):null
  const picks=[q,category,yr,who,source].filter(Boolean)
  const last=filters[mode]||{}
  for(const i of picks)if(last[i.name]!==undefined){
   const initial=i.value;i.value=last[i.name];if(i.selectedIndex===-1)i.value=initial
  }
  const total=node(page,'small');total.setAttribute('aria-live','polite')
  const box=node(page,'div')
  function list(){
   filters[mode]=Object.fromEntries(picks.map(i=>[i.name,i.value]))
   box.replaceChildren()
   for(const l of items){
    if(who&&who.value!=='Všichni'&&who.value!==l.author)continue
    if(source&&source.value!=='Vše'&&!!l.thread!==(source.value==='Z rozhodnutí'))continue
    if(category.value!=='Všechny'&&l.area!==category.value||yr&&yr.value!=='Všechny'&&String(l.year)!==yr.value)continue
    if(!norm([l.label,l.club,l.author,l.title,l.venue,l.area,l.problem,l.success,l.solution,l.tip,l.instructions].join(' ')).includes(norm(q.value.trim())))continue
    const row=node(box,'article')
    if(task){
     node(row,'small',[l.area,l.club].filter(Boolean).join(' · '));node(row,'h4',l.label)
    }else{
     node(row,'small',[l.year,l.venue,l.area,l.author,stamp(l.stamp)].filter(Boolean).join(' · '))
     node(row,'h4',l.title)
     for(const [k,label] of Object.entries({success:'Osvědčilo se',problem:'Problém',solution:'Řešení',tip:'Doporučení pro příště'})){
      if(l[k]){
       const block=node(row,'div')
       if(k==='tip')block.className='tip07'
       node(block,'strong',label);node(block,'p',l[k])
      }
     }
     if(l.thread)button(row,'Zdrojová diskuse',()=>openThread(l.thread))
     if(l.author===data.account)button(row,'Upravit',()=>edit(l))
    }
    if(admin&&(task||l.year<2100))button(row,'Převzít do přípravy',()=>transfer(l,task?'task':'lesson'))
   }
   total.textContent='Zobrazeno '+box.childElementCount+' z '+items.length
   if(!box.childElementCount)node(box,'p',items.length?'Žádná shoda.':task?'Zatím bez úkolů.':'Kronika čeká na první zkušenost.')
  }
  q.oninput=list
  for(const i of picks.slice(1))i.onchange=list
  button(g,'Zrušit filtry',()=>{delete filters[mode];view()})
  list()
 }
 load()
}
