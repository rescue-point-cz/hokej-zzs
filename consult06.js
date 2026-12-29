// The demo lives in velin-b3a.js. Export only the fields displayed for approval.
function plan06(){
 const m=budget()
 const pair=t=>'Plán '+money(t.estimate)+'  ·  Skutečnost '+money(t.actual)
 return [
  [], // Scheduled tasks and instructions are projected by the server.
  data.teams.map(t=>[t.name,[t.yes?'Potvrzeno':'Čeká','Soupiska – '+states[t.roster],'Hráči '+t.players,'Lůžka '+t.beds,'Jídla '+t.food,t.paid?'Uhrazeno':'Neuhrazeno'].join(' · ')]),
  [['Startovné za tým · '+money(data.fee),m.note],...m.totals.map(([name,t])=>[name,pair({estimate:t.plans?t.estimate:null,actual:t.paid?t.actual:null})]),
   ...m.groups.flatMap(([group,items])=>items.filter(t=>!t.skip).map(t=>[group+' · '+t.name,pair(t)]))]
 ]
}
function consultation06({el,call,node,button,end06,updated06,spinning06}){
 const host=document.createElement('details')
 host.id='consult06';host.hidden=true
 el('syncPanel').before(host)
 const sections=['Harmonogram a návody','Týmy v plánu','Finance','Přihlášené týmy','Společné úkoly']
 const states06=['Nová připomínka','K projednání','Zapracováno','Nevyužito']
 function freeToSwitch(){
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
  seq++;host.removeAttribute("aria-busy");host.hidden=true;host.open=false;host.replaceChildren()
  sessionKey=account=current=preview=error=summary=pane=null;loading=false;area=0
  el('syncToggle').hidden=false
 }
 async function request(body){
  if(loading||!account)return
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
    current=fresh;preview=null
    if(body?.action==='note'||body?.action==='state')area=5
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
 function show(user){
  const key=user.account+'|'+user.expires+'|'+user.roles.join(',')
  if(sessionKey===key)return
  reset()
  admin=user.roles.includes('admin')
  if(!admin&&!user.roles.includes('consultant'))return
  sessionKey=key;account=user.account
  host.hidden=false;host.open=!admin
  el('syncToggle').hidden=!admin
  summary=node(host,'summary',admin?'Spolupořadatel · Podklady a připomínky':'Spolupořadatel · ZZS JMK')
  const bar=node(host,'div');bar.className='ops'
  refreshButton=button(bar,'Obnovit přehled',refresh)
  error=node(host,'p');error.setAttribute('role','status')
  pane=node(host,'div')
  request()
 }
 function respond(parent,index){
  if(admin)return
  const section=area,rev=current.rev
  const trigger=button(parent,index<0?'Připomínka k části':'＋ Připomínka',()=>{
   if(loading)return
   if(host.querySelector('form')){host.querySelector('textarea').focus();return}
   const form=node(parent,'form'),label=node(form,'label','Připomínka · '+sections[section])
   const input=node(label,'textarea');input.maxLength=1200;input.required=true;input.rows=4
   const send=node(form,'button','Uložit připomínku');send.type='submit';send.className='red'
   button(form,'Zrušit',()=>{if(!loading){form.remove();error.textContent='';trigger.focus()}})
   const requestId=crypto.randomUUID()
   form.onsubmit=e=>{
    e.preventDefault()
    if(input.value.trim()){input.readOnly=true;request({action:'note',rev,section,index,body:input.value.trim(),request:requestId}).finally(()=>{input.readOnly=false})}
   }
   input.focus()
  })
 }
 function render(){
  pane.replaceChildren()
  const plan=preview?preview.plan:current?.plan
  if(admin){
   const bar=node(pane,'div');bar.className='ops'
   if(!preview){
    button(bar,'Připravit náhled z tohoto zařízení',()=>request({action:'preview',local:plan06()}))
    if(plan)button(bar,'Stáhnout ze sdílení',async()=>{
     const token=seq,rev=current.rev
     if(await HokejDialog.ask({scope:'Velín · TEST',title:'Skrýt sdílené podklady?',text:'Po obnovení již nebudou dostupné. Připomínky zůstanou uložené.',ok:'Skrýt'})&&token===seq)request({action:'withdraw',rev})
    })
   }else{
    button(bar,'Zpřístupnit konzultantům',async()=>{
     const token=seq,p=preview
     if(await HokejDialog.ask({scope:'Velín · TEST',title:'Sdílet plán včetně financí?',text:'Tuto verzi uvidí všichni schválení konzultanti ročníku 2027. Zkontroluj také texty návodů a finančních položek. Pozvánka se neodešle.',ok:'Sdílet verzi'})&&token===seq)request({action:'publish',rev:p.rev,local:p.plan.slice(0,3),shared:p.plan.slice(3)})
    }).className='red'
    button(bar,'Zrušit náhled',()=>{preview=null;render()})
   }
  }
  node(pane,'h3',preview?'Náhled před sdílením':plan?'Verze '+current.rev+' · '+stamp(current.stamp):'Zatím bez sdíleného plánu')
  node(pane,'p',preview?'Harmonogram a společné úkoly čerpají ze stejných záznamů. Týmy v plánu a finance pocházejí z tohoto zařízení. Zkontroluj všech pět částí.':admin?'Sdílí se jen schválená verze pro rok 2027. Úpravy se projeví po dalším schválení.':'Podklady včetně financí jsou pouze ke čtení. Připomínky vidíš ty a správce.')
  const nav=node(pane,'div');nav.className='nav06'
  const options=plan?[0,1,2,3,4]:[]
  if(!preview)options.push(5)
  if(!options.includes(area))area=options[0]
  for(const i of options){
   const b=button(nav,sections[i]||'Připomínky ('+current.notes.length+')',()=>{if(!loading&&freeToSwitch()){area=i;render()}})
   b.setAttribute('aria-pressed',String(i===area))
  }
  if(area===5){
   if(!current.notes.length)node(pane,'p','Zatím žádné připomínky.')
   for(const n of current.notes){
    const row=node(pane,'article')
    node(row,'small','Verze '+n.rev+' · '+n.author+' · '+stamp(n.stamp))
    node(row,'h4',n.topic);node(row,'p',n.body)
    if(admin){
     const sel=node(row,'select');sel.setAttribute('aria-label','Stav připomínky '+n.id)
     states06.forEach((s,i)=>sel.add(new Option(s,i)));sel.value=n.state
     button(row,'Uložit stav',()=>request({action:'state',id:n.id,version:n.version,state:Number(sel.value)}))
    }else node(row,'strong',states06[n.state])
   }
   return
  }
  if(area===0||area===4)node(pane,'p',preview?'Stav při přípravě náhledu.':'Stav ke dni sdílení této verze. Novější změny se projeví až v další schválené verzi.')
  if(area===2)node(pane,'p','Částky v Kč. Pomlčka znamená, že částka není zadaná. Součty zahrnují jen zadané částky.')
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
   node(row,'h4',name);node(row,'p',detail);respond(row,i)
  })
 }
 function refresh(){return freeToSwitch()&&request()}
 return {show,reset,refresh}
}
