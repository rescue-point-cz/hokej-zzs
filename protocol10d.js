function stamp10d(at){
 return new Date(at*1000).toLocaleString('cs-CZ',{timeZone:'Europe/Prague',dateStyle:'medium',timeStyle:'medium'})
}
function date10d(start,i){
 return new Date(Date.parse(start+'T12:00:00Z')+i*86400000).toLocaleDateString('cs-CZ',{weekday:'short',day:'numeric',month:'long',timeZone:'UTC'})
}
async function export10d({node,bar,active,plan,lock,code,modes,clock,archive=false}){
 const paper=node(document.body,'div');paper.className='print07 drawPaper10';paper.setAttribute('aria-hidden','true')
 try{
  await document.fonts.ready
  if(!active())throw Error()
  const {teams,schedule,starts}=lock
  const label=id=>teams.find(t=>t.id===id).label
  const {games,groups}=schedule,{draw}=plan
  const report=tournamentPaper07(paper,{title:'PROTOKOL LOSOVÁNÍ',event:'Hokej ZZS 2027 · Kapka Resort',dates:code+(archive?' · ARCHIV':'')})
  report.cards([['TÝMY',teams.length,'blue07'],['SKUPINY',groups.length,'green07'],['UTKÁNÍ',games.length,'blue07']])
  report.note((archive?'Historická verze · ':'')+(lock.at?'Potvrzeno · '+stamp10d(lock.at)+' · '+lock.by:'Náhled před potvrzením')+' · '+modes[draw.mode])
  report.note('Blok '+plan.game+' min · rolba '+plan.ice+' min · min. odpočinek '+plan.rest+' min')
  if(draw.rating){
   const {weights,bonus,manual}=draw.rating
   report.note('Rating · '+weights.map((w,i)=>(2026-i)+' × '+w).join(', ')+' · bonus '+bonus+(manual?' · vlastní pořadí':''))
  }
  if(plan.rules)report.note(summary12(plan.rules))
  report.table('Výsledné skupiny',['Pozice','Nasazení','Tým'],groups.flatMap((ids,j)=>ids.map((id,k)=>['ABC'[j]+(k+1),draw.mode==='free'?'—':draw.order.indexOf(id)+1,label(id)])))
  report.page()
  report.table('Harmonogram · místní čas',['Den','Zápasy','Od začátku do konce úpravy ledu'],plan.days.map((d,i)=>[date10d(starts,i),d.count,clock(games.find(m=>m.day===i).start)+' – '+clock(games.filter(m=>m.day===i).at(-1).end+plan.ice)+(d.pause?' · pauza '+d.pause+' min po '+d.after+'. utkání':'')]))
  if(['free','live','pots'].includes(draw.mode)){
   report.table('Pořadí odhalení',['Tah','Koš','Tým a pozice'],plan.seeds.map((_,k)=>{
    const id=plan.seeds[slot10(k,plan.groups)]
    return [k+1,draw.mode==='free'?'—':1+Math.floor(k/plan.groups),label(id)+' · '+'ABC'[k%plan.groups]+(1+Math.floor(k/plan.groups))]
   }))
  }else report.table('Pořadí pro nasazení',['Pořadí','Skupina','Tým'],draw.order.map((id,i)=>[i+1,'ABC'[groups.findIndex(ids=>ids.includes(id))],label(id)]))
  for(let i=0;i<3;i++){
   report.page()
   report.table(date10d(starts,i)+' · bez závěrečné úpravy ledu',['Čas','Fáze','Domácí','Hosté'],games.filter(m=>m.day===i).map(m=>['#'+m.no+'   '+clock(m.start)+'–'+clock(m.end),m.rank?m.phase:'Skupina '+m.phase,...(m.rank?m.pair:m.pair.map(label))]))
  }
  const file=await pdfFile(report.finish(),'Hokej-ZZS-2027-protokol-'+code.replace(/[^A-Z0-9-]+/g,'-')+'-TEST.pdf',active)
  if(!file||!active())throw Error()
  const a=node(bar,'a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }finally{paper.remove()}
}
