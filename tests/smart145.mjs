import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const src=readFileSync(new URL('../dashboard07.js',import.meta.url),'utf8')
const {review145,smart145}=vm.runInNewContext(src+'\n;({review145,smart145})')
const data={tournament:{year:2027,starts:'2027-04-19',ends:'2027-04-21',arena:'Test',phase:'open'},teams:[],teamPlan:{rows:[]},sheets:[],web22Test:true,
 profiles:[{original:'Bezpečnost',name:'Zajištění',lead:'a'}],people:[{id:'a',role:'crew'}],
 items:['Založit nový ročník','Potvrdit termín a místo konání','Uzavřít přihlášky a zkontrolovat platby','Schválit všechny soupisky','Připravit rozpis utkání','Vynechaný','Bezpečnost','Vrácený','Tým','Čeká'].map((label,id)=>({label,id,workgroup:'Organizace',state:['open','accepted','verified','verified','verified','skipped','open','returned','submitted','open'][id]}))}
const run=()=>review145(data,'2027-01-01',[['Koordinátor bezpečnosti','Bezpečnost']])
const d=data.items
d[0].due='2027-01-15'
d[1].due='2027-01-16'
d[5].due='2026-01-01'
d[6].area='Koordinátor bezpečnosti'
d[7].responsible='a'
d[8].team='t'
d[8].due='2026-12-31'
d[9].due='2027-01-01'
const before=JSON.stringify(data)
const x=run()
assert.equal(JSON.stringify(data),before)
assert.equal(x.total,9)
assert.equal(x.done,3)
assert.equal(x.late,1)
assert.equal(x.alerts.length,5)
assert.equal(x.alerts[0][0].id,2)
assert.equal(x.missing.length,4)
assert.equal(x.leads[0][1],5)
assert.equal(x.suggestions[0][1],'Organizace → Zajištění')
assert.equal(x.priority.map(t=>t.id).join(','),'7,8,9,0,1,6')
assert.match(x.tech,/uzamčení/)
d[0].due='2027-01-16'
assert.ok(!run().priority.some(t=>t.id===0))
smart145(null,{manager:false})
d[6].workgroup='Bezpečnost'
assert.equal(run().suggestions.length,0)
assert.equal(run().leads.length,1)
data.people[0].role='consultant'
assert.equal(run().leads.length,2)
data.teams=[{team:'t',label:'T',status:'confirmed'}]
assert.equal(run().alerts.length,4)
data.sheets=[{id:'reg:t',state:'approved',players:[{}]}]
assert.equal(run().alerts.length,3)
data.schedule10={lock:{starts:'2027-04-19',teams:[],schedule:{games:[{}]}}}
assert.match(run().tech,/Neshoda/)
data.schedule10.lock.teams=[{id:'t',label:'T'}]
assert.match(run().tech,/vypnutý/)
data.live11=true
assert.match(run().tech,/skryté/)
data.schedule10.lock.web22={phase:'schedule'}
assert.match(run().tech,/zapnuté/)
d[0].state=d[1].state='verified'
assert.equal(run().alerts.length,0)
data.items=[]
assert.equal(run().total,0)
console.log('Smart preparation checks passed')
