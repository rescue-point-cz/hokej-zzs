# Velín 2027 · 13j · Moje úkoly

Lokální balíček pro habza-test, výchozí revize 5c8a57eb4f81a61d408a313e28a1ca321976c3ba (13i). Obsahuje úplné shared.js a shared.css, test db/browser-13j.py a tento návod. Bez migrace, změny API nebo nových oprávnění. Při pozdějším slučování zkontroluj výchozí revizi.

## Jak používat osobní filtr

Výchozí pohled zůstává stejný. Moje úkoly zobrazí osobně přiřazené organizační úkoly přihlášeného uživatele a zruší hledání, skupinu a stavový filtr. Řazení zůstane. Další stisk vrátí všechny dostupné úkoly. U správce je výběr propojený s kartou člověka. Původní tlačítko Zrušit výběr zruší jen filtr řešitele.

Číslo na Moje úkoly vždy zahrnuje všechny vlastní organizační úkoly včetně ověřených a vynechaných. Ukazatel ověření vynechané úkoly nezapočítává. Po termínu, Dnes, Do 7 dnů, Vráceno a Ke kontrole vycházejí z vybraného řešitele, skupiny a vyhledávání. Termíny se počítají podle pražského data. Dnes je zvlášť, Do 7 dnů zahrnuje zítřek až sedmý den včetně. Vrácený úkol po termínu se započítá do obou příslušných počtů. Ke kontrole v osobním pohledu ukazuje vlastní odevzdané úkoly. Pro kontrolu všech jako správce vypni osobní filtr.

Týmové úkoly zůstávají u týmů. Účtům pouze s rolí vedoucího se lišta nemění. U členů organizace bez správcovských práv API již poskytuje jen vlastní organizační úkoly a skrývá ID řešitele. Osobní filtr oddělí práci organizátora od případné souběžné role vedoucího. Při přepnutí záložky platí pravidla 13h.1 a 13i pro stejnou relaci a verzi úkolu. Skryté úkoly se odeberou z hromadného výběru.

## Kontrola v úplném projektu

Po sestavení TESTU a instalaci Python Playwright s Chromium a WebKit spusť v kořeni projektu

```sh
node build-test.cjs
python db/browser-13j.py
python db/browser-13i.py
python db/browser-13h.py
python db/browser-13h1.py
ENGINE=webkit python db/browser-13h.py
ENGINE=webkit python db/browser-13h1.py
```

Nový test používá syntetická data a lokální soubory v public-test. Kontroluje shodná jména, časové hranice, změnu role, týmové úkoly, prázdný osobní výběr, hromadný výběr, návrat do záložky a koncept komentáře. Test 13i vyžaduje místní závislosti db. Fyzický iPhone zbývá ověřit po případném schváleném nasazení do TESTU.
