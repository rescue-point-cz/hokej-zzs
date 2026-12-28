# HOKEJ ZZS · Velín 2027 · 13f včetně 13e.1

Změnový balíček nad 13e pro habza-test (b41330365fa4fcf5e18086b6d6db7b8629561bf6). Archiv obsahuje úplné náhrady souborů shared.html, shared.css a shared.js, upravený test 13e a nový test 13f. Používá stávající API i databázi. Žádné SQL ani samostatnou opravu 13e.1 nespouštět. Balíček zůstává bez nasazení.

## Ovládání

- Klepnutí na jméno rozbalí odhlášení a u správce také správu účtů. Po přihlášení je nabídka na mobilu i počítači sbalená.
- V přehledu pracovních skupin jsou vedle sebe karty s počtem ověřených úkolů, procenty a ukazatelem postupu. Zahrnují všechny dostupné úkoly přihlášeného uživatele bez ohledu na filtry. Pokud existuje pojmenovaná skupina, zobrazí se přehled a případně karta Bez skupiny. Vynechané úkoly se do výpočtu nezahrnují.
- Klepnutí na kartu vybere skupinu a vyčistí hledání i filtr stavu. Druhé klepnutí zobrazí všechny skupiny. Pro kombinování filtrů slouží rozbalovací nabídky.
- Po termínu, Dnes, Do 7 dnů a Ke kontrole přepínají filtr stavu. Dalším klepnutím na stejnou volbu se vrátíš na Všechny. Počty u tlačítek respektují hledání a skupinu. Procento nad seznamem zahrnuje i filtr stavu. Časové filtry používají pražské datum. Do 7 dnů zahrnuje zítřek až sedmý den.
- Nejdřív jsou otevřené úkoly od nejstaršího termínu, pak otevřené bez termínu a nakonec ověřené a vynechané. Volba Původní pořadí obnoví pořadí ze serveru.
- 13e.1 přidává 10 px nad obsahem hlavičky ve Společných úkolech při šířce do 660 px v prohlížečích podporujících -webkit-touch-callout. Počítá i s horním bezpečným odsazením zařízení.

## Lokální ověření

V pracovní kopii 13e se soubory z archivu a nainstalovanými závislostmi db spustit z kořene projektu. Pro oba prohlížečové testy musí být dostupné puppeteer-core 26.3.0 a @sparticuz/chromium 158.0.1. Testy používají místní sestavení a simulovaná data.

```sh
node --check shared.js
node build-test.cjs
node db/browser-13e.mjs
node db/browser-13f.mjs
cd db
node sync-test.mjs --clients
node sync-test.mjs --edition
```

Prošly oba prohlížečové testy na šířkách 320, 390 a 1440 px, klientské testy včetně 99 HTTP kontrol přístupu a regrese 13e v izolované místní databázi. Chromium simulovalo pravidlo pro iOS s nulovým bezpečným odsazením. Externí logo a písma se v simulaci nestahují.

## Kontrola po případném schváleném nasazení do TESTU

1. Na iPhonu otevřít Velín z plochy a zkontrolovat ostrost loga a tlačítek nahoře. Vyzkoušet rozbalení účtu a rolování.
2. Pokud se testovací data nezměnila, Radek uvidí celkem 3 z 61 (5 %), Ekonomiku 1 z 1 a Bez skupiny 2 z 60. Petr uvidí celkem 2 ze 2 a v každé z těchto skupin 1 z 1.
3. Vyzkoušet přepnutí skupin, řazení a opakované klepnutí na Po termínu. Při kontrole není potřeba měnit úkoly.
4. V případě potíží lze obnovit původní tři soubory rozhraní z 13e bez zásahu do dat.
