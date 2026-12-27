from playwright.sync_api import sync_playwright
import subprocess,json,pathlib,mimetypes,os
root=pathlib.Path('../public-test')
server=subprocess.Popen(['node','sync-test.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env={**os.environ,'WRANGLER_SEND_METRICS':'false'})
def api(user,body=None):
 server.stdin.write(json.dumps(dict(user=user,body=body))+'\n');server.stdin.flush()
 return json.loads(server.stdout.readline())
def run(browser):
 origin='https://hokej-app-test.habza.cz'
 errors=[]
 def tab(user,width):
  ctx=browser.new_context(viewport={'width':width,'height':860},service_workers='block')
  page=ctx.new_page()
  if user=='alice':page.clock.install()
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.set_default_timeout(4000)
  def route(r):
   u=r.request.url
   if not u.startswith(origin+'/'):return r.abort()
   path=u.split('?')[0][len(origin)+1:]
   if path=='api/velin/2027':
    a=api(user,r.request.post_data)
    return r.fulfill(status=a['status'],json=a['data'])
   f=root/('velin-2027.html' if path=='velin-2027' else path)
   if not f.is_file() or root.resolve() not in f.resolve().parents:return r.abort()
   r.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
  page.route('**/*',route)
  page.goto(origin+'/velin-2027')
  page.locator('#syncToggle').click()
  return page
 def ready(p):p.locator('#syncNote').filter(has_text='Aktualizováno').wait_for()
 def refresh(p):
  with p.expect_response('**/api/velin/2027'):p.locator('#syncRefresh').click()
  ready(p)
 def item(p,k):return p.locator('[data-id="'+k+'"]')
 pc=tab('rad',1280);ready(pc)
 pc.locator('#syncInit').click()
 pc.locator('#syncCount').filter(has_text='73 z 73').wait_for()
 mobile=tab('alice',375);ready(mobile)
 ipad=tab('rad',768);ready(ipad)
 assert mobile.locator('#syncList .syncItem').count()==6
 assert 'Tým B' not in mobile.locator('#syncList').inner_text()
 for p in (mobile,ipad,pc):
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert p.locator('#prehled').is_hidden()
  if os.getenv('PREVIEW'):p.screenshot(path='/tmp/velin'+str(p.viewport_size['width'])+'.png')
 k=mobile.locator('#syncList .syncItem').first.get_attribute('data-id')
 mobile.get_by_text('Převzít',exact=True).first.click()
 item(mobile,k).get_by_text('Odevzdat').click()
 item(mobile,k).get_by_text('Ke kontrole',exact=False).wait_for()
 refresh(pc)
 item(pc,k).get_by_text('Ověřit',exact=True).click()
 item(pc,k).get_by_text('Ověřeno',exact=False).wait_for()
 mobile.clock.fast_forward(31000)
 item(mobile,k).get_by_text('Ověřeno',exact=False).wait_for()
 print('PASS 73 duties, leader isolation, submit, verify, automatic refresh')
 row=pc.locator('#syncList .syncItem').filter(has_text='Přiřadit').first
 key=row.get_attribute('data-id')
 item(pc,key).get_by_text('Převzít').click()
 item(pc,key).get_by_text('Odevzdat').wait_for()
 item(ipad,key).get_by_text('Převzít').click()
 ipad.locator('#syncNote').filter(has_text='Změna se neuložila').wait_for()
 item(ipad,key).get_by_text('Odevzdat').wait_for()
 print('PASS stale write rejected')
 pc.locator('#syncScope').select_option('crew')
 r=pc.locator('#syncList .syncItem').first
 r.get_by_text('Přiřadit').click()
 r.locator('select').select_option('sport')
 r.locator('input').fill('Ledová plocha')
 r.get_by_text('Uložit',exact=True).click()
 pc.locator('#syncList').get_by_text('Ledová plocha',exact=False).first.wait_for()
 assert api('sport')['data']['items'][0]['workgroup']=='Ledová plocha'
 ipad.route('**/api/velin/2027',lambda r:r.abort())
 ipad.locator('#syncRefresh').click()
 ipad.locator('#syncNote').filter(has_text='Spojení se nezdařilo').wait_for()
 ipad.unroute('**/api/velin/2027')
 refresh(ipad)
 assert 'Ledová plocha' in ipad.locator('#syncList').inner_text()
 anon=tab('anon',390)
 anon.locator('#syncNote').filter(has_text='Přihlas').wait_for()
 assert anon.locator('#syncPanel').is_hidden()
 assert not errors,errors
 print('PASS delegation, network failure, recovery, anonymous session')
try:
 while True:
  line=server.stdout.readline()
  assert line
  if line.strip()=='READY':break
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  run(b);b.close()
finally:
 if server.poll() is None:
  server.stdin.write('exit\n');server.stdin.close();server.wait(timeout=30)
