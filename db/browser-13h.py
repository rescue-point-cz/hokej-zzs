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
    click('#bulkToggle')
    assert loc('#syncList input[type=checkbox]').count()==58
    assert not loc('[data-id="0"] input').count()
    click('#bulkAll')
    assert loc('#syncList input:checked').count()==58
    loc('#syncSearch').fill('Úkol 60')
    assert loc('#syncList input:checked').count()==1
    loc('#syncSearch').fill('')
    assert loc('#syncList input:checked').count()==1
    click('[data-id="3"] label')
    loc('#bulkWho').select_option('test-petr')
    loc('#bulkGroup').fill('Ekonomika')
    width_ok()
    page.once('dialog',lambda dialog:dialog.dismiss())
    click('#bulkSave')
    assert not posts
    page.once('dialog',lambda dialog:dialog.accept())
    click('#bulkSave')
    loc('#syncNote').filter(has_text='Uloženo úkolů 2').wait_for()
    assert len(posts)==1
    assert posts[0]['account']=='test-petr' and posts[0]['group']=='Ekonomika'
    assert sorted(posts[0]['items'])==[['3',1],['60',1]]
    assert loc('#bulk').is_hidden()
    click('#groupOverview summary')
    g='[data-group="g:ekonomika"]'
    original=bg(g)
    click(g);count(1)
    assert bg(g)!=original
    click(g);count(61)
    assert bg(g)==original and loc(g).get_attribute('aria-pressed')=='false'
    click('#peopleOverview summary')
    p='[data-owner="p:test-petr"]'
    assert '2 z 2 · 100 %' in loc(p).inner_text()
    assert 'Bez úkolů' in loc('[data-owner="p:radek"]').inner_text()
    assert 'Po termínu 15' in loc('[data-owner="none"]').inner_text()
    width_ok()
    if os.getenv('SCREEN'):
        loc('#peopleOverview').screenshot(path='/tmp/people'+str(width)+'.png')
    before=bg(p)
    click(p);count(2)
    assert bg(p)!=before
    click(p);count(61)
    assert bg(p)==before
    click('[data-owner="p:radek"]');count(0)
    click('#clearPerson');count(61)
    click('[data-owner="none"]');count(59)
    click('[data-filter="late"]');count(15)
    click('[data-filter="late"]');count(59)
    click(g);count(1)
    assert loc('#clearPerson').is_hidden()
    click(p);count(2)
    loc('#groupFilter').select_option('none');count(1)
    loc('#groupFilter').select_option('');count(2)
    loc('#syncSearch').fill('Úkol 0');count(1)
    loc('#syncSearch').fill('');count(2)
    data['items']=items+[duty(61,'test-petr','submitted'),duty(62,'test-petr','skipped'),duty(63,'test-petr',team='ABC')]
    data['people']=people+[people[1],dict(id='petr2',name='Petr',role='finance'),dict(id='long',name='L'*60,role='crew')]
    refresh()
    loc('#peopleCards [data-owner="team"]').wait_for()
    count(4)
    click('#bulkToggle')
    assert not loc('#syncList input').count()
    click('#bulkToggle')
    assert loc('#peopleCards button').count()==6
    for term in ('Petr (test-petr)','2 z 3 · 67 %','Ke kontrole 1','Po termínu 1','Vynecháno 1'):
        assert term in loc(p).inner_text(),term
    width_ok()
    click('[data-owner="team"]');count(1)
    click('#syncToggle')
    assert loc('#peopleCards button').count()==0 and not loc('#clearPerson').text_content()
    data.update(roles=['crew'],manager=False,people=[],account='test-petr',name='Petr',
                items=[dict(d,responsible=None) for d in items[:2]])
    click('#syncToggle')
    loc('#syncList article').first.wait_for()
    count(2)
    assert loc('#bulkToggle').is_hidden()
    assert loc('#peopleOverview').is_hidden() and loc('#peopleCards button').count()==0
    assert not errors,errors
    page.close()
    print('PASS',width,'touch' if touch else 'mouse')
with sync_playwright() as pw:
    browser_type=os.getenv('ENGINE','chromium')
    assert browser_type in ('chromium','webkit')
    with (pw.webkit.launch() if browser_type=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'))) as browser:
        for size in (390,320,660,1440):run(browser,size,size<=660)
