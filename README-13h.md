# HOKEJ ZZS · Velín 2027 · 13h

Připraveno bez nasazení. Výchozí verze 13g ve větvi habza-test repozitáře rescue-point-cz/hokej-zzs je 374e213e9d3641ba8e584a5a6578a8799cbe9a95.

## Použití

Správce nebo pořadatel otevře Hromadné přiřazení pod filtry. Označí úkoly jednotlivě nebo všechny dostupné ve filtru. Při více než 100 dostupných úkolech je potřeba výběr zúžit nebo označit ručně nejvýše 100 položek. Skrytím úkolu přes filtr se zruší jeho označení.

Lze změnit řešitele, pracovní skupinu nebo obojí. Prázdná skupina a volba Ponechat řešitele zachovají původní hodnoty. Před potvrzením se zobrazí počet změn, u nejvýše šesti také názvy. Změna řešitele vrací úkol do stavu Čeká a maže případný důvod vrácení. Samotná změna skupiny zachová stav i důvod.

Týmové úkoly, úkoly ke kontrole a ověřené úkoly jsou vyloučené. Při konfliktu verzí se neuloží žádná část dávky. Každá uložená změna má vlastní záznam v historii.

## Integrace a ověření

Archiv obsahuje celé soubory s cestami od kořene projektu. Před případným nasazením porovnej výchozí revizi a sluč mezitím provedené změny. Rozhraní a API patří do stejného vydání. Databázová migrace není potřeba.

Lokálně prošly testy API v izolované D1 se zjednodušeným schématem a testy rozhraní se simulovanými daty v Chromiu a WebKitu na šířkách 320, 390, 660 a 1440 px. Ověření na fyzickém iPhonu zbývá po nasazení do TESTU.

Pro opakování v úplném projektu s Node 24, závislostmi projektu v db a Python Playwright s oběma prohlížeči spusť z kořene projektu

```sh
node build-test.cjs
python db/browser-13h.py
ENGINE=webkit python db/browser-13h.py
(cd db && node bulk-13h.mjs)
```

Na telefonu i PC nejprve vyber Bez řešitele a Po termínu. Zkus označit vše a zrušit potvrzení. Zkontroluj, že data zůstala stejná. Pro kontrolu zápisu použij v TESTU jeden zkušební úkol a ověř změnu v druhém okně.
