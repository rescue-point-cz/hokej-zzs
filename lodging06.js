// Whole teams only. Maximize beds filled, then team count.
// Best-fit first, then bounded search with equivalent rooms collapsed.
function pack06(capacities,requests,limit=80000){
 const free=capacities.slice(),at=requests.map(()=>-1),todo=[]
 requests.forEach(({beds,locked,index},i)=>{
  if(locked){free[index]-=beds;at[i]=index}
  else if(beds)todo.push(i)
 })
 if(free.some(n=>n<0))return null
 todo.sort((a,b)=>requests[b].beds-requests[a].beds)
 const suffix=Array(todo.length+1).fill(0)
 for(let k=todo.length-1;k>=0;k--)suffix[k]=suffix[k+1]+requests[todo[k]].beds
 let best=at.slice(),score=0,count=0,steps=0,limited=false
 const seen=new Set()
 function visit(k,n,c,space){
  if(++steps>limit){limited=true;return}
  if(n>score||n===score&&c>count){best=at.slice();score=n;count=c}
  const possible=n+Math.min(space,suffix[k])
  if(k===todo.length||possible<score||possible===score&&c+todo.length-k<=count)return
  const bins=free.map((_,j)=>j).sort((a,b)=>free[a]-free[b])
  const key=k+'|'+c+'|'+bins.map(j=>free[j]).join(',')
  if(seen.has(key))return
  seen.add(key)
  const i=todo[k],size=requests[i].beds
  let last=-1
  for(const j of bins){
   if(free[j]<size||last===free[j])continue
   last=free[j];at[i]=j;free[j]-=size
   visit(k+1,n+size,c+1,space-size)
   free[j]+=size;at[i]=-1
   if(limited||score===suffix[0])return
  }
  visit(k+1,n,c,space)
 }
 visit(0,0,0,free.reduce((a,b)=>a+b,0))
 return {best,limited}
}
function lodging06({host,p,account,node,button,call,sync,end06,active,done}){
 const wrap=node(host,'div');wrap.id='lodging06'
 const hotels=p.providers.map(([name,capacity])=>({name,capacity}))
 const teams=p.rows.filter(t=>t.status==='confirmed'&&['assigned','resort'].includes(t.lodging)&&t.beds!==0).map(t=>{
  let index=hotels.findIndex(h=>h.name===t.hotel)
  if(t.hotel&&index<0){index=hotels.length;hotels.push({name:t.hotel,capacity:0})}
  return {...t,index,originalLock:t.locked,unlock:false}
 })
 let dirty=false,saving=false,limited=false
 const fields=node(wrap,'fieldset')
 const ops=parent=>{const b=node(parent,'div');b.className='ops';return b}
 const sum=arr=>arr.reduce((a,b)=>a+b,0)
 const accounting=()=>hotels.map((h,j)=>sum(teams.filter(t=>t.index===j).map(t=>t.beds||0)))
 function draw(message=''){
  fields.replaceChildren()
  node(fields,'legend','Ubytování a kapacity · 2027')
  node(fields,'small','Jen potvrzené týmy s volbou „Rozděluje pořadatel“ nebo „Společný hotel / resort“. Počet lůžek zahrnuje i doprovod. Nula znamená bez ubytování. Týmy platí samy.')
  const used=accounting(),capacity=sum(hotels.map(h=>h.capacity)),total=sum(teams.map(t=>t.beds||0))
  const missing=teams.filter(t=>!t.beds),waiting=teams.filter(t=>t.beds&&t.index<0)
  const stats=node(fields,'div');stats.className='stats06'
  for(const [label,n] of [['Kapacita',capacity],['Požadováno',total+(missing.length?' + ?':'')],['Obsazeno',sum(used)],['Volno',capacity-sum(used)]]){
   const b=node(stats,'div');node(b,'small',label);node(b,'strong',n)
  }
  const alert=text=>{node(fields,'p',text).className='extra06'}
  if(missing.length)alert('Doplň počet lůžek v evidenci týmů · '+missing.map(t=>t.label).join(', '))
  if(total>capacity)alert('Chybí nejméně '+(total-capacity)+' lůžek.')
  if(waiting.length)alert('Bez umístění · '+waiting.map(t=>t.label+' ('+t.beds+')').join(', '))
  if(limited)alert('Dosažen limit výpočtu. Zobrazen je nejlepší nalezený návrh.')
  const feedback=node(fields,'p',message);feedback.setAttribute('role','status')
  node(fields,'h3','Ubytovatelé')
  const invalid=hotels.some(h=>!h.capacity)
  const over=hotels.some((h,i)=>used[i]>h.capacity)
  if(invalid)alert('U převzatých ubytovatelů doplň kapacitu.')
  if(over)alert('Překročená kapacita. Přesuň tým, uprav kapacitu nebo přepočítej návrh.')
  const rows=node(fields,'div');rows.className='cards06'
  hotels.forEach((h,j)=>{
   const card=node(rows,'article')
   node(card,'h3',h.name)
   node(card,'strong',used[j]+' / '+(h.capacity||'—')+' · volno '+(h.capacity-used[j]))
   const meter=node(card,'progress');meter.max=h.capacity||1;meter.value=used[j];meter.setAttribute('aria-label','Obsazenost '+h.name)
   node(card,'small',teams.filter(t=>t.index===j).map(t=>t.label+' ('+(t.beds??'?')+')').join(' · ')||'Bez týmů')
   button(card,'Upravit',()=>editor(j))
   button(card,'Odebrat',()=>{
    hotels.splice(j,1);for(const t of teams)if(t.index>j)t.index--
    change()
   }).disabled=teams.some(t=>t.index===j)
  })
  const add=button(fields,'+ Přidat ubytovatele',()=>editor(-1));add.disabled=hotels.length>=60
  const editBox=node(fields,'div')
  function editor(j){
   for(const control of fields.querySelectorAll('button,select'))control.disabled=true
   editBox.replaceChildren()
   const form=node(editBox,'form');form.className='ops'
   const name=node(node(form,'label','Název ubytovatele'),'input')
   name.name='hotelName';name.maxLength=100;name.required=true;name.value=hotels[j]?.name||''
   name.readOnly=teams.some(t=>t.index===j&&t.locked)
   const capacity=node(node(form,'label','Dostupná lůžka'),'input')
   capacity.type='number';capacity.min=1;capacity.max=9999;capacity.required=true;capacity.name='capacity';capacity.value=hotels[j]?.capacity||''
   node(form,'button','Použít').type='submit'
   button(form,'Storno',()=>draw())
   const err=node(editBox,'small');err.setAttribute('role','alert')
   form.onsubmit=e=>{
    e.preventDefault()
    const label=name.value.trim(),key=s=>s.toLowerCase().normalize('NFC').replace(/\s+/g,' ')
    if(!label||hotels.some((h,i)=>i!==j&&key(h.name)===key(label))){err.textContent='Zadej jedinečný název.';return}
    hotels[j<0?hotels.length:j]={name:label,capacity:Number(capacity.value)}
    change()
   }
   editBox.scrollIntoView({block:'nearest'});name.focus()
  }
  node(fields,'h3','Rozdělení týmů')
  node(fields,'small','Přepočet přesune pouze nezamčené týmy. Ruční umístění před dalším výpočtem zamkni. Změny platí až po potvrzení.')
  if(!teams.length)node(fields,'p','Zatím žádný tým k rozdělení. Ubytovatele můžeš uložit předem.')
  const propose=button(fields,'Navrhnout rozdělení',()=>{
   const result=pack06(hotels.map(h=>h.capacity),teams)
   if(!result){feedback.textContent='Zamčené týmy překračují kapacitu. Uprav kapacitu nebo odemkni tým.';return}
   teams.forEach((t,i)=>{t.index=result.best[i]})
   dirty=true;limited=result.limited
   draw('Návrh je připravený. Zkontroluj rozdělení před uložením.')
  })
  propose.disabled=invalid||!hotels.length||!teams.some(t=>t.beds)
  for(const t of teams){
   const row=ops(fields);row.classList.add('room06')
   const label=node(row,'label',t.label+' · lůžka '+(t.beds??'—'))
   const select=node(label,'select');select.add(new Option('Bez umístění',-1))
   hotels.forEach((h,j)=>select.add(new Option(h.name+' · volno '+(h.capacity-used[j]),j)))
   select.value=t.index;select.disabled=t.locked||!t.beds&&t.index===-1
   select.onchange=()=>{t.index=Number(select.value);change()}
   const lock=button(row,t.locked?'🔒 Odemknout':'Zamknout',()=>{
    t.locked=!t.locked;if(!t.locked&&t.originalLock)t.unlock=true
    change()
   })
   lock.disabled=t.index<0||!t.beds&&!t.locked
  }
  node(fields,'small','Před přepnutím na jinou kartu prohlížeče návrh ulož. Při skrytí Velínu se neuložené změny ztratí.')
  node(fields,'strong',dirty?'Návrh · neuloženo':'Aktuální evidence')
  const actions=ops(fields)
  const confirm=button(actions,'Potvrdit a uložit',async()=>{
   if(saving||!active())return
   if(editBox.querySelector('form')){feedback.textContent='Dokonči úpravu ubytovatele.';return}
   const unresolved=waiting.length+missing.length
   if(!await HokejDialog.ask({scope:'Velín · TEST',title:'Uložit rozdělení?',text:'Obsazeno '+sum(used)+' z '+capacity+' lůžek. '+(unresolved?'Bez umístění nebo počtu lůžek · '+unresolved+'. ':'')+'Uloží se také ruční změny a zámky. Nikomu se nic neodesílá.',ok:'Uložit rozdělení'})||!active())return
   saving=true;fields.disabled=true;feedback.textContent='Ukládám…'
   try{
    await call({action:'saveLodging',account,rev:p.rev,providers:hotels.map(h=>[h.name,h.capacity]),allocation:teams.map(t=>[t.id,t.index,t.locked,t.unlock])})
    if(!active())return
    await sync()
    if(active())done('Ubytování uloženo. Pokud se změna nezobrazuje, obnov přehled.')
   }catch(code){
    if(!active())return
    if(code===401||code===403){end06();return}
    saving=false;fields.disabled=false
    const err=node(actions,'p',code===409?'Evidence se změnila. Zavři návrh a obnov přehled.':code===422?'Zkontroluj kapacitu a názvy ubytovatelů.':'Uložení se nepodařilo potvrdit. Obnov přehled.')
    err.setAttribute('role','alert')
   }
  })
  confirm.className='red';confirm.disabled=!dirty||invalid||over||teams.some(t=>!t.beds&&t.index!==-1)
  button(actions,'Zpět do evidence',async()=>{
   if(dirty&&!await HokejDialog.ask({scope:'Velín · TEST',title:'Zahodit návrh?',text:'Neuložené změny se ztratí.',ok:'Zahodit'}))return
   if(active())done('')
  }).dataset.backTeams=''
  const print=ops(fields),pick=node(print,'select');pick.setAttribute('aria-label','Rozsah tisku')
  pick.add(new Option('Přehled pořadatele',-1))
  hotels.forEach((h,j)=>pick.add(new Option(h.name,j)))
  button(print,'Tisk přehledu',()=>{
   const selected=Number(pick.value)
   document.getElementById('roomsPaper06')?.remove()
   document.body.classList.add('printingRooms06')
   const paper=node(document.body,'section');paper.id='roomsPaper06'
   node(paper,'h1','HOKEJ ZZS · Ubytování 2027'+(dirty?' · NÁVRH':''))
   hotels.forEach((h,j)=>{
    if(selected>=0&&selected!==j)return
    const block=node(paper,'article')
    node(block,'h2',h.name+' · '+used[j]+' / '+h.capacity)
    for(const t of teams.filter(t=>t.index===j))node(block,'p',t.label+' · lůžka '+(t.beds??'—'))
   })
   if(selected<0)for(const t of teams.filter(t=>t.index<0))node(paper,'p','Bez umístění · '+t.label+' · lůžka '+(t.beds??'—'))
   window.addEventListener('afterprint',()=>{paper.remove();document.body.classList.remove('printingRooms06')},{once:true})
   window.print()
  })
  function change(){dirty=true;limited=false;draw()}
 }
 draw();host.scrollIntoView({block:'start'})
}
