import {trial22} from '../../db/trial22.mjs'
import {public22} from '../../db/center22.mjs'
import {show23} from '../../db/practice23.mjs'
export async function onRequest({request,env}){
 const send=(status,center=null)=>Response.json({center},{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}})
 const q=new URL(request.url).search
 const stage=/^\?zkouska=(odklad|hra|pauza|konec|d1)$/.exec(q)?.[1]
 if(q&&!stage)return send(404)
 if(request.url!=='https://hokej-app-test.habza.cz/api/centrum-2027'+q||env.VELIN_SYNC!=='enabled'||(env.WEB22_TEST??'enabled')!=='enabled')return send(404)
 if(request.method!=='GET')return send(405)
 try{return send(200,stage==='d1'?await show23(env.HOKEJ_TEST):stage?trial22(stage):await public22(env.HOKEJ_TEST))}catch{return send(503)}
}
