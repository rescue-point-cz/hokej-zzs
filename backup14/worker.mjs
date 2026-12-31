// Scheduled-only TEST worker. No HTTP handler, write SQL, deletion or API token.
const encoder=new TextEncoder()
const schema="SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND substr(name,1,7)!='sqlite_' AND substr(name,1,4)!='_cf_' ORDER BY rowid"
const ident=s=>'"'+s.replaceAll('"','""')+'"'
function check(ok){if(!ok)throw Error('Backup validation failed')}
export async function snapshot(db,day){
 const catalog=(await db.prepare(schema).all()).results
 const tables=catalog.filter(t=>t.type==='table')
 check(['users','duties','tournaments','velin_sessions'].every(n=>tables.some(t=>t.name===n)))
 check(tables.length<=100&&!tables.some(t=>/CREATE\s+VIRTUAL/i.test(t.sql)))
 const cols="SELECT m.name AS tbl,p.name AS col FROM sqlite_master m JOIN pragma_table_xinfo(m.name) p WHERE m.type='table' AND p.hidden=0 ORDER BY m.rowid,p.cid"
 const columns=(await db.prepare(cols).all()).results
 const plans=tables.map(({name})=>{
  const names=columns.filter(c=>c.tbl===name).map(c=>c.col)
  check(names.length>0&&names.length<100)
  // Prefix every value with its SQLite storage class. Keep int64 out of JS numbers.
  const values=names.map(n=>{
   if(name==='velin_keys'&&['invite','until_at'].includes(n))return "'n'"
   const c=ident(n)
   return "CASE typeof("+c+") WHEN 'text' THEN 't'||"+c+" WHEN 'blob' THEN 'b'||hex("+c+") WHEN 'integer' THEN 'i'||"+c+" WHEN 'real' THEN 'r'||printf('%!.17g',"+c+") ELSE 'n' END"
  })
  const select='SELECT json_array('+values.join(',')+') AS payload FROM '+ident(name)+(name==='velin_sessions'?' WHERE 0':'')
  check(encoder.encode(select).length<99000)
  return {name,names,select}
 })
 // Same transactional batch for the schema, all records and control totals.
 const hasSeq=catalog.some(t=>t.type==='table'&&/\bAUTOINCREMENT\b/i.test(t.sql))
 const sequences=hasSeq?"SELECT name, CAST(seq AS TEXT) AS seq FROM sqlite_sequence WHERE substr(name,1,4)!='_cf_'":"SELECT 0 WHERE 0"
 const count="SELECT count(*) AS tasks FROM duties WHERE year=2027"
 const batch=await db.batch([schema,count,sequences,...plans.map(p=>p.select)].map(q=>db.prepare(q)))
 check(batch.length===plans.length+3&&batch.every(r=>r.success&&Array.isArray(r.results)))
 check(JSON.stringify(batch[0].results)===JSON.stringify(catalog))
 const tasks=batch[1].results[0].tasks
 check(tasks>0)
 const data=plans.map(({name,names},i)=>({name,names,rows:batch[i+3].results.map(r=>r.payload)}))
 return {format:'velin-test-1',day,catalog,data,tasks,sequences:batch[2].results}
}
export async function key14(hex){
 check(/^[0-9a-f]{64}$/i.test(hex))
 return crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),s=>parseInt(s,16)),'AES-GCM',false,['encrypt','decrypt'])
}
export async function nightly(env,time){
 check(env.TARGET==='hokej-zzs-test')
 const key=await key14(env.BACKUP_KEY)
 const day=new Date(time).toISOString().slice(0,10)
 const path='velin-test/v1/'+day+'.v14'
 const store=env.ARCHIVE
 const existing=await store.head(path)
 if(existing){
  check(existing.customMetadata?.format==='v1'&&existing.size>28)
  return 'exists'
 }
 const snap=await snapshot(env.HOKEJ_TEST,day)
 const bytes=encoder.encode(JSON.stringify(snap))
 check(bytes.length<8000000)
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(path)},key,bytes)
 const file=new Uint8Array(12+cipher.byteLength)
 file.set(iv);file.set(new Uint8Array(cipher),12)
 const sha256=await crypto.subtle.digest('SHA-256',file)
 const result=await store.put(path,file,{sha256,onlyIf:new Headers({'If-None-Match':'*'}),customMetadata:{format:'v1'}})
 check(result&&result.size===file.length)
 const verified=await store.head(path)
 check(verified?.etag===result.etag&&verified.size===file.length)
 return 'stored'
}
export default {async scheduled(event,env){
 try{console.log('Velin TEST',await nightly(env,event.scheduledTime))}
 catch{throw Error('Velin TEST backup failed. Check bindings, key, database and limits.')}
}}
