# VELÍN 14a.2 · záloha TEST

Tato složka je samostatný plánovaný Worker. Publikace webu jej nespouští.
Pracuje pouze se SELECT nad připojenou D1. Zálohuje aplikační tabulky, indexy,
pohledy, triggery a čítače AUTOINCREMENT. Vynechává interní metadata
Cloudflare, aktivní relace a hodnoty invite a until_at ve velin_keys.
Záloha zahrnuje přihlašovací otisky. Chraň ji jako databázi.
Neobsahuje konfiguraci Cloudflare, soubory mimo D1 ani neodeslané akce z iPadu.

## Příprava

1. Ověř v Cloudflare účet a ID databáze hokej-zzs-test. V lokální kopii
   konfigurace nahraď zástupné ID. TARGET je kontrolní označení, skutečnou
   databázi určuje binding HOKEJ_TEST. Nepoužívej produkční databázi.
2. Připrav samostatný neveřejný R2 Standard bucket hokej-zzs-backup-test
   v EU a ověř příslušnou jurisdikci bindingu ARCHIVE. Vypni veřejné URL.
   Navržené uchování je 30 dní pouze pro prefix velin-test/v1/.
   Pravidlo životního cyklu nastav až po schválení. Worker nic nemaže.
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
   Pro větší databáze ověř limity D1 a CPU, export je omezen na 8 MB JSON
   a 100 tabulek. Při chybě sleduj poslední úspěšný den a D1 Time Travel.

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
