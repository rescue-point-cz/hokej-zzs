import {readSchedule10} from './schedule10.mjs'
import {read11} from './reports11.mjs'
import {audience11} from './audience11.mjs'
import {visible11} from './broadcast11.mjs'
import {sheets09} from './teams06.mjs'

const phases=['hidden','scheduled','delayed','running','paused','finished']
const valid=s=>s?.lock?.starts==='2027-04-19'&&s.lock.teams.length>0&&s.lock.schedule.games.length>0
const installed=async(db,name)=>!!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind(name).first()
export async function save22(db,actor,hash,b){
 const {rev,version,phase,release,no,minute}=b
 if(![rev,version,no,minute].every(Number.isSafeInteger)||!phases.includes(phase)||!Array.isArray(release)||release.length>18||
  release.some(x=>!Number.isSafeInteger(x)||x<0)||no<0||minute<0||minute>1439||(!no&&minute))return 400
 const s=await readSchedule10(db)
 if(!valid(s)||s.rev!==rev||(s.lock.web22?.version??0)!==version)return 409
 const hidden=phase==='hidden'
 if(hidden&&(no||release.length))return 400
 if(!hidden&&!await visible11(db,rev))return 409
 const desk=await read11(db,s),games=desk.games
 const reports=Object.values(desk.records)
 if(!hidden){
  if(phase==='finished'&&!audience11(desk).complete)return 409
  if(['scheduled','delayed'].includes(phase)&&reports.some(r=>r.state!=='ready'))return 409
  if(phase==='paused'&&reports.some(r=>r.state==='live'))return 409
  if(phase==='delayed'&&(no?no!==1||minute<=games[0].start:s.lock.web22?.phase!=='delayed'))return 400
 }
 const sheets=release.length?await sheets09(db,actor,true):[]
 for(const [i,n] of release.entries())if(n&&!sheets.some(x=>x.id==='reg:'+desk.teams[i]?.id&&x.state==='approved'&&x.rev===n))return 409
 if(!hidden&&release.length!==desk.teams.length)return 400
 // The lock keeps the same fixture identities. Move the remaining block of this day only.
 if(no){
  const first=games[no-1]
  if(!first||first.no!==no||phase==='finished')return 400
  const delta=minute-first.start
  if(!delta)return 400
  for(const g of games.filter(g=>g.day===first.day&&g.no>=no)){
   if(desk.records[g.no])return 409
   g.previous22=g.start;g.start+=delta;g.end+=delta
   if(g.end+s.plan.ice>1440)return 400
  }
  for(const [i,g] of games.entries()){
   if(i&&games[i-1].day===g.day&&games[i-1].end+s.plan.ice>g.start)return 400
   for(const a of games.slice(0,i)){
    if(a.rank&&g.rank&&a.rank!==g.rank)continue
    if(!a.rank&&!g.rank&&!a.pair.some(id=>g.pair.includes(id)))continue
    if((g.day-a.day)*1440+g.start-a.end<s.plan.rest)return 400
   }
  }
 }
 const state={version:version+1,phase,release,stamp:Date.now()}
 const guarded=await installed(db,'velin_reports11')
 const count=reports.reduce((a,r)=>a+r.v,0)
 const [saved]=await db.batch([
  db.prepare(`UPDATE velin_schedule10 SET body=json_set(body,'$.lock.web22',json(?),'$.lock.schedule.games',json(?))
   WHERE year=2027 AND rev=? AND json_type(body,'$.lock')='object' AND coalesce(json_extract(body,'$.lock.web22.version'),0)=?
   AND EXISTS(SELECT 1 FROM velin_sessions s JOIN users u ON u.id=s.account JOIN velin_roles a ON u.id=s.account
   WHERE s.digest=? AND u.id=? AND s.expires_at>unixepoch() AND u.active=1 AND a.role='admin' AND a.year=2027)
   ${hidden?'':"AND EXISTS(SELECT 1 FROM velin_live11 WHERE year=2027 AND rev=velin_schedule10.rev AND enabled=1) AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))"}
   ${guarded&&!hidden?'AND (SELECT count(*) FROM velin_reports11 WHERE year=2027 AND rev=velin_schedule10.rev)=?':''}`)
   .bind(JSON.stringify(state),JSON.stringify(games),rev,version,hash,actor.id,...(guarded&&!hidden?[count]:[])),
  db.prepare("INSERT INTO audit_log(year,actor,action,object_id) SELECT 2027,?,'web22',? WHERE changes()=1").bind(actor.id,JSON.stringify([rev,version+1,phase,no,minute,release]))
 ])
 return saved.meta.changes===1?200:409
}
export async function public22(db,live=false){
 if(!await installed(db,'velin_live11')||!await installed(db,'velin_schedule10'))return null
 const check=()=>db.prepare(`SELECT s.rev,json_extract(s.body,'$.lock.web22.version') AS version
 FROM velin_schedule10 s JOIN velin_live11 l ON s.year=l.year AND s.rev=l.rev JOIN tournaments t ON t.year=s.year
 WHERE s.year=2027 AND l.enabled=1 AND t.starts='2027-04-19' AND t.phase IN ('open','draft')
 AND json_extract(s.body,'$.lock.web22.phase')<>'hidden'
 AND NOT EXISTS (SELECT 1 FROM json_each(s.body,'$.lock.teams') j WHERE NOT EXISTS(
 SELECT 1 FROM registrations r WHERE r.year=2027 AND r.team=json_extract(j.value,'$.id') AND r.label=json_extract(j.value,'$.label') AND r.status='confirmed'))`).first()
 const allowed=await check()
 if(!allowed)return null
 const s=await readSchedule10(db),state=s?.lock?.web22
 if(!valid(s)||s.rev!==allowed.rev||state?.version!==allowed.version||!phases.slice(1).includes(state.phase))return null
 const desk=await read11(db,s),view=audience11(desk)
 let phase=state.phase
 if(phase==='finished'&&!view.complete)phase='review'
 if((['scheduled','delayed'].includes(phase)&&view.games.some(g=>['live','pause','final'].includes(g.state)))||
   (phase==='paused'&&view.games.some(g=>g.state==='live')))phase='review'
 // This center only needs scores. Keep events and timers on the dedicated live endpoint.
 if(!live)for(const g of view.games){delete g.ms;delete g.running;delete g.goals}
 const sheets=!live&&state.release.some(Boolean)?await sheets09(db,{id:0},true):[]
 const teams=desk.teams.map(({label,id},i)=>{
  const sheet=sheets.find(x=>x.id==='reg:'+id&&x.state==='approved'&&x.rev===state.release[i]&&x.rev>0)
  return {label,players:sheet?sheet.players.map(({name,num,pos})=>({name,number:num,role:({G:'Brankář',D:'Obránce',F:'Útočník'})[pos]})):[]}
 })
 if(new Set(teams.map(t=>t.label)).size!==teams.length)return null
 const changes=desk.games.filter(g=>Number.isInteger(g.previous22)).map(g=>({no:g.no,from:g.previous22,to:g.start}))
 const end=await check()
 if(end?.rev!==s.rev||end.version!==state.version)return null
 return {phase,rev:s.rev,version:state.version,teams,changes,view}
}
