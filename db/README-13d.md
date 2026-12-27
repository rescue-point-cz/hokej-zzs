# Velín 2027 · Správa účtů a společné úkoly · 13d.4

Vývojový doplněk pro větev habza-test v rescue-point-cz/hokej-zzs, výchozí commit 1fda169. Obsahuje aktualizované části 13d.1 až 13d.3. Nasazená aplikace se nemění.

## Izolovaný běh
Použijte čistou pracovní kopii uvedené verze. Sloučte složky db a functions se stávajícími stejnojmennými složkami a vložte tři soubory shared.* do kořene projektu. V kořeni aplikujte git apply build-13d.patch a spusťte node build-test.cjs. V db s Node 24 a závislostmi podle package-lock.json spusťte npm test, node duties-test.mjs a node sync-test.mjs --clients. Testy vytvoří dočasnou místní D1 včetně syntetických účtů. Nepoužívají token 13c. Test sync-ui.py navíc vyžaduje Python Playwright a Chromium. V tomto prostředí chyběla binárka Chromia a scénář rozložení obrazovek nebyl dokončen.

## Způsob práce
Společné úkoly mají oddělený pohled. Místní ukázka zůstává samostatná. Záznamy se do cloudu z prohlížeče automaticky neimportují. Pořadatel může doplnit chybějící povinnosti pro ročník a potvrzené týmy. Štítek skupiny sám nepřiděluje práva. Odpovědná osoba se volí podle interního ID aktivního účtu. Server kontroluje ročník, tým, roli a verzi přímo při změně. Povinnosti jsou oddělené od nákladů a stavu původního průvodce. Termín organizační povinnosti vychází z termínu turnaje a předstihu šablony, pokud není stanoven výslovně. Vedoucí nemají převzaté termíny od pořadatele.

Otevřený panel načítá stav každých 30 sekund mimo dobu úprav, po návratu na kartu, obnovení spojení a po zápisu. Uložení vyžaduje spojení. Při chybě se zápis automaticky neopakuje. Při konfliktu se ukáže aktuální verze. Neodeslané přiřazení se při opuštění karty zahodí. Osobní odpovědi nejsou součástí mezipaměti PWA.

## Účty ve Velínu 2027

### První přístup

Správce otevře Společné úkoly → Správa účtů → Pozvat člověka. Vybere roli, u vedoucího potvrzený tým a jméno účtu. Po výběru týmu se prázdné jméno předvyplní podle jeho identifikátoru. Před vystavením zkontroluj, že jméno a tým souhlasí. Osobní odkaz předej jednotlivě přes systémové sdílení nebo tlačítkem Kopírovat odkaz. Odkaz má hodnotu přístupového údaje. Neposílej ho do týmové skupiny. Při chybě adresáta okamžitě zablokuj účet a ověř historii.

Příjemce otevře odkaz na vlastním zařízení, zkontroluje tým nebo roli, zvolí heslo a stiskne Aktivovat a vstoupit. Jméno je vyplněné. Doporučujeme heslo uložit do správce hesel. Při otevření stejného odkazu po aktivaci Velín nabídne běžné přihlášení. Na dalším zařízení stačí jméno a heslo ve Společných úkolech. Pokud se odkaz otevře v jiné aplikaci, lze ho před aktivací vložit přímo ve Velínu přes Nemůžu se přihlásit. Samotné otevření pozvánku nespotřebuje. Platí 24 hodin od vystavení.

### Kdy přidat potvrzení

U neznámého kontaktu zaškrtni Vyžádat potvrzení správcem. Po nastavení hesla čeká účet na schválení. Ve Správě účtů obnov seznam a vyber Ke schválení. Zavolej na číslo získané nezávisle od týmu a požádej příjemce, aby ti sám přečetl šest znaků z obrazovky. Při shodě ověř jeho roli a tým a klikni na Potvrdit účet. Pak se může přihlásit. Pokud se označení neshoduje, nepotvrzuj přístup. Nově vydaná pozvánka vyžaduje nové potvrzení, pokud byla tato volba zapnutá při založení. Označení slouží jen k porovnání. Samo o sobě neurčuje totožnost.

### Provoz

V kartách lze hledat podle jména účtu, týmu nebo role a filtrovat stav. Rozbalením přehledu uvidíš přiřazené povinnosti a stav každé z nich. Vedoucí vidí týmové povinnosti podle fáze turnaje. Po změně na jiném zařízení použij Obnovit účty. Po osmi chybných pokusech je přihlášení pozastaveno na pět minut. Správce může běžný účet odemknout bez změny hesla. Při zapomenutí hesla je nutná nová pozvánka od správce. Automatický e-mail se neposílá. Bez druhého faktoru je nutné chránit heslo i zařízení.

První správce používá zvláštní postup. V Nemůžu se přihlásit → První správce a původní klíč volí nejprve Aktivovat kódem a po uložení vlastního klíče Přihlásit klíčem. Přechod na heslo se na správce nevztahuje.

Správce ve Správě účtů vystaví pozvánku pro jednu roli a předá ji soukromě po ověření příjemce. Nová pozvánka vyřadí staré heslo nebo klíč, předchozí pozvánku i přihlášení. U blokovaného účtu současně obnoví aktivitu. Blokace uvolní osobní přiřazení nedokončených povinností a zachová jejich stav. Přidělení jinému členovi se provádí v seznamu úkolů. Správa účtů nezakládá další správce a nedovolí resetovat správce ani účet pro více ročníků.

- Správce spravuje přístupy a má oprávnění pořadatele.
- Pořadatel vidí úkoly napříč týmy, deleguje organizační úkoly a kontroluje splnění.
- Organizační tým, Finance a Sport vidí přidělené organizační úkoly. Tento balíček nepřipojuje finanční či sportovní agendu k API.
- Vedoucí dostává týmové úkoly jen pro vlastní potvrzený tým při otevřeném ročníku. V návrhu ročníku se mu zatím neukážou.
- Hráči nepotřebují účty. Balíček nemění pravidla publikace karet a statistik.

## Technické podmínky před zapnutím

Jde o vývojový doplněk pro stávající TEST 13c.1. Soubory db a functions nepublikovat jako statické. Publikuje se jen public-test a serverové Pages Functions. Lokální nástroj db/Prvni-spravce.html otevřít pouze ze souboru na důvěryhodném počítači. Žádné skutečné přístupové údaje zde nejsou.

1. Před nasazením zálohovat testovací D1 a ověřit výchozí stav 13c.1 včetně původních triggerů. Na kopii prověřit migraci a obnovu. Přidat jednou db/session-13d.sql jako celek přes migrační nástroj s návratem při chybě. Nahrazuje dvě kontroly přidělování kvůli roli crew. Původních šest migrací znovu nespouštět. Pokud už někde existují velin_sessions ze samostatné 13d.2 či 13d.3, migraci nejprve upravit. Nepřepisovat existující tabulky.
2. V souboru Prvni-spravce.html vygenerovat sadu a postupně provést tři SQL příkazy v konzoli hokej-zzs-test. Pokud některý nevrátí jméno, zastavit a zkontrolovat stav. Při ztrátě přístupu jediného správce použít v tomto souboru nouzovou obnovu pro stejný účet. Vyžaduje oprávnění ke konzoli D1. Zneplatní staré relace i klíč. Žádný veřejný reset správce neexistuje.
3. Po schválení nasazení zapnout pouze na projektu hokej-zzs-app-test s vazbou HOKEJ_TEST na hokej-zzs-test a VELIN_SYNC=enabled. Ostatní hosty a vypnutý režim API odmítá. HOKEJ_PROBE_TOKEN zůstává odstraněný. Po novém nasazení ověřit přihlášení, přístup bez relace, odhlášení na dvou zařízeních a obnovu v samostatné PWA. Vypnutí vyžaduje odebrat VELIN_SYNC a znovu nasadit. Staré nasazení se nesmí zpřístupnit pod povolenou doménou.
4. Před ostrým provozem ověřit vzhled na PC a iOS, zacházení se schránkou a správcem hesel, přidat silnější ochranu správce a sdílené omezení pokusů. Stávající limit 20 pokusů za minutu pro IP je pouze v paměti jedné instance s CF-Connecting-IP. Sledovat čtení D1 při 30sekundové synchronizaci. Provoz zdarma závisí na zátěži a dalších projektech účtu.

Prohlížeč pro běžné účty použije Web Crypto PBKDF2-HMAC-SHA256 s 600 000 iteracemi, náhodnou solí instalace a jedinečným jménem účtu. Požadavek s odvozenou hodnotou je ekvivalent hesla. Neposílat záznamy síťového provozu ani nezapínat logování těla požadavků. Minimální délku 15 znaků kontroluje formulář. Server přijímá odvozenou hodnotu a původní délku nemůže ověřit. Pozvánka se čte z fragmentu odkazu, který se následně odstraní z adresního řádku. Server ukládá otisky náhodných 32bajtových kódů a relačních tokenů. Relace trvá 30 minut od přihlášení, bez průběžného prodloužení. Cookie __Host-velin je Secure, HttpOnly, SameSite=Strict, Path=/. Odhlásit všude zruší relace, klíč zůstane platný. Při podezření na ztrátu klíče použít blokaci nebo novou pozvánku. Zneplatnění se na dalším zařízení projeví při následujícím dotazu. Již zobrazená data nelze na dálku smazat z odpojeného zařízení. Protokol eviduje správu účtů a změny úkolů. Účty ani tajné hodnoty se neimportují z místní ukázky.

Zdroje pro provozní limity
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/workers/platform/pricing/
