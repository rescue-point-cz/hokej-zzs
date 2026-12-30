import {checkTeams09} from '../roster09c.mjs'
import assert from 'node:assert/strict'
const a={name:'Jan Černý',num:0,pos:'G',captain:true,private:'skip'}
const b={...a,name:'  CERNY,   jan ',captain:false}
const c={name:'Petr Test',num:12,pos:'D',captain:false}
const d={name:'',num:null,pos:'',captain:false}
const entry={label:'A',state:'approved',planned:2,players:[a,c],contact:'omit'}
const single=checkTeams09([entry])
assert.deepEqual(single.teams[0].issues,[])
assert.doesNotMatch(JSON.stringify(single),/skip|omit/)
const {teams,matches}=checkTeams09([entry,{label:'B',players:[b,c,d]},{label:'C',players:[a,a]},{label:'D'}])
assert.equal(matches.length,2)
assert.equal(matches[0].length,4)
assert.equal(teams[0].issues.length,2)
assert.ok(teams[1].issues.includes('Bez kapitána'))
assert.ok(teams[1].issues.includes('Neúplné řádky · 1'))
assert.ok(teams[2].issues.includes('Více kapitánů'))
assert.ok(teams[2].issues.includes('Opakovaný dres · 0'))
assert.ok(teams[3].issues.includes('Chybí jmenná soupiska'))
const local=checkTeams09([{...entry,players:[c,{...c,num:11}]}])
assert.equal(local.matches.length,1)
assert.ok(local.teams[0].issues.includes('Bez brankáře'))
assert.ok(checkTeams09([{...entry,planned:0}]).teams[0].issues.some(s=>s.includes('Plán 0')))
assert.deepEqual(checkTeams09([]),{teams:[],matches:[]})
console.log('Roster checks OK')
