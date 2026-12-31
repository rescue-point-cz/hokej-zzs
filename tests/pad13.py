"""Tablet flow with a fake versioned endpoint. No external traffic."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
parts=['db/draw10.mjs','db/score11.mjs','db/standings11.mjs','db/stats11.mjs','db/audience11.mjs','rules12.js','matches10.js','diploma11.js','desk11.js','protocol10d.js','pad13.js']
src='\n'.join(l.replace('export function ','function ') for f in parts for l in Path(f).read_text().splitlines() if not l.startswith('import '))
src+="""
const node=(p,t,s='')=>{const el=document.createElement(t);el.textContent=s;p.append(el);return el}
const button=(p,s,f)=>{const b=node(p,'button',s);b.onclick=f;return b}
const HokejDialog={ask:async()=>true}
const data={account:'demo',teams:[],teamPlan:{rows:[]},roles:['admin'],tournament:{phase:'open',starts:'2027-04-19'},expires:Date.now()/1000+3600}
let remote=step11(null,'start',true,null,practice13()),calls=0
const call=async b=>{
 if(!b)return {account:data.account,desk11:{rev:4,records:{1:remote}}}
 calls++
 if(b.v!==remote.v)throw 409
 remote=padStep13(remote,b.event)
 if(window.drop)throw 409
 return {record:remote}
}
function test(){
 const board=document.querySelector('.desk11')
 const s={rev:4,records:{1:remote}}
 pad13({board,data,s,m:{no:1},pair:['HC Ledoví medvědi','HC Rysi'],sim:false,call,node,button,close:()=>{}})
}
desk11({box:document.getElementById('dash07'),data,node,button,call,model:()=>null})()
"""
style=Path(os.getenv('STYLE13','dashboard07.css')).read_text()+Path('pad13.css').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for w,h in [(1024,768),(1180,820),(1024,680),(1366,1024)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
  errors=[]
  p.on('dialog',lambda d:d.accept())
  p.on('pageerror',lambda e: errors.append(str(e)) or print(e,e.stack))
  p.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<meta charset=utf-8><style>*{box-sizing:border-box}'+style+'</style><body class=work07><section id=shared data-page=14><main id=dash07><div></div></main><script>'+src+'</script>'))
  p.set_default_timeout(2200)
  p.goto('https://local.test/desk')
  def tap(t):p.get_by_role('button',name=t,exact=True).tap()
  def check():
   bad=p.locator('.pad13,.grid13,.grid13 button,.left13,.form13,.right13').evaluate_all('(els)=>els.filter(e=>e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth])')
   assert not bad,bad[:4]
  tap('Vyzkoušet stolek · iPad')
  assert p.locator('.grid13 button').count()==32
  tap('+ GÓL Ledoví medvědi')
  tap('Ledoví medvědi 12 Mráz')
  if w==1024:p.screenshot(path='/tmp/pad'+str(h)+'.png')
  check()
  tap('Ledoví medvědi 23 Sníh');tap('Ledoví medvědi 44 Matějka')
  tap('Potvrdit gól')
  assert p.inner_text('.big13')=='1 : 0'
  p.wait_for_timeout(350)
  tap('+ TREST Rysi');tap('Rysi 2 Marek')
  p.get_by_label('Provinění').select_option('Hákování')
  check()
  tap('Potvrdit trest')
  p.reload();tap('Pokračovat u stolku · generálka')
  assert p.inner_text('.big13')=='1 : 0'
  tap('↶ Opravit poslední událost');tap('Odebrat');tap('Potvrdit')
  tap('Zpět');tap('Smazat zkoušku stolku')
  p.evaluate('test()')
  p.context.set_offline(True)
  tap('+ GÓL Rysi');tap('Rysi 2 Marek');tap('Potvrdit gól')
  assert p.evaluate('calls')==0
  p.evaluate("document.querySelector('.pad13').remove();test()")
  assert p.inner_text('.big13')=='0 : 1'
  p.context.set_offline(False)
  p.wait_for_function('remote.away===1')
  assert p.evaluate('calls')==1
  p.evaluate('window.drop=true')
  tap('Zastavit čas')
  p.wait_for_function('remote.v===3 && document.querySelector(".bar13").innerText.includes("Synchronizováno")')
  assert p.evaluate('remote.events.length')==1
  p.evaluate('window.drop=false;remote={...remote,v:remote.v+1}')
  tap('Spustit čas')
  p.wait_for_selector('.review13')
  assert p.evaluate('remote.away')==1
  assert not errors,errors
  print(w,h,'OK')
  p.close()
