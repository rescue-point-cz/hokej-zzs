"""Run from project root after node build-test.cjs with Python Playwright."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
import os, shutil, time

def run(browser, width):
    touch=width<=800
    page=browser.new_page(viewport=dict(width=width,height=844),has_touch=touch,is_mobile=touch)
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    today=datetime.now(ZoneInfo('Europe/Prague')).date()
    def task(n,state,delta,owner='r',team=None):
        return dict(id=str(n),label='Úkol '+str(n),state=state,responsible=owner,workgroup='Hala' if n==1 else None,
                    team=team,area='Sport',audience='leader' if team else 'crew',version=1,
                    due=(today+timedelta(days=delta)).isoformat())
    items=[task(1,'returned',-2),task(2,'accepted',0),task(3,'open',7),task(4,'submitted',8),
           task(5,'verified',-1),task(6,'skipped',-2),task(7,'returned',-2,'p'),
           task(8,'open',-5,None),task(9,'open',-1,'r','A')]
    data=dict(account='r',name='Radek',manager=True,roles=['admin'],expires=int(time.time())+1800,
              tournament=dict(year=2027,city='Lhota',arena='Kapka Resort',phase='open'),teams=[],
              people=[dict(id=k,role='admin',name='Radek') for k in ('r','p')],items=items)
    def serve(route):
        path=urlparse(route.request.url).path[1:]
        if path=='api/velin/2027':
            if route.request.method=='GET':return route.fulfill(json=data)
            assert route.request.post_data_json['action']=='detail'
            return route.fulfill(json=dict(version=1,canComment=True,instructions='Pokyny',events=[],more=False))
        if path in ['velin-2027.html','shared.css','shared.js','velin-print.css','velin-b3a.js']:
            return route.fulfill(path=Path('public-test')/path)
        route.abort()
    page.route('**/*',serve)
    page.goto('https://localhost/velin-2027.html')
    loc=page.locator
    def click(s):
        (loc(s).tap if touch else loc(s).click)()
    def ids(*expected):
        got=loc('#syncList article').evaluate_all('rows=>rows.map(r=>Number(r.dataset.id))')
        assert sorted(got)==list(expected),(expected,got,errors)
    def switch():
        for hidden in [True,False]:
            page.evaluate("""value=>{
                Object.defineProperty(document,'hidden',{value,configurable:true})
                document.dispatchEvent(new Event('visibilitychange'))
            }""",hidden)
            if hidden:assert loc('#syncPanel').is_hidden()
        loc('#syncPanel').wait_for()
    mine='#myDuties'
    click('#syncToggle')
    expect(loc(mine)).to_have_text('Moje úkoly 6')
    ids(*range(1,10))
    loc('#syncSearch').fill('nenalezeno')
    click(mine)
    ids(*range(1,7))
    expect(loc('[data-owner="p:r"]')).to_have_attribute('aria-pressed','true')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for key,n in [('late',1),('today',2),('soon',3),('submitted',4),('returned',1)]:
        badge=f'[data-filter="{key}"]'
        assert loc(badge).inner_text().endswith(' 1')
        click(badge)
        ids(n)
        expect(loc('#syncScope')).to_have_value(key)
    click('.syncItem summary')
    field=loc('.journal textarea')
    field.fill('Koncept 13j')
    switch()
    expect(field).to_have_value('Koncept 13j')
    ids(1)
    expect(loc(mine)).to_have_attribute('aria-pressed','true')
    click(mine)
    ids(*range(1,10))
    click('#peopleOverview summary')
    click('[data-owner="p:p"]')
    ids(7)
    click('#bulkToggle')
    click('#bulkAll')
    click(mine)
    ids(*range(1,7))
    assert not loc('#syncList input:checked').count()
    data['items']=items[6:]
    switch()
    ids()
    expect(loc(mine)).to_have_text('Moje úkoly 0')
    expect(loc('#syncList')).to_contain_text('Zatím nemáš')
    data.update(manager=False,roles=['sport','leader'],people=[],items=[dict(items[0],responsible=None),items[-1]])
    switch()
    ids(1,9)
    click(mine)
    ids(1)
    switch()
    ids(1)
    data.update(roles=['leader'],items=[items[-1]])
    switch()
    ids(9)
    assert not loc(mine).count() and not errors,errors
    page.close()
    print('PASS',width)

with sync_playwright() as pw:
    for name in ['chromium','webkit']:
        print(name)
        opts=dict(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium')) if name=='chromium' else {}
        with getattr(pw,name).launch(**opts) as browser:
            for width in [390,320,660,768,1440]:run(browser,width)
