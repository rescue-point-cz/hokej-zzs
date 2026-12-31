"""Offline smoke test. Run from repository root with Python Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


def bundle(*paths):
    return '\n'.join(line.replace('export function ', 'function ')
                     for path in paths for line in Path(path).read_text().splitlines()
                     if not line.startswith('import '))


shared = ['db/draw10.mjs', 'db/standings11.mjs', 'db/audience11.mjs']
desk = bundle(*shared, 'db/score11.mjs', 'db/stats11.mjs', 'diploma11.js', 'desk11.js') + """
const node=(p,t,s='')=>{const el=document.createElement(t);el.textContent=s;p.append(el);return el}
const button=(p,s,f)=>{const b=node(p,'button',s);b.onclick=f;return b}
const date10d=(s,d)=>String(d+1)
const HokejDialog={ask:async()=>true}
const nativeTimeout=window.setTimeout.bind(window)
window.setTimeout=(fn,n)=>nativeTimeout(fn,n===1200?5:n)
desk11({box:document.body,node,button,model:()=>null,
 data:{roles:['admin'],tournament:{starts:'2027-04-19'},expires:Date.now()/1000+600},
 call(){throw Error('Unexpected API call')}})()
"""


def serve(route):
    path = route.request.url.split('?')[0].removeprefix('https://local.test/')
    if path == 'desk':
        route.fulfill(content_type='text/html', body='<meta charset=utf-8><body><script>'+desk+'</script>')
    elif path == 'zive-2027':
        route.fulfill(path='audience11.html')
    elif path == 'arena11.js':
        route.fulfill(content_type='text/javascript', body=bundle(*shared, 'arena11.js'))
    else:
        route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    context = browser.new_context()
    errors = []
    context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
    context.route('**/*', serve)
    page = context.new_page()
    page.goto('https://local.test/desk')

    def click(text):
        page.get_by_role('button', name=text, exact=True).click()

    click('Generálka celého turnaje')
    hall = context.new_page()
    hall.goto(page.locator('.relay11 a').last.evaluate('a=>a.href'))
    hall.locator('.digits').wait_for()
    assert not page.locator('.recap11').count()
    assert not page.locator('.diplomas11').count()
    click('Vhodit první buly')
    page.get_by_text('Spustit boje o umístění', exact=True).wait_for()
    assert '18 / 30' in page.inner_text('.tour11')
    click('Krok zpět')
    assert '17 / 30' in page.inner_text('.tour11')
    click('Další událost')
    click('Spustit boje o umístění')
    page.get_by_text('Vyhlásit vítěze', exact=True).wait_for()
    assert '30 / 30' in page.inner_text('.tour11')
    assert '30 utkání · 105 gólů' in page.inner_text('.recap11')
    assert 'HC Orli' in page.inner_text('.recap11')
    assert page.get_by_text('Výsledky do PDF').is_visible()
    assert page.locator('.diplomas11 option').count() == 12
    assert page.locator('.diplomas11 option').first.text_content() == '1. místo · HC Orli'
    assert not page.get_by_text('Celá sada (16)').count()
    click('Statistiky hráčů')
    assert page.locator('.tiles11d strong').all_text_contents() == ['30', '105', '0', '0']
    assert not hall.locator('.podium11').count()
    cards = page.locator('.honorCard11')
    assert cards.count() == 4
    for i in range(4):
        card = cards.nth(i)
        select = card.locator('select')
        if select.count():
            assert card.locator('button').is_disabled()
            if i == 2:
                assert select.locator('option').count() == 13
            select.select_option(index=1)
        title = card.locator('strong').inner_text()
        assert not hall.locator('.honor11').count()
        card.locator('button').click()
        hall.locator('.honor11 h1').filter(has_text=title).wait_for()
        selection = select.locator('option:checked').inner_text() if select.count() else card.locator('b').inner_text()
        assert hall.locator('.honor11 strong').inner_text() in selection
        assert hall.locator('.jersey11').inner_text() == selection.split()[0]
        if select.count():
            assert select.is_disabled()
        if i < 3:
            click('Skrýt ocenění')
            hall.locator('.honor11').wait_for(state='detached')
    assert page.locator('.diplomas11 option').count() == 16
    page.locator('.diplomas11 summary').click()
    page.locator('.diplomas11 select').select_option(index=15)
    assert page.locator('.diplomas11 canvas').evaluate('c=>c.width===640')
    assert page.get_by_role('button', name='Celá sada (16)', exact=True).is_visible()
    click('Vyhlásit vítěze')
    hall.locator('.podium11').wait_for()
    assert hall.locator('.place11').count() == 3
    assert 'HC Orli' in hall.locator('.place11').nth(1).inner_text()
    click('Od začátku')
    assert not page.locator('.recap11').count()
    assert not page.locator('.diplomas11').count()
    hall.get_by_text('VS', exact=True).wait_for()
    click('Ukončit generálku')
    hall.get_by_text('Generálka není připojená').wait_for()
    assert not errors, errors
    browser.close()
