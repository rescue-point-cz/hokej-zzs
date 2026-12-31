# VELÍN 14a.2e · záloha TEST (habza-test)

Tato složka je samostatný plánovaný Worker. Publikace webu jej nespouští.
Pracuje pouze se SELECT nad připojenou D1. Zálohuje aplikační tabulky, indexy,
pohledy, triggery a čítače AUTOINCREMENT. Vynechává interní metadata
Cloudflare, aktivní relace a hodnoty invite a until_at ve velin_keys.
Záloha zahrnuje přihlašovací otisky. Chraň ji jako databázi.
Neobsahuje konfiguraci Cloudflare, soubory mimo D1 ani neodeslané akce z iPadu.

## Verze a provoz

Balíček 14a.2e uchovává beze změny zdroj 14a.2d použitý pro ruční nasazení.
V logu proto zůstává značka 14a.2d. Dotaz na sloupce vynechává interní
tabulky sqlite_ a _cf_. Původní obecná chyba nedokazuje příčinu selhání.
SHA-256 souboru worker.mjs v Git (LF) je
`eb4db5e970c11787c1cb447e3555349ff2dbe903bd50702e24cc64b60fa9e14d`.

| Nastavení TEST | Hodnota |
|---|---|
| Worker | hokej-zzs-backup-test, pouze scheduled, veřejné URL i preview vypnuté |
| D1 HOKEJ_TEST a text TARGET | hokej-zzs-test |
| ARCHIVE | hokej-zzs-backup-test, R2 Standard, eu, soukromé |
| Cron UTC | `15 2 * * *` a `45 4 * * *` |
| Praha | 03:15 a 05:45 SEČ, 04:15 a 06:45 SELČ |
| Bucket Lock | velin-test-lock-30-dni, 30 dní |
| Lifecycle | velin-test-30-dni, odstranit po 30 dnech |

Obě pravidla R2 platí pouze pro `velin-test/v1/`. Spravují se v R2 mimo
Wrangler. Zámek má přednost před mazáním a správce jej může odstranit.
Expirace závisí na stáří souboru. Při výpadcích může zbýt méně než 30 kopií.
Výchozí úklid nedokončených multipart uploadů ponech beze změny.

## Postup při novém nasazení do TEST

1. Ověř v Cloudflare účet a ID databáze hokej-zzs-test. V lokální kopii
   konfigurace nahraď zástupné ID. TARGET je kontrolní označení, skutečnou
   databázi určuje binding HOKEJ_TEST. Nepoužívej produkční databázi.
2. Připrav samostatný neveřejný R2 Standard bucket hokej-zzs-backup-test
   v EU a ověř příslušnou jurisdikci bindingu ARCHIVE. Vypni veřejné URL.
   Při zřizování ověř obě pravidla níže. Worker nic nemaže.
3. Ve správci hesel vygeneruj 32 náhodných bajtů jako 64 hex znaků.
   Zachovej dostupnou kopii mimo Cloudflare. Do Worker Secrets nastav
   BACKUP_KEY. Neukládej klíč do repozitáře, logů, chatu ani argumentů příkazů.
   Při výměně zachovej starý klíč pro starší archivy.
4. Nasaď worker.mjs bez HTTP tras. Nejdřív ověř samostatný testovací běh,
   stažení a obnovu. Pak aktivuj oba UTC plány dle wrangler.jsonc.
   První běží ve 02:15 UTC, pojistný ve 04:45 UTC při chybějícím objektu.
   R2 dostane šifrovaný soubor YYYY-MM-DD.v14 s kontrolním součtem SHA-256.
   V případě chyby zkontroluj Workers Logs a přítomnost dnešního souboru.
   Opakovaný běh kontroluje metadata, úplnou kontrolou je až obnova.
   Pro větší databáze ověř limity D1 a CPU, export je omezen na méně než 8 000 000 bajtů JSON
   a 100 tabulek. Při chybě sleduj poslední úspěšný den a D1 Time Travel.

5. Při ručním nasazení v editoru TEST nahraď celý obsah souboru kódem
   worker.mjs z ověřeného commitu. Zaznamenej ID předchozí verze pro návrat.
   Ověř vazby, Secret bez zobrazení hodnoty, logy, oba plány a vypnuté URL.
   Šablona wrangler.jsonc obsahuje zástupné ID. Sama nezřizuje zdroje.
   Při návratu zvol poslední ověřenou funkční verzi v Deployments a znovu
   ověř nastavení. Nevracej původní nefunkční 14a.2.

## Kontrola po druhém běhu

V Observability vyber Worker a oba dnešní časy. Ověř v R2 objekt
`velin-test/v1/YYYY-MM-DD.v14` podle UTC, velikost nad 28 bajtů a metadata
`format=v1`. Očekávej nejprve `Velin TEST stored` a pak `Velin TEST exists`.
Druhý běh při chybějícím objektu vytváří aktuální snímek. Existující soubor
kontroluje pouze podle velikosti a formátu. Chybějící den nedoplňuje zpětně.
Automatické upozornění na výpadek není součástí balíčku.

| Fáze chyby 14a.2d | Co prověřit |
|---|---|
| TARGET, KEY_FORMAT, DATE | Označení TEST, formát Secret a čas události |
| D1_SCHEMA až D1_COUNT | Binding, oprávnění, schéma, limity a alespoň jeden úkol 2027 |
| SIZE, ENCRYPT | Velikost JSON a dostupnost kryptografických operací |
| R2_HEAD, R2_EXISTING, R2_PUT, R2_VERIFY | Bucket EU, metadata, velikost a výsledek zápisu |

Při chybě uchovej log s fází a kódem bez dat a klíče, zjisti poslední
obnovitelnou zálohu a prověř dostupnost D1 Time Travel. Podezřelou kopii
ověř izolovaně. Nevypínej zámek ani nepřepisuj archiv kvůli opakování testu.

## Formát a ověření

Prvních 12 bajtů je náhodný IV, následuje AES-256-GCM šifrovaný JSON
s autentizační značkou. AAD je celá původní cesta objektu v UTF-8.
Vnitřní formát je velin-test-1. První kontrola po zápisu porovnává ETag
a velikost. Pro ověření obsahu použij důvěryhodnou místní kopii
VELIN-14a.2-Obnova-TEST.html nebo postup níže. Klíč zadávej jen lokálně.
Obnova do paměti 31. 12. 2026 prošla pro 37 tabulek a 61 úkolů 2027.
Po změně dat porovnej počet s očekáváním pro den zálohy. Hodnota 61 je
výchozí kontrola konkrétního vzorku. Zkouška nepotvrzuje shodu s živou D1.

## Zkouška a bezpečná obnova

Z kořene větve habza-test spusť na Node 24 `node backup14/check.mjs`.
Používá výhradně fiktivní data a místní náhrady D1 a R2.

Stáhni soubor ze soukromého R2 do chráněné prázdné složky mimo repozitář.
Zachovej datum v názvu. Příklad pro Bash v izolovaném prostředí s Node 24

```bash
umask 077
read -rs -p 'Klíč k záloze ' key
printf '%s' "$key" | node /cesta/backup14/restore.mjs 2026-12-31.v14 kontrola.sqlite
unset key
```

Nástroj vytváří výhradně nový místní soubor. Po obnově už obsahuje čitelné
údaje. Zkontroluj datum, počty, úkoly, poslední verze zápisů, ekonomiku
a přístupová práva. Před návratem účtů prověř mezitím zrušené přístupy
a změněná hesla. Pro ověření v D1 použij novou oddělenou testovací databázi
a samostatné schválení. Žádné automatické přepsání zdroje ani přepnutí aplikace.
