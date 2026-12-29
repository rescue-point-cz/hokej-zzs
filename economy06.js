// Inputs in haléře except the proposed rate, which is in whole Kč.
function scenario06(m,count,rate){
 const payers=count-m.exceptions
 if(payers<0||m.unknown)return null
 const need=Math.max(0,m.planned.expense-m.other-m.fixed)
 const minimum=need===0?0:payers?Math.ceil(need/(100*payers)):null
 const income=m.other+m.fixed+payers*rate*100
 return {payers,minimum,income,net:income-m.planned.expense}
}
function financePanel06({el,call,node,button,end06,sync}){
 const host=document.createElement('details')
 host.id='economy06';host.hidden=true;el('syncPanel').before(host)
 const cash=n=>n===null?'—':(n/100).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' Kč'
 const div=(p,c)=>{const a=node(p,'div');a.className=c;return a}
 const tip=(p,v)=>node(p,'small',v)
 const warn=(p,v)=>{const a=node(p,'p',v);a.className='warn06';return a}
 let current,epoch=0,editing=false,tab='overview'
 function reset(){
  epoch++;current=null;tab='overview';editing=false;host.open=false;host.hidden=true;host.replaceChildren()
 }
 function show(data){
  if(!data.manager||!data.teamPlan?.economy){reset();return}
  const prev=current
  current=data
  if(!editing&&(!prev||prev.tournament.phase!==data.tournament.phase||JSON.stringify(prev.teamPlan)!==JSON.stringify(data.teamPlan)))draw()
 }
 function draw(msg=''){
  editing=false
  const p=current.teamPlan,m=p.economy,account=current.account,token=epoch
  const write=['draft','open'].includes(current.tournament.phase)
  host.hidden=false;host.replaceChildren()
  node(host,'summary','Ekonomika turnaje · 2027 · plán '+cash(m.planned.net))
  const status=node(host,'p',msg);status.setAttribute('role','status')
  const nav=div(host,'ops')
  const tabs={overview:'Přehled',fees:'Startovné',ledger:'Položky a platby',calc:'Kalkulačka'}
  for(const [id,text] of Object.entries(tabs)){
   const b=button(nav,text,()=>{tab=id;draw()});b.setAttribute('aria-pressed',String(tab===id))
  }
  const pane=div(host,'moneyPane')
  function card(grid,label,n,negative=false){
   const item=div(grid,'amount06');tip(item,label)
   const value=node(item,'strong',n)
   if(negative)value.className='warn06'
  }
  function line(parent,label,value){
   const row=div(parent,'cashLine06');node(row,'span',label);node(row,'strong',value);return row
  }
  function warning(){
   if(m.unknown)warn(pane,'Není určeno startovné u týmů v počtu '+m.unknown+'. V součtu zatím chybí.')
   if(m.missing)warn(pane,'Položky bez plánované částky · '+m.missing+'. Do plánu vstupují jen vyplněné částky.')
   if(!m.planned.expense)tip(pane,'Zatím nejsou zadané plánované výdaje. Doporučená sazba bude užitečná až po jejich doplnění.')
  }
  if(tab==='overview'){
   for(const [name,b] of [['Plán',m.planned],['Skutečnost',m.actual]]){
    node(pane,'h3',name)
    const grid=div(pane,'amounts06')
    card(grid,'Příjmy',cash(b.income));card(grid,'Výdaje',cash(b.expense))
    card(grid,'Rozdíl',cash(b.net),b.net<0)
   }
   if(m.planned.net<0)warn(pane,'Plánovaná ztráta '+cash(-m.planned.net)+'. V kalkulačce ověř potřebné startovné.')
   warning()
   node(pane,'h3','Startovné · '+m.confirmed+' potvrzených týmů')
   line(pane,'Plán / přijato po vratkách',cash(m.expected)+' / '+cash(m.received))
   line(pane,'Zbývá vybrat u známých sazeb',cash(m.outstanding))
   if(m.overpaid)line(pane,'Přeplatky ke kontrole',cash(m.overpaid))
   node(pane,'h3','Pohyby podle pořadatele')
   for(const [k,v] of Object.entries(m.parties))line(pane,v,cash(m.balances[k]))
   tip(pane,'Čisté pohyby za turnaj včetně převodů. Převody mezi pořadateli nemění výsledek turnaje.')
   node(pane,'h3','Dary')
   line(pane,'Přijaté finanční dary v příjmech',cash(m.values.sponsor))
   line(pane,'Zadaná hodnota věcných darů mimo rozpočet',cash(m.values.gift))
   tip(pane,'Lůžka ani stravu týmů do rozpočtu nezahrnujeme. Sdílená evidence neobsahuje položky z místní ukázky.')
   if(write)button(div(pane,'ops'),'+ Přidat položku',()=>edit()).className='red'
  }
  if(tab==='calc'){
   node(pane,'h3','Simulace startovného')
   tip(pane,'Částky vycházejí z plánu. Změny platí jen v kalkulačce. Modelové náklady a finanční dary nahrazují plánované částky, takže se nic nepočítá dvakrát.')
   const sponsors=p.ledger.filter(e=>e.kind==='sponsor').reduce((n,e)=>n+(e.plan??0),0)
   const other=m.other-sponsors
   const box=div(pane,'fields06')
   function field(label,key,value,decimal=false){
    const l=node(box,'label',label),i=node(l,'input')
    i.name=key;i.inputMode=decimal?'decimal':'numeric';i.maxLength=20
    i.defaultValue=decimal?String(value/100).replace('.',','):String(value)
    i.placeholder=key==='count'?'Volitelné':'Doplň částku'
    i.oninput=calculate
    return i
   }
   const count=field('Vlastní počet týmů','count',m.confirmed)
   const rate=field('Modelová sazba za tým (Kč)','rate',p.rate)
   const costs=field('Celkové náklady (Kč)','costs',m.planned.expense,true)
   const gifts=field('Finanční dary sponzorů (Kč)','sponsors',sponsors,true)
   const tools=div(pane,'ops')
   button(tools,'Vrátit hodnoty z plánu',()=>{
    for(const i of [rate,count,costs,gifts])i.value=i.defaultValue
    calculate()
   })
   tip(pane,'Ostatní plánované příjmy · '+cash(other)+' · věcné dary jsou mimo rozpočet.')
   if(m.exceptions)tip(pane,'V každé variantě je zahrnuto '+m.exceptions+' týmů s vlastní sazbou nebo osvobozením. Dohromady platí '+cash(m.fixed)+'.')
   if(m.missing)tip(pane,'Počet položek bez plánované částky · '+m.missing+'. Ověř, že s nimi model počítá.')
   const info=div(pane,'break06');info.setAttribute('role','status')
   const scenarios=div(pane,'models06')
   const teams=n=>n+(n===1?' tým':n>=2&&n<=4?' týmy':' týmů')
   function parse(i){
    const s=i.value.trim().replace(/[ \u00a0\u202f]/g,'')
    if(!s)return null
    if(i===count||i===rate)return /^\d+$/.test(s)&&Number(s)<=(i===count?120:1000000)?Number(s):NaN
    if(!/^\d{1,11}([.,]\d{1,2})?$/.test(s))return NaN
    const [whole,part='']=s.split(/[.,]/)
    return Number(whole)*100+Number(part.padEnd(2,'0'))
   }
   function calculate(){
    const [n,price,expense,donation]=[count,rate,costs,gifts].map(parse)
    scenarios.replaceChildren();info.replaceChildren()
    const model={...m,other:other+donation,planned:{expense}}
    let note=''
    if(m.unknown)note='V evidenci doplň chybějící sazby potvrzených týmů.'
    else if(Number.isNaN(price))note='Sazba musí být celé číslo od 0 do 1 000 000 Kč.'
    else if([expense,donation].some(Number.isNaN))note='Částky zadej bez znaménka, nejvýše na dvě desetinná místa.'
    else if([price,expense,donation].includes(null))note='Pro výpočet doplň částky. Bez finančních darů zadej 0 Kč.'
    const gap=Math.max(0,expense-model.other-m.fixed)
    if(note)node(info,'strong',note)
    else if(!expense)node(info,'strong','Zadej náklady pro výpočet minimálního startovného.')
    else if(!gap)node(info,'strong','Náklady jsou pokryté i bez týmů s modelovou sazbou.')
    else if(!price)node(info,'strong','Při nulové sazbě chybí '+cash(gap)+'.')
    else{
     const needed=Math.ceil(gap/(100*price))
     node(info,'strong','Minimum pro pokrytí nákladů · '+teams(needed)+' se sazbou '+cash(price*100))
     if(m.exceptions)tip(info,'Včetně pevných výjimek celkem · '+teams(needed+m.exceptions))
     if(needed+m.exceptions>120)tip(info,'Potřebný počet přesahuje limit kalkulačky 120 týmů.')
    }
    for(const [index,total] of [10,11,12,n].entries()){
     const item=node(scenarios,'article')
     node(item,'h3',index===3?'Vlastní'+(Number.isFinite(total)?' · '+teams(total):''):teams(total))
     if(total===null){tip(item,'Doplň vlastní počet týmů.');continue}
     if(Number.isNaN(total)){warn(item,'Zadej celé číslo od 0 do 120.');continue}
     if(note){tip(item,'Čeká na doplnění údajů.');continue}
     const r=scenario06(model,total,price)
     if(!r){tip(item,'Méně týmů než potvrzených výjimek.');continue}
     tip(item,'S modelovou sazbou · '+r.payers)
     line(item,'Příjmy',cash(r.income))
     line(item,'Náklady',cash(expense))
     const diff=line(item,r.net<0?'Ztráta':r.net>0?'Přebytek':'Vyrovnáno',(r.net>0?'+':'')+cash(r.net))
     diff.classList.add(r.net<0?'loss06':r.net>0?'gain06':'even06')
     line(item,'Minimum za tým',!expense?'—':r.minimum===null?'Nelze pokrýt':cash(r.minimum*100))
    }
   }
   calculate()
   tip(pane,'Minimum za tým je sazba potřebná po odečtení dalších příjmů a pevných sazeb. Zaokrouhlujeme nahoru na celé Kč. Při odchodu z kalkulačky se simulace zahodí.')
  }
  if(tab==='fees'){
   line(pane,'Plán / přijato po vratkách',cash(m.expected)+' / '+cash(m.received))
   tip(pane,'Sazby a výjimky upravíš v Evidenci týmů. Můžeš evidovat více částečných úhrad i vratky.')
   if(!m.fees.length)node(pane,'p','Nejdřív potvrď účast v evidenci týmů.')
   for(const f of m.fees){
    const row=div(pane,'syncItem'),desc=node(row,'div')
    node(desc,'strong',f.label);tip(desc,'Plán '+cash(f.due)+' · přijato '+cash(f.paid))
    node(desc,'strong',f.status)
    if(write&&p.rows.some(t=>t.id===f.id)){
     const bar=div(row,'ops')
     button(bar,'+ Úhrada',()=>edit(null,'fee',f.id))
     if(f.paid>0)button(bar,'Vratka',()=>edit(null,'refund',f.id))
    }
   }
  }
  if(tab==='ledger'){
   if(write)button(div(pane,'ops'),'+ Přidat položku',()=>edit()).className='red'
   if(!p.ledger.length)node(pane,'p','Zatím bez záznamů.')
   for(const e of [...p.ledger].reverse()){
    const item=div(pane,'syncItem'),desc=node(item,'div')
    const who=m.parties[e.party]+(e.kind==='transfer'?' → '+m.parties[e.party==='club'?'host':'club']:'')
    node(desc,'strong',m.kinds[e.kind]+' · '+e.label)
    tip(desc,[e.team?p.rows.find(t=>t.id===e.team)?.label||'Dřívější tým':'',who,e.date].filter(Boolean).join(' · '))
    tip(desc,'Plán '+cash(e.plan)+' · skutečnost '+cash(e.actual)+(e.kind==='gift'?' · mimo rozpočet':''))
    if(e.note)tip(desc,'Interní · '+e.note)
    if(write){
     const bar=div(item,'ops')
     button(bar,'Upravit',()=>edit(e))
     button(bar,'Odstranit',async()=>{
      if(await HokejDialog.ask({scope:'Velín · TEST',title:'Odstranit položku?',text:e.label+' · '+cash(e.actual??e.plan)+'. Součty se přepočítají.',ok:'Odstranit položku'})&&epoch===token)
       save({action:'removeFinance',id:e.id},status)
     })
    }
   }
  }
  async function save(change,notice){
   if(epoch!==token||host.hasAttribute('aria-busy'))return
   editing=true;host.setAttribute('aria-busy','true');notice.textContent='Ukládám…'
   const enabled=[...host.querySelectorAll('button:enabled,input:enabled,select:enabled')]
   enabled.forEach(i=>i.disabled=true)
   try{
    await call({...change,account,rev:p.rev})
    if(epoch!==token)return
    await sync()
    if(epoch!==token)return
    if(tab==='overview')tab='ledger'
    draw(current.teamPlan.rev>p.rev?'Uloženo · součty obnoveny.':'Uloženo. Obnov přehled pro načtení změny.')
   }catch(code){
    if(epoch!==token)return
    if(code===401||code===403){end06();return}
    if(!host.querySelector('form'))editing=false
    notice.textContent=({400:'Zkontroluj údaje a částky.',409:'Evidence se změnila. Zavři úpravu a obnov přehled.',422:'Limit 300 položek byl dosažen.'})[code]||'Výsledek nebyl potvrzen. Před opakováním obnov přehled.'
   }finally{
    if(epoch===token){host.removeAttribute('aria-busy');enabled.forEach(i=>i.disabled=false)}
   }
  }
  function edit(e=null,kind='expense',team=''){
   editing=true;nav.hidden=true;pane.replaceChildren()
   const form=node(pane,'form')
   node(form,'h3',e?'Úprava položky':'Nová položka')
   const grid=div(form,'fields06')
   function input(k,label,value,options){
    const l=node(grid,'label'),title=node(l,'span',label),i=node(l,options?'select':'input');i.name=k
    if(options)for(const [v,s] of Object.entries(options))i.add(new Option(s,v))
    i.value=value??''
    return i
   }
   const type=input('kind','Druh',e?.kind??kind,m.kinds)
   const club=input('team','Tým',e?.team??team,{'':'Vyber tým',...Object.fromEntries(p.rows.map(t=>[t.id,t.label]))})
   const name=input('label','Název položky',e?.label??(team?m.kinds[kind]:''))
   name.maxLength=100;name.required=true
   const party=input('party','Zajišťuje',e?.party??(team?'club':'host'),m.parties)
   const date=input('date','Datum pohybu',e?.date);date.type='date';date.min='2000-01-01';date.max='2099-12-31'
   function amount(k,label){
    const i=input(k,label,e?.[k]==null?'':String(e[k]/100).replace('.',','))
    i.inputMode='decimal';i.maxLength=14;return i
   }
   const plan=amount('plan','Plán (Kč)'),actual=amount('actual','Skutečnost (Kč)')
   const note=input('note','Poznámka · interní',e?.note);note.maxLength=180
   const hint=tip(form,'')
   function adjust(){
    const k=type.value,fee=k==='fee'||k==='refund',transfer=k==='transfer'
    club.parentElement.hidden=club.disabled=!fee;club.required=fee
    plan.parentElement.hidden=plan.disabled=fee||transfer;actual.required=plan.disabled
    party.previousElementSibling.textContent=transfer?'Odesílá':k==='expense'||k==='refund'?'Hradí':'Přijímá'
    hint.textContent=transfer?'Příjemcem je druhá strana. Převod nemění příjmy ani výdaje turnaje.':fee?'Zadej kladnou částku. Vratka se automaticky odečte od přijatého startovného.':k==='gift'?'Odhad hodnoty je volitelný. Věcné dary nemění peněžní rozpočet.':'Zadej plán nebo skutečnost. Při zaplacení doplň skutečnost do stejné položky.'
   }
   type.onchange=adjust;adjust()
   tip(form,'Název může být ve schváleném přehledu. Soukromé údaje patří jen do interní poznámky. Před změnou karty prohlížeče položku ulož.')
   const error=node(form,'p');error.setAttribute('role','alert')
   const bar=div(form,'ops');const submit=node(bar,'button','Uložit položku');submit.type='submit';submit.className='red'
   button(bar,'Zrušit',()=>draw())
   function parse(i){
    const s=i.value.trim().replace(/[ \u00a0\u202f]/g,'')
    if(!s||i.disabled)return null
    if(!/^\d{1,8}([,.]\d{1,2})?$/.test(s))return NaN
    const [a,b='']=s.split(/[,.]/);return Number(a)*100+Number(b.padEnd(2,'0'))
   }
   form.onsubmit=event=>{
    event.preventDefault()
    const entry={id:e?.id||'',kind:type.value,party:party.value,team:club.disabled?'':club.value,label:name.value.trim(),date:date.value,plan:parse(plan),actual:parse(actual),note:note.value.trim()}
    if(!entry.label||[entry.actual,entry.plan].some(Number.isNaN)||actual.required&&!entry.actual||entry.kind!=='gift'&&entry.plan===null&&entry.actual===null){
     error.textContent='Doplň název a platnou částku v Kč, nejvýše dvě desetinná místa. Úhrada, převod a vratka musí být kladné.';return
    }
    save({action:'saveFinance',entry},error)
   }
  }
 }
 return {show,reset:()=>{host.removeAttribute('aria-busy');reset()}}
}
