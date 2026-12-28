# Velín 2027 · 13i · Detail úkolu, komentáře a historie

Připraveno pro větev habza-test projektu rescue-point-cz/hokej-zzs na základě revize b4531ab8c73f74cda17fb7cebbc043606ad85f9c. Archiv obsahuje celé změněné soubory a nové testy. Jde o doplněk k projektu. Nic se automaticky nenasazuje.

## Ovládání

Kliknutím na název úkolu otevřeš detail ve stejné kartě. Otevření dalšího detailu předchozí zavře. Vedle řešitele, skupiny a termínu se zobrazí dostupné pokyny, cíl a tip ze šablony. Týmové úkoly mají vlastní stručné pokyny.

Komentář má nejvýše 400 znaků. Odešle se pouze stiskem tlačítka Přidat komentář. Nemění stav ani verzi úkolu. Číst jej může každý, kdo má aktuálně přístup k danému úkolu, tedy i budoucí řešitel. U týmových úkolů počítej i s vedoucími daného týmu. Ověřené a vynechané úkoly a archiv jsou pouze ke čtení.

Rozepsaný text zůstává jen v paměti záložky. Návrat po přepnutí aplikace vyžaduje stejnou platnou relaci, přístup a verzi úkolu. Při úplném načtení, ukončení záložky nebo uvolnění stránky systémem se koncept ztratí. Při chybě připojení před opakováním odeslání ověř historii.

## Historie

Časová osa řadí komentáře a změny od nejnovějších po 30 záznamech. Časy ukazuje pro Prahu. Starší události převezme z audit_log. Starý cíl přiřazení a již smazaný důvod vrácení nelze rekonstruovat. U posledního vrácení se převezme dosud dostupný důvod. Jména starších autorů odpovídají údajům při převodu, případně identifikátoru účtu. Od migrace se u nových přiřazení uchová cílový řešitel a skupina, u vrácení zadaný důvod i po dalším odevzdání. Komentáře zůstávají v duty_journal. Audit eviduje událost bez textu komentáře.

## Případné nasazení do TESTU až po schválení

1. Porovnej výchozí revizi s aktuální větví. Při odlišnostech sluč změny. Předem zajisti možnost obnovy testovací D1.
2. Po 13d a 13e aplikuj v testovací D1 soubor db/session-13i.sql jako celek. Obsahuje i triggery s vnitřními středníky. Opakování nepřidá duplicitní události. Migrace nemění záznamy úkolů.
3. Sestav TEST standardním postupem projektu a vydej společně API, db/duties.mjs, shared.js a shared.css. Nevydávej samotnou aplikaci bez migrace.
4. Ověř na PC a iPhonu otevření karty, návrat z jiné aplikace, odeslání a zobrazení zprávy druhým oprávněným účtem. Vyzkoušej vrácení s důvodem a nové odevzdání na testovacím úkolu.
5. Při návratu ke kódu 13h.1 ponech tabulku i historii. Triggery budou dál evidovat změny. Případné odstranění triggerů řeš samostatně, pokud jsou příčinou chyby.

## Místní ověření

V úplném projektu s nainstalovanými závislostmi db, Python Playwright, Chromium a WebKit lze spustit

```sh
node build-test.cjs
(cd db && node journal-13i.mjs)
python db/browser-13i.py
python db/browser-13h1.py
ENGINE=webkit python db/browser-13h1.py
python db/browser-13h.py
ENGINE=webkit python db/browser-13h.py
```

Test 13i používá dočasnou lokální D1 a syntetická data. Playwright načítá místní soubory z public-test a předává požadavky skutečnému handleru přes místní proces Node. Přepnutí záložky simuluje událostí visibilitychange. Testované šířky jsou 320, 390, 660 a 1440 px. Pro vlastní cestu ke Chromiu nastav proměnnou CHROMIUM. Fyzický iPhone a nasazený TEST zůstávají k ověření po schválení.
