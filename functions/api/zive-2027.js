import {readSchedule10} from '../../db/schedule10.mjs'
import {read11} from '../../db/reports11.mjs'
import {audience11} from '../../db/audience11.mjs'
export async function onRequest({request,env}){
 const send=(status,view=null)=>Response.json({view},{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}})
 if(request.url!=='https://hokej-app-test.habza.cz/api/zive-2027'||env.VELIN_SYNC!=='enabled')return send(404)
 if(request.method!=='GET')return send(405)
 const db=env.HOKEJ_TEST
 try{
  if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_live11'").first())return send(200)
  const open=()=>db.prepare(`SELECT l.rev FROM velin_live11 l JOIN velin_schedule10 s ON s.year=l.year AND s.rev=l.rev
   JOIN tournaments t ON t.year=l.year WHERE l.year=2027 AND l.enabled=1 AND t.phase IN ('open','draft')`).first()
  const current=await open()
  if(!current)return send(200)
  const s=await readSchedule10(db)
  if(!s?.lock||current.rev!==s.rev)return send(200)
  const view=audience11(await read11(db,s))
  return send(200,(await open())?.rev===current.rev?view:null)
 }catch{return send(503)}
}
