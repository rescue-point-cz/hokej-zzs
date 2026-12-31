"""Real service worker, cold navigation and a local TEST API double only."""
import os, json, threading, subprocess, tempfile
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
source=Path('build-test.cjs').read_text()
with tempfile.TemporaryDirectory() as d:
 subprocess.run(['node','-e',"""const fs=require('node:fs'),out=process.argv[1]+'/',read=p=>fs.readFileSync(p,'utf8'),write=(f,v)=>fs.writeFileSync(out+f,v)
 """+source[source.index('const padSource='):source.index("write('_headers'")],d],check=True)
 sw=Path(d,'sw.js').read_bytes()
 page=Path(d,'velin-2027-stolek.html').read_text()
setup="""
const board=document.querySelector('#rescue13')
const node=(p,t,v='')=>{const x=document.createElement(t);x.textContent=v;p.append(x);return x}
const button=(p,v,f)=>{const x=node(p,'button',v);x.onclick=f;return x}
const match=step11(null,'start',true,null,practice13())
const data={account:'test13',expires:Math.floor(Date.now()/1000)+1800}
const s={rev:4,rules:preset12('clean'),records:{1:match}}
const open=()=>pad13({board,data,s,m:{no:1},pair:['HC Ledoví medvědi','HC Rysi'],sim:false,call:()=>{throw Error('offline')},node,button,close:()=>{}})
cache13().then(open)
"""
entry=page.replace('offlineHome13()</script>',setup+'</script>')
writes=[]
class Local(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  mime='application/javascript' if self.path=='/sw.js' else 'text/html'
  content=sw if self.path=='/sw.js' else (entry if self.path=='/velin-2027' else page if self.path=='/velin-2027-stolek' else '').encode()
  self.send_response(200);self.send_header('Content-type',mime+'; charset=utf-8');self.end_headers();self.wfile.write(content)
 def do_POST(self):
  assert self.path=='/api/velin/2027'
  x=json.loads(self.rfile.read(int(self.headers['content-length'])))
  writes.append(x)
  self.send_response(200);self.send_header('Content-type','application/json');self.end_headers()
  self.wfile.write(json.dumps({'record':{**server.expected,'padId':x['event']['id'],'v':x['v']+1}}).encode())
server=ThreadingHTTPServer(('127.0.0.1',0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/velin-2027'
with sync_playwright() as pw:
 profile=tempfile.TemporaryDirectory()
 def launch():return pw.chromium.launch_persistent_context(profile.name,executable_path=os.getenv('CHROMIUM'),viewport=dict(width=1024,height=768),has_touch=True)
 ctx=launch()
 errors=[]
 def tab(path):
  a=ctx.new_page();a.set_default_timeout(6000)
  a.on('pageerror',lambda e: errors.append(str(e)) or print(e,e.stack))
  a.goto(path);return a
 def tap(t):p.get_by_role('button',name=t,exact=True).tap()
 p=tab(url)
 p.wait_for_function('navigator.serviceWorker.controller!==null')
 p.wait_for_selector('.pad13')
 second=ctx.new_page()
 blocked=[]
 def handle(d):
  blocked.append(d.message)
  d.accept()
 second.on('dialog',handle)
 second.goto(url)
 second.wait_for_timeout(600)
 assert blocked and 'jiném okně' in blocked[0] and not second.locator('.pad13').count()
 second.close()
 tap('Záloha')
 pin='demo-13579'
 p.locator('input').first.fill(pin);p.locator('input').last.fill(pin)
 tap('Připravit offline')
 p.get_by_text('Připraveno offline do',exact=False).wait_for()
 assert 'Mráz' not in p.evaluate('JSON.stringify(localStorage)')
 tap('Zpět k zápisu')
 addr=server.server_address
 server.shutdown();server.server_close()
 ctx.set_offline(True)
 tap('+ GÓL Ledoví medvědi');tap('Ledoví medvědi 12 Mráz')
 ctx.close()
 ctx=launch()
 ctx.set_offline(True)
 p=tab(url+'-stolek')
 p.locator('input').fill('bad-code');tap('Odemknout')
 p.get_by_text('Ověř kód',exact=False).wait_for()
 p.locator('input').fill(pin);tap('Odemknout')
 tap('Potvrdit gól')
 assert p.inner_text('.big13')=='1 : 0'
 tap('Záloha')
 with p.expect_download() as e: tap('Stáhnout nouzovou zálohu · JSON')
 text=Path(e.value.path()).read_text()
 assert 'Mráz' not in text and pin not in text and 'test13' not in text
 assert json.loads(text)['score']==[1,0]
 server.expected=p.evaluate("""()=>{const v=JSON.parse(localStorage['hokej13.2027.test13.4.1']);return padStep13({...v.base,squads:practice13()},v.queue[0].packet,preset12('clean'),{no:1})}""")
 p.close()
 p=tab(url+'-stolek')
 p.locator('input').fill(pin);tap('Odemknout')
 p.wait_for_selector('.big13')
 assert p.inner_text('.big13')=='1 : 0'
 assert not writes
 expected=server.expected
 server=ThreadingHTTPServer(addr,Local);server.expected=expected
 threading.Thread(target=server.serve_forever,daemon=True).start()
 ctx.set_offline(False)
 p.wait_for_function('document.querySelector(".bar13").innerText.includes("Synchronizováno")')
 assert len(writes)==1 and writes[0]['event']['value']['player']==12
 assert p.evaluate("JSON.parse(localStorage['hokej13.2027.test13.4.1']).queue.length")==0
 assert p.evaluate("navigator.locks.query().then(x=>x.held.length)")>=1
 p.evaluate('unsealOnExit13()')
 assert p.evaluate("localStorage.length")==0
 p.evaluate("localStorage.setItem('hokej13.2027.expired.4.2', JSON.stringify({seal:{expires:1}}))")
 p.reload()
 assert p.locator('.pin13').count()==0
 assert not errors,errors
 print('Cold offline reopen, PIN, draft, queue, export, sync, lock and logout OK')
 ctx.close();profile.cleanup()
server.shutdown()
