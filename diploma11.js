// One A4 sheet at a time, keeping only the compressed pages for the combined PDF.
function paintDiploma11(canvas,item,dates,width=2480){
 canvas.width=width;canvas.height=Math.round(width*297/210)
 const c=canvas.getContext('2d')
 c.scale(width/1000,width/1000)
 const navy='#0a2844',red='#d31240',gold='#ab7623'
 const ink=item.rank===2?'#62778b':item.rank===3?'#a5542c':gold
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function path(d,color,weight=0){
  const p=new Path2D(d)
  if(weight){c.lineWidth=weight;c.strokeStyle=color;c.stroke(p)}
  else{c.fillStyle=color;c.fill(p)}
 }
 function text(s,y,size,color=navy,style='bold',max=805,x=500){
  c.textAlign='center';c.fillStyle=color
  c.font=style+' '+size+'px Arial, sans-serif'
  c.fillText(s,x,y,max)
 }
 fill(0,0,1000,1415,'white')
 c.strokeStyle=navy;c.lineWidth=4;c.strokeRect(54,54,892,1306)
 c.strokeStyle=ink;c.lineWidth=1.6;c.strokeRect(67,67,866,1280)
 for(const side of [1,-1]){
  c.save()
  if(side<0){c.translate(1000,1414);c.rotate(Math.PI)}
  path('M52 52H318L287 84H84V239L52 271Z',navy)
  path('M330 52H388L357 84H299Z',red)
  path('M400 52H424L393 84H369Z',ink)
  c.restore()
 }
 // Tournament mark
 c.save();c.translate(310,112);c.scale(.75,.75)
 c.lineJoin='round';c.lineCap='round'
 path('M4 63h26l10-23 12 53 14-87 13 60h24',red,5)
 text('HOKEJ',62,55,navy,'italic 900',190,209)
 text('ZZS',62,55,red,'italic 900',120,366)
 path('M115 74H438',red,3)
 text('MEZINÁRODNÍ HOKEJOVÝ TURNAJ ZZS ČR',96,15,navy,'bold',335,278)
 c.restore()
 text('18. ROČNÍK    /    KAPKA RESORT    /    2027',244,19,navy)
 // Engraved cup with laurels and an ECG line.
 c.save();c.translate(500,397)
 for(const side of [1,-1]){
  c.save();c.scale(side,1)
  path('M198 0H252L265 -19L280 30L297 -46L310 0H389',red,3)
  path('M20 96Q176 93 141 -65',ink,3)
  for(let i=0;i<9;i++){
   c.save();c.translate(21,0);c.scale(1.06,1)
   c.translate(0,-29);c.rotate(-i*.192)
   path('M0 125Q13 143 37 131Q20 119 0 125',ink)
   path('M1 124Q5 104 22 101Q21 118 1 124',ink)
   c.restore()
  }
  path('M66 -66H100Q98 -10 48 -5',ink,9)
  c.restore()
 }
 path('M-75 -88H75Q68 -3 12 20V53H45V64H-45V53H-12V20Q-68 -3 -75 -88',ink)
 path('M-62 -78H-46Q-42 -23 -12 0Q-50 -14 -62 -78','#f8df99')
 path('M0 -68L7 -51L26 -50L11 -38L16 -19L0 -30L-16 -19L-11 -38L-26 -50L-7 -51Z','white')
 fill(-56,68,112,13,navy)
 c.restore()
 text('D I P L O M',637,108,navy,'italic 900')
 fill(440,672,120,5,red)
 text(item.rank?'TÝM':'INDIVIDUÁLNÍ OCENĚNÍ',735,21,ink)
 text(item.name,834,79,navy,'bold',780)
 if(!item.rank)text(item.team+'    /    #'+item.num,889,29)
 else text('ZA UMÍSTĚNÍ V TURNAJI',897,21)
 fill(132,939,736,100,navy)
 fill(132,939,8,100,red)
 fill(860,939,8,100,red)
 text(item.rank?item.rank+'. MÍSTO':item.title.toLocaleUpperCase('cs'),item.rank?1012:1004,item.rank?64:42,'white','italic bold',665)
 if(!item.rank)text(item.detail,1084,24,navy)
 text('Lhota u Vsetína    •    '+dates,1144,25,navy,'normal')
 fill(132,1241,285,1.8,navy);fill(583,1241,285,1.8,navy)
 text('Ředitel turnaje',1273,19,navy,'normal',280,275)
 text('Hlavní rozhodčí',1273,19,navy,'normal',280,725)
 path('M467 1197L516 1251H548M533 1197L484 1251H452',navy,6)
 fill(489,1261,22,8,red)
 text('GENERÁLKA   /   TEST   •   FIKTIVNÍ VÝSLEDKY',1320,16,'#6a7683')
}
function diplomas11({panel,places,announced,label,node,button,starts}){
 const teams=places.map(x=>({rank:x.rank,name:label(x.id)}))
 const all=teams.concat(announced)
 const date=new Date(starts+'T12:00Z'),last=new Date(+date+2*86400000)
 const dates=new Intl.DateTimeFormat('cs-CZ',{dateStyle:'long',timeZone:'UTC'})
 const range=dates.formatRange?dates.formatRange(date,last):dates.format(date)+' – '+dates.format(last)
 const box=node(panel,'details');box.className='diplomas11'
 node(box,'summary','Slavnostní diplomy · týmy '+teams.length+' · hráči '+announced.length)
 const layout=node(box,'div'),tools=node(layout,'div')
 node(tools,'small','A4 na výšku · jeden diplom na stránku. Z hráčů se tisknou jen vyhlášená ocenění.')
 const select=node(tools,'select')
 select.setAttribute('aria-label','Náhled diplomu')
 all.forEach((x,i)=>select.add(new Option((x.rank?x.rank+'. místo':x.title)+' · '+x.name,i)))
 const preview=node(layout,'canvas')
 const draw=()=>{const item=all[select.selectedIndex];paintDiploma11(preview,item,range,640);preview.setAttribute('aria-label','Diplom · '+item.name)}
 box.ontoggle=()=>{if(box.open)draw();else preview.width=1}
 select.onchange=()=>{clear();msg.textContent="";draw()}
 const links=node(tools,'div'),msg=node(tools,'small')
 msg.setAttribute('role','status')
 let url,timeout
 function clear(){if(url)URL.revokeObjectURL(url);links.replaceChildren();clearTimeout(timeout)}
 function save(title,list,slug){
  const b=button(tools,title,async()=>{
   const active=()=>box.isConnected&&box.open
   clear()
   const controls=tools.querySelectorAll('button,select')
   controls.forEach(x=>x.disabled=true)
   try{
    await document.fonts.ready
    const items=list()
    const pages=items.map((item,k)=>canvas=>{
     msg.textContent='Připravuji diplom '+(k+1)+' z '+items.length
     paintDiploma11(canvas,item,range)
    })
    const code=slug==='vyber'?'diplom-'+(select.selectedIndex+1):slug
    const file=await pdfFile(pages,'Hokej-ZZS-2027-'+code+'-GENERALKA-TEST.pdf',active)
    if(!file||!active()){msg.textContent='';return}
    const link=node(links,'a','Stáhnout PDF znovu')
    link.href=url=URL.createObjectURL(file);link.download=file.name;link.click()
    msg.textContent='PDF je připravené. Počet stran A4 · '+items.length
    timeout=setTimeout(clear,90000)
   }catch{msg.textContent='Vytvoření PDF se nezdařilo. Zkus jednotlivý diplom.'}
   finally{controls.forEach(x=>x.disabled=false)}
  })
  tools.insertBefore(b,links)
  return b
 }
 save('Vybraný diplom do PDF',()=>[all[select.selectedIndex]],'vyber').classList.add('go11')
 save('Všechny týmy ('+teams.length+')',()=>teams,'diplomy-tymy')
 if(announced.length){
  save('Vyhlášení hráči ('+announced.length+')',()=>announced,'diplomy-hraci')
  save('Celá sada ('+all.length+')',()=>all,'diplomy')
 }
}
