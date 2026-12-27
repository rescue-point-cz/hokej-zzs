import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// Minimal UI adapter: runs the actual client, without a renderer or network.
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value='';this.classList={toggle(){}}}
 append(e){this.children.push(e)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 focus(){}
 reportValidity(){return true}
 add(o){this.append(o)}
 get options(){return this.children}
 querySelectorAll(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.querySelectorAll(tag)])}
}
export async function testClients(run,authenticate){
 const client=async (user,link='')=>{
  const location={hash:link?new URL(link).hash:'',pathname:'/velin-2027'}
  const history={replaceState(a,b,path){assert.equal(path,location.pathname);location.hash=''}}
  const events={},ui={},doc={getElementById:id=>ui[id]??=new Element(id),querySelectorAll:()=>[],querySelector:()=>new Element(),
   createElement:t=>new Element(t),addEventListener:(k,f)=>events[k]=f}
  for(const [,id] of readFileSync("../public-test/velin-2027.html","utf8").matchAll(/ id="([^"]+)"/g))doc.getElementById(id)
  doc.getElementById('shared').hidden=true
  let offline=false,job,cycle
  const fetch=async (url,opt)=>{
   if(url==='/api/velin/auth'){
    assert.ok(!opt.body.includes('zkusebni heslo'))
    return authenticate(user,opt.body)
   }
   assert.equal(url,'/api/velin/2027')
   if(offline)throw Error('offline')
   job=run(user,opt.body)
   const {status,data}=await job
   return {ok:status===200,status,json:async()=>data}
  }
  await vm.runInNewContext(readFileSync('../public-test/shared.js','utf8'),{location,history,crypto,TextEncoder,confirm:()=>true,document:doc,fetch,AbortController,setTimeout,clearTimeout,
    Option:class extends Element{constructor(t,v){super('option');this.value=v}},setInterval:(f,t)=>{assert.equal(t,30000);cycle=f},addEventListener:(k,f)=>events[k]=f})
  const settle=async()=>{do{const current=job;await current;await new Promise(r=>setImmediate(r));if(current===job)break}while(true)}
  if(!link)await ui.syncToggle.onclick()
  await settle()
  assert.equal(location.hash,'')
  const click=async (row,text)=>{
   const btn=row.querySelectorAll('button').find(b=>b.textContent===text)
   assert.ok(btn&&!btn.disabled,text);btn.onclick();await settle()
  }
  return {ui,click,rows:()=>ui.syncList.children.filter(e=>e.tag==="article"),get:id=>ui.syncList.children.find(d=>d.dataset.id===id),
   poll:async()=>{cycle();await settle()},setOffline:b=>offline=b,reconnect:async()=>{events.online();await settle()},
   edit:async(row)=>{
    await click(row,'Přiřadit')
    const form=row.querySelectorAll('form')[0]
    form.querySelectorAll('select')[0].value='sport'
    form.querySelectorAll('input')[0].value='Ledová plocha'
    form.onsubmit({preventDefault(){}});await settle()
   }}
 }
 const admin=await client('admin')
 const event={preventDefault(){}}
 assert.equal(admin.ui.accounts.hidden,false)
 await admin.ui.accounts.onclick()
 assert.equal(admin.ui.manage.hidden,false)
 admin.ui.newName.value='staff2'
 admin.ui.newRole.value='crew'
 await admin.ui.inviteForm.onsubmit(event)
 const url=admin.ui.issued.value
 assert.match(url,/^https:\/\/hokej-app-test\.habza\.cz\/velin-2027#pozvanka=staff2\.[a-f0-9]{64}$/)
 await admin.ui.savedKey.onclick()
 assert.equal(admin.ui.manage.hidden,false)
 admin.ui.findAccount.value='staff2'
 admin.ui.findAccount.oninput()
 assert.equal(admin.ui.accountList.children.length,1)
 assert.equal(admin.ui.accountList.children[0].dataset.state,'pending')
 const guest=await client('guest',url)
 assert.equal(guest.ui.authForm.hidden,false)
 assert.equal(guest.ui.authName.value,'staff2')
 assert.equal(guest.ui.authName.readOnly,true)
 guest.ui.authCode.value='kratke'
 await guest.ui.authForm.onsubmit(event)
 assert.match(guest.ui.syncNote.textContent,/15/)
 const password='zkusebni heslo o vice slovech'
 guest.ui.authCode.value=password
 guest.ui.peek.onclick()
 assert.equal(guest.ui.authCode.type,'text')
 await guest.ui.authForm.onsubmit(event)
 assert.equal(guest.ui.signed.hidden,false)
 assert.equal(guest.ui.accounts.hidden,true)
 assert.equal(guest.ui.authCode.value,'')
 assert.equal(guest.rows().length,0)
 const other=await client('other',url)
 assert.equal(other.ui.authName.readOnly,false)
 assert.equal(other.ui.authName.value,'staff2')
 assert.match(other.ui.syncNote.textContent,/neplatí/)
 other.ui.authCode.value=password
 await other.ui.authForm.onsubmit(event)
 assert.equal(other.ui.signed.hidden,false)
 await admin.ui.refreshAccounts.onclick()
 assert.equal(admin.ui.accountList.children[0].dataset.state,'active')
 console.log('PASS client invite URL, hidden fragment, password, automatic login, replay blocked, second device, filtered cards')
 admin.ui.findAccount.value='review4'
 admin.ui.newName.value='review4'
 admin.ui.review.checked=true
 await admin.ui.inviteForm.onsubmit(event)
 const pending=await client('waiting',admin.ui.issued.value)
 await admin.ui.savedKey.onclick()
 pending.ui.authCode.value=password
 await pending.ui.authForm.onsubmit(event)
 assert.match(pending.ui.syncNote.textContent,/čeká na potvrzení/)
 assert.equal((await run('waiting')).status,401)
 await admin.ui.refreshAccounts.onclick()
 const card=admin.ui.accountList.children[0]
 assert.equal(card.dataset.state,'review')
 const check=pending.ui.syncNote.textContent.match(/označení ([A-F0-9]{6})/)[1]
 assert.ok(card.querySelectorAll('small').some(el=>el.textContent.includes(check)))
 await card.querySelectorAll('button').find(e=>e.textContent==='Potvrdit účet').onclick()
 pending.ui.authCode.value=password
 await pending.ui.authForm.onsubmit(event)
 assert.equal(pending.ui.signed.hidden,false)
 admin.ui.findAccount.value='staff2'
 admin.ui.findAccount.oninput()
 console.log('PASS client review card, matching verification label, admin confirmation, login after approval')
 const pc=await client('rad')
 await pc.ui.syncInit.onclick()
 assert.equal(pc.rows().length,73)
 const mobile=await client('alice'),tablet=await client('rad')
 assert.equal(mobile.rows().length,6)
 const id=mobile.rows()[0].dataset.id
 assert.ok((await run('bob')).data.items.every(d=>d.teamLabel==='Tým B'&&d.id!==id))
 const post=(u,v)=>run(u,JSON.stringify(v))
 assert.equal((await post('bob',{action:'accepted',id,version:1})).status,409)
 await mobile.click(mobile.get(id),'Převzít')
 await mobile.click(mobile.get(id),'Odevzdat')
 await pc.poll()
 await pc.click(pc.get(id),'Ověřit')
 await mobile.poll()
 assert.equal(mobile.get(id).dataset.state,'verified')
 const crew=(await run('rad')).data.items.filter(d=>d.audience==='crew')
 const k=crew[0].id
 const job=crew[2].id
 assert.equal((await post('rad',{action:'assign',id:job,version:1,account:'staff2',group:null})).status,200)
 await guest.poll()
 await admin.ui.refreshAccounts.onclick()
 assert.equal(admin.ui.accountList.children[0].querySelectorAll('li').length,1)
 assert.equal(guest.rows().length,1)
 await guest.click(guest.get(job),'Převzít')
 await guest.click(guest.get(job),'Odevzdat')
 await authenticate('admin',JSON.stringify({action:'disable',account:'staff2'}))
 await guest.poll()
 assert.equal(guest.ui.syncPanel.hidden,true)
 await pc.poll()
 await pc.click(pc.get(job),'Ověřit')
 assert.equal(pc.get(job).dataset.state,'verified')
 await admin.ui.logout.onclick()
 assert.equal(admin.ui.syncPanel.hidden,true)
 assert.equal((await run('admin')).status,401)
 console.log('PASS client delegated task, blocked session, organizer review and logout')
 await pc.click(pc.get(k),'Převzít')
 await tablet.click(tablet.get(k),'Převzít')
 assert.match(tablet.ui.syncNote.textContent,/neuložila/)
 assert.equal(tablet.get(k).dataset.state,'accepted')
 await pc.edit(pc.get(crew[1].id))
 assert.equal((await run('sport')).data.items[0].workgroup,'Ledová plocha')
 tablet.setOffline(true)
 await tablet.click(tablet.get(k),'Odevzdat')
 assert.match(tablet.ui.syncNote.textContent,/není potvrzený/)
 assert.equal(pc.get(k).dataset.state,'accepted')
 tablet.setOffline(false);await tablet.reconnect()
 assert.equal(tablet.get(k).dataset.state,'accepted')
 assert.equal((await client('anon')).ui.syncPanel.hidden,true)
 assert.equal((await post('rad',{action:'initialize'})).data.added,0)
 console.log('PASS client sync, 73 items, isolation, submit, verify, poll, conflict, delegation, offline, reconnect, anonymous, retry')
}
