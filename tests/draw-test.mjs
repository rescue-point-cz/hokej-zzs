import assert from 'node:assert/strict'
import {plan10} from '../db/draw10.mjs'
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
