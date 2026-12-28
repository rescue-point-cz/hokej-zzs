# HOKEJ ZZS · Velín 2027 · 13e

Připraveno pro TEST, bez nasazení. Jedná se o změněné a nové soubory nad větví habza-test, revize 2cce3878b239877b30566aec059933e8bd9a02f5. Archiv není samostatná aplikace. Neobsahuje skutečné účty, hesla ani pozvánky.

## Použití

- Ve Správě účtů správce rozbalí Zobrazované jméno a uloží jméno s diakritikou. Přihlašovací jméno zůstává na kartě a v nabídce přiřazení pro rozlišení jmenovců. Bez nastaveného jména se používá login.
- Přiřadit umožňuje vytvořit skupinu zápisem nebo vybrat použitou skupinu z nabídky prohlížeče. Skupina je štítek úkolu pro filtrování. Členství ani sdílený přístup nevznikají. Při změně pouze skupiny zůstává stav zachován. Změna řešitele úkol vrátí do stavu Čeká.
- Při vrácení lze připojit pokyn do 400 znaků. Je vidět všem, kdo vidí daný úkol. Pokyn zůstává během opravy a mizí po novém odevzdání nebo změně řešitele. Nejde o archiv komentářů.
- Přehled počítá ověřené úkoly z aktuálního výběru bez vynechaných. Pod filtry je i celkový počet ověřených v rozsahu práv účtu. Po termínu, dnes a příštích sedm dní se počítají podle data v Praze do ověření. Úkol ke kontrole může zároveň být po termínu. Úkol bez termínu se do časových kategorií nezahrnuje.

## Příprava případného nasazení do TEST po schválení

Před změnou ověřit výchozí revizi a uložit bod obnovy testovací D1. Jen pro D1 s dokončeným 13d provést jednou db/session-13e.sql. Přidává tabulku velin_names, předvyplní Radek a Petr pro existující účty ročníku 2027 a přidá sloupec duties.return_reason. Zachovává původní triggery včetně varianty s příponou _v2. Neopakovat 13d. Před aktualizací aplikace ověřit jména, počty a integritu. Při návratu ke kódu 13d.4 mohou přidaná pole zůstat v databázi, starší aplikace je nespravuje.

## Lokální ověření

Po překrytí zdrojů v pracovní kopii původního projektu a instalaci závislostí db spustit z kořene

```sh
node build-test.cjs
db/node_modules/.bin/wrangler pages functions build functions --outfile /tmp/velin13e.js
cd db
npm test
node duties-test.mjs
node sync-test.mjs --clients
node sync-test.mjs --edition
python3 migration-13e-test.py
```

Kontrola prohlížeče z kořene přes node db/browser-13e.mjs používá lokální testovací závislosti @sparticuz/chromium 158.0.1 a puppeteer-core 26.3.0 na Linuxu. Síťové požadavky nahrazuje vzorovými odpověďmi, externí logo a fonty nenačítá. Ověřené šířky 320, 390 a 1440 px. Provedené lokální kontroly prošly. Fyzický iPhone a běžící Cloudflare TEST zbývají po schválení nasazení. Ruční opakování pozvánky z předchozího testu 13d zůstává neprovedené, automatický test opakovaného použití prošel.
