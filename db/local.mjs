import {getPlatformProxy} from "wrangler"
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
export function migrate(dir) {
 return execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','migrations','apply','DB','--local','--persist-to',dir],{encoding:'utf8',env:{...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false',CI:'1'},stdio:['ignore','pipe','inherit']})
}
export async function connect(dir,fn){
 const proxy=await getPlatformProxy({configPath:'wrangler.jsonc',persist:{path:resolve(dir,'v3')},remoteBindings:false})
 try{return await fn(proxy.env.DB)}finally{await proxy.dispose()}
}
