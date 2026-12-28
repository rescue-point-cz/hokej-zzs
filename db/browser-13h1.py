"""Run after node build-test.cjs with Playwright for Python and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import time, shutil, os

def duty(i,owner,state='open',group=None,team=None):
    return dict(id=str(i),label='Úkol '+str(i),state=state,responsible=owner,workgroup=group,
                team=team,area='Ekonom',audience='crew',version=1,due='2020-01-01')
people=[dict(id='radek',role='admin',name='Radek'),dict(id='test-petr',role='crew',name='Petr')]
items=[duty(0,'test-petr','verified','Ekonomika'),duty(1,'test-petr','verified')]
items.extend(duty(i,None,'verified' if i==2 else 'open') for i in range(2,61))
for d in items[18:]: d['due']=None
base=dict(account='radek',name='Radek',manager=True,roles=['admin'],expires=int(time.time())+1800,
          tournament=dict(year=2027,city='Lhota u Vsetína',arena='Kapka Resort',phase='draft'),teams=[],people=people,items=items)
def run(browser,width,touch):
    page=browser.new_page(viewport=dict(width=width,height=844),has_touch=touch,is_mobile=touch)
    page.set_default_timeout(3200)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    data=base.copy()
    posts=[]
    def serve(route):
        if route.request.method=='POST':
            posts.append(route.request.post_data_json)
            return route.fulfill(json={'saved':len(posts[-1]['items'])})
        path=urlparse(route.request.url).path[1:]
        if path=='api/velin/2027' and data.get('denied'):return route.fulfill(status=401,json={})
        if path=='api/velin/2027' and route.request.method=='GET':return route.fulfill(json=data)
        if path in ['velin-2027.html','shared.css','shared.js','velin-print.css','velin-b3a.js']:
            return route.fulfill(path=Path('public-test')/path)
        route.abort()
    page.route('**/*',serve)
    page.goto('https://localhost/velin-2027.html')
    loc=page.locator
    def click(s):
        (loc(s).tap if touch else loc(s).click)()
    def width_ok():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    def count(n):
        assert loc('#syncList article').count()==n,loc('#syncCount').inner_text()
    def refresh():
        with page.expect_response('**/api/velin/2027'):click('#syncRefresh')
    def bg(sel):
        return loc(sel).evaluate('b=>getComputedStyle(b).backgroundColor')
    click('#syncToggle')
    loc('#syncList article').first.wait_for()
    count(61)
    def switch(hidden,denied=False):
        page.evaluate("""value=>{
            Object.defineProperty(document,'hidden',{value,configurable:true})
            document.dispatchEvent(new Event('visibilitychange'))
        }""",hidden)
        if hidden:
            assert loc('#syncPanel').is_hidden() and not loc('#syncList article').count(),errors
        elif denied:
            loc('#authForm').wait_for()
        else:
            loc('#syncPanel').wait_for()
            page.wait_for_timeout(120)
    click('#identity')
    click('#groupOverview summary')
    click('#peopleOverview summary')
    click('[data-owner="none"]')
    click('[data-filter="late"]')
    count(15)
    loc('#taskOrder').select_option('original')
    click('#bulkToggle')
    click('#bulkAll')
    loc('#bulkWho').select_option('test-petr')
    loc('#bulkGroup').fill('Logistika')
    page.evaluate("window.scrollTo({top:540,behavior:'instant'})")
    page.wait_for_timeout(150)
    y=page.evaluate('scrollY')
    switch(True)
    switch(False)
    count(15)
    assert abs(page.evaluate('scrollY')-y)<3,(y,page.evaluate('scrollY'))
    assert loc('#signed[open],#peopleOverview[open],#groupOverview[open]').count()==3
    assert loc('#taskOrder').input_value()=='original'
    assert loc('#bulkWho').input_value()=='test-petr' and loc('#bulkGroup').input_value()=='Logistika'
    assert loc('#syncList input:checked').count()==15
    switch(True)
    data['items']=[dict(d,version=2) if d['id']=='3' else d for d in items]
    switch(False)
    assert not loc('#syncList input:checked').count() and 'změnili' in loc('#bulkWarning').inner_text()
    click('#bulkToggle')
    loc('#syncSearch').fill('Úkol 4')
    loc('#groupFilter').select_option('none')
    count(1)
    click('[data-id="4"] button:first-child')
    loc('#syncList form select').select_option('test-petr')
    loc('#syncList form input').fill('Provoz')
    switch(True)
    switch(False)
    count(1)
    assert loc('#groupFilter').input_value()=='none'
    assert loc('#syncList form select').input_value()=='test-petr'
    assert loc('#syncList form input').input_value()=='Provoz'
    switch(True)
    data['items']=[dict(d,state='submitted',version=2) if d['id']=='4' else d for d in items]
    switch(False)
    assert not loc('#syncList form').count() and 'změnily' in loc('#syncNote').inner_text()
    click('[data-id="4"] button:last-child')
    loc('#syncList textarea').fill('Doplnit termín')
    switch(True)
    switch(False)
    assert loc('#syncList textarea').input_value()=='Doplnit termín'
    switch(True)
    data.update(account='jiny',items=items)
    switch(False)
    count(61)
    assert not loc('#syncList form').count() and not loc('#peopleOverview[open]').count()
    click('#bulkToggle')
    click('#bulkAll')
    switch(True)
    data['roles']=['organizer']
    switch(False)
    assert loc('#bulk').is_hidden()
    click('#bulkToggle')
    click('#bulkAll')
    switch(True)
    data['expires']+=100
    switch(False)
    assert loc('#bulk').is_hidden()
    switch(True)
    data['denied']=True
    switch(False,denied=True)
    assert loc('#syncPanel').is_hidden()
    assert not posts and not errors,errors
    page.close()
    print('PASS resume',width)
with sync_playwright() as pw:
    browser_type=os.getenv('ENGINE','chromium')
    assert browser_type in ('chromium','webkit')
    with (pw.webkit.launch() if browser_type=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))) as browser:
        for size in (390,320,660,1440):run(browser,size,size<=660)
