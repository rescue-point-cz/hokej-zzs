import assert from 'node:assert/strict'
import {plan10,rating10b} from '../db/draw10.mjs'
for(const groups of [2,3])for(let size=3;size<=6;size++){
 const n=groups*size,total=n*(groups+size-2)/2,first=Math.round(total/3)
 const seeds=Array.from({length:n},(_,i)=>'id'+i)
 const days=[first,first,total-2*first].map(count=>({count,start:360,after:0,pause:0}))
 const p={groups,seeds,game:25,ice:5,rest:25,days}
 const out=plan10(p)
 assert.equal(out.games.length,total)
 assert.equal(out.preliminary,n*(size-1)/2)
 assert.equal(out.games.at(-1).rank,1)
 assert.equal(new Set(out.groups.flat()).size,n)
 assert.equal(new Set(out.games.map(x=>[...x.pair].sort().join('|'))).size,total)
 for(const id of seeds){
  const pool=out.groups.findIndex(g=>g.includes(id))
  for(let rank=1;rank<=size;rank++){
   const schedule=out.games.filter(x=>x.pair.includes(id)||x.pair.includes(rank+'. ze skupiny '+'ABC'[pool]))
   assert.equal(schedule.length,size+groups-2)
   schedule.slice(1).forEach((m,i)=>assert.ok(m.start-schedule[i].end+(m.day-schedule[i].day)*1440>=p.rest))
  }
 }
}
const p={groups:3,seeds:[...'abcdefghijkl'],game:50,ice:15,rest:60,days:[11,11,8].map((count,i)=>({start:i?480:540,count,after:0,pause:0}))}
const {groups,games}=plan10(p)
assert.deepEqual(groups.map(g=>g.join('')),['afgl','behk','cdij'])
assert.deepEqual(games.filter(g=>g.start===480||g.no===1).map(g=>g.no),[1,12,23])
assert.equal(games[29].end,985)
assert.ok(games.every(g=>!g.extra))
assert.throws(()=>plan10({...p,game:120}))
assert.throws(()=>plan10({...p,seeds:[...'abcdefghijka']}))
assert.throws(()=>plan10({...p,days:p.days.slice(0,2)}))
assert.ok(plan10({...p,rest:100}).games.some(g=>g.extra))
console.log('8 formats, all ranks, timing and snake seeds OK')
for(const g of [2,3])for(let n=3;n<=6;n++){
 const order=Array.from({length:g*n},(_,i)=>'id'+i)
 const days=[...Array(3)].map((_,i)=>({start:360,count:Math.floor(g*n*(g+n-2)/6)+(i<g*n*(g+n-2)/2%3?1:0),after:0,pause:0}))
 const base={groups:g,game:15,ice:0,rest:0,days}
 for(const mode of ['snake','last','rating','free','pots','live','custom']){
  const seeds=['free','custom'].includes(mode)?order.slice().reverse():['pots','live'].includes(mode)?order.map((_,i)=>order[i-i%g+g-1-i%g]):order
  const p={...base,seeds,draw:{order,mode}}
  assert.equal(plan10(p).groups.length,g)
  assert.throws(()=>plan10({...p,draw:{mode,order:order.slice(1)}}))
  if(!['free','custom'].includes(mode))assert.throws(()=>plan10({...p,seeds:order.slice().reverse()}))
 }
}
assert.throws(()=>plan10({...p,draw:{mode:'invalid',order:p.seeds}}))
console.log('7 methods × 8 formats including invalid inputs OK')
const keys=['moravskoslezsky','bratislava','jihomoravsky','bohemia','vysocina','praha','jihocesky','zlinsky','olomoucky','zlin-b','pardubicky','ustecky','mz']
const weights=[3,2,1,0],cfg={keys,weights,bonus:1,manual:false}
const scored=rating10b(keys,cfg)
assert.equal(scored[0].total,71)
assert.equal(scored.find(r=>r.id==='vysocina').parts[1].points,20)
assert.equal(scored.find(r=>r.id==='praha').parts[1].points,13)
assert.equal(scored.find(r=>r.id==='bratislava').parts[2].points,6.5)
assert.equal(scored.find(r=>r.id==='mz').total,3)
assert.equal(rating10b(['x'],{...cfg,keys:['']})[0].total,0)
assert.deepEqual(rating10b(['b','a'],{...cfg,keys:['','']}).map(x=>x.id),['a','b'])
for(let i=0;i<4;i++){
 const year=rating10b(keys,{...cfg,weights:weights.map((_,j)=>Number(j===i)),bonus:0})
 assert.equal(year.filter(x=>x.total).length,[12,12,9,10][i])
 assert.equal(year[0].id,['moravskoslezsky','bohemia','moravskoslezsky','moravskoslezsky'][i])
}
for(const patch of [{weights:[0,0,0,0]},{weights:[1]},{bonus:-1},{bonus:11},{manual:'yes'},{keys:keys.map(()=>keys[0])}])assert.throws(()=>rating10b(keys,{...cfg,...patch}))
const rated={...cfg,keys:keys.slice(0,12),weights:[1,0,0,0]}
const ranked={mode:'rating',order:p.seeds,rating:rated}
assert.equal(plan10({...p,draw:ranked}).games.length,30)
assert.throws(()=>plan10({...p,draw:{...ranked,rating:{...rated,weights}}}))
assert.equal(plan10({...p,draw:{...ranked,rating:{...rated,weights,manual:true}}}).games.length,30)
console.log('10b rating, archive coverage, ties, ranges, draft validation OK')
import {inspect10e} from '../rehearsal10e.mjs'
for(const rest of [0,60,100]){
 const model={...p,rest}
 const result=inspect10e(model,plan10(model))
 assert.equal(result.paths.length,48)
 assert.ok(result.min>=rest)
 for(const path of result.paths){
  assert.equal(path.list.length,5)
  assert.equal(new Set(path.list.map(r=>r.rival)).size,5)
 }
}
for(const damage of [
 s=>s.groups[0].splice(0,1,s.groups[1][0]),
 s=>s.games[1].start--,
 s=>s.games[0].pair=s.games[6].pair,
 s=>s.games.at(-1).pair=s.games.at(-5).pair,
 s=>s.games.pop()
]){
 const damaged=plan10(p);damage(damaged)
 assert.throws(()=>inspect10e(p,damaged))
}
assert.throws(()=>inspect10e({...p,rest:999},plan10(p)))
console.log('10e · 48 possible routes per rehearsal, rest and damaged schedules OK')
