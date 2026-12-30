// Inputs are already scoped to the viewer. Keep only the fields needed for checks and print.
export function checkTeams09(entries){
 const names=new Map()
 const teams=entries.map(({label,planned,state,players=[]})=>{
  const numbers=new Set(),duplicates=new Set(),issues=[]
  const rows=players.map(({name,num,pos,captain})=>({name:name.trim(),num,pos,captain}))
  const team={label,planned,state,rows,issues,keepers:rows.filter(x=>x.pos==='G').length,captains:rows.filter(x=>x.captain).length}
  if(!rows.length)issues.push('Chybí jmenná soupiska')
  else{
   let gaps=0
   rows.forEach(({name,num,pos},i)=>{
    const valid=Number.isInteger(num)&&num>=0&&num<=99
    if(!name||!valid||!['D','F','G'].includes(pos))gaps++
    if(valid&&numbers.has(num))duplicates.add(num)
    if(valid)numbers.add(num)
    const key=name.toLocaleLowerCase('cs').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[\s,.-]+/).filter(Boolean).sort().join(' ')
    if(!key)return
    if(!names.has(key))names.set(key,[])
    names.get(key).push({team,name,num,index:i+1})
   })
   if(gaps)issues.push('Neúplné řádky · '+gaps)
   if(duplicates.size)issues.push('Opakovaný dres · '+[...duplicates].join(', '))
   if(!team.keepers)issues.push('Bez brankáře')
   if(!team.captains)issues.push('Bez kapitána')
   if(team.captains>1)issues.push('Více kapitánů')
   if(planned!=null&&planned!==rows.length)issues.push('Plán '+planned+' / zapsáno '+rows.length)
  }
  return team
 })
 const matches=[]
 for(const records of names.values()){
  if(records.length<2)continue
  matches.push(records)
  for(const t of new Set(records.map(r=>r.team)))t.issues.push('Shoda jména · '+records.find(r=>r.team===t).name)
 }
 return {teams,matches}
}
