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
  p.wait_for_selector('.grid13 button')
  assert p.locator('.grid13 button').count()==32
  check()
  tap('Zahájit utkání')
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
  tap('Srovnat čas')
  p.get_by_label('Čas MM:SS').fill('12:00')
  tap('Nastavit')
  assert 'Čas vypršel' in p.text_content('.limit13')
  tap('Zastavit čas')
  p.evaluate("() => {const a=JSON.parse(localStorage.getItem('hokej13.demo'));a.r.timer={ms:849000,since:null};localStorage.setItem('hokej13.demo',JSON.stringify(a))}")
  p.reload();tap('Pokračovat u stolku · generálka')
  assert '1. třetina' in p.text_content('.period13')
  assert '12:00' in p.text_content('.time13')
  assert 'Překročeno o 02:09' in p.text_content('.limit13')
  if w==1024:p.screenshot(path='/tmp/clock'+str(h)+'.png')
  tap('+ GÓL Rysi');tap('Rysi 2 Marek');tap('Potvrdit gól')
  assert 'Čas mimo limit' in p.inner_text('.bar13')
  tap('Zrušit')
  check()
  for i in [1,2]:
   tap(f'Ukončit {i}. třetinu')
   tap(f'Zahájit {i+1}. třetinu');tap('Potvrdit')
  assert not p.locator('.limit13').is_visible()
  tap('Ukončit utkání')
  review=p.inner_text('.summary13')
  assert all(t in review for t in ['Mráz','Sníh','Matějka','Hákování','Nepotvrzené'])
  p.locator('.sumRow13 button').first.tap()
  p.get_by_label('Čas ověřen v hale').check()
  tap('Uložit')
  tap('Ukončit utkání')
  assert 'Nepotvrzené' not in p.inner_text('.summary13')
  tap('Zpět k opravě')
  for n in [1,2,4,6]:
   p.wait_for_timeout(350)
   tap('+ GÓL Rysi')
   p.locator('.team13.away .grid13 button').nth([1,2,4,6].index(n)).tap()
   tap('Potvrdit gól')
  tap('Ukončit utkání')
  tap('Ověřit časy hromadně (4)')
  assert p.locator('.sumRow13').count()==4 and 'Mráz' not in p.inner_text('.summary13')
  tap('Zrušit')
  tap('Ověřit časy hromadně (4)')
  tap('Potvrdit ověřené časy (4)')
  assert 'Nepotvrzené' not in p.inner_text('.summary13')
  assert p.locator('.sumRow13').count()==6
  assert p.inner_text('.sumScore13 div:nth-child(2)')=='1 : 4'
  tap('Zpět k opravě')
  tap('↶ Opravit poslední událost');tap('Odebrat');tap('Potvrdit')
  tap('Ukončit utkání')
  finish='Potvrdit výsledek a uzavřít zápis'
  tap(finish)
  assert 'Utkání ukončeno' in p.inner_text('.summary13')
  p.reload();tap('Pokračovat u stolku · generálka')
  assert not p.locator('.actions13').count()
  tap('Zavřít přehled');tap('Smazat zkoušku stolku')
  tap('Vyzkoušet stolek · iPad')
  p.get_by_label('Při remíze zkusit nájezdy').check()
  tap('Zahájit utkání')
  for i in [1,2]:
   tap(f'Ukončit {i}. třetinu')
   tap(f'Zahájit {i+1}. třetinu');tap('Potvrdit')
  tap('Ukončit utkání')
  assert p.get_by_role('button',name=finish).is_disabled()
  tap('Rysi');tap(finish)
  assert 'Vítěz nájezdů · HC Rysi' in p.inner_text('.summary13')
  tap('Zpět');tap('Smazat zkoušku stolku')
  if w==1024 and h==768:
   tap('Vyzkoušet zápis');tap('Zahájit u stolku · iPad')
   p.wait_for_selector('.pad13')
   tap('Zpět');tap('Ukončit generálku')
   p.evaluate("window.twoParts=preset12()")
   tap('Vyzkoušet stolek · iPad');tap('Zpět')
   p.evaluate("localStorage.setItem('hokej13.demo',JSON.stringify({...JSON.parse(localStorage.getItem('hokej13.demo')),rules:twoParts}))")
   tap('Pokračovat u stolku · generálka');tap('Zahájit utkání')
   tap('Ukončit 1. poločas');tap('Zahájit 2. poločas');tap('Potvrdit')
   tap('Ukončit utkání');tap(finish)
   assert 'Utkání ukončeno' in p.inner_text('.summary13')
   tap('Zpět')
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
  p.evaluate("document.querySelector('.pad13').remove();localStorage.clear();remote={...remote,period:3};test()")
  p.context.set_offline(True)
  tap('Ukončit utkání')
  tap('Ověřit časy hromadně (1)');tap('Potvrdit ověřené časy (1)')
  tap(finish)
  assert 'čeká na odeslání' in p.inner_text('.summary13')
  p.evaluate("document.querySelector('.pad13').remove();test()")
  assert p.evaluate('remote.state')!='final'
  p.context.set_offline(False)
  p.wait_for_function('remote.state==="final" && document.querySelector(".summary13").innerText.includes("uložen v TESTU")')
  assert p.evaluate('remote.finished===remote.v && remote.events[0].confirmed')
  assert not errors,errors
  print(w,h,'OK')
  p.close()
