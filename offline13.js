// The offline document contains only the pad, never the organizer workspace.
const rescuePath13='/velin-2027-stolek'
async function cache13(){
 if(!navigator.serviceWorker||!window.caches)return false
 try{
  const current=await navigator.serviceWorker.getRegistration('/')
  const reg=current?.active&&!navigator.onLine?current:await navigator.serviceWorker.register('/sw.js',{scope:'/'})
  if(!reg.active)await navigator.serviceWorker.ready
  const cached=await caches.match(rescuePath13)
  return !!cached&&cached.ok&&(await cached.text()).includes('id="rescue13"')&&!!(await caches.match('/velin-2027'))
 }catch{return false}
}
function unsealOnExit13(){
 for(const key of Object.keys(localStorage).filter(k=>k.startsWith('hokej13.2027.'))){
  const v=JSON.parse(localStorage.getItem(key))
  if(!v?.seal)continue
  if(v.queue?.length||v.draft)localStorage.setItem(key,JSON.stringify({queue:v.queue,draft:v.draft,v:v.v}))
  else localStorage.removeItem(key)
 }
}
async function protect13(code,key,value,seal){
 const enc=new TextEncoder()
 const secret=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey'])
 const salt=seal?new Uint8Array(seal.salt):crypto.getRandomValues(new Uint8Array(16))
 const iv=seal?new Uint8Array(seal.iv):crypto.getRandomValues(new Uint8Array(12))
 const aes=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const alg={name:'AES-GCM',iv,additionalData:enc.encode(key)}
 if(seal)return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(alg,aes,new Uint8Array(seal.bytes))))
 const bytes=await crypto.subtle.encrypt(alg,aes,enc.encode(JSON.stringify(value)))
 return {salt:[...salt],iv:[...iv],bytes:[...new Uint8Array(bytes)],expires:value.data.matchUntil||value.data.expires}
}
function pin13(parent,setup,action){
 const form=document.createElement('form')
 form.className='pin13'
 const caption=document.createElement('label')
 caption.textContent=setup?'Zvol místní kód pro tento zápas (min. 8 znaků). Použij jiný kód než heslo do Velínu.':'Místní kód zápasu'
 const field=document.createElement('input')
 field.type='password';field.autocomplete='off';field.required=true;field.minLength=8;field.maxLength=128
 caption.append(field);form.append(caption)
 const repeat=field.cloneNode()
 if(setup){repeat.placeholder='Zopakuj kód';repeat.setAttribute('aria-label','Zopakuj kód');form.append(repeat)}
 const send=document.createElement('button');send.textContent=setup?'Připravit offline':'Odemknout';form.append(send)
 const info=document.createElement('div');info.setAttribute('role','status');form.append(info)
 form.onsubmit=async ev=>{
  ev.preventDefault()
  if(send.disabled)return
  if(setup&&field.value!==repeat.value){info.textContent='Kódy se liší.';return}
  send.disabled=true;info.textContent='Pracuji…'
  try{await action(field.value);form.remove()}
  catch{info.textContent=setup?'Příprava se nezdařila. Ověř připojení a místo v zařízení.':'Ověř kód a platnost přihlášení. Případně otevři Velín online.'}
  finally{field.value=repeat.value='';send.disabled=false}
 }
 parent.append(form)
}
function export13({m,pair,r,s,queue,draft,sim}){
 // Only shirt numbers, no names, session data or internal account identifiers.
 const snapshot={format:'HOKEJ ZZS 13c',year:2027,exported:new Date().toISOString(),mode:sim?'Generálka':'TEST',
  game:m.no,teams:pair,rev:s.rev,rules:s.rules,score:[r.home,r.away],state:r.state,period:r.period,
  elapsed:format11(elapsed11(r)),running:r.timer?.since!=null,version:r.v,sn:r.sn,
  events:r.events,waiting:queue.map(a=>({version:a.v,action:a.packet.op,value:a.packet.value})),draft}
 const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='HOKEJ-ZZS-'+(sim?'GENERALKA':'TEST')+'-utkani-'+m.no+'-v'+r.v+'.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function offlineHome13(){
 const board=document.getElementById('rescue13')
 if(!board)return
 const node=(p,t,v='')=>{const el=document.createElement(t);el.textContent=v;p.append(el);return el}
 const button=(p,v,fn)=>{const b=node(p,'button',v);b.type='button';b.onclick=fn;return b}
 const close=()=>location.reload()
 async function call(body){
  const c=new AbortController(),timeout=setTimeout(()=>c.abort(),12000)
  try{
   const res=await fetch('/api/velin/2027',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:c.signal,
    headers:body?{'Content-Type':'application/json'}:{'X-Velin-Workspace':'05d'},body:body?JSON.stringify(body):undefined})
   if(!res.ok)throw res.status
   return await res.json()
  }finally{clearTimeout(timeout)}
 }
 const msg=node(board,'p','Hledám připravený zápas…')
 let count=0
 try{
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith('hokej13.2027.'))){
   const saved=JSON.parse(localStorage.getItem(key))
   if(!saved?.seal||saved.seal.expires*1000<=Date.now())continue
   count++
   const box=node(board,'section')
   node(box,'h2','Utkání #'+key.split('.').pop()+' · TEST')
   pin13(box,false,async code=>{
    const raw=localStorage.getItem(key),copy=JSON.parse(raw)
    const {data,m,pair,rules,rev,squads}=await protect13(code,key,null,copy.seal)
    if((data.matchUntil||data.expires)*1000<=Date.now()||raw!==localStorage.getItem(key)||padKey13(data,{rev},m.no)!==key)throw Error()
    const s={rev,rules,records:{[m.no]:{...copy.base,squads}}}
    pad13({board,data,s,m,pair,sim:false,call,node,button,close,recovered:true})
   })
  }
  if(localStorage.getItem('hokej13.demo')){
   count++
   button(board,'Pokračovat v generálce',()=>pad13({board,data:{expires:Date.now()/1000+86400},s:{records:{},rules:preset12('clean')},m:{no:1},
    pair:['HC Ledoví medvědi','HC Rysi'],sim:true,practice:true,node,button,close}))
  }
  msg.textContent=count?'Vyber uložený zápas na tomto zařízení.':'Žádný připravený zápas. Otevři Velín online a připrav stolek. Po vypršení režimu se stejným účtem otevři utkání ve Velínu. Neodeslané změny zůstávají v zařízení.'
 }catch{msg.textContent='Místní zápis se nepodařilo načíst. Otevři Velín online.'}
 const back=node(board,'a','← Zpět do Velínu');back.href='/velin-2027'
}
if(typeof document!=='undefined'&&location.pathname==='/velin-2027'){
 void cache13()
 const link=document.querySelector('.rescueLink13')
 if(link){
  const show=()=>{try{link.hidden=navigator.onLine&&!Object.keys(localStorage).some(k=>k.startsWith('hokej13.'))}catch{link.hidden=true}}
  show();addEventListener('offline',show);addEventListener('online',show)
 }
}
