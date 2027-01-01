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

// Exercise selection and confirmation without network or storage.
const render=vm.runInNewContext(src+'\n;smart145',{workgroups07:[['Ekonom','Ekonomika']],journalTime:s=>s})
data.manager=true
data.account='a'
data.items=['a','b','a','a'].map((responsible,i)=>({id:String(i),label:'Test '+i,state:['open','returned','accepted','submitted'][i],due:'2027-01-01',responsible,workgroup:'Jiná',area:'Ekonom',version:2}))
assert.equal(run().today.map(d=>d.id).join(','),'0,2,3')
assert.equal(run().ordered[0].id,'1')
const node=(parent,tag,textContent='')=>{
 const e={tag,textContent,children:[],focus(){},replaceChildren(){this.children=[]}}
 parent?.children.push(e)
 return e
}
const root=node(null,'div'),saved=[]
const button=(p,t,onclick)=>Object.assign(node(p,'button',t),{onclick})
render(root,data,'2027-01-01',()=>{},node,button,{
 save:async(source,items)=>saved.push(items),
 history:async()=>({events:[{duty:'0',author:'Admin',created:'Dnes',body:'Přesun'}]})
})
const all=e=>[e,...e.children.flatMap(all)]
const find=t=>all(root).find(e=>e.textContent.startsWith(t))
const checks=all(root).filter(e=>e.tag==='input')
assert.equal(checks.length,3)
assert.ok(find('Náhled změn').disabled)
for(const i of [0,2]){checks[i].checked=true;checks[i].onchange()}
find('Náhled změn (2)').onclick()
assert.ok(checks.every(c=>c.disabled))
find('Zpět k výběru').onclick()
assert.equal(saved.length,0)
assert.ok(checks.every(c=>!c.disabled))
find('Náhled změn (2)').onclick()
await find('Potvrdit přesuny').onclick()
assert.deepEqual(JSON.parse(JSON.stringify(saved)),[[['0',2,'Ekonomika','Jiná'],['2',2,'Ekonomika','Jiná']]])
const history=all(root).find(e=>e.ontoggle)
history.open=true
await history.ontoggle()
assert.ok(find('Dnes · Admin · Přesun'))
console.log('Assistant preview, cancellation, confirmation and history passed')

const plan=vm.runInNewContext(src+'\n;plan147')
data.people=[{id:'a',role:'admin'},{id:'a',role:'crew'},{id:'b',role:'crew'},{id:'c',role:'consultant'}]
data.profiles=[{original:'Jiná',name:'Moje',rev:2,lead:'b',members:['a','c']}]
data.items=Array.from({length:9},(_,i)=>({id:String(i),label:'Test '+i,state:'open',version:4,
 workgroup:i===8?null:'Jiná',audience:i===3?'organizer':'crew',responsible:i>=4&&i<7?'a':null,due:'2026-12-30'}))
data.items[7].team='t'
const y=plan(data,data.items,'2027-01-01')
assert.equal(y.staff.length,2)
assert.equal(y.staff[0].late,3)
assert.equal(y.plans.map(x=>x.p.id).join(','),'b,b,b,a')
assert.equal(y.gaps.length,1)
const testRoot=node(null,'div'),distribution=[]
render(testRoot,data,'2027-01-01',()=>{},node,button,{distribute:async(s,items)=>distribution.push(items)})
const find147=t=>all(testRoot).find(e=>e.textContent.startsWith(t))
const inputs=all(testRoot).filter(e=>e.tag==='input')
assert.equal(inputs.length,4)
for(const i of [0,3]){inputs[i].checked=true;inputs[i].onchange()}
find147('Zkontrolovat přiřazení (2)').onclick()
assert.ok(find147('Možné přetížení po přiřazení'))
find147('Upravit výběr').onclick()
assert.equal(distribution.length,0)
find147('Zkontrolovat přiřazení (2)').onclick()
await find147('Potvrdit přiřazení').onclick()
assert.deepEqual(JSON.parse(JSON.stringify(distribution)),[[['3',4,'Jiná',2,'a'],['0',4,'Jiná',2,'b']]])
console.log('Workload, permissions, preview, cancellation and distribution passed')

// No DOM, storage, network or application callbacks are available in this context.
const simulate=vm.runInNewContext(src+'\n;scenario148')
for(const [mode,count,high] of [['full',38,1],['leads',38,2],['gap',26,1]]){
 const {plans,gaps,profiles,comparison}=simulate(mode)
 assert.equal(profiles.length,10)
 assert.equal(comparison.length,10)
 assert.equal(plans.length,count)
 assert.equal(gaps.length,38-count)
 assert.equal(new Set([...plans.map(x=>x.d.id),...gaps.map(([d])=>d.id)]).size,38)
 assert.ok(plans.every(({p,g,d})=>d.responsible===null&&d.workgroup===g.original&&
  (p.id===g.lead||mode!=='leads'&&g.members.includes(p.id))))
 assert.ok(gaps.every(([d])=>d.workgroup==='Organizace'))
 assert.equal(comparison.reduce((n,p)=>n+p.total,0),20+count)
 assert.equal(comparison.reduce((n,p)=>n+p.overdue,0),mode==='gap'?15:16)
 assert.ok(comparison.every(p=>p.count+p.extra===p.total&&p.late+p.extraLate===p.overdue))
 assert.equal(comparison.filter(p=>p.total>=8||p.overdue>=3).length,high)
 assert.equal(comparison[0].total,18)
}
const snapshot148=JSON.stringify(data)
for(const [title,expected] of [['Celý tým',0],['Jen vedoucí',0],['Organizace bez obsazení',12],['Celý tým',0]]){
 find147(title).onclick()
 assert.equal(all(testRoot).filter(e=>e.textContent.startsWith('Výsledek simulace')).length,1)
 assert.ok(find147('38 → '+expected))
}
find147('Vymazat výsledek simulace').onclick()
assert.ok(!find147('Výsledek simulace'))
assert.equal(JSON.stringify(data),snapshot148)
assert.equal(distribution.length,1)
console.log('Three isolated team scenarios, switching, cleanup and task conservation passed')

const fifteen=vm.runInNewContext(src+'\n;({stages15,match15})',{standings11:games=>({games})})
const fixture=Array.from({length:61},(_,i)=>({template:'g'+(i+1),state:'open',id:i+1}))
const steps=fifteen.stages15([...fixture,{state:'skipped',id:62}])
assert.equal(steps.length,6)
assert.equal(steps.flatMap(s=>s.rows).length,61)
assert.equal(new Set(steps.flatMap(s=>s.rows.map(d=>d.id))).size,61)
assert.equal(steps[0].rows.length,2)
assert.equal(steps[5].rows[1].template,'g28')
const desk={games:[{no:1},{no:2},{no:3}],records:{1:{state:'final'},2:{state:'pause'}}}
assert.equal(fifteen.match15(desk).current.no,2)
assert.equal(fifteen.match15(desk).next.no,3)
desk.records[2].state='final'
desk.records[3]={state:'final'}
assert.equal(fifteen.match15(desk).finished,true)
assert.equal(fifteen.match15(null).current,undefined)
console.log('61 tasks, preparation stages and game selection passed')
