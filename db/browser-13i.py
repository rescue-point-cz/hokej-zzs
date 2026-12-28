"""From project root after build-test.cjs. All API traffic goes to temporary local D1."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import json, shutil, os, subprocess

def check(browser,width,engine):
    mobile=width<1000
    page=browser.new_page(viewport=dict(width=width,height=844),has_touch=mobile,is_mobile=mobile)
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    def serve(route):
        path=urlparse(route.request.url).path[1:]
        if path=='api/velin/2027':
            print(json.dumps(dict(user='sport',body=route.request.post_data)),file=proc.stdin,flush=True)
            result=json.loads(proc.stdout.readline())
            return route.fulfill(status=result['status'],json=result['data'])
        if path in ['velin-2027.html','shared.css','shared.js','velin-print.css','velin-b3a.js']:
            return route.fulfill(path=Path('public-test')/path)
        route.abort()
    page.route('**/*',serve)
    page.goto('https://localhost/velin-2027.html')
    def press(target):
        (target.tap if mobile else target.click)()
    press(page.locator('#syncToggle'))
    row=page.locator(f'[data-id="{duty}"]')
    title=row.locator('summary')
    press(title)
    box=row.locator('.journal')
    expect(box).to_contain_text('Pokyny')
    expect(box).to_contain_text('Cíl')
    expect(box.locator('.entry[data-kind=returned]')).to_contain_text('Původní důvod')
    field=box.locator('textarea')
    note=f'<b>{engine} {width}</b> '+'x'*130
    field.fill(note)
    y=page.evaluate('()=>{window.scrollTo(0,document.documentElement.scrollHeight);return scrollY}')
    for hidden in [True,False]:
        page.evaluate("""value=>{
            Object.defineProperty(document,'hidden',{value,configurable:true})
            document.dispatchEvent(new Event('visibilitychange'))
        }""",hidden)
        if hidden: assert not row.count()
    expect(field).to_have_value(note)
    assert abs(page.evaluate("scrollY")-y)<3,(y,page.evaluate("scrollY"))
    press(box.get_by_role('button',name='Přidat komentář'))
    expect(box.locator('.entry').first).to_contain_text(note)
    expect(field).to_have_value('')
    press(title)
    expect(box.locator('.entry')).to_have_count(0)
    press(title)
    expect(box.locator('.entry').first).to_contain_text(note)
    expect(box.locator('.entry').first).to_contain_text('Petr')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    page.close()
    print('PASS',engine,width)

proc=subprocess.Popen(['node','journal-13i.mjs','--browser'],cwd='db',stdin=subprocess.PIPE,
                      stdout=subprocess.PIPE,text=True,env={**os.environ,'WRANGLER_SEND_METRICS':'false'})
try:
    duty=next(line[6:].strip() for line in proc.stdout if line.startswith('READY '))
    with sync_playwright() as pw:
        for engine in ['chromium','webkit']:
            options={'executable_path':os.getenv('CHROMIUM') or shutil.which('chromium')} if engine=='chromium' else {}
            browser=getattr(pw,engine).launch(**options)
            for width in [390,320,660,1440]:check(browser,width,engine)
            browser.close()
finally:
    proc.stdin.close()
    assert proc.wait(timeout=20)==0
