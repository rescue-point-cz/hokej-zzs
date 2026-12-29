function teams06({el,call,node,button,end06,sync}){
 const host=el('teams06'),money=n=>n.toLocaleString('cs-CZ')+' Kč'
 let current,editing=false,query='',filter='',epoch=0
 function reset(){
  epoch++;current=null;editing=false;query=filter=''
  host.replaceChildren();host.hidden=true;host.open=false
 }
 function show(data){
  if(!data.manager||!data.teamPlan){reset();return}
  current=data
  if(!editing)draw()
 }
 function draw(msg=''){
  editing=false
  const p=current.teamPlan,write=['open','draft'].includes(current.tournament.phase)
  host.hidden=false;host.replaceChildren()
  const confirmed=p.rows.filter(t=>t.status==='confirmed')
  node(host,'summary','Evidence týmů · 2027 · potvrzeno '+confirmed.length+' z '+p.rows.length)
  const status=node(host,'p',msg);status.setAttribute('role','status')
  const box=node(host,'div'),list=node(box,'div');list.className='stats06'
  for(const [name,n] of [['Potvrzeno',confirmed.length],['Čeká na soupisku',confirmed.filter(x=>x.roster==='waiting').length],['Doplňkové v plánu',p.rows.filter(x=>x.kind==='extra'&&!['no','out'].includes(x.status)).length],['Plán startovného',p.finance[0][0].split(' · ')[1]]]){
   const card=node(list,'div');node(card,'small',name);node(card,'strong',n)
  }
  node(box,'small',p.finance[0][1]+' Započítávají se pouze známé sazby potvrzených týmů.')
  const bar=node(box,'div');bar.className='ops'
  if(write){
   button(bar,'+ Přidat tým',()=>edit({...p.blank,id:'',label:''})).className='red'
   button(bar,'Sazba za tým · '+money(p.rate),()=>edit(null))
  }else node(bar,'strong','Pouze ke čtení')
  const tools=node(box,'div');tools.className='ops'
  const search=node(tools,'input');search.type='search';search.placeholder='Hledat tým nebo ZZS';search.setAttribute('aria-label',search.placeholder);search.value=query
  const select=node(tools,'select');select.setAttribute('aria-label','Filtr účasti')
  for(const [key,value] of Object.entries({'':'Všechny týmy',...p.states,missing:'Chybí soupiska',extra:'Doplňkové'}))select.add(new Option(value,key))
  select.value=filter
  const cards=node(box,'div');cards.className='cards06'
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  function refresh(){
   query=search.value;filter=select.value;cards.replaceChildren()
   for(const t of [...p.rows].sort((a,b)=>a.label.localeCompare(b.label,'cs'))){
    if(!fold(t.label+' '+t.club).includes(fold(query.trim())))continue
    if(filter&&!(filter==='missing'?t.status==='confirmed'&&t.roster==='waiting':filter==='extra'?t.kind==='extra':filter===t.status))continue
    const row=node(cards,'article');row.dataset.state=t.status
    node(row,'small',p.states[t.status]+' · '+(t.id.startsWith('reg:')?'Přihláška':'Plán'))
    node(row,'h3',t.label)
    if(t.club)node(row,'small',t.club)
    node(row,'p','Soupiska · '+p.rosters[t.roster]+' · hráči '+(t.players??'—'))
    const fee={standard:money(p.rate),waived:'Osvobozeno',unknown:'K dohodě',custom:money(t.fee??0)}
    node(row,'small','Startovné · '+fee[t.feeMode])
    if(t.kind==='extra')node(row,'small','Doplňkový · '+p.rules[t.rule]).className='extra06'
    if(write)button(row,'Upravit',()=>edit(t)).setAttribute('aria-label','Upravit '+t.label)
   }
   if(!cards.children.length)node(cards,'p',p.rows.length?'Tomuto filtru neodpovídá žádný tým.':'Vyber tým z historie níže nebo přidej nový.')
  }
  search.oninput=select.onchange=refresh;refresh()
  const archive=node(box,'details')
  node(archive,'summary','Historické týmy · 2023–2026 ('+p.history.length+')')
  node(archive,'small','Účast podle dochovaných soupisek. Zařazení do plánu nepotvrzuje účast ani neposílá pozvánku.')
  for(const h of p.history){
   const item=node(archive,'div');item.className='syncItem'
   const name=node(item,'div',h.label);node(name,'small',h.years.join(' · '))
   const t=p.rows.find(x=>x.history===h.key)
   if(t)node(item,'small','V evidenci · '+t.label)
   else if(write)button(item,'Zařadit do plánu',()=>edit({...p.blank,id:'',label:h.label,history:h.key}))
  }
  function edit(t){
   editing=true;box.hidden=true;status.textContent=''
   const token=epoch,account=current.account
   const form=node(host,'form')
   node(form,'h3',t?t.label||'Nový tým':'Výchozí startovné')
   const grid=node(form,'div');grid.className='fields06'
   function field(k,name,opt,max){
    const l=node(grid,'label',name),i=node(l,opt?'select':'input');i.name=k
    if(opt)for(const [v,s] of Object.entries(opt))i.add(new Option(s,v))
    else if(max){i.type='number';i.min=0;i.max=max;i.step=1}
    else i.maxLength=({contact:120,billing:180})[k]||80
    i.value=t?t[k]??'':p.rate
    return i
   }
   let rule,kind,mode,fee,link
   if(!t){
    const rate=field('rate','Kč za celý tým',null,1000000);rate.min=1;rate.required=true
    node(form,'small','Změna se týká jen týmů s výchozí sazbou.')
   }else{
    const linked=t.id.startsWith('reg:')
    const name=field('label','Název týmu');name.required=true;name.readOnly=linked
    field('club','Záchranka / organizace')
    field('history','Historický tým',{'':'Bez propojení',...Object.fromEntries(p.history.filter(h=>!p.rows.some(x=>x.id!==t.id&&x.history===h.key)).map(h=>[h.key,h.label]))})
    field('status','Účast',p.states).disabled=linked
    if(t.id&&!linked){
     const available=p.rows.filter(r=>r.id.startsWith('reg:')&&!r.history&&Object.keys(p.blank).every(k=>k==='status'||r[k]===p.blank[k]))
     if(available.length)link=field('link','Sloučit s dosud nedoplněnou přihláškou · převezme její název a účast',{'':'Neslučovat',...Object.fromEntries(available.map(r=>[r.id,r.label]))})
    }
    field('roster','Soupiska',p.rosters)
    field('players','Hráči',null,999);field('beds','Lůžka',null,999);field('meals','Jídla',null,999)
    kind=field('kind','Typ pro rok 2027',{regular:'Řádný',extra:'Doplňkový'})
    rule=field('rule','Zápasy pro postup',p.rules)
    mode=field('feeMode','Startovné',{standard:'Výchozí · '+money(p.rate),custom:'Vlastní sazba',waived:'Osvobozeno · 0 Kč',unknown:'K dohodě'})
    fee=field('fee','Částka za tým (Kč)',null,1000000);fee.min=1
    field('lead','Vedoucí · interní');field('contact','Kontakt · interní');field('billing','Fakturační poznámka · interní')
    const hint=node(form,'small','Výsledky zapisujeme. Doplňkový tým nepostupuje, nezíská titul ani individuální ceny. Volba je podkladem pro pravidla ročníku.')
    mode.onchange=kind.onchange=()=>{
     rule.parentElement.hidden=hint.hidden=kind.value!=='extra'
     fee.parentElement.hidden=fee.disabled=mode.value!=='custom';fee.required=!fee.disabled
    };mode.onchange()
    kind.onchange=()=>{
     if(!t.id&&kind.value==='extra'&&mode.value==='standard')mode.value='unknown'
     mode.onchange()
    }
    node(form,'small',linked?'Název a účast určuje přihláška.':'Plán nezakládá přihlášku ani přístup. Pro týmy stejné ZZS rozliš název, například Zlín A a Zlín B.')
   }
   const error=node(form,'p');error.setAttribute('role','alert')
   const actions=node(form,'div');actions.className='ops'
   const save=node(actions,'button','Uložit');save.className='red';save.type='submit'
   const cancel=button(actions,'Zrušit',()=>draw())
   form.scrollIntoView({block:'nearest'})
   form.onsubmit=async e=>{
    e.preventDefault()
    if(save.disabled)return
    const body={action:'saveTeam',account,rev:p.rev}
    if(!t)body.rate=Number(form.elements.rate.value)
    else{
     const row={...t}
     for(const i of grid.querySelectorAll('input,select'))row[i.name]=i.type==='number'?(i.value===''?null:Number(i.value)):i.value.trim()
     if(kind.value==='regular')row.rule='pending'
     if(mode.value!=='custom')row.fee=null
     if(link?.value)body.link=link.value
     delete row.link
     body.row=row
    }
    save.disabled=cancel.disabled=true;error.textContent='Ukládám…'
    try{
     await call(body)
     if(epoch!==token)return
     await sync()
     if(epoch!==token)return
     query=filter=''
     draw(current.teamPlan.rev>p.rev?'Uloženo · evidence obnovena.':'Uloženo. Obnov přehled pro načtení změny.')
     host.scrollIntoView({block:'start'})
    }catch(code){
     if(epoch!==token)return
     if([401,403].includes(code)){end06();return}
     cancel.disabled=false;save.disabled=code===409
     error.textContent=({409:'Evidence se změnila. Zruš úpravu a obnov přehled.',422:'Název nebo historický tým už je v evidenci.',400:'Zkontroluj název, částky a počty.'})[code]||'Uložení se nepodařilo ověřit. Obnov přehled.'
    }
   }
  }
 }
 return {show,reset}
}
