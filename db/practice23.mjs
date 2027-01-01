import {plan10} from './draw10.mjs'
import {step11,finish12} from './score11.mjs'
import {standings11,decision11} from './standings11.mjs'
import {audience11} from './audience11.mjs'
// One separate TEST exercise. Never load a real tournament, registration or roster.
const teams=['Ledoví medvědi','Polární lišky','Rysi','Sokoli','Vlci','Orli','Panteři','Tygři','Draci','Jestřábi','Bobři','Žraloci'].map((x,i)=>({label:'HC '+x,id:'m'+String(i).padStart(2,'0')}))
const squad=id=>[26,27,8,1].map((num,i)=>({num,pos:['F','F','D','G'][i],name:'Model '+id.slice(1)+' · '+num}))
function schedule(){
 return plan10({groups:3,seeds:teams.map(t=>t.id),game:45,ice:15,rest:30,days:[9,9,12].map((count,i)=>({count,start:i?540:570,after:0,pause:0}))}).games
}
async function load(db){
 const row=await db.prepare('SELECT seq,body FROM practice23 WHERE id=1').first()
 return {starts:'2027-04-19',rev:23001,seq:row?.seq||0,records:row?JSON.parse(row.body):{},games:schedule(),teams,extras:[]}
}
export async function show23(db,live=false){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='practice23'").first())return null
 const s=await load(db),view=audience11(s)
 if(!live)for(const g of view.games){delete g.goals;delete g.ms;delete g.running}
 const phase=view.complete?'finished':view.games.some(g=>g.state==='pause')?'paused':s.seq?'running':'scheduled'
 return {trial:true,phase,version:s.seq,rev:s.rev,changes:[],view,teams:teams.map(({label,id})=>({label,players:squad(id).map(({num,name,pos})=>({name,number:num,role:({G:'Brankář',F:'Útočník',D:'Obránce'})[pos]}))}))}
}
function move(s,{op,game,v,event}){
 const chart=standings11(s.games,s.records),m=chart.games[game-1],prev=s.records[game]
 if(!Number.isInteger(game)||!m||m.blocked||m.no!==game||(prev?.v||0)!==v||(!m.rank&&chart.frozen))return false
 if(Object.entries(s.records).some(([n,r])=>+n!==game&&['live','pause'].includes(r.state)))return false
 if((op==='start'&&m.rank)||(op==='advance'&&(!m.rank||JSON.stringify(event)!==JSON.stringify(m.pair))))return false
 if(!finish12(null,m,prev,op,event))return false
 const t=[...chart.groups,...chart.bands].find(t=>t.anchor===game)
 const r=op==='order'?(t&&decision11(t,prev,event)):step11(prev,op==='advance'?'start':op,true,event,m.pair.map(squad))
 if(!r)return false
 if(op==='advance')r.eligibility=[]
 if(op==='end')r.finished=r.v
 s.records[game]=r
 return true
}
export async function practice23(db,b,hash,reply){
 await db.prepare('CREATE TABLE IF NOT EXISTS practice23(id INTEGER PRIMARY KEY CHECK(id=1),seq INTEGER NOT NULL,body TEXT NOT NULL)').run()
 const s=await load(db)
 if(b.op==='read')return reply(200,{desk:s})
 if(b.seq!==s.seq||b.rev!==s.rev)return reply(409)
 if(b.op==='finishDemo'){
  if(s.records[1]?.state!=='final'||Object.keys(s.records).length!==1)return reply(409)
  for(let game=2;game<=30;game++){
   const m=standings11(s.games,s.records).games[game-1]
   if(!move(s,{game,v:0,op:m.rank?'advance':'start',event:m.pair})||
      !move(s,{game,v:1,op:m.pair[0]<m.pair[1]?'home+':'away+',event:'03:41'})||
      !move(s,{game,v:2,op:'end'}))return reply(409)
  }
  if(!standings11(s.games,s.records).complete)return reply(409)
 }else if(!move(s,b))return reply(409)
 const save=await db.prepare(`INSERT INTO practice23(id,seq,body) SELECT 1,?,?
 WHERE COALESCE((SELECT seq FROM practice23 WHERE id=1),0)=?
 AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=a.account
 WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND a.year=2027 AND a.role='admin')
 ON CONFLICT(id) DO UPDATE SET seq=excluded.seq,body=excluded.body`).bind(s.seq+1,JSON.stringify(s.records),s.seq,hash,b.account).run()
 return save.meta.changes===1?reply(200,{seq:s.seq+1,record:s.records[b.game]}):reply(409)
}
