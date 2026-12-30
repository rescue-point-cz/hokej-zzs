function consultation06({el,call,node,button,end06,updated06,spinning06}){
 const host=document.createElement('details')
 host.id='consult06';host.hidden=true
 el('syncPanel').before(host)
 const sections=['Harmonogram a návody','Týmy v plánu','Finance','Přihlášené týmy','Společné úkoly']
 const states06=['Nová připomínka','K projednání','Zapracováno','Nevyužito']
 function freeToSwitch(){
  if(host.querySelector('.bookH form')){error.textContent='Nejdřív ulož nebo zruš rozpracovaný zápis.';return false}
  const field=host.querySelector('textarea')
  if(!field?.value.trim())return true
  error.textContent='Nejdřív ulož nebo zruš rozepsanou připomínku.'
  field.focus()
  return false
 }
 const endpoint='/api/velin/consult'
 const stamp=n=>new Date(n*1000).toLocaleString('cs-CZ',{timeZone:'Europe/Prague'})
 let refreshButton,admin,account,sessionKey,seq=0,current,area=0,preview,error,summary,pane,loading=false
 function reset(){
  clearInterval(timer);filter="all";target=null;query=""
  seq++;host.removeAttribute("aria-busy");host.hidden=true;host.open=false;host.replaceChildren()
  sessionKey=account=current=preview=error=summary=pane=null;loading=false;area=0
  el('syncToggle').hidden=false
 }
 async function request(body){
  if(loading||!account)return
  if(['preview','withdraw'].includes(body?.action)&&!freeToSwitch())return
  const token=++seq
  loading=true;spinning06(refreshButton,true);error.classList.remove('warn');error.textContent=body?'Načítám…':'Obnovuji…';host.setAttribute('aria-busy','true')
  try{
   const result=await call(body?{...body,account}:null,endpoint)
   if(seq!==token)return
   if(body?.action==='preview'){
    if(result.account!==account)throw 403
    preview=result;area=0
   }else{
    const fresh=body?await call(null,endpoint):result
    if(seq!==token)return
    if(fresh.account!==account)throw 403
    if(!current&&admin){
     const page=el('shared').dataset.page
     if(page==='7')area=7
     else if(page==='6'&&area===7)area=0
    }
    current=fresh;preview=null
    if(['note','start','reply','decision'].includes(body?.action)){area=5;filter='all';target=null}
    badge(current);alertBox.textContent=''
   }
   render()
   error.textContent=body&&body.action!=='preview'?'Uloženo.':body?'':updated06()
   return true
  }catch(e){
   if(seq!==token)return
   if([401,403].includes(e)){end06();return}
   error.classList.add('warn')
   error.textContent=!body?'Obnovení se nezdařilo. Zkontroluj připojení a zkus to znovu.':e===409?'Verze se změnila. Zkopíruj si rozepsaný text a obnov přehled.':e===400?'Zkontroluj obsah a délku podkladů.':'Přenos se nezdařil. Ověř stav obnovením přehledu.'
  }finally{if(seq===token){loading=false;spinning06(refreshButton,false);host.removeAttribute('aria-busy')}}
 }
 function show(user,restoreTab){
  const key=user.account+'|'+user.expires+'|'+user.roles.join(',')
  if(sessionKey===key)return
  reset()
  admin=user.roles.includes('admin')
  if(!admin&&!user.roles.includes('consultant'))return
  if(admin&&Number.isInteger(restoreTab)&&restoreTab>=0&&restoreTab<=7)area=restoreTab
  sessionKey=key;account=user.account
  host.hidden=false;host.open=!admin
  el('syncToggle').hidden=!admin
  summary=node(host,'summary',admin?'Spolupořadatel · Podklady, připomínky a kronika':'Spolupořadatel · ZZS JMK')
  const bar=node(host,'div');bar.className='ops'
  refreshButton=button(bar,'Obnovit přehled',refresh)
  error=node(host,'p');error.setAttribute('role','status')
  alertBox=node(host,'div');alertBox.setAttribute('aria-live','polite');alertBox.className='newG'
  timer=setInterval(poll,60000)
  pane=node(host,'div')
  request()
 }
 let timer,alertBox,filter='all',target=null,query=''
 function badge(data){
  const count=data.notes.filter(n=>n.unread).length
  summary.textContent=(admin?'Spolupořadatel · Podklady, připomínky a kronika':'Spolupořadatel · ZZS JMK')+(count?' · Nepřečtené ('+count+')':'')
 }
 async function poll(){
  if(loading||document.hidden||!current)return
  const token=seq
  try{
   const fresh=await call(null,endpoint)
   if(seq!==token)return
   if(fresh.account!==account)throw 403
   if(!admin&&!fresh.plan&&current.plan){
    badge(fresh);target=null;filter='all';query='';alertBox.textContent=''
    current=fresh;render();error.textContent='Správce stáhl podklady ze sdílení.';return
   }
   badge(fresh)
   const changed=fresh.rev!==current.rev||fresh.notes.length!==current.notes.length||
    fresh.notes.some((n,i)=>n.version!==current.notes[i].version||n.unread!==current.notes[i].unread)
   alertBox.textContent=changed?'Novinky ve spolupráci. Pro načtení klikni na Obnovit přehled.':''
  }catch(e){
   if(token!==seq)return
   if([401,403].includes(e))end06()
   else alertBox.textContent='Novinky se nepodařilo ověřit. Zkus obnovit přehled.'
  }
 }
 function compose(parent,title,save,data){
  const trigger=button(parent,title,()=>{
   if(loading)return
   if(host.querySelector('form')){host.querySelector('textarea').focus();return}
   const form=node(parent,'form')
   let who
   if(data.action==='start'){
    who=node(node(form,'label','Sdílet se správcem a vybraným konzultantem '),'select')
    who.add(new Option('Vyber konzultanta',''));who.required=true
    for(const name of current.recipients)who.add(new Option(name,name))
   }
   const input=node(node(form,'label',title),'textarea')
   input.maxLength=1200;input.required=true;input.rows=4
   const send=node(form,'button',save);send.type='submit';send.className='red'
   button(form,'Zrušit',()=>{if(!loading){form.remove();error.textContent='';trigger.focus()}})
   const requestId=crypto.randomUUID()
   form.onsubmit=async e=>{
    e.preventDefault()
    if(loading||!input.value.trim())return
    input.readOnly=true;send.disabled=true
    await request({...data,body:input.value.trim(),request:requestId,recipient:who?.value})
    input.readOnly=false;send.disabled=false
   }
   ;(who||input).focus()
  })
 }
 function respond(parent,index){
  if(preview)return
  const section=area,rev=current.rev
  const related=current.notes.filter(n=>n.rev===rev&&n.section===section&&n.position===index)
  if(!admin||current.recipients?.length)compose(parent,admin?'Zahájit diskusi':index<0?'Připomínka k části':'＋ Připomínka',
   admin?'Uložit do diskuse':'Uložit připomínku',{action:admin?'start':'note',rev,section,index})
  if(related.length)button(parent,'Diskuse ('+related.length+')',()=>{
   if(loading||!freeToSwitch())return
   target=related.map(n=>n.id);filter='all';area=5;render()
  })

 }
 function threads(){
  const tabs=node(pane,'div');tabs.className='toolsG'
  const filters={all:['Vše',()=>true],new:['Nepřečtené',n=>n.unread],open:['Otevřené',n=>n.state<2],done:['Vyřešené',n=>n.state>=2]}
  for(const [key,[name,test]] of Object.entries(filters)){
   button(tabs,name+' ('+current.notes.filter(test).length+')',()=>{
    if(loading||!freeToSwitch())return
    target=null;filter=key;render()
   }).setAttribute('aria-pressed',String(!target&&filter===key))
  }
  if(target)node(pane,'p','Zobrazená je jen diskuse k vybrané položce.')
  const list=current.notes.filter(n=>target?target.includes(n.id):filters[filter][1](n))
  if(!list.length)node(pane,'p','Zatím žádné připomínky.')
  for(const n of list){
   const row=node(pane,'article'),ref={id:n.id,version:n.version}
   if(n.unread)node(row,'strong','● Nepřečteno').className='newG'
   node(row,'small','Verze '+n.rev+' · '+n.author+(n.recipient?' → '+n.recipient:'')+' · '+stamp(n.stamp))
   node(row,'h4',n.topic);node(row,'p',n.body)
   for(const e of n.events){
    const block=node(row,'div');block.className='entryG '+e.kind
    node(block,'small',e.author+' · '+stamp(e.stamp))
    if(e.kind==='decision')node(block,'strong','Rozhodnutí')
    if(e.kind==='state')node(block,'p','Změna stavu · '+states06[e.state])
    else node(block,'p',e.body)
   }
   if(n.rev!==current.rev)node(row,'small','Diskuse ke starší verzi podkladů')
   row.dataset.state=n.state>=2?'closed':n.unread?'unread':'open'
   node(row,'strong',(n.state>=2?'Vyřešeno · ':'')+states06[n.state])
   const tools=node(row,'div');tools.className='toolsG'
   if(n.unread)button(tools,'Označit jako přečtené',()=>freeToSwitch()&&request({...ref,action:'read'}))
   if(admin){
    const sel=node(tools,'select');sel.setAttribute('aria-label','Stav připomínky '+n.id)
    states06.forEach((s,i)=>sel.add(new Option(s,i)));sel.value=n.state
    button(tools,'Uložit stav',()=>freeToSwitch()&&request({...ref,action:'state',state:Number(sel.value)}))
   }
   if(n.state<2){
    compose(row,'Odpovědět','Uložit odpověď',{...ref,action:'reply'})
    if(admin)compose(row,'Zapsat rozhodnutí','Uložit rozhodnutí a uzavřít',{...ref,action:'decision'})
   }
  }
 }
 function archive(){
  const input=node(node(pane,'label','Hledat v rozhodnutích ročníku 2027'),'input')
  input.type='search';input.value=query;input.className='searchG'
  const box=node(pane,'div')
  const entries=current.notes.flatMap(n=>n.events.filter(e=>e.kind==='decision').map(e=>({n,e})))
   .sort((a,b)=>b.e.stamp-a.e.stamp||b.e.version-a.e.version)
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  input.oninput=()=>{
   query=input.value;box.replaceChildren()
   for(const {n,e} of entries){
    if(!normalize([n.topic,n.body,e.body,e.author,n.author,stamp(e.stamp)].join(' ')).includes(normalize(query.trim())))continue
    const row=node(box,'article')
    node(row,'small','2027 · Verze '+n.rev+' · '+e.author+' · '+stamp(e.stamp))
    node(row,'h4',n.topic);node(row,'p',e.body)
    node(row,'strong',n.state<2?'Znovu otevřeno':'Vyřešeno')
    if(admin||current.plan)button(row,'Zapsat do kroniky',()=>{
     if(!loading){area=7;render({thread:n.id,event:e.version,title:n.topic.slice(0,240),tip:e.body})}
    })
    button(row,'Zobrazit diskusi',()=>{if(!loading){area=5;target=[n.id];render()}})
   }
   if(!box.childElementCount)node(box,'p',entries.length?'Žádná shoda.':'Zatím bez rozhodnutí.')
  }
  input.oninput()
 }
 function welcome(panel){
  button(panel,'Jak začít ve Velínu',()=>HokejDialog.ask({
   article:true,scope:'Velín · TEST · Spolupořadatel',title:'Vítej v týmu pořadatelů',
   text:'Pomoz nám připravit turnaj v Kapka Resortu. Projdi plán a dej správci vědět, co se osvědčilo v minulých ročnících.',
   rows:[
    ['Podklady','Začni v části Harmonogram a návody. Vidíš schválenou verzi včetně financí. Živý plán upravuje pořadatel. Pokud podklady chybí, po jejich zpřístupnění vyber „Obnovit přehled“.'],
    ['Připomínka','U konkrétní položky vyber „＋ Připomínka“. Pro obecný dotaz použij „Připomínka k části“. Text odešli tlačítkem „Uložit připomínku“.'],
    ['Odpovědi','V přehledu otevři „Nepřečtené“. Diskusi vidíš ty a správce. Uzavřené závěry najdeš v části Rozhodnutí.'],
    ['Kronika','V Pořadatelské kronice vyber „＋ Přidat zkušenost“ a napiš, co bys doporučil příštím pořadatelům.'],
    ['Interní údaje','Finanční podklady dál nesdílej. V TESTU používej smyšlené údaje. Po práci se na sdíleném zařízení odhlas.']
   ]}))
 }
 function review(panel,plan){
  const flags=[]
  plan.forEach((rows,i)=>rows.forEach(([name,detail],j)=>{
   const text=name+' '+detail
   if(/@|https?:\/\/|www\.|#pozvanka=|(?:\d[ \u00a0-]?){9}/i.test(text))flags.push([i,j])
  }))
  const box=node(panel,'details');box.className='review07'
  box.open=flags.length>0
  node(box,'summary',flags.length?'Prověř možné kontakty a odkazy · '+flags.length:'Co uvidí spolupořadatelé?')
  node(box,'p','Všichni schválení konzultanti uvidí těchto pět částí včetně financí. Projdi i názvy, návody a volné texty. Automatická kontrola hledá jen možné e-maily, odkazy a dlouhá čísla.')
  if(flags.length){
   node(box,'p','Otevři označené položky. Případné opravy proveď ve zdroji a připrav nový náhled.')
   for(const [i,j] of flags){
    button(box,sections[i]+' · položka '+(j+1),()=>{
     if(loading||!preview||preview.plan!==plan)return
     area=i;render()
     const card=pane.querySelectorAll('article')[j]
     if(card){card.tabIndex=-1;card.focus();card.scrollIntoView({block:'center'})}
    })
   }
  }
 }
 function overview(plan){
  const panel=node(pane,'div');panel.className='partner07'
  const head=node(panel,'div');head.className='partnerTitle07'
  node(head,'small',preview?'KONTROLA PŘED SDÍLENÍM':admin?'SPRÁVCE · 2027':'SPOLUPOŘADATEL · ZZS JMK · 2027')
  node(head,'h3',preview?'Náhled pro konzultanty':admin?'Spolupráce pořadatelů':'Vítej ve Velínu')
  const badge=node(head,'span',preview?'Nesdílený náhled':plan?'Sdílená verze '+current.rev:'Bez sdíleného plánu')
  if(plan&&!preview)badge.className='live07'
  if(!preview&&plan)node(panel,'small','Schváleno '+stamp(current.stamp))
  node(panel,'p',preview?'Zkontroluj všech pět částí včetně financí a volných textů. Po schválení je uvidí všichni konzultanti ročníku. Náhled nic nesdílí.':
   admin?(plan?'Zobrazuje se poslední schválená verze včetně financí. Živé změny zůstávají interní do dalšího schválení.':'Připrav náhled podkladů. O jejich zpřístupnění rozhodneš samostatně.') :
   plan?'Schválené podklady včetně financí můžeš číst. Připomínku přidej přímo k položce nebo celé části. Diskusi vidíš ty a správce.':'Správce zatím nesdílí podklady. Až budou připravené, použij Obnovit přehled.')
  if(preview){
   const counts=node(panel,'div');counts.className='counts07'
   sections.forEach((name,i)=>node(counts,'span',name+' · '+plan[i].length))
   review(panel,plan)
   return
  }
  if(!admin)welcome(panel)
  if(admin&&plan)node(panel,'small','Schválené účty pro diskusi · '+(current.recipients?.length||0)+'   /   Sdílením se neposílá pozvánka.')
  if(!admin&&!plan)return
  const grid=node(panel,'div');grid.className='quick07'
  const notes=current.notes
  for(const [label,count,id,mode] of [
   ['Nepřečtené',notes.filter(n=>n.unread).length,5,'new'],
   ['K řešení',notes.filter(n=>n.state<2).length,5,'open'],
   ['Rozhodnutí',notes.reduce((s,n)=>s+n.events.filter(e=>e.kind==='decision').length,0),6,'all'],
   ['Kronika','→',7,'all']]){
   const b=button(grid,'',()=>{
    if(loading||!freeToSwitch())return
    target=null;filter=mode;query='';area=id;render()
    pane.querySelector('.nav06 [aria-pressed=true]')?.focus({preventScroll:true})
   })
   node(b,'span',label);node(b,'strong',count)
  }
 }
 function render(decision=null){
  pane.replaceChildren()
  const plan=preview?preview.plan:current?.plan
  overview(plan)
  if(admin){
   const bar=node(pane,'div');bar.className='ops'
   if(!preview){
    button(bar,'Připravit náhled ke kontrole',()=>request({action:'preview',local:[[],[],[]]}))
    if(plan)button(bar,'Stáhnout ze sdílení',async()=>{
     const token=seq,rev=current.rev
     if(await HokejDialog.ask({scope:'Velín · TEST',title:'Skrýt sdílené podklady?',text:'Po obnovení již nebudou dostupné. Připomínky zůstanou uložené.',ok:'Skrýt'})&&token===seq)request({action:'withdraw',rev})
    })
   }else{
    button(bar,'Zpřístupnit konzultantům',async()=>{
     const token=seq,p=preview
     if(await HokejDialog.ask({scope:'Velín · TEST',title:'Sdílet plán včetně financí?',text:'Tuto verzi uvidí všichni schválení konzultanti ročníku 2027. Zkontroluj také texty návodů a finančních položek. Pozvánka se neodešle.',ok:'Sdílet verzi'})&&token===seq&&preview===p)request({action:'publish',rev:p.rev,teamRev:p.teamRev,local:p.plan.slice(0,3),shared:p.plan.slice(3)})
    }).className='red'
    button(bar,'Zrušit náhled',()=>{preview=null;render()})
   }
  }
  const nav=node(pane,'div');nav.className='nav06'
  if(!admin&&!plan){nav.remove();return}
  const options=plan?[0,1,2,3,4]:[]
  if(!preview){options.push(5,6);if(admin||plan)options.push(7)}
  if(!options.includes(area))area=options[0]
  for(const i of options){
   const b=button(nav,i===7?'Pořadatelská kronika':i===6?'Rozhodnutí':sections[i]||'Připomínky ('+current.notes.length+')',()=>{if(!loading&&freeToSwitch()){target=null;filter='all';area=i;render()}})
   b.dataset.book=String(i===7);b.setAttribute('aria-pressed',String(i===area))
  }
  if(area===7){
   const rev=current.rev,user=account,key=sessionKey
   return chronicle06({parent:pane,node,button,admin,stamp,decision,
    openThread:id=>{if(!loading){target=[id];area=5;render()}},
    send:async body=>{
     try{
      const answer=await call({...body,account:user,rev},endpoint)
      if(answer.account&&answer.account!==user)throw 403
      return answer
     }catch(e){if(key===sessionKey&&[401,403].includes(e))end06();throw e}
    }
   })
  }
  if(area===5)return threads()
  if(area===6)return archive()
  if(area===0||area===4)node(pane,'p',preview?'Stav při přípravě náhledu.':'Stav ke dni sdílení této verze. Novější změny se projeví až v další schválené verzi.')
  if(area===2)node(pane,'p','Částky v Kč. Pomlčka znamená, že částka není zadaná. Součty zahrnují jen zadané částky.')
  const cards=[]
  if(plan[area].length){
   const search=node(pane,'input');search.type='search';search.className='searchG'
   search.placeholder='Hledat v části · '+sections[area];search.setAttribute('aria-label',search.placeholder)
   const count=node(pane,'small');count.setAttribute('aria-live','polite')
   const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
   search.oninput=()=>{
    const q=norm(search.value.trim())
    let shown=0
    for(const [card,text] of cards){
     card.hidden=!norm(text).includes(q)&&!card.querySelector('form')
     if(!card.hidden)shown++
    }
    count.textContent='Zobrazeno '+shown+' z '+cards.length
   }
   count.textContent='Počet položek · '+plan[area].length
  }
  respond(pane,-1)
  if(!plan[area].length)node(pane,'p','V této verzi nejsou žádné položky.')
  plan[area].forEach(([name,detail],i)=>{
   const row=node(pane,'article')
   // Legacy snapshots retained local demo statuses. Use only their own frozen
   // shared section, never live duties. Preserve indexes for existing comments.
   if(area===0){
    const lines=detail.split('\n')
    if(/ · (Nezahájeno|Rozjednáno|Objednáno|Zajištěno|Letos nevyužíváme) · /.test(lines[0])){
     const matches=plan[4].filter(r=>r[0]===name)
     lines[0]=matches.length===1?matches[0][1]:'Bez jednoznačného přiřazení · viz Společné úkoly'
     detail=lines.join('\n')
    }
   }
   cards.push([row,name+' '+detail])
   node(row,'h4',name);node(row,'p',detail);respond(row,i)
  })
 }
 function refresh(){return freeToSwitch()&&request()}
 return {show,reset,refresh,currentTab:()=>preview?0:area}
}
