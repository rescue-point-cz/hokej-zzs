// TEST only. Never accept a team, role, database name or query from the caller.
const host = 'https://hokej-app-test.habza.cz'
const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}
const reply = (status,data={error:status}) => Response.json(data,{status,headers})
async function authorized(request,secret){
 if(typeof secret!=='string'||secret.length<32)return false
 const actual=request.headers.get('Authorization')||''
 if(!actual.startsWith('Bearer ')||actual.length>512)return false
 const digest=value=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 const [a,b]=await Promise.all([digest(actual),digest('Bearer '+secret)])
 return crypto.subtle.timingSafeEqual(a,b)
}
export async function onRequest({request,env}){
 const url=new URL(request.url)
 if(url.origin!==host || url.search || !['/api/status','/api/probe','/api/teams/2027'].includes(url.pathname))return reply(404)
 if(request.headers.has('Origin') && request.headers.get('Origin')!==host)return reply(403)
 const probe=url.pathname==='/api/probe'
 if(request.method!=='GET' && !(probe && request.method==='POST'))return reply(405)
 if(probe && !await authorized(request,env.HOKEJ_PROBE_TOKEN))return reply(401)
 const db=env.HOKEJ_TEST
 if(!db)return reply(503)
 try{
  if(probe){
   if(request.method==='POST'){
    // Pages can supply an empty stream for a zero-byte POST.
    if(request.body!==null){
     const reader=request.body.getReader()
     try{
      while(true){
       const {done,value}=await reader.read()
       if(done)break
       if(value.byteLength){
        await reader.cancel().catch(()=>{})
        return reply(400)
       }
      }
     }finally{reader.releaseLock()}
    }
    await db.prepare("INSERT INTO test_probe(id,marker) VALUES(1,?) ON CONFLICT(id) DO NOTHING").bind('13c-ok').run()
   }
   const row=await db.prepare("SELECT marker,created_at FROM test_probe WHERE id=1").first()
   return row?reply(200,row):reply(404)
  }
  if(url.pathname==='/api/status'){
   const row=await db.prepare("SELECT EXISTS(SELECT 1 FROM test_probe WHERE id=1 AND marker='13c-ok') AS verified").first()
   return reply(200,{test:true,verified:row.verified===1})
  }
  const {results}=await db.prepare("SELECT label,code FROM public_teams WHERE year=? ORDER BY label LIMIT 100").bind(2027).all()
  return reply(200,{teams:results})
 }catch{return reply(503)}
}
