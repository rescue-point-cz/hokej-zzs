import {workgroups07} from './workgroups07.mjs'
const key=s=>s.trim().normalize('NFC').toLocaleLowerCase('cs')
const defaults=workgroups07.map(([,name])=>name)
const clean=s=>typeof s==='string'&&s.length>0&&s.length<=80&&s===s.trim()&&!/[\x00-\x1f\x7f]/.test(s)
export async function profiles(db){
 if(!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='velin_groups07'").first())return []
 const rows=(await db.prepare("SELECT original,name,lead,members,rev FROM velin_groups07 WHERE year=2027").all()).results
 return rows.map(r=>({...r,members:JSON.parse(r.members)}))
}
export async function groupView(db,items,manager){
 if(!manager&&!items.some(d=>d.workgroup))return {}
 const rows=await profiles(db)
 if(manager)return {profiles:rows}
 const names=new Map(rows.map(r=>[key(r.original),r.name]))
 for(const d of items)if(d.workgroup)d.workgroup=names.get(key(d.workgroup))||d.workgroup
 return {}
}
export async function saveGroup(db,b,hash){
 const {original,name,lead,members,rev}=b
 if(!clean(original)||!clean(name)||!Number.isSafeInteger(rev)||rev<0||!Array.isArray(members)||members.length>100)return 400
 const ids=lead===null?members:[lead,...members]
 if(ids.some(id=>typeof id!=='string'||!id||id.length>128)||new Set(ids).size!==ids.length)return 400
 const rows=await profiles(db)
 const assigned=(await db.prepare("SELECT DISTINCT workgroup FROM duties WHERE year=2027 AND team IS NULL AND workgroup IS NOT NULL").all()).results.map(r=>r.workgroup)
 const names=[...defaults,...assigned,...rows.map(r=>r.original)]
 const k=key(original),n=key(name)
 const current=rows.find(r=>key(r.original)===k)
 if(!names.some(s=>key(s)===k)||(current?.rev||0)!==rev)return 409
 const standard=defaults.find(s=>key(s)===k)
 if(standard&&name!==standard)return 400
 if(n==='bez skupiny'||n==='všechny skupiny'||names.some(s=>key(s)!==k&&key(s)===n)||rows.some(r=>key(r.original)!==k&&key(r.name)===n))return 422
 // Only explicit saves create metadata. No writes to duties or account roles.
 await db.prepare(`CREATE TABLE IF NOT EXISTS velin_groups07(
 year INTEGER,code TEXT,original TEXT,name TEXT,label_key TEXT,lead TEXT,members TEXT,
 rev INTEGER,author TEXT,stamp INTEGER,PRIMARY KEY(year,code),UNIQUE(year,label_key))`).run()
 const result=await db.prepare(`INSERT INTO velin_groups07(year,code,original,name,label_key,lead,members,rev,author,stamp)
 SELECT 2027,?,?,?,?,?,?,?, ?,unixepoch()
 WHERE COALESCE((SELECT rev FROM velin_groups07 WHERE year=2027 AND code=?),0)=?
 AND EXISTS(SELECT 1 FROM tournaments WHERE year=2027 AND phase IN ('open','draft'))
 AND EXISTS(SELECT 1 FROM users u JOIN velin_sessions s ON s.account=u.id JOIN velin_roles r ON r.account=u.id
 WHERE s.digest=? AND s.expires_at>unixepoch() AND u.active=1 AND u.id=? AND r.year=2027 AND r.role IN ('organizer','admin'))
 AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(
 SELECT 1 FROM users u JOIN velin_roles r ON r.account=u.id WHERE u.id=j.value AND u.active=1
 AND r.year=2027 AND r.role IN ('admin','organizer','crew','sport','finance')))
 AND NOT EXISTS(SELECT 1 FROM velin_groups07 WHERE year=2027 AND code<>? AND label_key=?)
 ON CONFLICT(year,code) DO UPDATE SET name=excluded.name,label_key=excluded.label_key,lead=excluded.lead,
 members=excluded.members,rev=excluded.rev,author=excluded.author,stamp=excluded.stamp`)
 .bind(k,current?.original||original,name,n,lead,JSON.stringify(members),rev+1,b.account,k,rev,hash,b.account,JSON.stringify(ids),k,n).run()
 return result.meta.changes===1?200:409
}
