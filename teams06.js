function teams06({reviewPanel09,rosterOverview09,sheetButton09,rehearse08,prepareLeader,el,call,node,button,end06,sync}){
 const host=el('teams06'),money=n=>n.toLocaleString('cs-CZ')+' Kč'
 // Short editable planning labels, never billing identities.
 const clubs={
  ustecky:'ZZS Ústeckého kraje',zlinsky:'ZZS Zlínského kraje','zlin-b':'ZZS Zlínského kraje',
  moravskoslezsky:'ZZS Moravskoslezského kraje',jihomoravsky:'ZZS Jihomoravského kraje',
  olomoucky:'ZZS Olomouckého kraje',jihocesky:'ZZS Jihočeského kraje',
  pardubicky:'ZZS Pardubického kraje',vysocina:'ZZS Kraje Vysočina',praha:'ZZS hl. m. Prahy'
 }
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
  const expanded=!!host.querySelector('.review09[open]')
  host.hidden=false;host.replaceChildren()
  const confirmed=p.rows.filter(t=>t.status==='confirmed')
  node(host,'summary','Evidence týmů · 2027 · potvrzeno '+confirmed.length+' z '+p.rows.length)
  const status=node(host,'p',msg);status.setAttribute('role','status')
  const box=node(host,'div'),list=node(box,'div');list.className='stats06'
  for(const [name,n] of [['Potvrzeno',confirmed.length],['Čeká na soupisku',confirmed.filter(x=>x.roster==='waiting').length],['Doplňkové v plánu',p.rows.filter(x=>x.kind==='extra'&&!['no','out'].includes(x.status)).length],['Plán startovného',p.finance[0][0].split(' · ')[1]]]){
   const card=node(list,'div');node(card,'small',name);node(card,'strong',n)
  }
  node(box,'small',p.finance[0][1]+' Započítávají se pouze známé sazby potvrzených týmů.')
  function overview(key,label){
   const known=confirmed.filter(t=>t[key]!=null)
   return label+' '+(known.length?known.reduce((n,t)=>n+t[key],0):'—')+' (zadáno '+known.length+'/'+confirmed.length+')'
  }
  if(confirmed.length)node(box,'small','Potvrzené týmy · '+overview('beds','lůžka')+' · '+overview('meals','jídla')+' · mimo rozpočet')
  const reg=t=>current.teams.find(r=>'reg:'+r.team===t.id)
  const open=t=>!['no','out'].includes(t.status)
  function gaps(t){
   if(!open(t))return []
   const missing=[]
   if(!(t.lead&&t.contact||t.captain&&t.captainContact))missing.push('vedoucí nebo kontakt')
   if(!(t.deputy&&t.deputyContact||t.alternate&&t.alternateContact))missing.push('zástupce nebo kontakt')
   if(t.status==='confirmed'){
    if(t.roster==='waiting')missing.push('soupiska')
    if(t.players==null)missing.push('počet hráčů')
    if(t.lodging==='unknown')missing.push('ubytování')
    if(['resort','assigned'].includes(t.lodging)&&t.beds==null)missing.push('lůžka')
    if(t.meals==null)missing.push('jídla')
    if(t.feeMode==='unknown')missing.push('startovné')
   }
   return missing
  }
  const normalized=s=>s.trim().toLowerCase().normalize('NFC').replace(/^(hc|zzs) +/,'').replace(/\s+/g,' ')
  const suggestions=p.history.filter(h=>!p.rows.some(t=>t.history===h.key||normalized(t.label)===normalized(h.label)))
  const source=current
  const review=reviewPanel09(box,rosterOverview09(source),()=>current===source&&current.manager)
  review.open=expanded
  const quick=node(box,'div');quick.className='quick08'
  const filters=[
   ['asked','Oslovené',t=>t.status==='asked'],['pending','Čekají na potvrzení',t=>reg(t)?.status==='pending'],
   ['registered','Potvrzené přihlášky',t=>reg(t)?.status==='confirmed'],
   ['review09','Soupisky ke kontrole',t=>current.sheets?.some(s=>s.id===t.id&&s.state==='sent')],
   ['gaps','Chybějí údaje',t=>gaps(t).length>0]]
  const bar=node(box,'div');bar.className='ops'
  if(write){
   button(bar,'Ubytování a kapacity',()=>{
    editing=true;box.hidden=true;status.textContent=''
    const token=epoch
    lodging06({host,p,account:current.account,node,button,call,sync,end06,active:()=>epoch===token,
     done:msg=>{draw(msg);host.scrollIntoView({block:'start'})}})
   }).dataset.beds=''
   button(bar,'+ Přidat tým',()=>edit({...p.blank,id:'',label:''})).className='red'
   button(bar,'Sazba za tým · '+money(p.rate),()=>edit(null))
  }else node(bar,'strong','Pouze ke čtení')
  button(bar,"Vyzkoušet jako vedoucí",rehearse08).className="trial08"
  const tools=node(box,'div');tools.className='ops'
  const search=node(tools,'input');search.type='search';search.placeholder='Hledat tým, hráče, ZZS nebo vedoucího';search.setAttribute('aria-label',search.placeholder);search.value=query
  const select=node(tools,'select');select.setAttribute('aria-label','Filtr účasti')
  for(const [key,value] of Object.entries({'':'Všechny týmy',...p.states,pending:'Čekají na potvrzení',registered:'Potvrzené přihlášky',review09:'Soupisky ke kontrole',gaps:'Chybějí údaje',history:'Historické návrhy',missing:'Chybí soupiska',extra:'Doplňkové'}))select.add(new Option(value,key))
  select.value=filter
  const cards=node(box,'div');cards.className='cards06'
  const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  for(const [key,text,match] of filters){
   const b=button(quick,'',()=>{search.value='';select.value=filter===key?'':key;refresh()})
   b.dataset.key=key;node(b,'strong',p.rows.filter(match).length);node(b,'span',text)
  }
  function refresh(){
   query=search.value;filter=select.value;cards.replaceChildren()
   for(const b of quick.children)b.setAttribute('aria-pressed',String(filter===b.dataset.key))
   const match=filters.find(([key])=>key===filter)?.[2]
   for(const t of [...p.rows].sort((a,b)=>a.label.localeCompare(b.label,'cs'))){
    if(!fold([t.label,t.club,t.lead,t.deputy,t.captain,t.alternate,reg(t)?.code,...(current.sheets?.find(s=>s.id===t.id)?.players||[]).map(x=>x.name)].join(' ')).includes(fold(query.trim())))continue
    if(filter&&!(match?match(t):filter==='missing'?t.status==='confirmed'&&t.roster==='waiting':filter==='extra'?t.kind==='extra':filter===t.status))continue
    const row=node(cards,'article');row.dataset.state=t.status
    const r=reg(t)
    node(row,'small',r?(r.code+' · '+(r.status==='pending'?'Čeká na potvrzení':p.states[t.status])):'Plán · '+p.states[t.status]).className='state08'
    node(row,'h3',t.label)
    if(t.club)node(row,'small',t.club)
    node(row,'p','Soupiska · '+p.rosters[t.roster]+' · plán hráčů '+(t.players??'—'))
    node(row,'small',(t.locked?'🔒 ':'')+p.lodgingModes[t.lodging]+(t.hotel?' · '+t.hotel:''))
    node(row,'small','Lůžka '+(t.beds??'—')+' · jídla '+(t.meals??'—'))
    const fee={standard:money(p.rate),waived:'Osvobozeno',unknown:'K dohodě',custom:money(t.fee??0)}
    node(row,'small','Startovné · '+fee[t.feeMode])
    if(t.kind==='extra')node(row,'small','Doplňkový · '+p.rules[t.rule]).className='extra06'
    node(row,'small','Vedoucí · '+(t.lead||t.captain||'—'))
    node(row,'small','Zástupce · '+(t.deputy||t.alternate||'—'))
    if(t.captain||t.captainContact||t.alternate||t.alternateContact){
     const details=node(row,'details')
     node(details,'summary','Kontakty od týmu')
     node(details,'p',[t.captain||'Vedoucí neuveden',t.captainContact].filter(Boolean).join(' · '))
     node(details,'p',[t.alternate||'Zástupce neuveden',t.alternateContact].filter(Boolean).join(' · '))
    }
    const missing=gaps(t)
    if(open(t))node(row,'p',missing.length?'Doplnit · '+missing.join(', '):'Údaje doplněny').className=missing.length?'missing08':'ready08'
    if(write)button(row,'Upravit',()=>edit(t)).setAttribute('aria-label','Upravit '+t.label)
    if(r?.status==='confirmed')sheetButton09(row,t,true)
    else if(!r&&t.status==='confirmed')node(row,'small','Pro jmennou soupisku nejdřív založ přihlášku.')
    if(write&&!r&&open(t)){
     const detail=node(row,'details')
     node(detail,'summary','Založit přihlášku')
     const code=node(node(detail,'label','Zkratka týmu · 1 až 4 znaky'),'input')
     code.maxLength=4;code.pattern='[A-Za-z0-9]{1,4}';code.required=true;code.placeholder='Např. ULK'
     button(detail,'Pokračovat',()=>{if(code.reportValidity())register(t,code.value.toUpperCase(),false,row)})
    }
    if(write&&r?.status==='pending')button(row,'Potvrdit účast',()=>register(t,r.code.toUpperCase(),true,row)).className='red'
    if(write&&r?.status==='confirmed'&&current.roles.includes('admin'))button(row,'Připravit přístup',()=>prepareLeader(r))
   }
   if((!filter||filter==='history')&&suggestions.length){
    const choices=suggestions.filter(h=>fold(h.label+' '+(clubs[h.key]||'')).includes(fold(query.trim())))
    if(choices.length){
     const intro=node(cards,'div');intro.className='intro08'
     node(intro,'h3','Historické týmy · '+choices.length)
     node(intro,'small','Návrhy z ročníků 2023–2026. Do startovného a ubytování se započítají až po potvrzení účasti.')
     for(const h of choices){
      const item=node(cards,'article');item.className='suggest08'
      node(item,'small',h.years.join(' · '));node(item,'h3',h.label)
      if(write)button(item,'Zařadit do plánu',()=>edit({...p.blank,id:'',label:h.label,history:h.key}))
     }
    }
   }
   if(!cards.children.length)node(cards,'p','Tomuto filtru neodpovídá žádný tým.')
  }
  search.oninput=select.onchange=refresh;refresh()
  async function register(t,code,confirm,row){
   const account=current.account,token=epoch
   const approved=confirm||t.status==='confirmed'
   const yes=await HokejDialog.ask({scope:'Velín · TEST · Přihlášky',title:confirm?'Potvrdit účast?':'Založit přihlášku?',
    text:t.label+' ('+code+') · '+(approved?'Účast bude potvrzená. Tým se započítá do přehledu ubytování a startovného podle zadaných údajů.':'Přihláška bude čekat na potvrzení.')+' Účet ani pozvánka se nevytvoří.',
    ok:confirm?'Potvrdit účast':'Založit přihlášku'})
   if(!yes||epoch!==token||!row.isConnected)return
   const hint=node(row,'p','Ukládám…');hint.setAttribute('role','status')
   for(const b of row.querySelectorAll('button'))b.disabled=true
   try{
    await call({action:confirm?'confirmTeam':'registerTeam',account,id:t.id,code,label:t.label,status:t.status,rev:p.rev})
    if(epoch!==token)return
    query=filter='';await sync()
    if(epoch===token)HokejDialog.notify('Uloženo · '+t.label)
   }catch(e){
    if(epoch!==token)return
    if(e===401||e===403){end06();return}
    hint.textContent=e===422?'Zkontroluj zkratku, duplicitu týmu a kapacitu ubytování.':e===409?'Evidence se změnila. Obnov přehled.':'Zápis se nepodařilo ověřit. Obnov přehled.'
    for(const b of row.querySelectorAll('button'))b.disabled=false
   }
  }
  function edit(t){
   editing=true;box.hidden=true;status.textContent=''
   const token=epoch,account=current.account
   const form=node(host,'form')
   node(form,'h3',t?t.label||'Nový tým':'Výchozí startovné')
   let group=form,grid=form
   function section(title){
    group=node(form,'fieldset')
    node(group,'legend',title)
    grid=node(group,'div');grid.className='fields06'
   }
   function field(k,name,opt,max){
    const l=node(grid,'label',name),i=node(l,opt?'select':'input');i.name=k
    if(opt)for(const [v,s] of Object.entries(opt))i.add(new Option(s,v))
    else if(max){i.type='number';i.min=0;i.max=max;i.step=1}
    else i.maxLength=({hotel:100,contact:120,deputyContact:120,billing:180})[k]||80
    i.value=t?t[k]??'':p.rate
    return i
   }
   let rule,kind,mode,fee,link
   if(!t){
    const rate=field('rate','Kč za celý tým',null,1000000);rate.min=1;rate.required=true
    node(form,'small','Změna se týká jen týmů s výchozí sazbou.')
   }else{
    const linked=t.id.startsWith('reg:')
    section('Identifikace týmu')
    const history=field('history','Historický tým',{'':'Bez propojení',...Object.fromEntries(p.history.filter(h=>!p.rows.some(x=>x.id!==t.id&&x.history===h.key)).map(h=>[h.key,h.label]))})
    const name=field('label','Název týmu');name.required=true;name.readOnly=linked
    const club=field('club','Záchranka / organizace')
    // Track provenance per field. Never overwrite manual input or a registration.
    let autoName=!linked&&(!name.value||(!t.id&&!!t.history)),autoClub=!club.value
    name.oninput=()=>{autoName=!name.value.trim()}
    club.oninput=()=>{autoClub=!club.value.trim()}
    const guidance=node(group,'small')
    history.onchange=()=>{
     const h=p.history.find(x=>x.key===history.value)
     if(autoName&&!linked)name.value=h?.label||''
     if(autoClub)club.value=clubs[h?.key]||''
     guidance.textContent=linked?'Název a účast určuje přihláška.':h&&!club.value?'Organizaci doplň podle skutečnosti.':'Pro týmy stejné ZZS rozliš název, například Zlín A a Zlín B.'
    }
    history.onchange()
    section('Účast a soupiska')
    field('status','Účast',p.states).disabled=linked
    if(t.id&&!linked){
     const available=p.rows.filter(r=>r.id.startsWith('reg:')&&!r.history&&Object.keys(p.blank).every(k=>k==='status'||r[k]===p.blank[k]))
     if(available.length)link=field('link','Sloučit s dosud nedoplněnou přihláškou · převezme její název a účast',{'':'Neslučovat',...Object.fromEntries(available.map(r=>[r.id,r.label]))})
    }
    const named=current.sheets?.some(s=>s.id===t.id)
    const roster=field('roster','Soupiska',p.rosters)
    roster.disabled=!!named||linked&&t.roster==='waiting'
    if(linked&&!named)for(const option of roster.options)option.disabled=!['waiting',t.roster].includes(option.value)
    field('players','Plán hráčů',null,999)
    kind=field('kind','Typ pro rok 2027',{regular:'Řádný',extra:'Doplňkový'})
    rule=field('rule','Zápasy pro postup',p.rules)
    const hint=node(group,'small','Výsledky zapisujeme. Doplňkový tým nepostupuje, nezíská titul ani individuální ceny. Volba je podkladem pro pravidla ročníku.')
    section('Ubytování a stravování')
    field('lodging','Zajištění ubytování',p.lodgingModes)
    field('hotel','Ubytovatel · interní')
    field('beds','Počet lůžek',null,999);field('meals','Počet jídel',null,999)
    if(t.locked){
     for(const k of ['hotel','beds','lodging','status'])form.elements[k].disabled=true
     node(group,'small','Ubytování je zamčené. Nejdřív ho odemkni v části Ubytování a kapacity.')
    }
    node(group,'small','Ubytování i stravu hradí tým. Počty slouží jen pro přehled a do rozpočtu se nezapočítají. Neznámé počty nech prázdné.')
    section('Startovné a fakturace')
    mode=field('feeMode','Startovné',{standard:'Výchozí · '+money(p.rate),custom:'Vlastní sazba',waived:'Osvobozeno · 0 Kč',unknown:'K dohodě'})
    fee=field('fee','Částka za tým (Kč)',null,1000000);fee.min=1
    field('billing','Fakturační poznámka · interní')
    section('Vedoucí a zástupce')
    field('lead','Vedoucí · interní');field('contact','Kontakt na vedoucího · interní')
    field('deputy','Zástupce · interní');field('deputyContact','Kontakt na zástupce · interní')
    node(group,'small','V TESTU používej smyšlené údaje. Kontakty se nesdílejí s konzultantem.')

    mode.onchange=kind.onchange=()=>{
     rule.parentElement.hidden=hint.hidden=kind.value!=='extra'
     fee.parentElement.hidden=fee.disabled=mode.value!=='custom';fee.required=!fee.disabled
    };mode.onchange()
    kind.onchange=()=>{
     if(!t.id&&kind.value==='extra'&&mode.value==='standard')mode.value='unknown'
     mode.onchange()
    }
    if(!linked)node(form,'small','Uložení plánu nezakládá přihlášku ani přístup a neodesílá pozvánku.')
   }
   const error=node(form,'p');error.setAttribute('role','alert')
   const actions=node(form,'div');actions.className='ops'
   const save=node(actions,'button','Uložit');save.className='red';save.type='submit'
   const cancel=button(actions,'Zrušit',()=>draw())
   host.scrollIntoView({block:'start'})
   form.onsubmit=async e=>{
    e.preventDefault()
    if(save.disabled)return
    const body={action:'saveTeam',account,rev:p.rev}
    if(!t)body.rate=Number(form.elements.rate.value)
    else{
     const row={...t}
     for(const i of form.querySelectorAll('input,select'))row[i.name]=i.type==='number'?(i.value===''?null:Number(i.value)):i.value.trim()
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
     error.textContent=({409:'Evidence se změnila. Zruš úpravu a obnov přehled.',422:'Zkontroluj duplicitu týmu a kapacitu ubytovatele včetně počtu lůžek.',400:'Zkontroluj název, částky a počty.'})[code]||'Uložení se nepodařilo ověřit. Obnov přehled.'
    }
   }
  }
 }
 return {show,reset}
}
