;(()=>{
 'use strict'
 let active=null,timer,toast
 const symbols={shield:'M12 2L21 6v5q0 7-9 11Q3 18 3 11V6Z M8 12l3 3 5-6',gold:'M5 12l5 5L20 6',red:'M12 7v6m0 4h.01',blue:'M12 11v6m0-10h.01',green:'M5 12l5 5L20 6'}
 function add(parent,tag,cls,value){
  const n=document.createElement(tag)
  n.className=cls
  if(value!=null)n.textContent=String(value)
  parent.append(n)
  return n
 }
 function icon(parent,color){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',symbols[color])
  svg.append(path);parent.append(svg)
 }
 function notify(text,color='green'){
  clearTimeout(timer);toast?.remove()
  toast=add(document.body,'div','hz5msg hz5-'+color)
  toast.setAttribute('role','status')
  icon(toast,color)
  const label=add(toast,'span','')
  requestAnimationFrame(()=>label.textContent=text)
  timer=setTimeout(()=>toast.remove(),color==='green'?3600:6500)
 }
 function ask({title,text,ok,color='gold',scope='HOKEJ ZZS',rows=[],article=false,shield=false,consent,cancel='Zrušit'}){
  if(active||document.hidden)return Promise.resolve(false)
  const previous=document.activeElement
  const d=add(document.body,'dialog','hz5 hz5-'+color)
  d.setAttribute('aria-labelledby','hz5title')
  d.setAttribute('aria-describedby','hz5body')
  const head=add(d,'div','hz5head')
  const wide=article&&!ok&&!consent
  if(wide)d.classList.add('hz5article')
  icon(head,wide&&shield?'shield':color)
  const heading=wide?add(head,'div','hz5heading'):head
  add(heading,'span','',scope)
  const close=add(head,'button','hz5x','×')
  close.type='button';close.setAttribute('aria-label','Zavřít')
  const body=add(d,'div','hz5inner')
  if(wide)body.tabIndex=0
  add(wide?heading:body,'h2','',title).id='hz5title'
  const desc=add(body,'div','hz5desc')
  desc.id='hz5body'
  if(text)add(desc,'p','',text)
  if(rows.length){
   const dl=add(desc,'dl','')
   for(const [name,value] of rows){
    add(dl,'dt','',name);add(dl,'dd','',value)
   }
  }
  let check
  if(consent){
   const label=add(body,'label','hz5check')
   check=add(label,'input','');check.type='checkbox';check.autocomplete='off'
   add(label,'span','',consent)
  }
  const actions=add(d,'div','hz5actions')
  const back=ok?add(actions,'button','hz5back',cancel):null
  const yes=add(actions,'button','hz5yes',ok||'Rozumím')
  yes.type='button'
  if(back)back.type='button'
  if(check){yes.disabled=true;check.onchange=()=>yes.disabled=!check.checked}
  const first=wide?body:back||yes
  first.autofocus=true
  return new Promise(resolve=>{
   function finish(answer){
    if(active!==finish)return
    active=null
    if(d.open)d.close()
    d.remove()
    document.documentElement.classList.remove('hz5locked')
    if(previous?.isConnected&&!document.hidden)previous.focus({preventScroll:true})
    resolve(answer)
   }
   active=finish
   close.onclick=()=>finish(false)
   if(back)back.onclick=close.onclick
   yes.onclick=()=>{if(!check||check.checked)finish(true)}
   d.oncancel=e=>{e.preventDefault();finish(false)}
   d.onclose=()=>finish(false)
   d.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false)}}
   try{
    d.showModal()
    document.documentElement.classList.add('hz5locked')
    d.scrollTop=0
   }catch{finish(false);notify('Okno se nepodařilo otevřít. Akce byla zrušena.','red')}
  })
 }
 function dismiss(){active?.(false)}
 addEventListener('pagehide',dismiss)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss()})
 window.HokejDialog=Object.freeze({ask,notify,dismiss,
  error(text){void ask({title:'Zkontroluj údaje',text,color:'red'})},
  info(text){void ask({title:'Informace',text,color:'blue'})}
 })
})()
