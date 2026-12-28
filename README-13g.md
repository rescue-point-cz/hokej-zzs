# HOKEJ ZZS · Velín 2027 · 13g

Připraveno lokálně nad verzí 13f na habza-test, revize 4839906d0079e5e4ce2b0252d386ee773aed1d37. Změnový archiv obsahuje tři kompletní soubory rozhraní, návod a test. Archiv není samostatná aplikace. Neobsahuje skutečná data účtů ani přístupové údaje. Bez změny API, databáze nebo oprávnění.

## Vytížení organizačního týmu

Pod přehledem pracovních skupin má správce a pořadatel rozbalovací přehled lidí. Čerpá ze stejných dat jako přiřazení úkolů. Každý účet se zobrazí jednou i při více rolích. U shodných jmen se doplní přihlašovací jméno. Úkol přiřazený účtu mimo aktivní nabídku se zobrazí pod jeho identifikátorem. Přehled zachovává i osoby bez úkolů.

Karta ukazuje počet ověřených úkolů, procento, průběh, počet zbývajících, odevzdaných ke kontrole a počet po termínu podle pražského data. Zbývající zahrnují všechny neověřené a nevynechané úkoly. Úkol ke kontrole může být současně po termínu. Vynechané se evidují zvlášť. Počty vyjadřují množství úkolů, nikoli odhad hodin.

Bez řešitele zahrnuje organizační úkoly bez přiřazeného účtu. Úkoly registrovaných týmů jsou samostatně, i když je převzal vedoucí. Prázdné souhrnné karty se nezobrazují. Běžným členům zůstává jejich vlastní seznam a přehled skupin.

## Ovládání

- Klepnutí na kartu vybere člověka a zruší předchozí filtry. Dalším klepnutím na stejnou kartu se vrátíš k celému seznamu.
- Výběr lze zúžit vyhledáváním, stavem, statistikou nebo rozbalovací nabídkou skupin. Oba přehledy karet mají stále souhrny za všechny dostupné úkoly.
- Tlačítko Zrušit výběr funguje i při sbaleném přehledu a ponechá ostatní filtry. Klepnutí na kartu pracovní skupiny zahájí nový výběr.
- Zelené zvýraznění má jen aktivní filtr. Přejetí myší má samostatný světle modrý okraj. Ovládání klávesnicí zachovává viditelný rámeček.

## Lokální kontrola

Po překrytí souborů v pracovní kopii 13f lze z kořene projektu spustit následující příkazy. Test využívá Python s Playwrightem, Chromium a WebKit. Proměnnou CHROMIUM lze zadat cestu k prohlížeči. Síťové požadavky aplikace zachytí lokální test se syntetickými daty.

```sh
node --check shared.js
node build-test.cjs
python db/browser-13g.py
ENGINE=webkit python db/browser-13g.py
```

Ověřeno na místní kopii stránky TEST 13f s nahrazenou sekcí a zdroji 13g. Chromium i WebKit s dotykem při 320, 390 a 660 px a myší při 1440 px. Prošel také předchozí test db/browser-13f.mjs. Testy rozhraní nepřistupují k živým účtům.

## Po případném nasazení do TESTU

Na skutečném iPhonu ověřit, že po druhém klepnutí na Ekonomiku i na Petra zmizí zelené zvýraznění. Zkontrolovat změnu seznamu i po sbalení přehledu. V účtu Petra se přehled ostatních lidí nesmí objevit. Žádné úkoly kvůli kontrole není nutné měnit. Návrat k 13f spočívá v obnovení původních shared.html, shared.js a shared.css.
