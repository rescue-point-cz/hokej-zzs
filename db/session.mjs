export async function digest(token){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function payload(req,limit=2048){
 if(req.headers.get('Content-Type')!=='application/json'||!req.body)return null
 const reader=req.body.getReader(),bytes=new Uint8Array(limit)
 let n=0
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if(n+value.length>bytes.length){await reader.cancel();return null}
   bytes.set(value,n);n+=value.length
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n)))
 }catch{return null}finally{reader.releaseLock()}
}
export const host='https://hokej-app-test.habza.cz'
export const cookieName='__Host-velin'
export function random(){
 const bytes=crypto.getRandomValues(new Uint8Array(32))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export async function cookieHash(r){
 const pairs=(r.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='))
 if(pairs.length!==1||!/^__Host-velin=[a-f0-9]{64}$/.test(pairs[0]))return null
 return digest(pairs[0].split('=')[1])
}
export async function session(db,r){
 const hash=await cookieHash(r)
 if(!hash)return null
 return db.prepare(`SELECT u.subject,u.id,s.expires_at FROM velin_sessions s JOIN users u ON s.account=u.id
 WHERE u.active=1 AND s.digest=? AND s.expires_at>unixepoch()`).bind(hash).first()
}
