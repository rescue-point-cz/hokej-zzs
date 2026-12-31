"""Offline rule editor and linked match desk. No remote connections."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
parts=['db/draw10.mjs','db/score11.mjs','db/standings11.mjs','db/stats11.mjs','db/audience11.mjs','rules12.js','matches10.js','diploma11.js','desk11.js','protocol10d.js']
src='\n'.join(l.replace('export function ','function ') for f in parts for l in Path(f).read_text().splitlines() if not l.startswith('import '))
src+="""
const node=(p,t,s='')=>{const el=document.createElement(t);el.textContent=s;p.append(el);return el}
const button=(p,s,f)=>{const b=node(p,'button',s);b.onclick=f;return b}
const HokejDialog={ask:async()=>true}
const data={teams:[],teamPlan:{rows:[]},roles:['admin'],tournament:{phase:'open',starts:'2027-04-19'},expires:Date.now()/1000+3600}
const planner=matchPlanner10({node,button,call:()=>{throw Error('Network')}})
planner.show(document.body,data)
button(document.body,'Open desk',()=>planner.desk(document.body,data,()=>{})())
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [390,768,1920]:
  p=b.new_page(viewport=dict(width=width,height=950))
  p.set_default_timeout(3200)
  p.on('dialog',lambda d:d.accept())
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)) or print(e,e.stack))
  p.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<meta charset=utf-8><style>*{box-sizing:border-box}body{background:#081528;color:white;font:16px Arial;--sport:Arial}'+Path('dashboard07.css').read_text()+'</style><body id=dash07><script>'+src+'</script>'))
  p.goto('https://local.test/desk')
  def click(t):p.get_by_role('button',name=t,exact=True).click()
  for count in [6,8,9,10,15,18,12]:
   p.get_by_label('Počet týmů v modelu').select_option(str(count))
   assert p.locator('.groups10 select').count()==count
   groups=int(p.get_by_label('Počet skupin').input_value())
   assert count%groups==0 and 3<=count/groups<=6
   if count>=15:
    assert 'půlnoc' in p.inner_text('.matches10')
    p.locator('[name=game]').fill('20')
   assert p.locator('.game10').count()==count*(count//groups+groups-2)//2
   p.locator('[name=game]').fill('50')
  p.locator('.rules12 summary').click()
  click('3 × 12 min čistého')
  p.locator('[name=minutes]').fill('30')
  assert 'alespoň' in p.inner_text('.rules12')
  p.locator('[name=minutes]').fill('12')
  p.locator('[name=sn]').select_option('all')
  p.locator('[name=mvp]').select_option('false')
  click('Uložit vzor v prohlížeči')
  click('Původní režim')
  click('Načíst vlastní vzor')
  assert p.locator('[name=sn]').input_value()=='all'
  p.get_by_label('Způsob rozdělení').select_option('custom')
  assert p.locator('.game10').count()==30
  click('Zkontrolovat a potvrdit')
  assert p.locator('[name=minutes]').is_disabled()
  click('Open desk')
  click('Vyzkoušet zápis')
  click('Zahájit utkání')
  p.get_by_role('button',name='Vyhrál na nájezdy').first.click()
  assert 'Na nájezdy vyhrál' in p.inner_text('.rink11')
  click('Ukončit generálku')
  click('Generálka celého turnaje')
  click('Dohrát skupiny');click('Dohrát turnaj')
  assert p.locator('.honorCard11').count()==3
  assert '3 × 12 min' in p.inner_text('.desk11')
  assert not errors,errors
  print(width,'OK')
  p.close()
