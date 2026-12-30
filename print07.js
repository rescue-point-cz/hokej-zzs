// Shared A4 layout for Velín. Only explicit report fields enter the printable DOM.
function tournamentPaper07(host,{title,event,dates,now=new Date()}){
 const stamp=now.toLocaleString('cs-CZ',{timeZone:'Europe/Prague',day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'})
 const pages=[],footers=[]
 function add(parent,cls,text=''){
  const e=document.createElement('div')
  e.className=cls;e.textContent=text;parent.append(e);return e
 }
 let body
 function page(){
  const sheet=add(host,'sheet07')
  pages.push(sheet)
  const head=add(sheet,'mast07')
  add(head,'brand07').innerHTML=printLogo07
  const label=add(head,'title07')
  add(label,'name07',title)
  add(label,'event07',event)
  add(label,'date07',dates)
  const rule=add(sheet,'rule07');add(rule,'accent07')
  body=add(sheet,'body07')
  const foot=add(sheet,'foot07')
  add(foot,'','VELÍN  /  TEST   •   INTERNÍ   /   '+stamp)
  add(foot,'credit07','Designed by HABZA')
  footers.push(add(foot,'number07'))
 }
 page()
 function cards(items){
  const grid=add(body,'tileGrid07')
  for(const [text,amount,tone] of items){
   const tile=add(grid,'tile07 '+tone)
   add(tile,'caption07',text)
   add(tile,'amount07',amount)
  }
 }
 function note(text){add(body,'note07',text)}
 function table(title,columns,rows){
  if(!rows.length)return
  let header
  function line(cells,cls){
   const row=add(body,'line07 columns'+columns.length+' '+cls)
   for(const cell of cells){
    const [value,tone]=Array.isArray(cell)?cell:[cell,'']
    add(row,'cell07 '+tone,value)
   }
   return row
  }
  function heading(cont){
   header=add(body,'topic07',title+(cont?'   /   pokračování':''))
   line(columns,'bar07')
  }
  const full=()=>body.scrollHeight>body.clientHeight
  heading(false)
  if(rows.length<=4){
   const lines=rows.map((cells,i)=>line(cells,i%2?'plain07':'tint07'))
   if(!full())return
   lines.forEach(r=>r.remove())
   header.nextElementSibling.remove();header.remove()
   page();heading(false)
  }
  rows.forEach((cells,i)=>{
   const row=line(cells,i%2?'plain07':'tint07')
   if(!full())return
   row.remove()
   if(!i){header.nextElementSibling.remove();header.remove()}
   page();heading(i>0);body.append(row)
   if(full())throw Error('Řádek přesahuje stránku')
  })
 }
 function finish(){
  footers.forEach((e,i)=>e.textContent=(i+1)+' / '+pages.length)
  return pages
 }
 return {cards,note,table,finish,page}
}
