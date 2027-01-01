;(()=>{
const el=id=>document.getElementById(id)
const root=el('shared'),panel=el('syncPanel'),note=el('syncNote'),list=el('syncList'),toggle=el('syncToggle')
const search=el('syncSearch'),scope=el('syncScope'),init=el('syncInit')
const labels={open:'Čeká',accepted:'Převzato',submitted:'Ke kontrole',verified:'Ověřeno',returned:'Vráceno',skipped:'Vynecháno'}
const actions={accepted:'Převzít',submitted:'Odevzdat',verified:'Ověřit',returned:'Vrátit'}
let timeline06d=false
let data,busy=false,editing=false,notice='',sequence=0
function message(text,warn=false){note.textContent=text;note.classList.toggle('warn',warn)}
function node(parent,tag,text=''){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
}
function button(parent,text,fn){
 const b=node(parent,'button',text);b.type='button';b.onclick=fn;return b
}
const refreshTop=el('syncRefresh'), refreshUsers=el('refreshAccounts'), usersStatus=el('accountStatus06')
const ended06='Přihlášení skončilo nebo byl přístup odebrán. Přihlas se znovu, případně kontaktuj správce.'
function end06(){
 sequence++;busy=false;issued=null;notice='';clear();setupLogin();message(ended06,true)
}
function updated06(){
 return 'Aktualizováno v '+new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit',second:'2-digit'})
}
function spinning06(b,on){
 if(on){
  if(b.disabled)return
  b.dataset.original=b.textContent;b.textContent='Obnovuji…'
  b.disabled=true;b.setAttribute('aria-busy','true')
 }else if(b.dataset.original){
  b.textContent=b.dataset.original;delete b.dataset.original
  b.disabled=false;b.removeAttribute('aria-busy')
 }
}
async function prepareLeader(r){
 if(!data?.roles.includes('admin')||r.status!=='confirmed'||busy||authBusy)return
 if(issued||el('newName').value){
  HokejDialog.notify('Nejdřív dokonči rozpracovaný přístup ve správě účtů.','red');return
 }
 const source=data
 if(!await auth('accounts')||source!==data)return
 dashboard.select(9)
 if(rowsCache.some(a=>a.role==='leader'&&a.team===r.team&&a.active)){
  HokejDialog.notify('Tým už má účet vedoucího. Zkontroluj ho ve správě účtů.')
  el('accountList').scrollIntoView();return
 }
 role.value='leader';role.onchange();team.value=r.team
 if(team.value!==r.team)return
 const slug=r.code.toLowerCase().replace(/[^a-z0-9]/g,'')
 el('newName').value='vedouci-'+slug
 el('review').checked=true;el('addUser').open=true
 el('newName').focus()
 HokejDialog.notify('Formulář je předvyplněný. Pozvánka nebyla vytvořena.')
}
const registry=teams06({reviewPanel09,rosterOverview09,sheetButton09,rehearse08,prepareLeader,el,call,node,button,end06,sync})
const economics=financePanel06({el,call,node,button,end06,sync})
const consult06=consultation06({el,call,node,button,end06,updated06,spinning06})
const roles={admin:'Správce',crew:'Organizační tým',leader:'Vedoucí týmu',organizer:'Pořadatel',finance:'Finance',sport:'Sport',consultant:'Spolupořadatel ZZS JMK · konzultant včetně financí'}
const login=el('authForm'),manage=el('manage'),signed=el('signed'),accounts=el('accounts'),team=el('newTeam')
let expiresTimer,issued=null,authBusy=false
let webEpoch=0, readOrganizerDraft=null, returningAccounts=null
function resetWebContact(){
 webEpoch++
 readOrganizerDraft=null;returningAccounts=null
 el('webContact05')?.remove()
}
function displayOrganizerPhone(value){
 const compact=String(value??'').replace(/\s/g,'')
 return /^\+42[01]\d{9}$/.test(compact)
  ? compact.replace(/^(\+42[01])(\d{3})(\d{3})(\d{3})$/,'$1 $2 $3 $4')
  : value
}
async function loadWebContact(rows,restore=null){
 resetWebContact()
 returningAccounts=restore
 const epoch=webEpoch,year=2027,path='/api/velin/organizer'
 let info
 try{info=await call({action:'list',year},path)}
 catch(e){if(epoch===webEpoch){returningAccounts=null;if(e===403)eraseWorkspace()}if(epoch===webEpoch&&e!==403)message('Veřejný kontakt teď nelze načíst. Zkus obnovit účty.',true);return}
 if(epoch!==webEpoch)return
 returningAccounts=null
 if(document.hidden||manage.hidden||!data?.roles.includes('admin')||info.year!==year||data.expires*1000<=Date.now())return
 const box=document.createElement('section')
 box.id='webContact05'
 el('accountList').before(box)
 const current=info.current
 node(box,'h3','Pořadatel turnaje · '+year)
 node(box,'p',current?'Na webu je '+current.name+' · '+displayOrganizerPhone(current.phone)+' · '+current.email:'Na webu je výchozí kontakt pro rok 2027.')
 node(box,'small','Vyber jednoho vedoucího. Změní se pouze kontakt v Organizaci turnaje a v pokynech pro týmy.')
 const choices=node(box,'div'),form=node(box,'form')
 form.hidden=true
 const heading=node(form,'h4')
 function field(title,type,max){
  const label=node(form,'label',title),input=node(label,'input')
  input.type=type;input.maxLength=max;input.required=true;input.autocomplete='off'
  return input
 }
 const name=field('Jméno pro web','text',80),phone=field('Veřejný telefon s předvolbou','tel',24),email=field('Veřejný e-mail','email',150)
 phone.placeholder='+420 123 456 789'
 const status=node(form,'p')
 status.setAttribute('role','status')
 const save=node(form,'button','Zkontrolovat a zveřejnit')
 save.type='submit'
 let selected
 const prior=restore?.draft
 const revision=current?.revision||0
 readOrganizerDraft=()=>form.hidden||save.disabled||selected===undefined?null:{
  leader:selected,revision,name:name.value,phone:phone.value,email:email.value
 }
 function choice(id,label,person){
  const line=node(choices,'label'),radio=node(line,'input')
  radio.type='radio';radio.value=JSON.stringify(id);radio.name='web05leader'
  radio.checked=(!prior||prior.revision!==revision)&&!!current&&current.leader===id
  node(line,'span',label)
  const select=()=>{
   if(selected===id&&!form.hidden)return
   selected=id
   const old=id===null?(current?.leader===null?current:null):info.contacts.find(x=>x.leader===id)
   name.value=person||old?.name||''
   phone.value=old?.phone||'';email.value=old?.email||''
   form.hidden=false;heading.textContent=label;status.textContent=''
  }
  radio.onclick=select
  if(prior&&prior.revision===revision&&prior.leader===id){
   radio.checked=true;select()
   name.value=prior.name;phone.value=prior.phone;email.value=prior.email
   status.textContent='Rozepsaný kontakt byl obnoven. Změny nejsou zveřejněné.'
  }
 }
 const seen=new Set()
 for(const a of rows){
  if(a.role!=='leader'||seen.has(a.account)||!info.leaders.includes(a.account))continue
  seen.add(a.account)
  const club=data.teams.find(t=>t.team===a.team)
  choice(a.account,(a.name||a.account)+' · '+(club?.label||a.team),a.name)
 }
 choice(null,'Jiný pořadatel mimo vedoucí týmů','')
 if(prior&&form.hidden){
  for(const input of choices.querySelectorAll('input'))input.checked=!!current&&input.value===JSON.stringify(current.leader)
  node(box,'p','Kontakt nebo výběr vedoucích se změnil. Zkontroluj aktuální stav.')
 }
 if(restore&&typeof window!=='undefined')window.scrollTo({top:restore.y,behavior:'instant'})
 button(form,'Zrušit',()=>{eraseWorkspace();form.hidden=true;selected=undefined;loadWebContact(rows)})
 form.onsubmit=async e=>{
  e.preventDefault()
  if(epoch!==webEpoch||save.disabled||selected===undefined)return
  const draft={action:'publish',year,revision:current?.revision||0,leader:selected,name:name.value.trim(),phone:phone.value.trim(),email:email.value.trim(),confirmed:true}
  const approved=await HokejDialog.ask({
   scope:'Velín · '+year+' · TEST',title:'Zveřejnit kontakt pořadatele?',
   text:'Kontakt se zobrazí na testovacím webu v sekci Organizace turnaje a v pokynech pro týmy.',
   rows:[['Jméno',draft.name],['Telefon',displayOrganizerPhone(draft.phone)],['E-mail',draft.email]],
   consent:'Potvrzuji, že údaje lze zveřejnit.',ok:'Zveřejnit kontakt'
  })
  if(!approved||epoch!==webEpoch||save.disabled||!data||document.hidden||data.expires*1000<=Date.now())return
  eraseWorkspace()
  for(const field of box.querySelectorAll('input,button'))field.disabled=true
  try{
   await call(draft,path)
   if(epoch!==webEpoch)return
   HokejDialog.notify('Kontakt pořadatele byl zveřejněn v TESTU.')
   message('Kontakt byl uložen. Na webu se zobrazí po načtení stránky.')
   await loadWebContact(rows)
  }catch(err){
   if(epoch!==webEpoch)return
   if(err===403){resetWebContact();message('Změna není povolena.',true);return}
   if(err===409){message('Údaje se změnily. Obnov účty a zkontroluj výběr.',true);return}
   status.textContent=err===400?'Zkontroluj jméno, e-mail a telefon včetně + a předvolby.':'Uložení nelze potvrdit. Obnov účty a ověř kontakt.'
   for(const field of box.querySelectorAll('input,button'))field.disabled=false
  }
 }
 void checkpoint()
}

// Password opt-in is available only in the signed-in administrator's own profile.
let passwordDialog143=null
function close143(){
 if(!passwordDialog143)return
 const dialog=passwordDialog143
 passwordDialog143=null
 dialog.querySelector('form')?.reset()
 if(dialog.open)dialog.close()
 dialog.remove()
}
function password143(){
 if(!data?.roles.includes('admin')||passwordDialog143)return
 const account=data.account
 const d=passwordDialog143=node(document.body,'dialog')
 d.id='password143'
 d.style.cssText='box-sizing:border-box;width:min(420px,94vw);max-height:90vh;overflow:auto;background:#0d2136;color:#edf7ff;border:1px solid #5685a4;border-top:4px solid #80e6ce;border-radius:16px;padding:20px;margin:auto;font:16px/1.45 Arial'
 node(d,'h2','Moje heslo').id='title143'
 d.setAttribute('aria-labelledby','title143')
 node(d,'p','Původní klíč zůstane platný. Ulož si ho zvlášť. Nové heslo nahradí předchozí heslo a odhlásí ostatní zařízení.')
 const form=node(d,'form');form.method='dialog'
 function field(label,type,autocomplete){
  const l=node(form,'label',label),v=node(l,'input')
  v.style.cssText='display:block;width:100%;min-width:0;box-sizing:border-box;margin:5px 0 14px;padding:11px;background:#061626;color:white;border:1px solid #63859e;border-radius:8px;font-size:16px'
  v.type=type;v.autocomplete=autocomplete;v.required=true
  return v
 }
 const user=field('Jméno účtu','text','username');user.value=account;user.readOnly=true;user.name='username'
 const keyInput=field('Původní klíč správce (64 znaků)','password','off')
 const pass=field('Nové heslo (alespoň 15 znaků)','password','new-password')
 const again=field('Zopakuj nové heslo','password','new-password')
 pass.name='newPassword';again.name='confirmPassword'
 for(const i of [pass,again]){i.minLength=15;i.maxLength=128}
 const msg=node(d,'p','Použij jedinečnou větu. Heslo můžeš uložit do správce hesel.')
 msg.setAttribute('role','status');msg.style.color='#ffdf86'
 const save=node(form,'button','Uložit heslo');save.type='submit'
 const cancel=button(d,'Zavřít',close143)
 for(const b of [save,cancel])b.style.cssText='min-height:44px;width:100%;margin-top:8px;color:#071b30;background:#95dfef;border-radius:8px;font:bold 16px Arial'
 d.oncancel=e=>{e.preventDefault();close143()}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(save.disabled||data?.account!==account)return
  const original=keyInput.value.trim()
  const value=pass.value.normalize('NFC')
  if(!/^[a-f0-9]{64}$/.test(original)){msg.textContent='Zkontroluj původní klíč správce.';return}
  if([...value.trim()].length<15||value.trim()===original){msg.textContent='Zvol jiné heslo s alespoň 15 znaky.';return}
  if(value!==again.value.normalize('NFC')){msg.textContent='Hesla se neshodují.';return}
  save.disabled=true;keyInput.value='';msg.textContent='Ověřuji a ukládám…'
  try{
   const proofValue=await proof(account,value)
   if(!d.isConnected||data?.account!==account||document.hidden)return
   const response=await call({action:'password143',account,original,proof:proofValue},'/api/velin/auth')
   if(!response.saved)throw Error()
   form.reset();form.remove()
   msg.textContent='Heslo uloženo. Příště použij jméno účtu a heslo přes Přihlásit. Původní klíč dál funguje přes Přihlásit klíčem.'
   cancel.focus()
  }catch(err){
   msg.textContent=({401:'Přihlas se znovu.',403:'Zkontroluj původní klíč a oprávnění správce.',429:'Příliš mnoho pokusů. Počkej chvíli.'})[err]||'Uložení nelze potvrdit. Původní klíč zůstává platný.'
  }finally{save.disabled=false}
 }
 d.showModal();keyInput.focus()
}
const myPassword143=button(signed.querySelector('.syncBar'),'Moje heslo',password143)
myPassword143.hidden=true
accounts.before(myPassword143)

function hideAccounts(){
 close143();myPassword143.hidden=true
 resetWebContact()
 signed.open=false
 rowsCache=[]
 el('accountSummary').textContent=el('findAccount').value=el('stateFilter').value=el('pasteLink').value=el('secretTitle').textContent=''
 el('addUser').open=false
 role.selectedIndex=0;el('review').checked=false;role.onchange()
 el('authName').value=''
 clearTimeout(expiresTimer)
 login.hidden=signed.hidden=manage.hidden=el('secretBox').hidden=true
 el('issued').value=el('authCode').value=el('identity').textContent=el('newName').value=''
 el('accountList').replaceChildren();team.replaceChildren()
}
function identify(){
 refreshTop.hidden=false
 signed.hidden=false
 login.hidden=true
 accounts.hidden=!data.roles.includes('admin')
 myPassword143.hidden=accounts.hidden
 if(accounts.hidden)manage.hidden=true;else drawAccounts()
 el('identity').textContent=(data.name||data.account)+' · '+data.roles.map(r=>roles[r]).join(', ')+' · do '+new Date(data.expires*1000).toLocaleTimeString('cs-CZ')
 clearTimeout(expiresTimer)
 if(typeof window!=='undefined')expiresTimer=setTimeout(()=>{
  window.dispatchEvent(new Event('velin-session-expired'))
  sequence++;busy=false;issued=null;clear();login.hidden=false;message('Přihlášení vypršelo.',true)
 },Math.max(0,data.expires*1000-Date.now()))
}
function reveal(){
 if(!issued||document.hidden||root.hidden)return
 el('secretBox').hidden=false
 el('secretTitle').textContent=(issued.key?'Přihlašovací klíč pro ':'Pozvánka pro ')+issued.name
 el('secretHelp').textContent=issued.key?'Ulož klíč do správce hesel. Po zavření se už nezobrazí. Potom se přihlas.':'Platí jednou po dobu 24 hodin. Pošli odkaz soukromě jen ověřenému příjemci.'
 el('issued').value=issued.key||address+issued.name+'.'+issued.invite
 el('shareLink').hidden=!!issued.key||typeof navigator==='undefined'||!navigator.share
 el('copyKey').textContent=issued.key?'Kopírovat klíč':'Kopírovat odkaz'
 if(issued.key)login.hidden=true
}
el('shareLink').onclick=async()=>{
 if(!issued?.invite)return
 try{await navigator.share({title:'Hokej ZZS 2027',text:'Osobní pozvánka do Velínu pro '+issued.name+'. Otevři ji do 24 hodin na svém zařízení. Odkaz nepřeposílej.',url:el('issued').value})}
 catch(e){if(e.name!=='AbortError')message('Použij Kopírovat odkaz.',true)}
}
el('copyKey').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('issued').value);el('copyKey').textContent='Zkopírováno'}
 catch{el('issued').focus();el('issued').select();message('Zkopíruj označený kód ručně.')}
}
el('savedKey').onclick=()=>{
 const back=issued?.invite
 if(issued?.key){setupLogin();el('authName').value=issued.name}
 issued=null;el('issued').value='';el('secretBox').hidden=true
 if(back)return el('refreshAccounts').onclick()
}
let rowsCache=[],invitation=null
const address='https://hokej-app-test.habza.cz/velin-2027#pozvanka='
const stateNames={review:'Ke schválení',blocked:'Blokován',locked:'Dočasně uzamčen',active:'Aktivní',pending:'Čeká na aktivaci',expired:'Pozvánka vypršela',inactive:'Bez přístupu'}
const stateOf=a=>!a.active?'blocked':a.locked_until?'locked':a.state
function drawAccounts(){
 if(!data||manage.hidden)return
 const list=el('accountList');list.replaceChildren()
 const query=el('findAccount').value.toLowerCase().trim(),filter=el('stateFilter').value
 const count=s=>new Set(rowsCache.filter(a=>!s||stateOf(a)===s).map(a=>a.account)).size
 el('accountSummary').textContent=count()+' účtů · '+count('review')+' ke schválení · '+count('active')+' aktivních · '+count('pending')+' čeká na aktivaci · '+count('expired')+' prošlých pozvánek'
 for(const a of rowsCache){
  const state=stateOf(a),club=data.teams.find(t=>t.team===a.team)
  if(filter&&filter!==state||![a.account,a.name,roles[a.role],club?.label,a.team].join(' ').toLowerCase().includes(query))continue
  const row=node(list,'article');row.className='person';row.dataset.state=state
  node(row,'span',stateNames[state])
  node(row,'h4',a.name||a.account)
  if(a.name)node(row,'small','Přihlášení · '+a.account)
  row.dataset.key=JSON.stringify([a.account,a.role,a.team])
  const detailsName=node(row,'details')
  node(detailsName,'summary','Zobrazované jméno')
  const form=node(detailsName,'form');form.className='ops'
  const field=node(form,'input');field.value=a.name||'';field.placeholder='Jméno nebo přezdívka'
  field.maxLength=60;field.required=true;field.setAttribute('aria-label','Zobrazované jméno pro '+a.account)
  node(form,'button','Uložit jméno').type='submit'
  form.onsubmit=e=>{
   e.preventDefault()
   if(!field.value.trim()){field.focus();return}
   return auth('rename',{account:a.account,name:field.value.trim(),previous:a.name})
  }
  node(row,'div',[roles[a.role],club?.label||a.team].filter(Boolean).join(' · '))
  if(state==='pending'||state==='locked')node(row,'small',(state==='locked'?'Odemkne se ':'Platí do ')+new Date(1000*(a.locked_until||a.until_at)).toLocaleString('cs-CZ'))
  if(a.role==='leader'&&club?.status!=='confirmed')node(row,'small','Tým zatím nemá potvrzenou účast.')
  else if(a.role==='leader'&&data.tournament.phase!=='open')node(row,'small','Týmové úkoly se zpřístupní po otevření ročníku.')
  const tasks=data.items.filter(d=>a.role==='leader'?d.team===a.team&&(!d.responsible||d.responsible===a.account):d.responsible===a.account&&!d.team)
  if(tasks.length){
   const details=node(row,'details')
   node(details,'summary',(a.team?'Týmové':'Přidělené')+' úkoly · '+tasks.filter(d=>d.state==='verified').length+' z '+tasks.length+' ověřeno')
   const ul=node(details,'ul')
   for(const d of tasks)node(ul,'li',[d.label,labels[d.state]].join(' · '))
  }else node(row,'small','Zatím bez přidělených úkolů')
  if(a.role==='admin'||a.account===data.account)continue
  const ops=node(row,'div');ops.className='ops'
  if(state==='review'){
   const check=a.revision.slice(0,6).toUpperCase()
   node(row,'small','Ověř s příjemcem označení '+check+' přes známý kontakt.')
   button(ops,'Potvrdit účet',async()=>{
    const epoch=webEpoch
    if(await HokejDialog.ask({scope:'Správa účtů · TEST',title:'Povolit přístup?',ok:'Potvrdit účet',text:'Příjemce '+a.account+' potvrdil '+check+' přes ověřený kontakt? Přidělit přístup pro roli '+roles[a.role]+'?'})&&epoch===webEpoch&&row.isConnected&&data?.expires*1000>Date.now())return auth('approve',{account:a.account,revision:a.revision})
   })
  }
  if(state==='locked')button(ops,'Odemknout',()=>auth('unlock',{account:a.account}))
  for(const action of a.active?['reset','disable']:['reset']){
   const label=action==='reset'?(a.active?'Nová pozvánka':'Obnovit a pozvat'):'Zablokovat'
   button(ops,label,async()=>{
    const epoch=webEpoch
    if(await HokejDialog.ask({scope:'Správa účtů · TEST',title:label+'?',ok:label,color:'red',text:label+' pro '+a.account+'? Dosavadní heslo, pozvánka a všechna přihlášení přestanou platit.'+(action==='disable'?' Nedokončené úkoly se uvolní.':'')})&&epoch===webEpoch&&row.isConnected&&data?.expires*1000>Date.now())return auth(action,{account:a.account})
   })
  }
 }
 if(!list.children.length)node(list,'p','Tomuto výběru neodpovídá žádný účet.')
}
el('findAccount').oninput=el('stateFilter').onchange=drawAccounts
async function manual06(users=false){
 const target=users?refreshUsers:refreshTop
 if(target.disabled)return
 const report=(text,warn=false)=>{
  message(text,warn)
  if(users){usersStatus.textContent=text;usersStatus.classList.toggle('warn',warn)}
 }
 if(editing||busy||authBusy){
  report(editing?'Nejdřív dokonči úpravu úkolu.':'Právě probíhá aktualizace. Zkus to za chvíli.',true);return
 }
 notice='';spinning06(target,true);report('Obnovuji…')
 try{
  if(!await sync()){
   if(!refreshTop.hidden&&!document.hidden)report('Obnovení se nezdařilo. Zkontroluj připojení a zkus to znovu.',true)
   return
  }
  if(users){
   if(!data?.roles.includes('admin')||!await auth('accounts')){
    if(!refreshTop.hidden)report('Obnovení účtů se nezdařilo. '+note.textContent,true)
    return
   }
  }else if(data?.roles.includes('consultant')){
   if(!await consult06.refresh()){
    if(!refreshTop.hidden)message('Přehled se neobnovil. Zkontroluj zprávu u přehledu.',true)
    return
   }
  }
  if(data&&!refreshTop.hidden)report(updated06())
 }finally{spinning06(target,false)}
}
refreshUsers.onclick=()=>manual06(true)
function showAccounts(rows,restore=null){
 rowsCache=rows
 manage.hidden=false
 team.replaceChildren()
 team.add(new Option('Vyber potvrzený tým',''))
 for(const t of data.teams.filter(t=>t.status==='confirmed'))team.add(new Option(t.label,t.team))
 role.onchange()
 drawAccounts()
 if(restore){
  el('addUser').open=!!restore.inviteOpen
  for(const row of el('accountList').querySelectorAll('article')){
   const state=restore.expanded?.find(a=>a[0]===row.dataset.key)
   if(state)row.querySelectorAll('details').forEach((d,i)=>d.open=!!state[i+1])
  }
 }
 return loadWebContact(rows,restore)
}
function setupLogin(){
 refreshTop.hidden=true
 login.hidden=false
 el('keyLogin').hidden=!!invitation
 el('authName').readOnly=!!invitation
 if(invitation)el('authName').value=invitation.account
 el('authCode').autocomplete=invitation?'new-password':'current-password'
 el('authCode').minLength=invitation?15:1
 el('authCode').type='password'
 el('peek').textContent='Zobrazit heslo'
 el('welcome').textContent=invitation?'Vítej ve Velínu 2027':'Přihlášení do Velínu'
 el('entryHint').textContent=invitation?'Stačí si zvolit heslo s alespoň 15 znaky. Zkus několik slov s mezerami a nech si heslo uložit v prohlížeči.':'Při prvním přihlášení otevři odkaz od pořadatele.'
 el('enter').textContent=invitation?'Aktivovat a vstoupit':'Přihlásit'
 el('passwordLabel').textContent=invitation?'Zvol si heslo':'Heslo'
 el('cancelJoin').hidden=!invitation
 el('entryHelp').hidden=!!invitation
}
async function preview(){
 const link=invitation
 login.hidden=true
 message('Ověřuji pozvánku…')
 try{
  const card=await call({action:'preview',...link},'/api/velin/auth')
  if(link!==invitation||document.hidden||root.hidden||data)return
  setupLogin()
  message([roles[card.role],card.team,card.review?'Po nastavení hesla účet potvrdí pořadatel.':''].filter(Boolean).join(' · '))
  if(card.review)el('enter').textContent='Nastavit heslo'
 }catch(e){
  if(link!==invitation||document.hidden||root.hidden||data)return
  if(e===410){
   invitation=null;setupLogin();el('authName').value=link.account
   message('Odkaz už neplatí. Pokud sis heslo nastavil, přihlas se. Jinak požádej pořadatele o novou pozvánku.',true)
  }else message('Pozvánku se nepodařilo ověřit. Otevři za chvíli pozvánku znovu.',true)
 }
}
function parseLink(value){
 const match=value.startsWith(address)&&/^([a-z][a-z0-9_-]{2,31})\.([0-9a-f]{64})$/.exec(value.slice(address.length))
 if(!match)return false
 invitation={account:match[1],invite:match[2]}
 return true
}
el('peek').onclick=()=>{
 const input=el('authCode')
 input.type=input.type==='password'?'text':'password'
 el('peek').textContent=input.type==='password'?'Zobrazit heslo':'Skrýt heslo'
}
el('cancelJoin').onclick=()=>{invitation=null;el('authCode').value='';setupLogin();message('Přihlas se svým heslem.')}
el('openLink').onclick=()=>{
 const value=el('pasteLink').value.trim();el('pasteLink').value=''
 if(!parseLink(value))return message('Vlož celý osobní odkaz včetně části za znakem #.',true)
 el('authCode').value='';return preview()
}
async function proof(account,password){
 const {salt}=await call({action:'salt'},'/api/velin/auth')
 const utf=new TextEncoder()
 const secret=await crypto.subtle.importKey('raw',utf.encode(password.normalize('NFC')),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:utf.encode('velin-2027:'+salt+':'+account)},secret,256)
 return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('')
}
async function auth(action,fields={}){
 if(authBusy||busy){message('Probíhá aktualizace. Zkus akci znovu.',true);return}
 const exit=action==='logout'||action==='logoutAll'
 if(issued&&!exit){message('Nejdřív si ulož klíč nebo předej pozvánku.',true);return}
 const seq=++sequence
 authBusy=true
 const entering=['login','activate','join'].includes(action)
 if(exit){try{unsealOnExit13()}catch{} issued=null;clear()}
 else if(entering)resetWorkspace()
 message('Ověřuji…')
 try{
  if(typeof fields.password==='string'){
   const code=await proof(fields.account,fields.password)
   if(seq!==sequence||document.hidden)return
   delete fields.password
   fields.code=code
  }
  const result=await call({action,...fields},'/api/velin/auth')
  if(seq!==sequence)return
  if(result.signedIn||result.waiting)invitation=null
  if(result.waiting){
   setupLogin()
   message('Účet čeká na potvrzení. Pořadateli sděl označení '+result.check.toUpperCase()+'. Po schválení se přihlas zvoleným heslem.')
   return
  }
  if(document.hidden&&!result.key&&!result.invite)return
  if(result.key||result.invite){
   issued={...result,name:fields.account};reveal()
   manage.hidden=true;el('newName').value='';role.selectedIndex=0;el('review').checked=false;role.onchange()
   message(result.key?'Klíč je připravený.':'Pozvánka je připravená k předání.');return
  }
  if(result.accounts){showAccounts(result.accounts);message('Účty načteny.');return true}
  if(exit){if(invitation)await preview();else{setupLogin();message('Odhlášeno.')}return}
  if(result.renamed||result.disabled||result.unlocked||result.approved){
   authBusy=false
   await el('refreshAccounts').onclick()
   return
  }
  manage.hidden=true;notice=result.disabled?'Účet byl zablokován.':''
  authBusy=false;await sync(undefined,entering)
 }catch(e){
  if(seq!==sequence)return
  if(e===401&&action==='accounts'){end06();return}
  if(e===401||exit){clear();setupLogin();if(action==='login')el('authName').value=fields.account}
  if(e===410){
   invitation=null;setupLogin()
   message('Odkaz už neplatí. Pokud sis heslo nastavil, přihlas se. Jinak požádej pořadatele o novou pozvánku.',true);return
  }
  if(e===409&&action==='join'){message('Na tomto zařízení je někdo přihlášený. Odhlas ho a znovu otevři pozvánku.',true);return}
  message(exit?'Odhlášení se nepodařilo potvrdit. Obnov připojení a zkus to znovu.':
   ({400:'Zkontroluj jméno, roli a tým.',401:'Přístup se nepodařilo ověřit. Zkontroluj jméno a heslo. Po osmi chybných pokusech počkej pět minut.',403:'Chybí oprávnění.',409:'Účet už existuje nebo ho nelze změnit.',429:'Příliš mnoho pokusů. Počkej minutu.'})[e]||'Akci se nepodařilo potvrdit. Při ztrátě kódu si vyžádej novou pozvánku.',true)
 }finally{authBusy=false;void checkpoint()}
}
function enter(action){
 const code=el('authCode').value.trim()
 el('authCode').value=''
 return auth(action,{account:el('authName').value.trim(),code})
}
el('keyLogin').onclick=()=>enter('login')
el('entryHelp').before(el('keyLogin'))
login.onsubmit=async e=>{
 e.preventDefault()
 const account=el('authName').value.trim().toLowerCase(),password=el('authCode').value
 if(invitation&&password.trim().length<15)return message('Použij alespoň 15 znaků. Pomůže věta z více slov.',true)
 if(!/^[a-z][a-z0-9_-]{2,31}$/.test(account))return message('Zkontroluj jméno účtu z pozvánky.',true)
 el('enter').disabled=true
 try{await auth(invitation?'join':'login',{...invitation,account,password})}
 finally{el('enter').disabled=false;el('authCode').value=''}
}
el('activate').onclick=()=>{if(login.reportValidity())return enter('activate')}
for(const id of ['logout','logoutAll'])el(id).onclick=()=>auth(id)
accounts.onclick=()=>{if(manage.hidden)return auth('accounts');resetWebContact();manage.hidden=true}
const role=el('newRole')
for(const [id,title] of Object.entries(roles))if(id!=='admin')role.add(new Option(title,id))
role.onchange=()=>{team.hidden=role.value!=='leader';team.required=!team.hidden
 el('review').disabled=role.value==='consultant'
 if(el('review').disabled)el('review').checked=true
}
team.onchange=()=>{
 if(!team.value||el('newName').value)return
 const slug=team.value.toLowerCase().normalize('NFD').replace(/[^a-z0-9_-]/g,'').slice(0,24)
 if(slug)el('newName').value='vedouci-'+slug
}
el('inviteForm').onsubmit=e=>{
 e.preventDefault()
 return auth('invite',{account:el('newName').value.trim(),role:role.value,review:!!el('review').checked,team:role.value==='leader'?team.value:null})
}
// WEB 05d. One encrypted snapshot per tab. Never persist credentials, invitations,
// account lists or server responses. The key is available only in the active session.
const slot='velin:2027:05d'
let key=null,keySession=null,generation=0,opening=false,haveY=false
function eraseWorkspace(){
 generation++
 try{sessionStorage.removeItem(slot);sessionStorage.removeItem(slot+':y')}catch{}
}
function resetWorkspace(){
 key=keySession=null;opening=false;eraseWorkspace()
}
function stored(){
 try{
  const raw=sessionStorage.getItem(slot)
  if(!raw)return null
  const record=JSON.parse(raw)
  if(record.until>Date.now()&&raw.length<1000000)return record
 }catch{}
 eraseWorkspace()
 return null
}
function rememberY(){
 if(!haveY||!data||root.hidden||panel.hidden||document.hidden)return
 try{sessionStorage.setItem(slot+':y',String(window.scrollY))}catch{}
}
async function checkpoint(){
 if(!key||!data||document.hidden||opening||issued||authBusy||invitation||root.hidden||panel.hidden)return
 const v=captureView()
 if(!v||v.expires*1000<=Date.now())return
 const id=++generation
 try{
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const bytes=new TextEncoder().encode(JSON.stringify({...v,drafts:[...v.drafts]}))
  const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes))
  if(generation!==id)return
  let text=''
  for(let i=0;i<sealed.length;i+=8192)text+=String.fromCharCode(...sealed.subarray(i,i+8192))
  sessionStorage.setItem(slot,JSON.stringify({until:v.expires*1000,iv:[...iv],body:btoa(text)}))
  haveY=true;rememberY()
 }catch{
  if(id===generation){eraseWorkspace();message('Koncept se nepodařilo uchovat pro návrat na stránku.',true)}
 }
}
async function unlockWorkspace(fresh,secret,seq){
 const record=stored()
 try{
  if(!/^[a-f0-9]{64}$/.test(secret))throw Error()
  const bytes=Uint8Array.from(secret.match(/../g),s=>parseInt(s,16))
  const k=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
  if(seq!==sequence)return
  key=k;keySession=secret
  if(!record||invitation||paused)return
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv)},k,
   Uint8Array.from(atob(record.body),c=>c.charCodeAt(0)))
  if(seq!==sequence)return
  const v=JSON.parse(new TextDecoder().decode(plain))
  if(!sameAccess(v,fresh)||v.expires*1000<=Date.now())throw Error()
  v.drafts=new Map(v.drafts)
  const y=sessionStorage.getItem(slot+':y')
  if(y!==null&&Number.isFinite(+y))v.y=Math.max(0,+y)
  paused=v
 }catch{
  if(seq===sequence)eraseWorkspace()
 }
}
function watchWorkspace(auto){
 const later=()=>queueMicrotask(checkpoint)
 for(const name of ['input','change','click'])root.addEventListener(name,later)
 root.addEventListener('toggle',later,true)
 addEventListener('scroll',rememberY,{passive:true})
 addEventListener('pagehide',()=>{
  if(data){sequence++;busy=false;pauseView()}
  // A page in the back/forward cache must also recheck the newest snapshot.
  if(stored()){forgetView();key=keySession=null;opening=true}
 })
 if(auto&&!invitation&&!location.hash){
  opening=!!stored()
  show(true)
 }
}

let paused=null, pauseTimer
function forgetView(){
 paused=null
 clearTimeout(pauseTimer)
}
function sameAccess(a,b){
 return a.account===b.account&&a.expires===b.expires&&a.manager===b.manager&&
  a.year===b.tournament.year&&a.roles===JSON.stringify([...b.roles].sort())
}
// Pouze v paměti záložky. Po návratu čteme účty i oprávnění znovu.
function rememberAccounts(){
 if(returningAccounts)return returningAccounts
 if(manage.hidden||!data?.roles.includes('admin'))return null
 const expanded=[...el('accountList').querySelectorAll('article')].map(row=>
  [row.dataset.key,...[...row.querySelectorAll('details')].map(d=>d.open)]).filter(row=>row.slice(1).some(Boolean))
 return {expanded,inviteOpen:el('addUser').open,query:el('findAccount').value,filter:el('stateFilter').value,draft:readOrganizerDraft?.()||null}
}
async function restoreAccounts(v){
 const saved=v.accountsView
 if(!saved||!data?.roles.includes('admin'))return
 const epoch=webEpoch
 returningAccounts=saved
 saved.y??=v.y
 try{
  const result=await call({action:'accounts'},'/api/velin/auth')
  if(epoch!==webEpoch||document.hidden||!data||!sameAccess(v,data)||data.expires*1000<=Date.now()||authBusy)return
  el('findAccount').value=saved.query
  el('stateFilter').value=saved.filter
  await showAccounts(result.accounts,{...saved,y:saved.y??v.y})
 }catch{
  if(epoch===webEpoch)message('Správu účtů nelze obnovit. Otevři ji znovu.',true)
 }finally{
  if(returningAccounts===saved)returningAccounts=null
  if(epoch===webEpoch&&!document.hidden)void checkpoint()
 }
}
function captureView(){
 const form=editing?list.querySelector('form'):null
 const id=form?.closest('article')?.dataset.id
 const task=id&&data.items.find(d=>d.id===id)
 const view=data&&!root.hidden&&!panel.hidden&&!authBusy&&!invitation?{
  account:data.account,expires:data.expires,manager:data.manager,year:data.tournament.year,
  roles:JSON.stringify([...data.roles].sort()),y:typeof window!=='undefined'?window.scrollY:0,
  openDuty,drafts,detailHeight:thread?.container.offsetHeight,
  page07:dashboard.current(),financeTab07:economics.currentTab(),consultTab07:consult06.currentTab(),accountsView:rememberAccounts(),signed:signed.open,groups:el('groupOverview').open,people:el('peopleOverview').open,
  search:search.value,scope:scope.value,order:el('taskOrder').value,timeline06d,
  group:el('groupFilter').value,person:selectedPerson,
  bulk:bulk.hidden?null:{who:bulkWho.value,group:bulkGroup.value,items:[...chosen],warning:el('bulkWarning').textContent},
  draft:task?{id,version:task.version,who:form.querySelector('select')?.value,
   group:form.querySelector('input')?.value,reason:form.querySelector('textarea')?.value}:null
 }:null
 return view
}
function pauseView(){
 window.dispatchEvent(new Event('velin-session-pausing'))
 const view=captureView()
 const pending=view||(!data&&!authBusy?paused:null)
 clear(true)
 if(pending&&pending.expires*1000>Date.now()){
  paused=pending
  pauseTimer=setTimeout(()=>{forgetView();resetWorkspace()},pending.expires*1000-Date.now())
 }
}
function resumeView(){
 const v=paused
 forgetView()
 if(!v||!sameAccess(v,data)||v.expires*1000<=Date.now()){render();return}
 openDuty=v.openDuty;drafts=v.drafts
 dashboard.select(v.page07??0)
 signed.open=v.signed
 el('groupOverview').open=v.groups
 el('peopleOverview').open=v.people
 timeline06d=!!v.timeline06d;search.value=v.search;scope.value=v.scope;el('taskOrder').value=v.order
 selectedPerson=v.person
 groupMenu()
 el('groupFilter').value=v.group
 const writable=['open','draft'].includes(data.tournament.phase)
 if(v.bulk&&data.manager&&writable){
  bulk.hidden=false;pick.setAttribute('aria-expanded','true')
  bulkGroup.value=v.bulk.group
  if(v.bulk.who)bulkWho.add(new Option('',v.bulk.who,true,true))
  for(const [id,version] of v.bulk.items)chosen.set(id,version)
  el('bulkWarning').textContent=v.bulk.warning
 }else if(v.bulk)notice='Přiřazení už není dostupné.'
 render(v)
 // Only reopen the section after refreshing the role and tournament phase.
 if(v.page07===4&&dashboard.current()===4&&writable&&data.manager)
  el('teams06').querySelector('[data-beds]')?.click()
 if(thread&&v.detailHeight){
  thread.container.style.boxSizing="border-box"
  thread.container.style.minHeight=v.detailHeight+"px"
 }
 const d=v.draft
 if(d){
  const task=data.items.find(t=>t.id===d.id)
  const row=[...list.querySelectorAll('article')].find(r=>r.dataset.id===d.id)
  const target=data.people.some(p=>p.id===d.who&&(task?.audience==='crew'||['organizer','admin'].includes(p.role)))
  if(writable&&data.manager&&row&&task?.version===d.version&&d.reason===undefined&&eligible(task)&&(!d.who||target||d.who===task.responsible)){
   edit(row,task,true)
   row.querySelector('form select').value=d.who
   const field=row.querySelector('form input');field.value=d.group;groupPicker(field,task)
  }else if(writable&&data.manager&&row&&task?.version===d.version&&d.reason!==undefined&&task.state==='submitted'&&
    (task.team===null||(data.tournament.phase==='open'&&task.teamStatus==='confirmed'))){
   returnForm(row,task,true)
   row.querySelector('form textarea').value=d.reason
  }else notice='Úkol nebo oprávnění se změnily. Zkontroluj aktuální stav.'
 }
 if(typeof window!=='undefined')window.scrollTo({top:v.y,behavior:'instant'})
 if(v.accountsView)void restoreAccounts(v)
}
function clear(keep=false){
 dismissGroup07()
 refreshTop.hidden=true;usersStatus.textContent=''
 spinning06(refreshTop,false);spinning06(refreshUsers,false)
 if(!keep)matches10.reset()
 dashboard.reset()
 months07.replaceChildren()
 economics.reset()
 registry.reset()
 consult06.reset()
 window.HokejDialog?.dismiss()
 if(!keep)resetWorkspace()
 haveY=false
 forgetThreads()
 forgetView()
 closeBulk()
 resetPeople()
 hideAccounts()
 data=null;editing=false;panel.hidden=true;list.replaceChildren()
 el('progressSummary').replaceChildren();el('groupChoices').replaceChildren();el('groupFilter').replaceChildren()
 el('groupFilter').value=''
 el('groupCards').replaceChildren();el('groupOverview').open=false;el('groupOverview').hidden=true
 timeline06d=false;el('taskOrder').value='due'
 el('syncEvent').textContent=el('syncCount').textContent=search.value=scope.value=''
}
function edit(row,d,resuming=false){
 if(editing||(busy&&!resuming))return
 editing=true
 const form=node(row,'form');form.className='ops'
 const who=node(form,'select');who.setAttribute('aria-label','Odpovědná osoba')
 who.add(new Option('Bez přiřazení',''))
 for(const id of new Set(data.people.filter(p=>d.audience==='crew'||['organizer','admin'].includes(p.role)).map(p=>p.id)))who.add(new Option(person(id,true),id))
 if(d.responsible&&![...who.options].some(o=>o.value===d.responsible))who.add(new Option('Neaktivní účet',d.responsible))
 who.value=d.responsible||''
 const group=node(form,'input');group.placeholder='Pracovní skupina';group.setAttribute('aria-label',group.placeholder)

 group.maxLength=80;group.value=d.workgroup||'';groupPicker(group,d)
 node(form,'button','Uložit').type='submit'
 button(form,'Zrušit',()=>{editing=false;render();sync()})
 form.onsubmit=e=>{
  e.preventDefault();editing=false
  sync({action:'assign',id:d.id,version:d.version,account:who.value||null,group:resolveGroup07(group.value)})
 }
 if(!resuming)who.focus()
}
const fold=s=>(s||'').trim().normalize('NFC').toLocaleLowerCase('cs')
// Search tolerates omitted accents. Keep group and identity keys unchanged.
const taskText=s=>fold(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const clearFilters=button(el('taskFilters'),'Zrušit filtry',()=>{
 if(editing||!data)return
 selectedPerson='';search.value=scope.value=el('groupFilter').value=''
 render();search.focus()
})
clearFilters.id='clear07'
const tools07=node(panel,'div');tools07.id='tools07'
list.before(tools07)
const count07=el('syncCount')
tools07.append(count07)
const months07=node(tools07,'select')
months07.setAttribute('aria-label','Přejít na měsíc')
months07.onchange=()=>{
 const target=list.querySelectorAll('.month06d')[months07.selectedIndex-1]
 if(!target)return
 months07.selectedIndex=0
 target.focus({preventScroll:true});target.scrollIntoView({block:'start'})
}
button(tools07,'↑ Filtry',()=>{
 el('progressSummary').scrollIntoView({block:'start'})
 search.focus({preventScroll:true})
})
function person(id,withId=false){
 const name=data.people.find(p=>p.id===id)?.name
 return name?(withId?name+' ('+id+')':name):id
}
const catalog07=new Map(workgroups07)
const icons07=['👑','💰','🛏️','🏒','📋','🌐','🛡️','⚙️','⏱️','📊','🏟️','📸','🎙️']
const groupIcons=new Map(workgroups07.map(([,name],i)=>[fold(name),icons07[i]]))
function suggestion(d){
 return d.team===null&&!d.workgroup?catalog07.get(d.area):null
}
function groupPicker(input,task){
 const single=!!task
 let select=input.previousElementSibling
 if(!select?.classList.contains('picker07')){
  select=document.createElement('select');select.className='picker07'
  select.setAttribute('aria-label',single?'Pracovní skupina':'Společná pracovní skupina')
  input.before(select)
  input.removeAttribute('list');input.setAttribute('aria-label','Název vlastní skupiny')
  input.placeholder='Název vlastní skupiny';input.pattern='.*\\S.*'
 }
 const custom=!input.hidden&&select.value==='new'
 select.replaceChildren(new Option(single?'Bez skupiny':'Ponechat skupinu',''))
 const proposed=single&&suggestion(task)
 for(const name of groups())select.add(new Option(groupLabel07(name)+(name===proposed?' · návrh':''),'g:'+fold(name)))
 select.add(new Option('＋ Vlastní skupina','new'))
 select.value=custom?'new':input.value?'g:'+fold(input.value):''
 if(select.selectedIndex<0)select.value='new'
 input.hidden=select.value!=='new'
 input.required=single&&!input.hidden
 select.onchange=()=>{
  input.hidden=select.value!=='new'
  input.required=single&&!input.hidden
  input.value=groups().find(name=>'g:'+fold(name)===select.value)||''
  if(!input.hidden)input.focus()
  if(!single)updateBulk()
  void checkpoint()
 }
}
function profile07(original){
 return (data?.profiles||[]).find(p=>fold(p.original)===fold(original))
}
function groupLabel07(original){return profile07(original)?.name||original}
function resolveGroup07(value){
 const key=fold(value)
 return groups().find(g=>fold(g)===key||fold(groupLabel07(g))===key)||value.trim()||null
}
let dismissGroup07=()=>{}
const eligibleStaff07=p=>['admin','organizer','crew','sport','finance'].includes(p.role)
function openGroup07(original){
 if(!data?.manager||editing||authBusy||busy)return
 const source=data,profile=profile07(original),name=groupLabel07(original)
 const writable=['open','draft'].includes(source.tournament.phase)
 const tasks=source.items.filter(d=>fold(d.workgroup)===fold(original)).sort(byDeadline)
 const late=tasks.filter(d=>deadline(d)==='late').length
 const staff=[...new Set(source.people.filter(eligibleStaff07).map(p=>p.id))]
 const dialog=node(document.body,'dialog');dialog.className='groupDialog07';dialog.setAttribute('aria-labelledby','profileTitle07')
 const head=node(dialog,'div');head.className='headG3'
 const title=node(head,'div')
 node(title,'small','VELÍN · PRACOVNÍ SKUPINA · TEST')
 node(title,'h2',name).id='profileTitle07'
 let url,saving=false
 function close(){
  if(!dialog.isConnected)return
  if(url)URL.revokeObjectURL(url)
  if(dialog.open)dialog.close()
  dialog.remove();document.documentElement.classList.remove('hz5locked')
  dismissGroup07=()=>{}
 }
 dismissGroup07=close
 const cancel=button(head,'×',close);cancel.setAttribute('aria-label','Zavřít')
 dialog.oncancel=e=>{e.preventDefault();if(!saving)close()}
 const body=node(dialog,'div');body.className='bodyG3'
 const panel=node(body,'div');panel.className='statsG3'
 for(const [label,num] of [['Úkoly',tasks.length],['Ověřeno',tasks.filter(d=>d.state==='verified').length],['Po termínu',late]]){
  const cell=node(panel,'div');node(cell,'small',label);node(cell,'strong',num)
  if(label==='Po termínu'&&num)cell.className='lateG3'
 }
 const controls=node(body,'fieldset');controls.disabled=!writable
 let rename
 if(!groupIcons.has(fold(original))){
  rename=node(node(controls,'label','Název vlastní skupiny'),'input')
  rename.value=name;rename.maxLength=80
 }
 const lead=node(node(controls,'label','Vedoucí skupiny'),'select')
 lead.add(new Option('Bez vedoucího',''))
 for(const id of staff)lead.add(new Option(person(id,true),id))
 lead.value=profile?.lead||''
 const team=node(controls,'details'),summary=node(team,'summary')
 const choices=node(team,'div');choices.className='membersG3'
 const checks=staff.map(id=>{
  const label=node(choices,'label')
  const box=node(label,'input');box.type='checkbox';box.value=id;box.checked=!!profile?.members.includes(id)
  node(label,'span',person(id,true));return box
 })
 const members=()=>checks.filter(c=>c.checked&&c.value!==lead.value).map(c=>c.value)
 function update(){
  for(const c of checks)c.disabled=c.value===lead.value
  summary.textContent='Členové ('+members().length+')'+(members().length?' · '+members().map(id=>person(id)).join(', '):'')
 }
 team.onchange=lead.onchange=update;update()
 if(profile&&[profile.lead,...profile.members].some(id=>id&&!staff.includes(id)))
  node(body,'p','Neaktivní účty už nelze vybrat. Uložením je ze skupiny odstraníš.').className='lateG3'
 node(body,'p','Vedoucí je součástí skupiny. Složení skupiny nemění řešitele úkolů ani přístupová práva.')
 node(body,'h3','Povinnosti skupiny')
 const list=node(body,'div');list.className='dutiesG3'
 const date=d=>d.due?d.due.split('-').reverse().join('. '):'Bez termínu'
 const owner=d=>d.responsible?person(d.responsible):'Bez řešitele'
 const state=d=>labels[d.state]||d.state
 let dirty=false,opened=null
 const roster=profile?[profile.lead,...profile.members].filter(id=>id&&staff.includes(id)):[]
 const allowed=(d,id)=>roster.includes(id)&&source.people.some(p=>p.id===id&&(d.audience==='crew'||['admin','organizer'].includes(p.role)))
 const vacant=tasks.filter(d=>eligible(d)&&!d.responsible)
 const batch=vacant.filter(d=>allowed(d,profile?.lead))
 function feedback(text){note.textContent=text}
 async function assignFromGroup(rows,target,mode){
  if(!writable||!rows.length||saving||dirty||!current()||busy||authBusy||editing){
   feedback(dirty?'Nejdřív ulož změny skupiny.':'Obnov přehled a otevři skupinu znovu.');return
  }
  const many=mode==='lead'
  const reset=rows.filter(d=>d.state!=='open').length
  const warning=reset?' Do stavu Čeká se vrátí '+reset+' úkolů. U vrácených úkolů se vymaže důvod vrácení.':''
  const yes=await HokejDialog.ask({article:many,scope:'Velín · TEST · '+name,
   title:many?'Přiřadit úkoly vedoucímu?':'Změnit řešitele?',
   text:(many?'Vedoucí skupiny '+person(target,true)+' převezme jen níže uvedené úkoly bez řešitele. Obsazené úkoly zůstanou beze změny.':rows[0].label)+warning,
   rows:many?rows.map(d=>[date(d),d.label]):[['Dosavadní řešitel',owner(rows[0])],['Nový řešitel',person(target,true)]],
   ok:many?'Přiřadit ('+rows.length+')':'Potvrdit přiřazení',cancel:'Zrušit'})
  if(!dialog.isConnected)return
  document.documentElement.classList.add('hz5locked')
  if(!yes)return
  if(!current()||dirty||busy||saving||authBusy||editing){feedback('Podklady se změnily. Obnov přehled.');return}
  const y=body.scrollTop
  saving=true;cancel.disabled=save.disabled=controls.disabled=true
  feedback('Ukládám přiřazení…')
  try{
   const result=await call({action:'groupAssign',mode,target,account:source.account,rev:profile.rev,items:rows.map(d=>[d.id,d.version,d.workgroup])})
   if(!dialog.isConnected)return
   close()
   notice='Přiřazeno úkolů · '+result.saved
   HokejDialog.notify(notice)
   if(await sync()&&data?.manager&&data.account===source.account&&el('groupOverview').open&&!document.querySelector('dialog[open]')){
    openGroup07(original)
    const next=document.querySelector('.groupDialog07 .bodyG3')
    if(next)next.scrollTop=y
   }
  }catch(e){
   if(!dialog.isConnected)return
   if(e===401||e===403){close();await sync();return}
   feedback(e===409?'Nic se neuložilo. Úkoly nebo skupina se změnily. Zavři detail a obnov přehled.':'Výsledek se nepodařilo ověřit. Obnov přehled.')
  }finally{saving=false;cancel.disabled=save.disabled=controls.disabled=false}
 }
 const tools=node(body,'div');tools.className='batchG4'
 if(writable&&vacant.length){
  if(batch.length&&batch.length<=100){
   button(tools,'Přiřadit vedoucímu ('+batch.length+')',()=>assignFromGroup(batch,profile.lead,'lead'))
   node(tools,'small','Pouze neobsazené úkoly · '+person(profile.lead)+(batch.length<vacant.length?' · Mimo oprávnění vedoucího '+(vacant.length-batch.length):''))
  }else node(tools,'small',!profile?.lead?'Pro hromadné přiřazení nejdřív ulož vedoucího skupiny.':batch.length?'Vyber nejvýše 100 úkolů v seznamu.':'Vedoucí nemá oprávnění k neobsazeným úkolům.')
 }
 function expand(d,row,toggle){
  if(saving)return
  const previous=opened
  if(previous){previous.toggle.setAttribute('aria-expanded','false');previous.box.remove();opened=null}
  if(previous?.toggle===toggle)return
  const box=node(row,'section');box.className='taskG4'
  opened={box,toggle};toggle.setAttribute('aria-expanded','true')
  const info=node(box,'div','Načítám podrobnosti…');info.setAttribute('role','status')
  const form=node(box,'div');form.className='assignG4'
  const candidates=roster.filter(id=>id!==d.responsible&&allowed(d,id))
  if(dirty)node(form,'small','Nejdřív ulož změny skupiny.')
  else if(writable&&eligible(d)&&candidates.length){
   const select=node(form,'select');select.setAttribute('aria-label','Nový řešitel')
   select.add(new Option('Vyber řešitele…',''))
   for(const id of candidates)select.add(new Option(person(id,true)+(id===profile.lead?' · vedoucí':''),id))
   const apply=button(form,'Přiřadit',()=>assignFromGroup([d],select.value,'single'))
   apply.disabled=true
   select.onchange=()=>apply.disabled=!select.value
  }else node(form,'small',!writable||!eligible(d)?'Tento úkol je pouze ke čtení.':!roster.length?'Nejdřív ulož vedoucího nebo členy skupiny.':'Ve skupině není další oprávněný řešitel.')
  if(d.return_reason)node(box,'p','Důvod vrácení · '+d.return_reason)
  call({action:'detail',account:source.account,id:d.id,before:null}).then(detail=>{
   if(!box.isConnected)return
   if(!current()||detail.version!==d.version){form.remove();info.textContent='Úkol se změnil. Obnov přehled.';return}
   info.replaceChildren()
   for(const [title,value] of [['Postup',detail.instructions],['Cíl',detail.goal],['Tip',detail.tip]]){
    if(value){node(info,'b',title);node(info,'p',value)}
   }
   if(!info.childElementCount)info.textContent='Úkol nemá doplňující pokyny.'
   const events=detail.events.filter(e=>e.body).slice(0,3)
   if(events.length){
    node(info,'b','Poslední poznámky')
    for(const e of events)node(info,'p',e.author+' · '+e.body)
   }
  }).catch(e=>{
   if(!box.isConnected)return
   if(e===401||e===403){close();void sync();return}
   info.textContent='Podrobnosti se nepodařilo načíst. Zavři a znovu otevři úkol.'
  })
 }
 if(tasks.length){
  const header=node(list,'header')
  for(const label of ['Úkol','Řešitel','Termín','Stav'])node(header,'span',label)
 }else node(list,'p','Skupina zatím nemá přiřazené úkoly.')
 list.before(tools)
 for(const d of tasks){
  const row=node(list,'div')
  const toggle=button(row,'',()=>expand(d,row,toggle));toggle.className='rowG4'
  toggle.setAttribute('aria-expanded','false')
  node(toggle,'b',d.label);node(toggle,'span',owner(d))
  const due=node(toggle,'span',date(d));due.className='dueG4 '+deadline(d)
  const status=node(toggle,'span',state(d));status.className='statusG4 '+d.state
  if(deadline(d)==='late')due.textContent+=' · Po termínu'
 }
 const foot=node(dialog,'div');foot.className='footG3'
 const note=node(foot,'span');note.setAttribute('role','status')
 const current=()=>dialog.isConnected&&data===source&&!document.hidden&&source.expires*1000>Date.now()
 const pdf=button(foot,'Povinnosti do PDF',async()=>{
  if(!current()){note.textContent='Obnov přehled a otevři skupinu znovu.';return}
  pdf.disabled=true;note.textContent='Připravuji PDF…'
  const paper=node(document.body,'div');paper.className='print07 groupPrint07';paper.setAttribute('aria-hidden','true')
  try{
   await document.fonts.ready
   if(!current())return
   const report=tournamentPaper07(paper,{title:'POVINNOSTI SKUPINY',event:name,dates:'Kapka Resort 2027   /   19.–21. dubna 2027'})
   report.cards([['ÚKOLY',tasks.length,'blue07'],['OVĚŘENO',tasks.filter(d=>d.state==='verified').length,'green07'],['PO TERMÍNU',late,late?'red07':'blue07']])
   report.note('Vedoucí skupiny · '+(profile?.lead&&staff.includes(profile.lead)?person(profile.lead):'Neurčen'))
   report.table('Povinnosti',['Úkol','Řešitel','Termín','Stav'],tasks.map(d=>[d.label,owner(d),date(d),deadline(d)==='late'?[state(d)+' · Po termínu','red07']:state(d)]))
   const people=(profile?.members||[]).filter(id=>staff.includes(id))
   report.table('Členové skupiny',['Jméno','Počet úkolů'],people.map(id=>[person(id),tasks.filter(d=>d.responsible===id).length]))
   const slug=taskText(name).replace(/[^a-z0-9]+/g,'-').slice(0,55)
   const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-skupina-'+slug+'-TEST.pdf',current)
   if(!file||!current())return
   url=URL.createObjectURL(file)
   const link=node(foot,'a','Stáhnout PDF');link.href=url;link.download=file.name
   pdf.replaceWith(link);note.textContent='';link.focus()
  }catch{note.textContent='PDF se nepodařilo připravit.'}
  finally{paper.remove();pdf.disabled=false;if(!current())note.textContent='Otevři skupinu znovu.'}
 })
 pdf.disabled=!tasks.length
 const save=button(foot,'Uložit skupinu',async()=>{
  if(saving||!writable)return
  if(!current()||busy||editing||authBusy){note.textContent='Obnov přehled a otevři skupinu znovu.';return}
  const label=rename?rename.value.trim():name
  if(!label||['bez skupiny','všechny skupiny'].includes(fold(label))||groups().some(g=>fold(g)!==fold(original)&&[fold(g),fold(groupLabel07(g))].includes(fold(label)))){
   note.textContent='Zadej jedinečný název skupiny.';rename?.focus();return
  }
  saving=true;save.disabled=cancel.disabled=controls.disabled=true;note.textContent='Ukládám…'
  try{
   await call({action:'saveGroup',account:source.account,original,name:label,lead:lead.value||null,members:members(),rev:profile?.rev||0})
   if(!dialog.isConnected)return
   close();notice='Skupina uložena.';HokejDialog.notify(notice);await sync()
  }catch(e){
   if(!dialog.isConnected)return
   if(e===401||e===403){close();await sync();return}
   note.textContent=e===409?'Změna se neuložila. Obnov přehled a zkontroluj členy.':e===422?'Název už používá jiná skupina.':'Uložení se nepodařilo ověřit. Obnov přehled.'
  }finally{saving=false;save.disabled=cancel.disabled=controls.disabled=false}
 })
 save.hidden=!writable
 controls.oninput=()=>{
  dirty=true
  for(const b of body.querySelectorAll('.batchG4 button,.assignG4 select,.assignG4 button'))b.disabled=true
  if(url){URL.revokeObjectURL(url);url=null;foot.querySelector('a')?.replaceWith(pdf)}
  pdf.disabled=true;note.textContent='Před exportem ulož změny.'
 }
 dialog.showModal();document.documentElement.classList.add('hz5locked')
}

function groups(){
 const unique=new Map((data.profiles||[]).map(p=>[fold(p.original),p.original]))
 for(const d of data.items)if(d.workgroup)unique.set(fold(d.workgroup),d.workgroup)
 const names=[...unique.values()].filter(g=>!groupIcons.has(fold(g))).sort((a,b)=>a.localeCompare(b,'cs'))
 return [...catalog07.values(),...names]
}
function groupMenu(){
 const select=el('groupFilter'),choices=el('groupChoices'),previous=select.value
 const options=groups()
 select.replaceChildren();choices.replaceChildren()
 select.add(new Option('Všechny skupiny',''))
 for(const g of options){
  select.add(new Option(groupLabel07(g),'g:'+fold(g)))
  node(choices,'option').value=groupLabel07(g)
 }
 select.add(new Option('Bez skupiny','none'))
 select.value=[...select.options].some(o=>o.value===previous)?previous:''
 select.hidden=!options.length
 return select.value
}
let renderedDay=''
const pragueDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(new Date())
function days(d){
 if(!d.due||['verified','skipped'].includes(d.state))return null
 const delta=(Date.parse(d.due)-Date.parse(renderedDay))/86400000
 return Number.isInteger(delta)?delta:null
}
function deadline(d){
 const n=days(d)
 return n===null?'':n<0?'late':n===0?'today':n<=7?'soon':''
}
function progress(parent,rows){
 const total=rows.filter(d=>d.state!=='skipped').length
 const done=rows.filter(d=>d.state==='verified').length
 node(parent,'strong',total?'Ověřeno '+done+' z '+total+' · '+Math.round(done/total*100)+' %':'Bez úkolů k ověření')
 const meter=node(parent,'progress');meter.max=total||1;meter.value=done;meter.setAttribute('aria-hidden','true')
}
// For staff the API already restricts non-team rows to this account and omits the owner ID.
const myKey=()=>'p:'+data.account
const ownerKey=d=>{
 if(d.team!=null)return 'team'
 if(!data.manager&&d.responsible==null)return myKey()
 return d.responsible?'p:'+d.responsible:'none'
}
const isMine=d=>ownerKey(d)===myKey()
const canUseMine=()=>data.manager||data.roles.some(r=>['crew','sport','finance'].includes(r))
function staffDirectory07(box,go){
 const staff=[...new Set(data.people.filter(eligibleStaff07).map(p=>p.id))].map(id=>{
  const name=person(id)
  const title=data.people.some(p=>p.id!==id&&(p.name||p.id)===name)?person(id,true):name
  const access=[...new Set(data.people.filter(p=>p.id===id&&eligibleStaff07(p)).map(p=>roles[p.role]))].join(' · ')
  const profile=data.staff07?.find(p=>p.target===id)||{}
  const groups=(data.profiles||[]).filter(p=>p.lead===id||p.members.includes(id))
  const tasks=data.items.filter(d=>ownerKey(d)==='p:'+id).sort(byDeadline)
  const pending=tasks.filter(d=>!['verified','skipped'].includes(d.state))
  return {id,title,access,profile,groups,tasks,left:pending.length,late:pending.filter(d=>deadline(d)==='late').length}
 }).sort((a,b)=>a.title.localeCompare(b.title,'cs'))
 const host=node(box,'section');host.className='staffH'
 const toolbar=node(host,'div');toolbar.className='toolsH'
 const query=node(toolbar,'input');query.type='search';query.placeholder='Hledat jméno, funkci nebo skupinu'
 query.setAttribute('aria-label',query.placeholder)
 const pdf=button(toolbar,'Organizační struktura do PDF',printStaff)
 pdf.disabled=!staff.length
 const status=node(host,'small');status.setAttribute('role','status')
 const grid=node(host,'div');grid.className='gridH'
 const membership=(g,id)=>(g.lead===id?'Vedoucí':'Člen')+' · '+g.name
 function draw(){
  grid.replaceChildren()
  const term=taskText(query.value)
  const visible=staff.filter(p=>taskText([p.title,p.access,p.profile.job,...p.groups.map(g=>g.name)].join(' ')).includes(term))
  status.textContent='Pořadatelé · '+visible.length+' z '+staff.length+'   /   Interní kontakty vidí správce a pořadatel. PDF obsahuje celý tým bez kontaktů.'
  if(!visible.length)node(grid,'p',staff.length?'Žádná shoda.':'Zatím tu nejsou pořadatelé.')
  for(const p of visible){
   const {title,access,id,groups,profile,tasks,left,late}=p
   const card=node(grid,'article');card.className='panel07'
   const top=node(card,'div');top.className='top07'
   node(top,'strong',title).className='label07 grow07'
   if(['draft','open'].includes(data.tournament.phase))button(top,'Upravit',()=>editStaff07(p)).setAttribute('aria-label','Upravit · '+title)
   node(card,'b',profile.job||'Funkce neurčena').className='jobH'
   node(card,'small','Přístup · '+access)
   node(card,'p',[profile.phone,profile.email].filter(Boolean).join('  ·  ')||'Kontakt neuveden')
   const tags=node(card,'div');tags.className='tagsH'
   if(!groups.length)node(tags,'small','Bez členství ve skupině')
   for(const g of groups){
    const tag=button(tags,membership(g,id),()=>openGroup07(g.original))
    if(g.lead===id)tag.className='leadH'
   }
   const duties=node(card,'details')
   const summary=node(duties,'summary','Úkoly '+tasks.length+'  ·  Zbývá '+left)
   if(late)node(summary,'span','  ·  Po termínu '+late).className='lateG3'
   if(!tasks.length)node(duties,'small','Bez přidělených úkolů')
   for(const d of tasks){
    const link=button(duties,'',()=>go(1,d.id))
    node(link,'span',d.label)
    const due=node(link,'small',[d.due?.split('-').reverse().join('. '),labels[d.state]].filter(Boolean).join(' · '))
    if(deadline(d)==='late')due.className='lateG3'
   }
  }
 }
 query.oninput=draw;draw()
 async function printStaff(){
  const current=()=>host.isConnected&&data?.manager&&!document.hidden&&data.expires*1000>Date.now()
  pdf.disabled=true;status.textContent='Připravuji PDF…'
  const paper=node(document.body,'div');paper.className='print07 groupPrint07';paper.setAttribute('aria-hidden','true')
  try{
   await document.fonts.ready
   if(!current())throw Error()
   const report=tournamentPaper07(paper,{title:'ORGANIZAČNÍ TÝM',event:'Hokej ZZS 2027 · Kapka Resort',dates:'19.–21. dubna 2027'})
   const list=groups().map(g=>[groupLabel07(g),profile07(g)])
   const names=ids=>staff.filter(p=>ids.includes(p.id)).map(p=>p.title)
   report.cards([['POŘADATELÉ',staff.length,'blue07'],['SKUPINY',list.length,'blue07'],['S VEDOUCÍM',list.filter(([,g])=>g&&names([g.lead]).length).length,'green07']])
   report.table('Funkce a odpovědnosti',['Pořadatel','Funkce','Úkoly','Zbývá'],staff.map(p=>[p.title,p.profile.job||'—',p.tasks.length,p.left]))
   report.table('Pracovní skupiny',['Skupina','Vedoucí','Další členové'],list.flatMap(([name,g])=>{
    const others=names(g?.members||[])
    return (others.length?others:['—']).map((member,i)=>[name,names([g?.lead])[0]||'Neurčen',member])
   }))
   const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-organizacni-tym-TEST.pdf',current)
   if(!file||!current())throw Error()
   const link=node(host,'a');link.href=URL.createObjectURL(file);link.download=file.name
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   link.click();link.remove();status.textContent='PDF celého týmu je připravené bez telefonů a e-mailů.'
  }catch{status.textContent='PDF se nepodařilo připravit. Obnov přehled.'}
  finally{paper.remove();pdf.disabled=false}
 }
}
function editStaff07({title,id,profile}){
 if(!data?.manager||busy||authBusy||editing)return
 const account=data.account
 const dialog=node(document.body,'dialog');dialog.className='groupDialog07';dialog.setAttribute('aria-labelledby','staffTitleH')
 const head=node(dialog,'div');head.className='headG3'
 const label=node(head,'div');node(label,'small','VELÍN · ORGANIZAČNÍ TÝM · TEST')
 node(label,'h2',title).id='staffTitleH'
 function close(){
  dialog.close();dialog.remove();document.documentElement.classList.remove('hz5locked');dismissGroup07=()=>{}
 }
 dismissGroup07=close
 const cancel=button(head,'×',close);cancel.setAttribute('aria-label','Zavřít')
 dialog.oncancel=e=>{e.preventDefault();if(!save.disabled)close()}
 const body=node(dialog,'div');body.className='bodyG3'
 node(body,'p','Používej smyšlené kontakty. Údaje vidí jen správce a pořadatel. Funkce nemění přístupy, členství ani přiřazení úkolů.')
 const fields=node(body,'fieldset')
 function field(name,key,type,max){
  const input=node(node(fields,'label',name),'input')
  input.type=type;input.maxLength=max;input.autocomplete='off';input.value=profile[key]||''
  return input
 }
 const job=field('Funkce na turnaji','job','text',80)
 const phone=field('Telefon','phone','tel',28)
 const email=field('E-mail','email','email',160)
 const foot=node(dialog,'div');foot.className='footG3'
 const note=node(foot,'span');note.setAttribute('role','status')
 const save=button(foot,'Uložit údaje',async()=>{
  if(!email.reportValidity())return
  if(busy||authBusy||data?.account!==account){note.textContent='Počkej na obnovení dat.';return}
  save.disabled=cancel.disabled=fields.disabled=true
  try{
   await call({action:'saveStaff',account,target:id,rev:profile.rev||0,job:job.value.trim(),phone:phone.value.trim(),email:email.value.trim()})
   if(!dialog.isConnected)return
   close();HokejDialog.notify('Údaje uloženy');await sync()
  }catch(e){
   if(!dialog.isConnected)return
   if(e===401||e===403){close();await sync();return}
   note.textContent=e===409?'Údaje se změnily. Zavři okno a obnov stránku.':e===400?'Zkontroluj telefon a e-mail. Telefon má mít 6 až 15 číslic.':'Uložení se nepodařilo ověřit.'
  }finally{save.disabled=cancel.disabled=fields.disabled=false}
 })
 dialog.showModal();document.documentElement.classList.add('hz5locked')
}
function workload07(){
 const names=new Map(), buckets=new Map(), duplicates=new Map()
 for(const p of data.people)names.set('p:'+p.id,p.name||p.id)
 for(const d of data.items){
  const key=ownerKey(d)
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(d)
  if(key.startsWith('p:')&&!names.has(key))names.set(key,d.responsible)
 }
 for(const name of names.values())duplicates.set(fold(name),(duplicates.get(fold(name))||0)+1)
 const entries=[...names].sort((a,b)=>a[1].localeCompare(b[1],'cs'))
 if(buckets.has('none'))entries.push(['none','Bez řešitele'])
 if(buckets.has('team'))entries.push(['team','Týmové úkoly'])
 return {entries,buckets,duplicates}
}
function controlCenter07(box,go){
 const active=d=>!['verified','skipped'].includes(d.state)
 const pending=data.items.filter(active).sort(byDeadline)
 const late=d=>deadline(d)==='late'
 const overdue=pending.filter(late)
 const soon=pending.filter(d=>['today','soon'].includes(deadline(d)))
 const review=pending.filter(d=>d.state==='submitted')
 const vacant=pending.filter(d=>ownerKey(d)==='none')
 const staff=new Set(data.people.filter(eligibleStaff07).map(p=>p.id))
 const missing=groups().filter(g=>!staff.has(profile07(g)?.lead)).map(g=>({
  g,name:groupLabel07(g),count:data.items.filter(d=>fold(d.workgroup)===fold(g)).length
 })).sort((a,b)=>b.count-a.count)
 const {entries,buckets,duplicates}=workload07()
 const people=entries.filter(([key])=>key.startsWith('p:')&&(staff.has(key.slice(2))||buckets.has(key))).map(([key,name])=>{
  const rows=(buckets.get(key)||[]).filter(active)
  return {key,name:duplicates.get(fold(name))>1?name+' ('+key.slice(2)+')':name,
   count:rows.length,late:rows.filter(late).length,review:rows.filter(d=>d.state==='submitted').length}
 }).sort((a,b)=>b.late-a.late||b.count-a.count)
 const date=d=>d.due?d.due.split('-').reverse().join('. '):'Bez termínu'
 const who=d=>d.team!=null?(d.teamLabel||'Tým'):(person(d.responsible)||'Bez řešitele')
 const sections=[
  ['Po termínu',overdue,'#ff91a4'],['Dnes a do 7 dnů',soon,'#ffda80'],
  ['Ke kontrole',review,'#bca9ff'],['Bez řešitele',vacant,'#ffda80'],
  ['Bez vedoucího',missing,'#ffda80'],['Vytížení týmu',people,'#81d6ff']]
 const panel=node(box,'section');panel.className='panel07 controlG5'
 const header=node(panel,'div');header.className='top07'
 node(header,'div','Kontrolní centrum pořadatele').className='label07 grow07'
 const pdf=button(header,'Připravenost do PDF',exportReport)
 const status=node(panel,'small');status.setAttribute('role','status')
 const bar=node(panel,'div');bar.className='metricsG5'
 const body=node(panel,'div');body.id='resultsG5'
 const buttons=sections.map(([title,rows,color])=>{
  const btn=button(bar,'',()=>{
   const expand=btn.getAttribute('aria-expanded')!=='true'
   buttons.forEach(b=>b.setAttribute('aria-expanded',String(b===btn&&expand)))
   body.replaceChildren()
   if(!expand)return
   const info=rows===missing?'Skupiny bez aktivního vedoucího včetně prázdných skupin.':rows===people?'Počty zbývajících úkolů jednotlivých pořadatelů.':rows===vacant?'Nedokončené úkoly bez řešitele kromě týmových úkolů.':'Výběrem úkolu otevřeš jeho detail.'
   node(body,'small',info)
   if(!rows.length)node(body,'p',rows===people?'Žádní pořadatelé.':'Žádné položky.')
   for(const row of rows){
    const link=button(body,'',()=>{
     if(rows===missing){openGroup07(row.g);return}
     if(rows===people){
      if(editing||!bulk.hidden){go(1);return}
      selectedPerson=row.key;search.value=scope.value=el('groupFilter').value=''
      go(1);el('progressSummary').scrollIntoView({block:'center'});return
     }
     go(1,row.id)
    })
    node(link,'span',row.name||row.label)
    node(link,'small',rows===missing?'Úkoly · '+row.count:rows===people?
     'Zbývá '+row.count+' · Po termínu '+row.late+' · Ke kontrole '+row.review:
     [who(row),date(row),labels[row.state]||row.state].join(' · '))
    node(link,'b','›').setAttribute('aria-hidden','true')
   }
  })
  btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls',body.id)
  node(btn,'b',String(rows.length)).style.color=rows.length?color:'#78e4bf'
  node(btn,'span',title)
  return btn
 })
 async function exportReport(){
  const current=()=>panel.isConnected&&data?.manager&&data.expires*1000>Date.now()&&!document.hidden&&renderedDay===pragueDay()
  pdf.disabled=true;status.textContent='Připravuji PDF…'
  const paper=node(document.body,'div');paper.className='print07 groupPrint07'
  paper.setAttribute('aria-hidden','true')
  try{
   await document.fonts.ready
   if(!current())throw Error()
   const report=tournamentPaper07(paper,{title:'PŘIPRAVENOST TURNAJE',event:'Hokej ZZS 2027 · Kapka Resort',dates:'19.–21. dubna 2027'})
   const verified=data.items.filter(d=>d.state==='verified').length
   report.cards([['OVĚŘENO',verified+' / '+(verified+pending.length),'green07'],['PO TERMÍNU',overdue.length,overdue.length?'red07':'blue07'],['KE KONTROLE',review.length,'blue07']])
   report.note('Dnes a do 7 dnů · '+soon.length+'    /    Bez řešitele mimo týmy · '+vacant.length+'    /    Bez vedoucího · '+missing.length)
   report.table('Vytížení týmu',['Pořadatel','Zbývá','Po termínu','Ke kontrole'],people.map(p=>[p.name,p.count,p.late,p.review]))
   report.table('Skupiny bez vedoucího',['Skupina','Úkoly'],missing.map(m=>[m.name,m.count]))
   const attention=pending.filter(d=>deadline(d)||d.state==='submitted'||ownerKey(d)==='none')
   report.table('Úkoly k řešení',['Úkol','Řešitel','Termín','Stav'],attention.map(d=>[d.label,who(d),late(d)?[date(d)+' · Po termínu','red07']:date(d),labels[d.state]||d.state]))
   const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-pripravenost-TEST.pdf',current)
   if(!file||!current())throw Error()
   const link=node(panel,'a');link.href=URL.createObjectURL(file);link.download=file.name
   setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   link.click();link.remove();status.textContent=''
  }catch{status.textContent='PDF se nepodařilo připravit. Obnov přehled a zkus to znovu.'}
  finally{paper.remove();pdf.disabled=false}
 }
}
const sheetLabels09={draft:'Koncept',sent:'Ke kontrole',returned:'Vrácena',approved:'Schválena'}
function rosterOverview09(source){
 return source.teamPlan.rows.filter(t=>!['no','out'].includes(t.status)).map(t=>{
  const sheet=source.sheets?.find(s=>s.id===t.id)
  const confirmed=source.teams.some(r=>'reg:'+r.team===t.id&&r.status==='confirmed')
  const state=confirmed?(sheet?.state||(t.roster==='waiting'?'missing':'external')):
   t.status==='confirmed'?'plan':'pending'
  return {label:t.label,planned:t.players,state,players:confirmed?sheet?.players:[]}
 })
}
const stages09={...sheetLabels09,missing:'Chybí',external:'Externí',plan:'Bez přihlášky',pending:'Nepotvrzeno',changed:'Neuložený koncept'}
function reviewPanel09(host,entries,valid,model=false){
 const {teams,matches}=checkTeams09(entries)
 const approved=teams.filter(t=>t.state==='approved').length
 const panel=node(host,'details');panel.className='review09'
 node(panel,'summary','Kontrola soupisek · schváleno '+approved+' z '+teams.length+' · shody jmen '+matches.length)
 if(!teams.length){node(panel,'p','Zatím nejsou žádné aktivní týmy.');return panel}
 const tools=node(panel,'div');tools.className='exports09'
 const pdf=button(tools,'Soupisky turnaje do PDF',()=>printRosters09(pdf,info,teams,true,model,valid))
 const info=node(tools,'small');info.setAttribute('role','status')
 node(panel,'p','Přehled zahrnuje i plánované týmy bez ohledu na filtry. PDF obsahuje dostupné jmenné seznamy včetně označených konceptů.')
 if(matches.length){
  const box=node(panel,'div');box.className='matches09'
  node(box,'b','Možní jmenovci nebo hostování · ověř ručně')
  for(const records of matches)node(box,'p',records.map(r=>r.name+' – '+r.team.label+' ('+(r.num==null?'řádek '+r.index:'č. '+r.num)+')').join('  /  '))
 }
 for(const t of teams){
  const line=node(panel,'div');line.className='checkRow09'
  const name=node(line,'div')
  node(name,'b',t.label)
  node(name,'small',stages09[t.state]+' · hráči '+t.rows.length+' · brankáři '+t.keepers+' · kapitáni '+t.captains)
  node(line,'span',t.issues.join(' • ')||'Bez upozornění').className=t.issues.length?'watch09':'clear09'
  if(t.rows.length){
   const one=button(line,'PDF týmu',()=>printRosters09(one,info,[t],false,model,valid))
   one.setAttribute('aria-label','PDF týmu '+t.label)
  }
 }
 return panel
}
async function printRosters09(btn,status,teams,all,model,valid){
 const current=()=>btn.isConnected&&valid()&&!document.hidden&&data?.expires*1000>Date.now()
 if(btn.disabled||!current())return
 btn.disabled=true;status.textContent='Připravuji PDF…'
 const paper=node(document.body,'div');paper.className='print07 rosterPrint09';paper.setAttribute('aria-hidden','true')
 try{
  await document.fonts.ready
  if(!current())throw Error()
  const report=tournamentPaper07(paper,{title:all?'SOUPISKY TURNAJE':'SOUPISKA TÝMU',event:'Hokej ZZS 2027 · Kapka Resort',dates:(model?'GENERÁLKA   /   ':'')+'19.–21. dubna 2027'})
  if(all){
   report.cards([['TÝMY V PŘEHLEDU',teams.length,'blue07'],['SCHVÁLENO',teams.filter(t=>t.state==='approved').length,'green07'],['ZÁPISŮ HRÁČŮ',teams.reduce((n,t)=>n+t.rows.length,0),'blue07']])
   report.note('Interní přehled všech aktivních týmů. Koncepty ani vrácené soupisky nejsou schválené.')
   report.table('Přehled týmů',['Tým','Stav','Hráči','Brankáři'],teams.map(t=>[t.label,stages09[t.state],t.rows.length,t.keepers]))
  }
  for(const t of teams){
   if(!t.rows.length)continue
   if(all)report.page()
   report.cards([['HRÁČI',t.rows.length,'blue07'],['BRANKÁŘI',t.keepers,'blue07'],['KAPITÁNI',t.captains,'blue07']])
   report.table(t.label+'   /   '+stages09[t.state],['Jméno a příjmení','Dres','Post','Kapitán'],
    [...t.rows].sort((a,b)=>(a.num??100)-(b.num??100)).map(p=>[p.name||'Chybí jméno',p.num??'—',({G:'Brankář',F:'Útočník',D:'Obránce'})[p.pos]||'—',p.captain?'C':'']))
  }
  const slug=all?'soupisky':('soupiska-'+taskText(teams[0].label).replace(/[^a-z0-9]+/g,'-').slice(0,55))
  const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-'+slug+(model?'-MODEL':'')+'-TEST.pdf',current)
  if(!file||!current())throw Error()
  const link=node(btn.parentNode,'a');link.href=URL.createObjectURL(file);link.download=file.name
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  link.click();link.remove();status.textContent='PDF připraveno.'
 }catch{status.textContent='PDF se nepodařilo dokončit. Obnov přehled a zkus to znovu.'}
 finally{paper.remove();btn.disabled=false}
}
function sheetButton09(box,t,manager,model){
 const sheet=model?model.sheet:data.sheets?.find(x=>x.id===t.id)
 if(!sheet&&!model&&(manager?t.roster!=='waiting':t.rosterKey&&t.rosterKey!=='waiting')){
  node(box,'small',manager?'Externí soupiska. Pro jmenný seznam změň v úpravě týmu stav na Čeká se.':'Externí soupiska · změnu domluv s pořadatelem.')
  return
 }
 const btn=button(box,'Soupiska'+(sheet?' · '+sheetLabels09[sheet.state]+' ('+sheet.players.length+')':''),()=>{
  if(model)model.close()
  openSheet09(t,manager,sheet,model)
 })
 btn.className='open09'
}
function selectHistory09({d,body,foot,clubs,key,list,finish}){
 const panel=node(d,'div');panel.className='bodyG3 history09'
 const controls=node(d,'div');controls.className='footG3 historyFoot09'
 body.hidden=foot.hidden=true;d.classList.add('picking09')
 const filter=node(panel,'div');filter.className='filters09'
 const club=node(node(filter,'label','Historický tým'),'select')
 club.add(new Option('Vyber tým',''))
 for(const c of clubs)club.add(new Option(c.label,c.key))
 club.value=clubs.some(c=>c.key===key)?key:''
 const year=node(node(filter,'label','Ročník'),'select')
 const search=node(node(filter,'label','Hledat hráče'),'input')
 search.type='search';search.placeholder='Jméno / č.';search.autocomplete='off'
 const hint=node(panel,'small')
 const toggle=button(panel,'Vybrat zobrazené',()=>{
  const names=new Set(choices.filter(x=>selected.has(x.id)).map(x=>nameKey(x.name)))
  const all=shown.every(x=>names.has(nameKey(x.name)))
  for(const x of shown){
   if(all)selected.delete(x.id)
   else if(!names.has(nameKey(x.name))){selected.add(x.id);names.add(nameKey(x.name))}
  }
  render()
 })
 const rows=node(panel,'div')
 const info=node(controls,'span');info.setAttribute('role','status')
 function leave(items){
  panel.remove();controls.remove();body.hidden=foot.hidden=false;d.classList.remove('picking09')
  finish(items)
 }
 button(controls,'Zpět',()=>leave([]))
 const apply=button(controls,'Přidat vybrané',()=>leave(choices.filter(x=>selected.has(x.id))))
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ')
 const nameKey=s=>fold(s).split(' ').sort().join(' ')
 const existing=new Set(),used=new Set()
 for(const row of list.children){
  const [num,name]=row.querySelectorAll('input')
  existing.add(nameKey(name.value))
  if(num.value!=='')used.add(Number(num.value))
 }
 const selected=new Set()
 let choices=[],shown=[]
 function refresh(){
  const taken=new Set(used)
  for(const x of choices){
   x.num=x.old!=null&&!taken.has(x.old)?x.old:null
   if(selected.has(x.id)&&x.num!=null)taken.add(x.num)
   if(x.detail)x.detail.textContent=x.num==null?(x.old==null?'Bez čísla':'Dres '+x.old+' obsazen'):'Dres '+x.num
  }
  const n=selected.size,over=n+list.childElementCount>60
  apply.disabled=!n||over
  apply.textContent='Přidat vybrané ('+n+')'
  info.textContent=over?'Limit je 60 hráčů.':'Vybráno '+n+' · k doplnění '+choices.filter(x=>selected.has(x.id)&&(x.num==null||!x.pos)).length
  toggle.disabled=!shown.length
  const names=new Set(choices.filter(x=>selected.has(x.id)).map(x=>nameKey(x.name)))
  toggle.textContent=shown.length&&shown.every(x=>names.has(nameKey(x.name)))?'Zrušit zobrazené':'Vybrat zobrazené'
 }
 function render(){
  rows.replaceChildren();shown=[]
  const q=fold(search.value)
  for(const x of choices){
   if(!fold(x.name+' '+(x.old??'')).includes(q))continue
   const label=node(rows,'label')
   const box=node(label,'input');box.type='checkbox';box.checked=selected.has(x.id)
   const description=node(label,'span')
   node(description,'b',x.name)
   node(description,'small',x.years.join(' · ')+'  /  '+({G:'Brankář',D:'Obránce',F:'Útočník'}[x.pos]||'Doplň post'))
   if(existing.has(nameKey(x.name))){
    box.disabled=true;node(label,'small','Shoda jména')
   }else{
    shown.push(x);x.detail=node(label,'small')
    if(x.ambiguous)node(description,'small','Shoda jména · vyber jeden profil')
    box.onchange=()=>{
     if(box.checked){
      if(x.ambiguous)for(const other of choices)if(nameKey(other.name)===nameKey(x.name))selected.delete(other.id)
      selected.add(x.id)
     }else selected.delete(x.id)
     if(x.ambiguous)render()
     else refresh()
    }
   }
  }
  if(!rows.childElementCount)node(rows,'p',club.value?'Žádná shoda.':'Zvol tým, ze kterého chceš převzít hráče.')
  refresh()
 }
 function load(reset){
  selected.clear();search.value=''
  const seasons=clubs.find(c=>c.key===club.value)?.years||{}
  const years=Object.keys(seasons).sort().reverse()
  if(reset){
   year.replaceChildren()
   for(const y of years)year.add(new Option(y,y))
   year.add(new Option('Všechny ročníky','all'));year.disabled=!years.length
  }
  const grouped=new Map()
  for(const y of years){
   if(year.value!=='all'&&y!==year.value)continue
   for(const [id,name,old,pos] of seasons[y]){
    if(!grouped.has(id))grouped.set(id,{id,name,old,pos,years:[]})
    grouped.get(id).years.push(y)
   }
  }
  choices=[...grouped.values()].sort((a,b)=>a.name.localeCompare(b.name,'cs'))
  for(const x of choices)x.ambiguous=choices.some(o=>o.id!==x.id&&nameKey(o.name)===nameKey(x.name))
  hint.textContent=(year.value==='all'?'U profilu platí poslední záznam. ':'')+'Jmenovce přidej ručně. Změna týmu či roku zruší výběr.'
  render()
 }
 club.onchange=()=>load(true);year.onchange=()=>load(false);search.oninput=render
 load(true);club.focus()
 return ()=>leave([])
}
function openSheet09(t,manager,sheet,model){
 const account=data.account,version=sheet?.rev??0,rev=manager?data.teamPlan.rev:t.rev
 const state=sheet?.state||'draft'
 const writable=model||data.tournament.phase==='open'
 const edit=writable&&['draft','returned'].includes(state)
 const review=writable&&manager&&['sent','approved'].includes(state)
 const d=node(document.body,'dialog');d.className='groupDialog07 lineup09'
 d.setAttribute('aria-labelledby','title09')
 const head=node(d,'div');head.className='headG3'
 const title=node(head,'div')
 node(title,'small',(model?'GENERÁLKA':'TEST')+' · '+(manager?'POŘADATEL':'VEDOUCÍ')+' · '+sheetLabels09[state])
 node(title,'h2','Soupiska · '+t.label).id='title09'
 let sending=false,dirty=false,exitHistory=null
 function close(){
  d.close();d.remove();document.documentElement.classList.remove('hz5locked')
  dismissGroup07=checkLeader08=()=>{}
 }
 function back(){
  if(exitHistory){exitHistory();return}
  if(sending||dirty&&!confirm('Zahodit neuložené změny soupisky?'))return
  close();model?.done()
 }
 dismissGroup07=close
 checkLeader08=()=>{
  const allowed=model?data?.manager:manager?data?.manager&&data.teams.some(r=>'reg:'+r.team===t.id&&r.status==='confirmed'):data?.myTeams?.some(x=>x.id===t.id)
  if(!allowed||data.account!==account)close()
 }
 d.oncancel=e=>{e.preventDefault();back()}
 button(head,'×',back).setAttribute('aria-label','Zavřít')
 const body=node(d,'div');body.className='bodyG3'
 const stats=node(body,'strong')
 node(body,'p',model?'Fiktivní hráči. Změny zůstanou jen v generálce.':'V TESTU používej pouze smyšlená jména.')
 if(sheet?.note)node(body,'p','Pokyn pořadatele · '+sheet.note).className='lateG3'
 if(edit)node(body,'p','Koncept můžeš uložit i bez čísla nebo postu. Před odevzdáním doplň zvýrazněné řádky. Dresy 0–99 se nesmí opakovat. Kapitán může být jeden.')
 const audit=node(body,'div');audit.className='audit09'
 const actions09=node(body,'div');actions09.className='exports09'
 const pdfStatus=node(actions09,'small');pdfStatus.setAttribute('role','status')
 const fields=node(body,'fieldset')
 const list=node(fields,'div')
 const snapshot=()=>({label:t.label,state:dirty&&edit?'changed':state,planned:t.players,players:[...list.children].map(row=>{
  const [num,name,pos,cap]=row.querySelectorAll('input,select')
  return {num:num.value===''?null:Number(num.value),name:name.value,pos:pos.value,captain:cap.checked}
 })})
 const pdf09=button(actions09,'Soupiska do PDF',()=>{
  const entry=snapshot()
  printRosters09(pdf09,pdfStatus,checkTeams09([entry]).teams,false,!!model,()=>data?.account===account&&
   (model?data.manager:(data.sheets?.find(s=>s.id===t.id)?.rev??0)===version)&&JSON.stringify(snapshot())===JSON.stringify(entry))
 })

 const pos={'':'Doplň post',G:'Brankář',D:'Obránce',F:'Útočník'}
 if(edit){
  const start=button(body,'Z minulých ročníků',async()=>{
   if(start.disabled||sending)return
   start.disabled=true
   try{
    const clubs=model?[{key:'test',label:'HC Ledoví medvědi',years:{
     2026:[[1,'Robin Led',1,'G'],[2,'Tomáš Vločka',12,'D'],[3,'Pavel Zima',7,'F'],[4,'Kryštof Sníh',null,'']],
     2025:[[3,'Pavel Zima',9,'D'],[5,'Jan Rampouch',4,'F']]}},
     {key:'guest',label:'HC Polární lišky',years:{2025:[[6,'Max Mráz',8,'F']]}}]:
     (await call({action:'readArchive09',account,id:t.id})).clubs
    if(!d.isConnected||sending){start.disabled=false;return}
    exitHistory=selectHistory09({d,body,foot,clubs,key:model?'test':t.history,list,finish(items){
     exitHistory=null;start.disabled=false;start.focus()
     if(!items.length)return
     dirty=true
     for(const x of items)add(x)
     status.textContent='Přidáno '+items.length+' · zkontroluj dresy a posty.'
     list.children[list.childElementCount-items.length].scrollIntoView({block:'nearest'})
    }})
   }catch(e){
    start.disabled=false
    if(!d.isConnected)return
    if(e===401||e===403){close();await sync();return}
    status.textContent='Archiv nelze načíst. Zkus to znovu.'
   }
  })
  start.className='archive09'
 }

 function count(){
  const n=list.childElementCount
  pdf09.disabled=!n
  const entry=snapshot()
  const others=manager&&!model?rosterOverview09(data).filter(x=>x.label!==t.label):[]
  const {teams,matches}=checkTeams09([entry,...others])
  const local=teams[0]
  audit.replaceChildren()
  node(audit,'small',local.issues.join('  •  ')||'Bez upozornění').className=local.issues.length?'watch09':'clear09'
  for(const records of matches)if(records.some(r=>r.team===local)){
   node(audit,'small','Ověř ručně · '+records.map(r=>r.name+' / '+r.team.label+' / '+(r.num??'—')).join(' • '))
  }
  let incomplete=0
  for(const row of list.children){
   const gap=row.querySelector('input').value===''||!row.querySelector('select').value
   row.classList.toggle('gap09',gap)
   if(gap)incomplete++
  }
  stats.textContent='Na soupisce '+n+'  ·  Plán '+(t.players??'—')+'  ·  Brankáři '+[...list.children].filter(x=>x.querySelector('select').value==='G').length+(incomplete?' · Doplnit '+incomplete:'')
 }
 function add(x={}){
  const row=node(list,'div');row.className='player09'
  function field(title,tag='input'){
   const label=node(row,'label',title)
   const f=node(label,tag);f.disabled=!edit;f.autocomplete='off'
   return f
  }
  const num=field('Dres');num.type='number';num.min=0;num.max=99;num.required=true;num.value=x.num??''
  const name=field('Jméno a příjmení');name.maxLength=80;name.required=true;name.value=x.name||''
  const role=field('Post','select')
  for(const [k,v] of Object.entries(pos))role.add(new Option(v,k))
  role.value=x.pos??'F'
  const cap=field('Kapitán');cap.type='checkbox';cap.checked=!!x.captain
  if(edit)button(row,'Odebrat',()=>{
   if(name.value&&!confirm('Odebrat hráče '+name.value+' ze seznamu?'))return
   row.remove();dirty=true;count()
  })
  if(d.isConnected)count()
  return num
 }
 for(const x of sheet?.players||[])add(x)
 count()
 fields.oninput=()=>{dirty=true;count()}
 if(edit)button(fields,'+ Přidat hráče',()=>{
  if(list.childElementCount>=60){status.textContent='V TESTU lze zadat až 60 hráčů.';return}
  dirty=true;add().focus()
 })
 let reason
 if(review){
  reason=node(node(fields,'label','Důvod vrácení k opravě'),'input')
  reason.maxLength=300;reason.placeholder='Vyplň při vrácení vedoucímu'
 }
 const foot=node(d,'div');foot.className='footG3'
 const status=node(foot,'span');status.setAttribute('role','status')
 async function save(op){
  if(sending||exitHistory||!d.isConnected)return
  const players=[],nums=new Set()
  const fail=(msg,f)=>{status.textContent=msg;f?.focus()}
  if(edit)for(const row of list.children){
   const [number,name,role,cap]=row.querySelectorAll('input,select')
   number.required=op!=='draft'
   if(op!=='draft'&&!role.value)return fail('Doplň post hráče.',role)
   if(!number.reportValidity())return fail('Zkontroluj číslo dresu.',number)
   if(!name.value.trim())return fail('Doplň jméno hráče.',name)
   const num=number.value===''?null:Number(number.value)
   if(num!=null&&nums.has(num))return fail('Dres č. '+num+' je zadaný dvakrát.',number)
   if(cap.checked&&players.some(p=>p.captain))return fail('Vyber jen jednoho kapitána.',cap)
   nums.add(num);players.push({num,name:name.value.trim(),pos:role.value,captain:cap.checked})
  }
  if(op==='submit'&&!players.length)return fail('Nejdřív přidej hráče.')
  const note=reason?.value.trim()||''
  if(op==='return'&&!note)return fail('Doplň důvod vrácení.',reason)
  if(op==='approve'&&note)return fail('Před schválením vymaž důvod vrácení.',reason)
  if(model){
   close()
   model.done({players:edit?players:sheet.players,state:({draft:'draft',submit:'sent',return:'returned',approve:'approved'})[op],note:op==='draft'?sheet?.note||'':note})
   return
  }
  if(busy||authBusy)return fail('Probíhá obnova. Zkus to za chvíli.')
  sending=fields.disabled=true
  try{
   await call({action:'saveSheet',id:t.id,op,players,note,rev,version,account})
   if(!d.isConnected)return
   close();await sync();HokejDialog.notify('Soupiska uložena')
  }catch(e){
   if(!d.isConnected)return
   if(e===401||e===403){close();await sync();return}
   fail(e===409?'Data se změnila. Obnov přehled a znovu otevři soupisku.':'Uložení se nepodařilo ověřit.')
  }finally{sending=fields.disabled=false}
 }
 if(edit){
  button(foot,'Uložit koncept',()=>save('draft'))
  button(foot,'Odevzdat ke kontrole',()=>save('submit'))
 }else if(review){
  button(foot,'Vrátit k opravě',()=>save('return'))
  if(state==='sent')button(foot,'Schválit soupisku',()=>save('approve'))
 }else button(foot,'Zavřít soupisku',back)
 d.showModal();document.documentElement.classList.add('hz5locked')
}
// The model exists only in this dialog flow. No account switch or registration ID.
function rehearse08(){
 if(!data?.manager||!data.teamPlan||editing||authBusy)return
 const account=data.account
 const team={code:'TST',label:'HC Ledoví medvědi',contacts:{captain:'Alex Test',captainContact:'alex@example.test',alternate:'',alternateContact:''},
  lodgingModes:{...data.teamPlan.lodgingModes},lodging:'unknown',beds:null,players:16,meals:null,
  roster:'Koncept',fee:{due:800000,paid:300000,status:'Částečně uhrazeno'}}
 let sheet={state:'draft',players:[
  {num:1,name:'Robin Led',pos:'G',captain:false},
  {num:12,name:'Alex Mráz',pos:'D',captain:true},
  {num:23,name:'Sam Sníh',pos:'F',captain:false}]}
 let saved=false
 function preview(organizer=false){
  if(!data?.manager||data.account!==account)return
  const d=node(document.body,'dialog');d.className='groupDialog07 trialView08'
  d.setAttribute('aria-labelledby','trialTitle08')
  const head=node(d,'div');head.className='headG3'
  const title=node(head,'div')
  node(title,'small','GENERÁLKA · TEST')
  node(title,'h2',organizer?'Pohled pořadatele':'Můj tým · vedoucí').id='trialTitle08'
  function close(){
   d.close();d.remove();document.documentElement.classList.remove('hz5locked')
   dismissGroup07=checkLeader08=()=>{}
  }
  dismissGroup07=close
  checkLeader08=()=>{if(!data?.manager||data.account!==account)close()}
  d.oncancel=e=>{e.preventDefault();close()}
  button(head,'×',close).setAttribute('aria-label','Ukončit generálku')
  const body=node(d,'div');body.className='bodyG3'
  node(body,'p','Fiktivní tým. Nic se neodesílá. Zavřením nebo opuštěním stránky se zkouška smaže.')
  if(organizer){
   node(body,'strong',saved?'Změny od vedoucího · modelový náhled':'Výchozí údaje · zatím bez změn')
   const c=team.contacts,dl=node(body,'dl')
   for(const [key,value] of [['Tým',team.label],['Vedoucí',c.captain],['Spojení na vedoucího',c.captainContact],['Zástupce',c.alternate],['Spojení na zástupce',c.alternateContact],['Počet hráčů',team.players],['Ubytování',team.lodgingModes[team.lodging]],['Lůžka',team.beds],['Jídla celkem',team.meals]]){
    node(dl,'dt',key);node(dl,'dd',value==null||value===''?'Neuvedeno':value)
   }
  }else{
   node(body,'strong',saved?'Změny jsou v modelu. Zkontroluj je jako pořadatel.':'Zkus doplnit zástupce, ubytování a počet jídel.')
   leaderPanel08(body,{myTeams:[team],tournament:{phase:'open'}},()=>{
    if(busy||authBusy||editing)return
    close()
    editLeader08(team,values=>{
     if(values){Object.assign(team,values);saved=true}
     preview()
    })
   })
  }
  sheetButton09(body,team,organizer,{sheet,close,done(next){
   if(next){sheet=next;saved=true;team.roster=sheetLabels09[next.state];team.approved=next.state==='approved'}
   preview(organizer)
  }})
  if(organizer)reviewPanel09(body,[
   {label:team.label,planned:team.players,...sheet},
   {label:'HC Polární lišky',planned:2,state:'sent',players:[
    {name:'Mráz Alex',num:6,pos:'D',captain:true},{name:'Max Zima',num:1,pos:'G',captain:false}]}
  ],()=>data?.manager&&data.account===account,true)
  const foot=node(d,'div');foot.className='footG3'
  button(foot,'Ukončit',close)
  if(saved)button(foot,'Začít znovu',()=>{close();rehearse08()})
  button(foot,organizer?'Zpět k týmu':'Pohled pořadatele',()=>{close();preview(!organizer)})
  d.showModal();document.documentElement.classList.add('hz5locked')
 }
 preview()
}
function leaderPanel08(box,source,modelEdit){
 const host=node(box,'section');host.className='leader08'
 if(!source.myTeams.length){
  node(host,'p','K účtu není přiřazena potvrzená přihláška. Obrať se na pořadatele.').className='panel07'
  return
 }
 const money=n=>n==null?'K dohodě':(n/100).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' Kč'
 for(const t of source.myTeams){
  const card=node(host,'article');card.className='panel07'
  const top=node(card,'div');top.className='top07'
  node(top,'strong',t.code+' · '+t.label).className='label07 grow07'
  node(top,'small','Účast potvrzena').className='yes08'
  if(source.tournament.phase==='open')button(top,'Upravit údaje',modelEdit||(()=>editLeader08(t))).className='edit08'
  else node(top,'small','Pouze pro čtení')
  if(!modelEdit)sheetButton09(top,t,false)
  const grid=node(card,'div');grid.className='summary08'
  const c=t.contacts
  for(const [label,value,info] of [
   ['Kontakty',c.captain||'Doplň vedoucího',c.alternate?'Zástupce · '+c.alternate:'Zástupce neuveden'],
   ['Soupiska',t.roster,'Plán hráčů · '+(t.players??'—')],
   ['Ubytování a strava',t.lodgingModes[t.lodging],'Lůžka · '+(t.beds??'—')+'   /   Jídla · '+(t.meals??'—')],
   ['Startovné',money(t.fee.due),'Přijato · '+money(t.fee.paid)+'   /   '+t.fee.status]
  ]){
   const cell=node(grid,'div');node(cell,'small',label);node(cell,'b',value);node(cell,'small',info)
  }
  const gaps=[]
  if(!c.captain||!c.captainContact)gaps.push('vedoucí nebo kontakt')
  if(!c.alternate||!c.alternateContact)gaps.push('zástupce nebo kontakt')
  if(t.players==null&&!t.approved)gaps.push('počet hráčů')
  if(t.lodging==='unknown')gaps.push('ubytování')
  if(['assigned','resort'].includes(t.lodging)&&t.beds==null)gaps.push('počet lůžek')
  if(t.meals==null)gaps.push('počet jídel')
  if(gaps.length)node(card,'small','Doplnit · '+gaps.join(', ')).className='needs08'
  if(t.locked)node(card,'small','Ubytování je přidělené. Změnu lůžek domluv s pořadatelem.')
 }
}
let checkLeader08=()=>{}
function editLeader08(t,model){
 if(!data||editing||busy||authBusy)return
 const account=data.account
 let revision=t.rev
 const dialog=node(document.body,'dialog');dialog.className='groupDialog07 form08'
 dialog.setAttribute('aria-labelledby','titleTeam08')
 const head=node(dialog,'div');head.className='headG3'
 const label=node(head,'div');node(label,'small',model?'GENERÁLKA · TEST':'MŮJ TÝM · 2027 · TEST')
 node(label,'h2',t.label).id='titleTeam08'
 function close(){
  checkLeader08=()=>{}
  dialog.close();dialog.remove();document.documentElement.classList.remove('hz5locked');dismissGroup07=()=>{}
 }
 dismissGroup07=close
 const back=()=>{close();if(model)model()}
 const cancel=button(head,'×',back);cancel.setAttribute('aria-label','Zavřít')
 dialog.oncancel=e=>{e.preventDefault();if(!save.disabled)back()}
 const body=node(dialog,'div');body.className='bodyG3'
 node(body,'p',model?'Používej smyšlené údaje. Změny zůstanou jen v generálce. Křížkem se vrátíš bez změn.':'V TESTU používej smyšlené údaje. Kontakty uvidí vedení tvého týmu a pořadatelé.')
 const fields=node(body,'fieldset')
 const inputs={}
 function field(key,title,value,options){
  const l=node(fields,'label',title)
  const input=node(l,options?'select':'input');input.name=key;input.autocomplete='off'
  if(options)for(const [v,s] of Object.entries(options))input.add(new Option(s,v))
  else if(['beds','players','meals'].includes(key)){
   input.type='number';input.min=0;input.max=999;input.step=1;input.placeholder='Nezadáno'
  }else input.maxLength=key.endsWith('Contact')?120:80
  input.value=value??''
  inputs[key]=input
  return input
 }
 for(const [k,name] of [['captain','Vedoucí týmu'],['captainContact','Telefon nebo e-mail vedoucího'],['alternate','Zástupce'],['alternateContact','Telefon nebo e-mail zástupce']])field(k,name,t.contacts[k])
 const lodging=field('lodging','Ubytování',t.lodging,t.lodgingModes)
 const beds=field('beds','Požadovaná lůžka',t.beds)
 field('players','Počet hráčů',t.players).disabled=t.approved
 field('meals','Počet jídel celkem',t.meals)
 lodging.disabled=t.locked
 const own=()=>!t.locked&&['own','suggested'].includes(lodging.value)
 let lastBeds=beds.value
 lodging.onchange=()=>{
  if(own()){if(!beds.disabled)lastBeds=beds.value;beds.value='0'}
  else if(beds.disabled&&!t.locked)beds.value=lastBeds
  beds.disabled=t.locked||own()
 }
 lodging.onchange()
 if(t.locked)node(body,'p','Přidělené ubytování a lůžka mění pořadatel.')
 if(t.approved)node(body,'p','Počet hráčů je uzamčený po schválení soupisky.')
 node(body,'p','Neznámé počty nech prázdné. Při vlastním zajištění ubytování se pořadateli nahlásí 0 lůžek.')
 const foot=node(dialog,'div');foot.className='footG3'
 const status=node(foot,'span');status.setAttribute('role','status')
 const save=button(foot,model?'Uložit do modelu':'Uložit údaje',async()=>{
  for(const input of Object.values(inputs))if(!input.reportValidity())return
  if(busy||authBusy||data?.account!==account){status.textContent='Počkej na obnovení dat.';return}
  const contacts={}
  for(const k of Object.keys(t.contacts))contacts[k]=inputs[k].value.trim()
  const number=k=>inputs[k].value===''?null:Number(inputs[k].value)
  const values={contacts,lodging:lodging.value,beds:number('beds'),players:number('players'),meals:number('meals')}
  if(model){close();model(values);return}
  save.disabled=cancel.disabled=fields.disabled=true
  try{
   await call({action:'saveMyTeam',account,id:t.id,rev:revision,...values})
   if(!dialog.isConnected)return
   close();await sync();HokejDialog.notify('Údaje týmu uloženy')
  }catch(e){
   if(!dialog.isConnected)return
   if(e===401||e===403){close();await sync();return}
   status.textContent=e===409?'Evidence se změnila. Zavři okno a obnov přehled.':e===400?'Zkontroluj kontakty a počty.':'Zápis se nepodařilo ověřit. Obnov přehled.'
  }finally{save.disabled=cancel.disabled=fields.disabled=false}
 })
 checkLeader08=()=>{
  if(model){if(!data?.manager||data.account!==account)close();return}
  const latest=data.myTeams?.find(x=>x.id===t.id)
  if(!latest||data.account!==account||data.tournament.phase!=='open'){close();return}
  if(latest.rev===revision||fields.disabled)return
  const editable=({contacts,players,beds,meals,lodging,locked,approved})=>JSON.stringify([contacts,players,beds,meals,lodging,locked,approved])
  if(editable(latest)===editable(t))revision=latest.rev
  else{
   status.textContent='Údaje týmu se změnily. Zavři okno a otevři novou verzi.'
   fields.disabled=true
   save.hidden=true
  }
 }
 dialog.showModal();document.documentElement.classList.add('hz5locked')
}
const matches10=matchPlanner10({node,button,call,refresh:()=>sync()})
const dashboard=dashboard07({assistant:{
 history:source=>call({action:'moves146',account:source.account}),
 distribute:(source,items)=>source===data&&bulk.hidden&&sync({action:'distribute147',account:source.account,items}),
 save:(source,items)=>source===data&&bulk.hidden&&sync({action:'moveGroups146',account:source.account,items})
},matches10,leaderPanel08,staffDirectory07,controlCenter07,el,node,button,isMine,deadline,days,labels,roles,openTasks(time,id){
 if(!data||panel.hidden)return false
 if(editing||!bulk.hidden){
  dashboard.select(timeline06d?2:1)
  const form=list.querySelector('form')||bulk
  form.scrollIntoView({block:'center'})
  message('Nejdřív dokonči rozpracovanou úpravu úkolů.',true)
  return false
 }
 if(id!==undefined){
  selectedPerson='';search.value=scope.value=el('groupFilter').value=''
  openDuty=id
 }
 dashboard.select(time?2:1)
 timeline06d=time
 render()
 const item=id===undefined?null:[...list.querySelectorAll('.syncItem')].find(row=>row.dataset.id===String(id))
 const link=item?.querySelector('.dutyDetail summary')||el(time?'time06d':'list06d')
 link.scrollIntoView({block:'center'});link.focus({preventScroll:true})
 return true
}})
function selectOwner(key){
 if(!data||editing)return
 selectedPerson=selectedPerson===key?'':key
 search.value=scope.value=el('groupFilter').value=''
 render()
}
function shortcuts(rows,base){
 const box=el('progressSummary');box.replaceChildren()
 const line=node(box,'div');line.className='meterLine'
 progress(line,rows)
 const filters=[['late','Po termínu'],['today','Dnes'],['soon','Do 7 dnů'],['submitted','Ke kontrole']]
 if(canUseMine()){
  const count=data.items.filter(isMine).length
  const mine=button(line,'Moje úkoly '+count,()=>{
   if(!data||editing)return
   selectOwner(myKey())
   el('myDuties')?.focus()
  })
  mine.id='myDuties'
  mine.setAttribute('aria-pressed',String(selectedPerson===myKey()))
  filters.splice(3,0,['returned','Vráceno'])
 }
 for(const [key,label] of filters){
  const count=base.filter(d=>d.state===key||deadline(d)===key).length
  const badge=button(line,label+' '+count,()=>{
   if(!data||editing)return
   scope.value=scope.value===key?'':key
   render()
   box.querySelectorAll('button').forEach(b=>{if(b.dataset.filter===key)b.focus()})
  })
  badge.dataset.filter=key
  badge.setAttribute('aria-pressed',String(scope.value===key))
  if(count)badge.className=key
 }
}
const groupTools=node(el('groupOverview'),'div');groupTools.className='groupTools07'
const groupInfo=node(groupTools,'span')
const fillButton=button(groupTools,'Doplnit výchozí skupiny',async()=>{
 if(!data?.manager||busy||editing||authBusy||!bulk.hidden||!['open','draft'].includes(data.tournament.phase))return
 const source=data
 const tasks=source.items.filter(suggestion)
 if(!tasks.length||tasks.length>100)return
 const rows=[]
 for(const name of catalog07.values()){
  const names=tasks.filter(d=>suggestion(d)===name).map(d=>d.label)
  if(names.length)rows.push([name+' ('+names.length+')',names.join('\n')])
 }
 const ok=await HokejDialog.ask({article:true,title:'Doplnit výchozí skupiny?',scope:'Velín · TEST · Náhled',
  text:'Doplní se pouze skupina u '+tasks.length+' úkolů podle jejich oblasti, včetně případných ověřených úkolů. Výběr zahrnuje celý ročník bez ohledu na filtry. Stavy, řešitelé a již zadané skupiny zůstanou beze změny.',
  rows,ok:'Uložit ('+tasks.length+')',cancel:'Zrušit'})
 if(!ok)return
 if(data!==source||busy||editing||authBusy||!bulk.hidden||source.expires*1000<=Date.now()){
  message('Podklady se změnily. Otevři náhled znovu.',true);return
 }
 const items=tasks.map(d=>[d.id,d.version,suggestion(d)])
 await sync({action:'fillGroups',account:source.account,items})
})
const groupKey=d=>d.workgroup?'g:'+fold(d.workgroup):'none'
function groupOverview(selected){
 const cards=el('groupCards'),overview=el('groupOverview')
 cards.replaceChildren()
 overview.hidden=el('groupFilter').hidden
 if(overview.hidden)return
 const writable=data.manager&&['draft','open'].includes(data.tournament.phase)
 groupTools.hidden=!writable
 const proposals=data.items.filter(suggestion)
 const count=proposals.length
 groupInfo.textContent=!bulk.hidden?'Před doplněním zavři hromadné přiřazení.':count>100?'Příliš mnoho návrhů. Použij hromadné přiřazení.':count?'Návrhy pro úkoly bez skupiny · '+count+' · Před uložením uvidíš náhled.':'Žádné výchozí skupiny k doplnění.'
 fillButton.disabled=!count||count>100||!bulk.hidden
 const byGroup=new Map()
 for(const d of data.items){
  const key=groupKey(d)
  if(!byGroup.has(key))byGroup.set(key,[])
  byGroup.get(key).push(d)
 }
 for(const option of el('groupFilter').options){
  const key=option.value
  if(!key)continue
  const wrap=node(cards,'div');wrap.className='groupBox07'
  const card=button(wrap,'',()=>{
   if(!data||editing)return
   search.value=scope.value=''
   selectedPerson=''
   el('groupFilter').value=selected===key?'':key
   render()
   cards.querySelectorAll('button').forEach(b=>{if(b.dataset.group===key)b.focus()})
  })
  card.dataset.group=key
  card.setAttribute('aria-pressed',String(selected===key))
  const title=node(card,'span');title.className='groupTitle07'
  node(title,'i',key==='none'?'📥':groupIcons.get(fold(option.text))||'👥').setAttribute('aria-hidden','true')
  node(title,'b',option.text+' ('+(byGroup.get(key)?.length||0)+')')
  const rows=byGroup.get(key)||[]
  progress(card,rows)
  const late=rows.filter(d=>deadline(d)==='late').length
  if(late)node(card,'span','Po termínu · '+late).className='lateG3'
  if(data.manager&&key!=='none'){
   const original=groups().find(g=>'g:'+fold(g)===key)
   const profile=profile07(original)
   const lead=profile?.lead
   if(lead)node(card,'span','Vedoucí · '+(data.people.some(p=>p.id===lead)?person(lead):'Neaktivní účet')).className='leadG3'
   const detail=button(wrap,'Detail skupiny  ›',()=>openGroup07(original))
   detail.className='detailG3';detail.setAttribute('aria-label','Detail skupiny '+option.text)
  }
  const suggested=writable&&proposals.filter(d=>suggestion(d)===option.text).length
  if(suggested)node(card,'em','Navrženo +'+suggested)
  card.disabled=!rows.length&&selected!==key
 }
}
let selectedPerson=''
const clearPerson=el('clearPerson')
function resetPeople(keepMine=false){
 if(!keepMine)selectedPerson=''
 el('peopleOverview').hidden=true
 el('peopleOverview').open=false
 el('peopleCards').replaceChildren()
 clearPerson.hidden=true
 clearPerson.textContent=''
}
clearPerson.onclick=()=>{
 if(!data||editing)return
 selectedPerson=''
 render()
 search.focus()
}
// A team duty belongs to the registered team even if a leader accepted it.
function peopleOverview(){
 if(!data.manager){resetPeople(canUseMine()&&selectedPerson===myKey());return}
 const cards=el('peopleCards')
 cards.replaceChildren()
 const {entries,buckets,duplicates}=workload07()
 el('peopleOverview').hidden=!entries.length
 const found=entries.some(([key])=>key===selectedPerson)
 if(!found&&selectedPerson!==myKey())selectedPerson=''
 clearPerson.hidden=!found
 clearPerson.textContent=''
 for(const [key,name] of entries){
  const rows=buckets.get(key)||[]
  const title=key.startsWith('p:')&&duplicates.get(fold(name))>1?name+' ('+key.slice(2)+')':name
  const active=selectedPerson===key
  if(active)clearPerson.textContent='Zrušit výběr · '+title+' ×'
  const card=button(cards,'',()=>{
   if(!data?.manager||editing)return
   selectOwner(key)
   cards.querySelectorAll('button').forEach(b=>{if(b.dataset.owner===key)b.focus()})
  })
  card.dataset.owner=key
  card.setAttribute('aria-pressed',String(active))
  node(card,'span',title)
  if(!rows.length){node(card,'small','Bez úkolů');continue}
  progress(card,rows)
  const pending=rows.filter(d=>!['verified','skipped'].includes(d.state))
  const overdue=pending.filter(d=>deadline(d)==='late').length
  const review=pending.filter(d=>d.state==='submitted').length
  const skipped=rows.filter(d=>d.state==='skipped').length
  node(card,'small','Zbývá '+pending.length+' · Ke kontrole '+review)
  const late=node(card,'small','Po termínu '+overdue+(skipped?' · Vynecháno '+skipped:''))
  if(overdue)late.className='late'
 }
}
function byDeadline(a,b){
 const closed=d=>Number(['verified','skipped'].includes(d.state))
 return closed(a)-closed(b)||(a.due||'9999-12-31').localeCompare(b.due||'9999-12-31')
}
function returnForm(row,d,resuming=false){
 if((busy&&!resuming)||editing)return
 editing=true
 const form=node(row,'form');form.className='ops'
 const reason=node(node(form,'label','Co je potřeba opravit? (nepovinné, nejvýše 400 znaků)'),'textarea')
 reason.rows=2;reason.maxLength=400
 node(form,'button','Vrátit k opravě').type='submit'
 button(form,'Zrušit',()=>{editing=false;render();sync()})
 form.onsubmit=e=>{
  e.preventDefault();editing=false
  return sync({id:d.id,version:d.version,action:'returned',reason:reason.value.trim()})
 }
 if(!resuming)reason.focus()
}
const bulk=el('bulk'),pick=el('bulkToggle'),bulkWho=el('bulkWho'),bulkGroup=el('bulkGroup')
const chosen=new Map()
let available=[]
closeBulk()
function closeBulk(){
 chosen.clear();available=[]
 bulk.hidden=true;pick.setAttribute('aria-expanded','false')
 bulkWho.replaceChildren();bulkGroup.value='';bulk.querySelector('.picker07')?.remove()
 el('bulkWarning').textContent=el('bulkInfo').textContent=''
}
function eligible(d){
 return d.team===null&&['open','accepted','returned'].includes(d.state)
}
function bulkPlan(){
 const account=bulkWho.value||null
 const group=resolveGroup07(bulkGroup.value)
 const tasks=available.filter(d=>chosen.has(d.id))
 const changes=tasks.filter(d=>(account&&account!==d.responsible)||(group&&group!==d.workgroup))
 const allowed=!account||data.people.some(p=>p.id===account&&
  (['admin','organizer'].includes(p.role)||tasks.every(d=>d.audience==='crew')))
 return {account,group,tasks,changes,allowed}
}
function updateBulk(){
 if(!data||bulk.hidden)return
 const {tasks,changes,allowed}=bulkPlan()
 if(tasks.length)el('bulkWarning').textContent=''
 const all=el('bulkAll')
 all.checked=!!tasks.length&&tasks.length===available.length
 all.indeterminate=!!tasks.length&&!all.checked
 all.disabled=!available.length||available.length>100
 const issue=bulk.querySelector('.picker07')?.value==='new'&&!group?'Doplň název vlastní skupiny.':!allowed?'Vybraný člověk nemůže převzít všechny označené úkoly. Vyber jiného řešitele nebo uprav výběr.':
  available.length>100?'Označ nejvýše 100 úkolů nebo zpřesni filtr.':''
 el('bulkInfo').textContent='Vybráno '+tasks.length+' z '+available.length+' dostupných · Ke změně '+changes.length+(issue?' · '+issue:'')
 el('bulkSave').disabled=!changes.length||!allowed||tasks.length>100
}
function drawBulk(rows,enabled){
 pick.hidden=!enabled
 if(!enabled){closeBulk();return}
 if(bulk.hidden)return
 groupPicker(bulkGroup,null)
 available=rows.filter(eligible)
 const previous=bulkWho.value
 bulkWho.replaceChildren()
 bulkWho.add(new Option('Ponechat řešitele',''))
 for(const id of new Set(data.people.map(p=>p.id)))bulkWho.add(new Option(person(id,true),id))
 bulkWho.value=data.people.some(p=>p.id===previous)?previous:''
 const changed=[...chosen].some(([id,v])=>!data.items.some(d=>d.id===id&&d.version===v&&eligible(d)))
 if(changed||(previous&&!bulkWho.value)){
  chosen.clear()
  el('bulkWarning').textContent='Úkoly nebo řešitel se mezitím změnili. Pro kontrolu vyber úkoly znovu.'
 }else for(const id of chosen.keys())if(!available.some(d=>d.id===id))chosen.delete(id)
 updateBulk()
}
pick.onclick=()=>{
 if(!data?.manager||busy||authBusy||editing)return
 if(bulk.hidden){bulk.hidden=false;pick.setAttribute('aria-expanded','true')}
 else closeBulk()
 render()
}
el('bulkAll').onchange=e=>{
 if(!data||bulk.hidden)return
 chosen.clear()
 if(e.target.checked)for(const d of available)chosen.set(d.id,d.version)
 render()
}
bulkGroup.oninput=bulkWho.onchange=updateBulk
el('bulkSave').onclick=async()=>{
 if(!data?.manager||busy||editing||authBusy||bulk.hidden)return
 const {account,group,tasks,changes,allowed}=bulkPlan()
 if(!allowed||!changes.length||tasks.length>100||el('bulkSave').disabled)return
 const reset=changes.filter(d=>account&&account!==d.responsible&&d.state!=='open').length
 const lines=['Změnit úkoly ('+changes.length+' z '+tasks.length+' vybraných)?',
  'Řešitel: '+(account?person(account,true):'beze změny'),'Skupina: '+(groupLabel07(group)||'beze změny')]
 if(reset)lines.push('Změna řešitele vrátí do stavu Čeká '+reset+' úkolů a odstraní případný důvod vrácení.')
 const reassign=changes.filter(d=>account&&d.responsible&&account!==d.responsible).length
 if(reassign)lines.push('Úkoly převedené od jiného řešitele: '+reassign)
 if(changes.length<=6)lines.push(...changes.map(d=>'• '+d.label))
 const source=data
 if(!await HokejDialog.ask({title:'Hromadné přiřazení',text:lines.join('\n'),scope:'Velín · TEST',ok:'Potvrdit změny'}))return
 if(!data||source!==data||busy||editing||authBusy||bulk.hidden||data.expires*1000<=Date.now()){
  message('Úkoly se mezitím změnily. Zkontroluj výběr.',true);return
 }
 const items=changes.map(d=>[d.id,d.version])
 closeBulk();pick.disabled=true;render()
 try{await sync({action:'assignMany',items,account,group})}
 finally{pick.disabled=false}
}
// One open card. Keep unsent text only in this tab, never persist the feed.
let openDuty='', thread=null, drafts=new Map()
function forgetThreads(){
 openDuty='';thread=null;drafts=new Map()
}
const eventLabels={accepted:'Převzetí úkolu',submitted:'Odevzdání ke kontrole',verified:'Ověření úkolu',
 returned:'Vrácení k opravě',assign:'Změna přiřazení',skipped:'Vynechání úkolu',comment:'Komentář'}
function journalTime(value){
 return new Date(value.replace(' ','T')+'Z').toLocaleString('cs-CZ',{
  timeZone:'Europe/Prague',dateStyle:'short',timeStyle:'short'})
}
function dutyTitle(info,d){
 const details=node(info,'details');details.className='dutyDetail'
 const title=node(details,'summary')
 node(title,'strong',d.label)
 const container=node(details,'div');container.className='journal'
 const open=()=>{
  if(thread&&thread.details!==details){
   thread.details.open=false
   thread.container.replaceChildren()
  }
  openDuty=d.id
  const t=thread={details,container,d,loading:false,sending:false,events:[]}
  t.status=node(container,'small','Načítám detail…');t.status.setAttribute('role','status')
  t.description=node(container,'div')
  t.compose=node(container,'div')
  t.feed=node(container,'div')
  t.more=button(container,'Starší záznamy',()=>loadThread(t,true));t.more.hidden=true
  loadThread(t)
 }
 details.ontoggle=()=>{
  if(!details.isConnected||!data||document.hidden)return
  if(details.open){if(thread?.details!==details)open()}
  else{
   if(thread?.details===details){thread=null;openDuty=''}
   container.replaceChildren()
  }
 }
 if(openDuty===d.id){details.open=true;open()}
 return title
}
function showDescription(t,x){
 const {d,description:box}=t
 box.replaceChildren()
 const field=(name,value)=>{
  if(value){const line=node(box,'div');node(line,'b',name+' · ');node(line,'span',value)}
 }
 field('Řešitel',x.owner||'Bez řešitele')
 field('Pracovní skupina',groupLabel07(d.workgroup)||'Bez skupiny')
 field('Termín',d.due?.split('-').reverse().join('. ')||'Bez termínu')
 field('Jak postupovat',x.instructions||'Pokyny zatím nejsou vyplněné.')
 field('Kdy je hotovo',x.goal)
 field('Tip z praxe',x.tip)
 if(!x.canComment){
  t.compose.replaceChildren();t.input=null
  node(t.compose,'small','Komentáře jsou pouze ke čtení.')
  return
 }
 if(t.input)return
 t.compose.replaceChildren()
 const label=node(t.compose,'label','Přidat komentář')
 const input=t.input=node(label,'textarea')
 input.rows=2;input.maxLength=400
 input.placeholder='Poznámka k úkolu'
 input.value=drafts.get(d.id)?.body||''
 node(t.compose,'small','Komentář uvidí každý s přístupem k úkolu, i po změně řešitele.')
 const send=t.send=button(t.compose,'Přidat komentář',()=>sendComment(t))
 t.feedback=node(t.compose,'small');t.feedback.setAttribute('role','status')
 input.oninput=()=>{
  if(input.value)drafts.set(d.id,{body:input.value,version:d.version})
  else drafts.delete(d.id)
  send.disabled=!input.value.trim()||t.sending
  t.feedback.textContent=''
 }
 send.disabled=!input.value.trim()
}
function drawEvents(t){
 t.feed.replaceChildren()
 node(t.feed,'b','Komentáře a historie')
 if(!t.events.length)node(t.feed,'small','Zatím bez záznamů.')
 for(const e of t.events){
  const item=node(t.feed,'div');item.className='entry';item.dataset.kind=e.action
  node(item,'small',journalTime(e.created)+' · '+e.author)
  node(item,'b',eventLabels[e.action]||'Změna úkolu')
  if(e.assignee)node(item,'div',e.assignee+' · '+(e.workgroup||'Bez skupiny'))
  if(e.body)node(item,'div',(e.action==='returned'?'Důvod vrácení · ':'')+e.body)
 }
}
function currentThread(t){
 return thread===t&&data&&!document.hidden&&t.details.open&&t.details.isConnected
}
async function loadThread(t,older=false){
 if(!currentThread(t)||t.loading||t.sending)return
 t.loading=true;t.more.disabled=true
 const before=older?t.events.at(-1)?.id:null
 try{
  const x=await call({action:'detail',id:t.d.id,before,account:data.account})
  if(!currentThread(t))return
  if(x.version!==t.d.version){
   t.container.replaceChildren()
   node(t.container,'small','Úkol se mezitím změnil. Obnov seznam.')
   return
  }
  t.status.textContent=''
  if(!older)showDescription(t,x)
  const previous=t.events
  if(!older&&previous.length&&previous[0].id===x.events[0]?.id)return
  t.events=older?previous.concat(x.events):x.events
  drawEvents(t)
  t.more.hidden=!x.more
 }catch(e){
  if(!currentThread(t))return
  if([401,403,404].includes(e)){
   clear();issued=null;message('Ověřuji přístup…');sync();return
  }
  t.status.textContent='Detail se nepodařilo načíst. '
  button(t.status,'Zkusit znovu',()=>loadThread(t,older))
 }finally{
  t.container.style.minHeight=""
  t.loading=false;t.more.disabled=false
  if(t.reload){t.reload=false;loadThread(t)}
 }
}
async function sendComment(t){
 if(!currentThread(t)||t.sending||!t.input?.value.trim())return
 const id=t.d.id,draft=drafts.get(id)
 if(!draft||draft.version!==t.d.version)return
 draft.requestId??=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 t.sending=true;t.send.disabled=true;t.input.readOnly=true
 t.feedback.textContent='Ukládám komentář…'
 try{
  await call({action:'comment',id,version:t.d.version,account:data.account,body:draft.body,requestId:draft.requestId})
  if(drafts.get(id)===draft)drafts.delete(id)
  if(!currentThread(t))return
  t.input.value='';t.feedback.textContent='Komentář uložen.'
 }catch(e){
  if(!currentThread(t))return
  if([401,403,404].includes(e)){clear();issued=null;sync();return}
  t.feedback.textContent=e===409?'Úkol nebo přístup se změnil. Obnov seznam.':'Uložení se nepodařilo potvrdit. Zkontroluj historii nebo zkus komentář odeslat znovu.'
  return
 }finally{
  t.sending=false;t.input.readOnly=false;t.send.disabled=!t.input.value.trim()
 }
 if(t.loading)t.reload=true
 else if(currentThread(t))loadThread(t)
}
function render(restored){
 if(!data||editing)return
 identify()
 economics.show(data,restored?.financeTab07)
 registry.show(data)
 consult06.show(data,restored?.consultTab07)
 if(data.roles.includes('consultant')){dashboard.reset();panel.hidden=true;renderedDay=pragueDay();return}
 const {items,manager,tournament:t,teams}=data
 const writable=['open','draft'].includes(t.phase)
 panel.hidden=false;init.hidden=!manager||!writable
 el('syncEvent').textContent=[t.year,t.arena,t.city,manager?teams.filter(x=>x.status==='confirmed').length+' potvrzených přihlášek':'',writable?'':'Pouze pro čtení'].filter(Boolean).join(' · ')
 renderedDay=pragueDay()
 dashboard.show(data,renderedDay)
 const selected=groupMenu()
 const q=taskText(search.value)
 clearFilters.hidden=!(selectedPerson||selected||q||scope.value)
 peopleOverview()
 const base=items.filter(d=>(!selectedPerson||ownerKey(d)===selectedPerson)&&(!selected||selected===groupKey(d))&&
 taskText([d.label,d.teamLabel,d.area,groupLabel07(d.workgroup),d.responsible,person(d.responsible)].join(' ')).includes(q))
 const rows=base.filter(d=>!scope.value||[d.audience,d.state,deadline(d)].includes(scope.value))
 el('time06d').setAttribute('aria-pressed',String(timeline06d))
 el('list06d').setAttribute('aria-pressed',String(!timeline06d))
 el('taskOrder').hidden=timeline06d
 el('tip06d').hidden=!timeline06d
 list.classList.toggle('time06d',timeline06d)
 if(timeline06d)rows.sort((a,b)=>(a.due||'9999-12-31').localeCompare(b.due||'9999-12-31')||a.label.localeCompare(b.label,'cs'))
 else if(el('taskOrder').value==='due')rows.sort(byDeadline)
 drawBulk(rows,manager&&writable)
 groupOverview(selected)
 shortcuts(rows,base)
 count07.textContent='Úkoly · '+rows.length+' z '+items.length
 months07.replaceChildren(new Option('Na měsíc…',''))
 months07.hidden=!timeline06d||!rows.length
 thread=null
 if(!rows.some(d=>d.id===openDuty))openDuty=''
 for(const [id,draft] of drafts){
  if(!items.some(d=>d.id===id&&d.version===draft.version)){
   drafts.delete(id)
   notice='Úkol se změnil. Rozepsaný komentář nebyl odeslán.'
  }
 }
 list.replaceChildren()
 if(!rows.length&&selectedPerson===myKey()&&!items.some(isMine))node(list,'p','Zatím nemáš žádné přiřazené úkoly.')
 else if(!rows.length)node(list,'p',items.length?'Žádný úkol neodpovídá filtru.':'Zatím tu nemáš žádné úkoly.')
 let month06d
 for(const d of rows){
  if(timeline06d){
   const month=d.due?.slice(0,7)||''
   if(month!==month06d){
    month06d=month
    const caption=/^\d{4}-(0[1-9]|1[012])$/.test(month)?new Date(month+'-01T12:00:00Z').toLocaleDateString('cs-CZ',{month:'long',year:'numeric',timeZone:'UTC'}):'Bez termínu'
    const marker=node(list,'h3',caption)
    marker.className='month06d';marker.tabIndex=-1
    months07.add(new Option(caption,month||'undated'))
   }
  }
  const row=node(list,'article');row.className='syncItem';row.dataset.state=d.state;row.dataset.id=d.id
  const info=dutyTitle(node(row,'div'),d)
  node(info,'span',labels[d.state]||d.state).className='state07'
  const meta=node(info,'small',[d.teamLabel||d.area,groupLabel07(d.workgroup)===d.area?null:groupLabel07(d.workgroup),person(d.responsible)].filter(Boolean).join(' · '))
  const flag=deadline(d),delta=days(d)
  const date=d.due?.split('-').reverse().join('. ')||'Bez termínu'
  const note=flag==='late'?'Po termínu · '+(-delta)+' d':flag==='today'?'Termín dnes':flag==='soon'?'Za '+delta+' d':''
  row.dataset.deadline=flag
  node(meta,'span',date+(note?'  ·  '+note:'')).className='due07 '+flag
  if(d.return_reason)node(info,'small','Důvod vrácení · '+d.return_reason).className='reason'
  if(!writable||d.team!==null&&(t.phase!=='open'||d.teamStatus!=='confirmed'))continue
  const ops=node(row,'div');ops.className='ops'
  if(!bulk.hidden){
   if(eligible(d)){
    const label=node(ops,'label')
    const check=node(label,'input');check.type='checkbox';check.checked=chosen.has(d.id)
    check.setAttribute('aria-label','Vybrat úkol '+d.label)
    node(label,'span','Vybrat')
    check.onchange=()=>{
     if(check.checked)chosen.set(d.id,d.version)
     else chosen.delete(d.id)
     updateBulk()
    }
   }
   continue
  }
  if(manager&&!d.team&&['open','accepted','returned'].includes(d.state))button(ops,d.responsible?'Předat kolegovi':'Přiřadit',()=>edit(row,d))
  if(manager&&d.quick15)button(ops,'Mám zařízeno',async()=>{
   if(!await HokejDialog.ask({title:'Označit úkol jako zařízený?',scope:'Příprava turnaje',text:d.label+' · Potvrzuješ splnění i kontrolu úkolu.',ok:'Ano, zařízeno',cancel:'Zpět'}))return
   if(row.isConnected&&data?.manager)sync({action:'done15',account:data.account,id:d.id,version:d.version})
  }).className='finish15'
  const next=d.state==='submitted'&&manager?['verified','returned']:manager&&d.team?[]:
    ['open','returned'].includes(d.state)?['accepted']:d.state==='accepted'?['submitted']:[]
  for(const action of next)button(ops,action==='submitted'?'Předat ke kontrole':actions[action],()=>action==='returned'?returnForm(row,d):sync({id:d.id,version:d.version,action}))
 }
}
async function call(body,path='/api/velin/2027'){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
 try{
  const res=await fetch(path,{credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal,
    ...(!body?{headers:{'X-Velin-Workspace':'05d'}}:{}),
    ...(body?{method:'POST',headers:{'Content-Type':'application/json',...(['assignMany','fillGroups','distribute147','moveGroups146','groupAssign'].includes(body.action)?{'X-Velin-Bulk':'1'}:{})},body:JSON.stringify(body)}:{})})
  if(!res.ok)throw res.status
  return await res.json()
 }finally{clearTimeout(timer)}
}
async function sync(body,entering=false){
 if(!body&&document.querySelector?.('.pad13'))return
 if(root.hidden||busy||editing||document.hidden||authBusy)return
 const wasSignedIn=!refreshTop.hidden||!!paused
 const seq=++sequence
 busy=true
 if(body){notice='';message('Ukládám…')}
 try{
  if(body){
   try{
    const result=await call(body)
    if(seq!==sequence)return
    notice=['assignMany','fillGroups','distribute147','moveGroups146'].includes(body.action)?'Uloženo úkolů '+result.saved:result.added!=null?'Přidáno úkolů '+result.added:'Uloženo'
    HokejDialog.notify(notice)
   }catch(e){
    if(seq!==sequence)return
    if(e!==409)throw e
    if(body.action==='distribute147')HokejDialog.notify('Nic se nepřiřadilo. Zkontroluj úkoly a členství ve skupinách.')
    if(body.action==='moveGroups146')HokejDialog.notify('Nic se nepřesunulo. Zkontroluj nové údaje a zopakuj výběr.')
    notice='Změna se neuložila. Verze nebo oprávnění se změnily. Zkontroluj aktuální stav.'
   }
  }
  const fresh=await call()
  if(seq!==sequence)return
  const secret=fresh.workspaceKey
  delete fresh.workspaceKey
  if(fresh.expires*1000<=Date.now())throw 401
  if(keySession&&keySession!==secret){issued=null;clear()}
  if(body||renderedDay!==pragueDay()||JSON.stringify(data)!==JSON.stringify(fresh)){
   if(paused&&!sameAccess(paused,fresh))issued=null
   if(data&&!sameAccess({account:data.account,manager:data.manager,roles:JSON.stringify([...data.roles].sort()),year:data.tournament.year,expires:data.expires},fresh)){
    issued=null;clear()
   }
   if(!key||opening){
    await unlockWorkspace(fresh,secret,seq)
    if(seq!==sequence)return
    opening=false
   }
   data=fresh
   checkLeader08()
   resumeView()
   if(entering&&typeof window!=='undefined'){
    // Demo anchors must not override the shared workspace on reload.
    if(/^#(prehled|osa|tymy|ekonomika|web)$/.test(location.hash))
     history.replaceState(history.state,'',location.pathname+location.search)
    window.scrollTo({top:0,left:0,behavior:'instant'})
   }
   if(!returningAccounts)void checkpoint()
   if(issued?.invite&&data.roles.includes("admin"))reveal()
  }else if(thread)loadThread(thread)

  if(invitation?.account===fresh.account)invitation=null
  if(invitation){message('Jsi přihlášen jako '+fresh.account+'. Pro použití pozvánky se nejprve odhlas.',true);return}
  message([notice,updated06()].filter(Boolean).join(' · '),notice.startsWith('Změna'))
  return true
 }catch(e){
  if(seq!==sequence)return
  if([401,403,404].includes(e)){
   if(wasSignedIn&&e!==404&&!invitation){end06();return}
   clear();notice=''
   if(e!==401)issued=null
   if(e===401){if(invitation){await preview();return}setupLogin();if(issued?.key)reveal();else issued=null}
   if(e===403){signed.hidden=false;accounts.hidden=true;signed.open=true;el('identity').textContent='Účet'}
   message(({401:invitation?'Pozvánka pro '+invitation.account:'Přihlas se ke společným úkolům.',403:'K ročníku nemáš přístup.',404:'Sdílení zatím není zapnuté.'})[e],true)
  }else{
   if(body)notice='Výsledek uložení není potvrzený. Před opakováním ověř stav.'
   message(notice+' Spojení se nezdařilo. Zobrazená data mohou být starší.',true)
   list.querySelectorAll('button').forEach(b=>b.disabled=true);init.disabled=true
   if(thread){thread.details.open=false;thread.container.replaceChildren()}
   closeBulk();pick.hidden=true;forgetThreads();data=null
  }
 }finally{if(seq===sequence){busy=false;if(data)init.disabled=false}}
}
function show(on){
 if(busy||editing||authBusy)return
 issued=null
 root.hidden=!on;el('prehled').hidden=on
 document.querySelectorAll('header nav a[href^="#"]').forEach(a=>a.hidden=on)
 document.querySelector('header .test').textContent=on?'TEST · Společné úkoly':'TEST · Ukázková data'
 toggle.textContent=on?'Vyzkoušet ukázku bez přihlášení':'Přihlásit se do Velínu'
 // A deliberate switch to the demo keeps the encrypted shared workspace.
 if(!on&&data){rememberY();key=keySession=null;opening=!!stored()}
 if(on&&!invitation&&stored())opening=true
 notice='';clear(opening)
 if(on){message('Ověřuji přístup…');return sync()}
}
toggle.onclick=()=>{invitation=null;return show(root.hidden)}
function fromLink(){
 if(typeof location==='undefined'||!location.hash.startsWith('#pozvanka='))return
 const value=location.hash
 history.replaceState(null,'',location.pathname)
 resetWorkspace()
 invitation=null
 if(!parseLink('https://hokej-app-test.habza.cz/velin-2027'+value)){
  show(true)?.then(()=>message('Odkaz je neúplný. Otevři celou pozvánku od pořadatele.',true))
  return
 }
 return show(true)
}
addEventListener('hashchange',fromLink)
const initial=fromLink()
refreshTop.onclick=()=>manual06()
init.onclick=()=>sync({action:'initialize'})
for(const [id,time] of [['time06d',true],['list06d',false]])el(id).onclick=()=>{
 if(!data||timeline06d===time)return
 if(editing||busy||authBusy){message(editing?'Nejdřív dokonči úpravu úkolu.':'Probíhá aktualizace. Zkus to za chvíli.',true);return}
 dashboard.select(time?2:1)
 timeline06d=time;render()
}
search.oninput=el('taskOrder').onchange=scope.onchange=el('groupFilter').onchange=render
addEventListener('online',()=>sync())
addEventListener('offline',()=>message('Bez připojení. Změny nelze uložit.',true))
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(!authBusy)sequence++;busy=false;pauseView();notice='';message('Ověřuji přístup…')}
 else if(!authBusy)sync()
})
addEventListener('pageshow',()=>sync())
setInterval(()=>{if(!document.hidden&&(!panel.hidden||paused||data?.roles.includes("consultant"))&&!editing&&!authBusy)sync()},30000)
watchWorkspace(!initial)
return initial
})()
