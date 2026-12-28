# Velín 2027 · 13h.1 · Návrat do záložky

Změna pro 13h na větvi habza-test, výchozí revize ea2c9679e31759ccddfd3d4cf0bb6bc884bdfeb8. Balíček obsahuje úplný shared.js, test db/browser-13h1.py a tento návod. Bez změny API, databáze nebo nasazení.

## Co zůstane rozpracované

Při skrytí stránky Velín odstraní zobrazené úkoly. Jen v paměti záložky si do vypršení přihlášení ponechá nastavení pohledu a rozpracované úpravy úkolů. Po návratu ověří přístup, načte aktuální data a zkontroluje účet, role, ročník a konec přihlášení. Teprve potom obnoví panely, vyhledávání, filtry, řazení, výběr řešitele, hromadný výběr, formulář jednotlivého úkolu a výšku posunutí stránky. Nic se samo neodešle.

Při konfliktu verzí se výběr dávky vyprázdní s upozorněním. Formulář změněného úkolu se znovu neotevře. Správa účtů a přihlašovací údaje nejsou součástí obnovy. Po zavření záložky, úplném načtení stránky nebo uvolnění stránky systémem se rozpracovaná volba neuchová.

## Kontrola

V úplném projektu po sestavení příkazem `node build-test.cjs` spusť s Python Playwright a příslušnými prohlížeči

```sh
python db/browser-13h1.py
ENGINE=webkit python db/browser-13h1.py
```

Test simuluje událost změny viditelnosti a odpovědi API. Pro ruční ověření po případném nasazení do TESTU vyber Bez řešitele, Po termínu a Hromadné přiřazení. Označ dostupné úkoly, vyber řešitele a zadej skupinu. Bez uložení přepni na jinou záložku nebo aplikaci a vrať se. Zkontroluj výběr a pozici. Zopakuj s jedním rozpracovaným přiřazením.
