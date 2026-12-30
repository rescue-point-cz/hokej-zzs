// TEST 2027. Ledger amounts are integer haléře. The team register uses whole Kč.
const kinds={expense:'Výdaj',income:'Ostatní příjem',sponsor:'Finanční dar',gift:'Věcný dar',transfer:'Převod mezi pořadateli',fee:'Úhrada startovného',refund:'Vrácení startovného'}
const parties={club:'Spolek ZZS JMK',host:'Pořadatel'}
const validAmount=n=>Number.isSafeInteger(n)&&n>=0&&n<=9999999999
const text=(s,n)=>typeof s==='string'&&s.trim()===s&&s.length<=n&&!/[\x00-\x1f]/.test(s)
export function changeLedger(ledger,teams,b){
 const entry=b.entry
 if(!entry||Object.keys(entry).filter(k=>k!=='task').sort().join()!=='actual,date,id,kind,label,note,party,plan,team')return 400
 const {id,label,note,date,party,kind,plan,actual,team}=entry
 if(!text(id,36)||!text(note,180)||!text(label,100)||!label||!text(date,10)||
    date&&(!/^20\d\d-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)||
    !text(kind,16)||!Object.hasOwn(kinds,kind)||!text(party,8)||!Object.hasOwn(parties,party)||
    ![plan,actual].every(n=>n===null||validAmount(n)))return 400
 if(Object.hasOwn(entry,'task')&&(kind!=='expense'||typeof entry.task!=='string'||!/^[a-f0-9]{32}$/.test(entry.task)))return 400
 const payment=['fee','refund'].includes(kind)
 if(payment?!teams.some(t=>t.id===team):team!=='')return 400
 if(payment||kind==='transfer'){
  if(plan!==null||!actual)return 400
 }else if(kind!=='gift'&&plan===null&&actual===null)return 400
 const index=ledger.findIndex(e=>e.id===id)
 if(id&&index<0)return 409
 if(!id&&ledger.length>=300)return 422
 if(id)ledger[index]=entry
 else ledger.push({...entry,id:crypto.randomUUID()})
 return 200
}

export function economy06(teams,rate,ledger){
 const money=n=>n===null?'—':(n/100).toLocaleString('cs-CZ',{maximumFractionDigits:2})+' Kč'
 const planned={income:0,expense:0},actual={income:0,expense:0}
 const balances={club:0,host:0},payments=new Map()
 const values={gift:0,sponsor:0}
 const descriptions=[]
 let missing=0
 for(const e of ledger){
  const n=e.actual??0
  let who=parties[e.party]
  if(e.kind==='transfer'){
   const other=e.party==='club'?'host':'club'
   balances[e.party]-=n;balances[other]+=n
   who+=' → '+parties[other]
  }else if(e.kind==='gift')values.gift+=n
  else{
   const bucket=e.kind==='expense'?'expense':'income'
   const amount=e.kind==='refund'?-n:n
   planned[bucket]+=e.plan??0;actual[bucket]+=amount
   balances[e.party]+=bucket==='expense'?-n:amount
   if(e.team)payments.set(e.team,(payments.get(e.team)||0)+amount)
   if(e.kind==='sponsor')values.sponsor+=n
   if(!e.team&&e.plan===null)missing++
  }
  if(!e.team)descriptions.push([kinds[e.kind]+' · '+e.label,[who,e.date,e.kind==='transfer'?money(n):'Plán '+money(e.plan)+' · skutečnost '+money(e.actual),e.kind==='gift'?'Mimo peněžní rozpočet':''].filter(Boolean).join(' · ')])
 }
 const fees=[]
 let expected=0,received=0,fixed=0,exceptions=0,unknown=0,confirmed=0,outstanding=0,overpaid=0
 for(const t of teams){
  const yes=t.status==='confirmed'
  const due=!yes?0:t.feeMode==='standard'?rate*100:t.feeMode==='waived'?0:t.feeMode==='custom'?t.fee*100:null
  const paid=payments.get(t.id)??0
  payments.delete(t.id)
  if(yes){
   confirmed++;expected+=due??0
   if(due===null)unknown++
   else if(t.feeMode!=='standard'){fixed+=due;exceptions++}
  }
  received+=paid
  if(!yes&&!ledger.some(e=>e.team===t.id))continue
  if(due!==null){outstanding+=Math.max(0,due-paid);overpaid+=Math.max(0,paid-due)}
  const status=due===null?'Sazba k dohodě':paid>due?'Přeplatek '+money(paid-due):paid<due?'Zbývá '+money(due-paid):!yes?'Mimo plán':due?'Uhrazeno':'Osvobozeno'
  fees.push({id:t.id,label:t.label,due,paid,status})
 }
 for(const [id,n] of payments){
  received+=n
  fees.push({id,label:'Dřívější přihláška',due:null,paid:n,status:'Zkontrolovat přiřazení'})
 }
 const other=planned.income
 planned.income+=expected
 for(const b of [planned,actual])b.net=b.income-b.expense
 const report=[['Plán startovného · '+money(expected),'Potvrzeno '+confirmed+' · neurčená sazba '+unknown+' · po vratkách přijato '+money(received)],
  ['Plán a skutečnost','Příjmy '+money(planned.income)+' / '+money(actual.income)+' · výdaje '+money(planned.expense)+' / '+money(actual.expense)+' · rozdíl '+money(planned.net)+' / '+money(actual.net)+' · bez plánu '+missing],
  ['Pohyby po převodech','Pořadatel '+money(balances.host)+' · spolek ZZS JMK '+money(balances.club)],
  ['Dary','Přijato '+money(values.sponsor)+' · věcné mimo rozpočet, zadaná hodnota '+money(values.gift)],
  ...fees.map(f=>['Startovné · '+f.label,'Plán '+money(f.due)+' · přijato '+money(f.paid)+' · '+f.status]),...descriptions]
 return {report,summary:{kinds,parties,balances,values,planned,actual,fees,expected,received,fixed,exceptions,unknown,confirmed,outstanding,overpaid,other,missing}}
}
