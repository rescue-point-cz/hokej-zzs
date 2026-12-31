'use strict'
const printLogo07=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 510 116" role="img" aria-label="Hokej ZZS"><title>HOKEJ ZZS</title><path d="M4 63h26l10-23 12 53 14-87 13 60h24" fill="none" stroke="#f32446" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text x="114" y="62" font-family="Arial,sans-serif" font-size="55" font-weight="900" font-style="italic" fill="#102943">HOKEJ</text><text x="310" y="62" font-family="Arial,sans-serif" font-size="55" font-weight="900" font-style="italic" fill="#f32446">ZZS</text><path d="M115 74H485" stroke="#f32446" stroke-width="3"/><text x="116" y="94" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2" fill="#344962">MEZINÁRODNÍ HOKEJOVÝ TURNAJ ZZS ČR</text></svg>`
const $=id=>document.getElementById(id)
const base='2027-04-19',key='hokej-zzs-11b-demo-2027-v1'
const stages=[[180,'Pořadatel a místo'],[90,'Pozvánky a rozpočet'],[30,'Týmy a provoz'],[8,'Rozpis a zajištění'],[1,'Poslední týden'],[0,'Den zahájení']]
const guide=[
[365,'Založit nový ročník','Hlavní pořadatel','Převezmi podklady od minulého pořadatele, sepiš kontakty a rozděl role včetně zástupců.','Každá oblast má odpovědnou osobu a tým má společný plán.'],
[330,'Potvrdit termín a místo konání','Hlavní pořadatel','Domluv s halou led na všechny dny, šatny, úpravu ledu, časomíru a storno podmínky. Zkontroluj kolize s jinými akcemi.','Máš písemnou rezervaci včetně časů, ceny a kontaktu na provozního.'],
[300,'Sestavit rozpočet a zajistit financování','Ekonom','Sečti led, rozhodčí, pobyt, dopravu, ceny, techniku i rezervu. Ověř podporu partnerů a zálohy.','Je odsouhlasený rozpočet a víš, kdy komu platit.'],
[270,'Rezervovat lůžka a stravování','Ubytování','Zjisti kapacitu pro týmy i doprovod, parkování, časy jídel a možnost diet. Zapiš datum poslední změny objednávky.','Ubytovatel i kuchyně potvrdili kapacity, ceny a storno podmínky.'],
[210,'Ověřit pravidla a bodování','Sportovní úsek','Navrhni počet týmů, délku hry, tresty, postup při shodě bodů a pravidla play-off. Zvaž výpadek týmu.','Pořadatelé schválili propozice včetně řešení remíz a kontumací.'],
[180,'Připravit organizační informace','Sekretariát','Sestav pozvánku, program, podmínky účasti, startovné, splatnost, ubytování a kontakty.','Jedna schválená verze obsahuje termíny přihlášek, plateb a soupisek.'],
[160,'Zveřejnit aktuální ročník','Správce webu','Zkontroluj místo, mapu vstupu do haly, termín a verzi propozic. Odděl předběžné údaje.','Informace jsou čitelné na mobilu a odkazy vedou na správný ročník.'],
[150,'Oslovit účastnické týmy','Sekretariát','Pošli pozvánku vedoucím, eviduj odpovědi a připrav náhradníky. Domluv termín připomenutí.','Víš, kdo potvrdil přijetí pozvánky a komu se ještě ozvat.'],
[135,'Objednat rozhodčí a obsluhu haly','Sportovní úsek','Prober směny, cestu, odměny, časomíru, hlasatele a možnost záskoku.','Na každý hrací den je potvrzené obsazení i záloha.'],
[120,'Dohodnout bezpečnost a zdravotnické zajištění','Koordinátor bezpečnosti','S halou ověř přístup pro pomoc, vybavení, nouzové postupy a podmínky pojištění. Domluv odpovědnost a pokrytí všech hracích časů.','Máš potvrzený plán zajištění a kontakty na odpovědné osoby.'],
[100,'Rozeslat vedoucím vzor soupisky','Sekretariát','Urči potřebná pole, termín, bezpečný způsob předání a rozsah zveřejňovaných údajů. Připomeň jedinečná čísla dresů.','Vedoucí znají postup odevzdání a oprav.'],
[90,'Uzavřít přihlášky a zkontrolovat platby','Ekonom','Spáruj platby s přihláškami, ověř fakturační údaje a kontaktuj týmy s nedoplatkem.','Máš seznam účastníků a plán řešení každého nedoplatku.'],
[75,'Objednat poháry, medaile a ocenění','Organizace','Ověř počty a texty, případně dvě bronzová místa. Domluv diplomy, předávající a termín převzetí.','Objednávka má potvrzené dodání před turnajem.'],
[60,'Zkontrolovat kontakty vedoucích týmů','Sekretariát','Potvrď hlavní i náhradní kontakt a kanál pro změny během akce. Kontakty nech jen pořadatelům.','Každý tým potvrdil spojení.'],
[45,'Rozdělit týmy do skupin','Sportovní úsek','Ověř nasazení podle schválených pravidel, počet zápasů a návaznost na play-off.','Všechny potvrzené týmy jsou zařazené právě jednou.'],
[35,'Připravit rozpis utkání','Sportovní úsek','Započítej úpravy ledu, přestávky, přesuny, odpočinek, jídlo a vyhlášení. Prověř překryvy.','Hala a rozhodčí odsouhlasili rozpis a vedoucí jej obdrželi.'],
[30,'Zkontrolovat přijaté soupisky','Sekretariát','Vyhledej duplicity čísel, neúplné údaje a nesrovnalosti podle propozic. Vrať je vedoucím k opravě.','Chybějící údaje mají přidělený termín doplnění.'],
[24,'Potvrdit zapisovatele a jejich přístupy','Vedoucí stolku','Rozděl směny, ověř přihlášení každého zapisovatele a proškol zástupce.','Každá směna má obsazení a lidé se dostanou k určeným zápasům.'],
[21,'Upřesnit pobyt, jídla a dopravu','Ubytování','Podle objednávek rozděl pokoje, přepočítej jídla po dnech, ověř diety, příjezdy a parkování. Dodrž dřívější smluvní termíny.','Dodavatelé potvrdili finální počty i způsob pozdních změn.'],
[18,'Ověřit přenos údajů z AHL.cz','Správce výsledků','Pokud používáte AHL, ověř přenos na zkušebním zápisu. Jinak vyzkoušej vlastní zápis. Připrav papírovou zálohu.','Sedí výsledek, střelci, asistence i tresty a znáš postup při výpadku.'],
[14,'Schválit všechny soupisky','Sportovní úsek','Vyřeš vrácené opravy, schval konečnou verzi a stanov postup pro změny na místě.','U každého týmu je jasná platná verze a kdo ji schválil.'],
[10,'Rozeslat pokyny před příjezdem','Sekretariát','Připoj mapu, parkování, šatny, časy prezentace, porady, ubytování a spojení na službu.','Všichni vedoucí potvrdili převzetí.'],
[7,'Ověřit zveřejněné informace','Správce webu','Porovnej veřejný program s posledním rozpisem. Zkontroluj týmy, propozice, mapu a skrytí interních údajů.','Web na telefonu i počítači odpovídá schváleným podkladům.'],
[5,'Připravit materiál pro halu','Organizace','Zabal puky, štítky šaten, pásky, tiskopisy, ceny, směrovky, záložní kabely a nabíječky.','Materiál je odškrtnutý a má určený odvoz.'],
[3,'Vyzkoušet zápis a záložní režim','Vedoucí stolku','Projdi cvičný zápas od sestav po uzavření. Vyzkoušej opravu gólu, výpadek internetu i obnovu.','Stolek umí dokončit zápis také bez připojení.'],
[1,'Provést závěrečnou kontrolu turnaje','Hlavní pořadatel','Projdi halu, šatny, techniku, přístupové cesty, služby, ubytování a seznam nevyřešených bodů.','Každý zbývající problém má člověka, čas řešení a náhradní postup.'],
[0,'Převzít halu a ověřit služby','Hlavní pořadatel','Před otevřením ověř led, časomíru, zdravotnické zajištění, průchodnost tras a přítomnost rozhodčích.','Odpovědné osoby potvrdily připravenost před vstupem na led.'],
[0,'Prezentovat týmy a zahájit turnaj','Vedoucí stolku','Převezmi změny soupisek, svolej vedoucí, ověř dresy prvních týmů, čas úvodního buly a připravenost stolku.','Oba týmy, rozhodčí a zapisovatel jsou připraveni k prvnímu utkání.']]
const original=guide.map(row=>row.slice())
guide[3]=[270,'Domluvit způsob ubytování a stravování','Ubytování','Zjisti kapacity, možnosti diet a storno podmínky. Urči, co rezervují týmy a co pořadatel.','Je jasné, kdo objednává pobyt a jídla a do kdy.','Týmy si mohou zajistit ubytování individuálně. Pošli jim možnosti včas.']
guide[12]=[75,'Domluvit individuální ocenění','Organizace','Vyber kategorie a urč způsob výběru vítězů. Zajisti ceny podle počtu kategorií.','Jsou známá kritéria, kdo rozhodne a kdy budou ceny připravené.']
guide[15][4]='Hala a rozhodčí odsouhlasili rozpis.'
guide[18][3]='Ověř příjezdy, parkování a dohodnuté služby. U společných rezervací potvrď počty, diety a termín posledních změn.'
guide[18][4]='Týmy i poskytovatelé vědí, jak řešit změny.'
guide[19]=[18,'Ověřit přenos výsledků','Správce výsledků','Zapiš zkušební zápas a porovnej zápis s výsledkovou tabulkou. Připrav papírovou zálohu.',original[19][4],'Pokud používáte AHL.cz, vyzkoušejte přenos na cvičném zápisu.']
guide.push(...[
 [
  300,
  "Nastavit účetnictví turnaje",
  "Ekonom",
  "Dohodni, kdo schvaluje výdaje, vystavuje faktury a přebírá doklady. Urči termín vyúčtování.",
  "Tým zná postup a místo pro předávání dokladů."
 ],
 [
  270,
  "Dohodnout spolupráci s partnery",
  "Hlavní pořadatel",
  "Pokud počítáš se sponzory, nabídni konkrétní možnosti podpory a potvrď rozsah propagace.",
  "U každého partnera je dohodnuto plnění, logo i termín."
 ],
 [
  240,
  "Domluvit úpravy ledu",
  "Provoz haly",
  "Ověř četnost, délku a cenu úprav ledu a směny obsluhy rolby.",
  "Rozpis počítá s časem na úpravu ledu.",
  "V minulém ročníku byla rolba po každém zápase v ceně pronájmu. Ověř to u své haly."
 ],
 [
  145,
  "Poslat týmům možnosti ubytování",
  "Ubytování",
  "Pošli postup rezervace, kapacity, kontaktní místo a termín změn.",
  "Vedoucí vědí, kdo rezervuje a hradí pobyt."
 ],
 [
  140,
  "Rozeslat propozice",
  "Sportovní úsek",
  "Pošli schválenou verzi včetně termínu soupisek a způsobu hlášení změn.",
  "Všechny týmy mají stejnou verzi.",
  "Na web dej jeden aktuální dokument. Odkaz pošli e-mailem nebo přes WhatsApp."
 ],
 [
  120,
  "Zajistit fotografa",
  "Média",
  "Domluv časy týmových fotek, utkání a vyhlášení, způsob předání i podmínky zveřejnění.",
  "Je potvrzen rozsah a termín předání fotografií."
 ],
 [
  115,
  "Domluvit videozáznam",
  "Média",
  "Pokud plánuješ natáčení, ověř místo pro kameru, přístup, napájení a pravidla zveřejnění.",
  "Je jasné, kdo co natočí a komu záznam předá."
 ],
 [
  110,
  "Naplánovat společný večer",
  "Organizace",
  "Podle zájmu ověř kapacitu, stravu, cenu, dopravu a čas návratu před dalším hracím dnem.",
  "Účastníci znají místo, čas a způsob přihlášení.",
  "Zvaž prostory přímo na stadionu."
 ],
 [
  100,
  "Domluvit mediální výstupy",
  "Média",
  "Rozděl přípravu pozvánky, průběžných zpráv a výsledků. Zajisti schválení fotek a textů.",
  "Každý výstup má autora, termín a místo zveřejnění.",
  "Lze využít web ZZS, Facebook nebo Instagram."
 ],
 [
  90,
  "Zajistit medaile",
  "Organizace",
  "Spočítej hráče a členy realizačních týmů podle pravidel ocenění. Ověř počet sad, rezervu, návrh, cenu a dodání.",
  "Máš schválený náhled a potvrzené množství i dodání s rezervou.",
  "V minulém ročníku se řešily medaile přes HOORAY.cz. Dodavatele si vybírá pořadatel."
 ],
 [
  90,
  "Zajistit poháry",
  "Organizace",
  "Urči kategorie, počty a texty štítků. Před výrobou ověř název a ročník.",
  "Dodavatel potvrdil štítky a datum dodání.",
  "Pro inspiraci můžeš porovnat nabídku vyberpohar.eu s místní výrobou."
 ],
 [
  80,
  "Pozvat vedení pořádající ZZS",
  "Hlavní pořadatel",
  "Pošli termín, místo, program a nabídku účasti na zahájení či vyhlášení.",
  "Je zaznamenána odpověď nebo termín připomenutí."
 ],
 [
  80,
  "Pozvat zástupce kraje",
  "Hlavní pořadatel",
  "Podle místních zvyklostí oslov zástupce kraje a domluv jejich případnou roli.",
  "Je znám rozsah účasti nebo termín dalšího kontaktu."
 ],
 [
  80,
  "Pozvat vedení města",
  "Hlavní pořadatel",
  "Domluv přivítání hostů, jejich příjezd a případné předávání cen.",
  "Víš, kdo hosty převezme a kdy dorazí."
 ],
 [
  60,
  "Navrhnout diplomy",
  "Organizace",
  "Připrav grafiku, loga a pole pro jména, pořadí a podpisy. Udělej zkušební tisk.",
  "Návrh je schválený a čitelný."
 ],
 [
  45,
  "Zajistit puky pro rozehrání a hru",
  "Sportovní úsek",
  "Zjisti zásoby haly, rozděl puky podle počtu současně hrajících týmů a zajisti rezervu.",
  "Znáš počet puků i způsob jejich výdeje a sběru.",
  "Při jednom ročníku se pořizovalo 120 puků na rozehrání. Počet přizpůsob místním podmínkám."
 ],
 [
  32,
  "Poslat týmům rozlosování a časy",
  "Sekretariát",
  "Pošli skupiny, rozpis a čas prvního nástupu. Vyžádej potvrzení a označ verzi.",
  "Všichni vedoucí potvrdili správnou verzi."
 ],
 [
  28,
  "Připravit zahajovací ceremoniál",
  "Moderátor",
  "Sepiš pořadí nástupu, uvítání, proslovy a úvodní buly. Ověř délku s halou.",
  "Moderátor a hosté znají scénář i časový limit."
 ],
 [
  28,
  "Připravit závěrečný ceremoniál",
  "Moderátor",
  "Domluv nástup týmů, pořadí ocenění, poděkování a společné focení.",
  "Scénář navazuje na poslední zápas a počítá s ověřením výsledků."
 ],
 [
  21,
  "Rozdělit předávání cen",
  "Organizace",
  "Ke každé kategorii přiřaď předávajícího a zástupce. Domluv, kdo dodá ověřená jména.",
  "Je připravený seznam cen v pořadí předávání."
 ],
 [
  20,
  "Připravit označení pořadatelů",
  "Organizace",
  "Spočítej směny a velikosti, zajisti rozlišovací prvky a místo výdeje.",
  "Týmy poznají službu v hale.",
  "Využít lze visačky nebo vesty s nápisem STAFF."
 ],
 [
  14,
  "Vytisknout diplomy",
  "Organizace",
  "Připrav sady pro týmy a jednotlivce, náhradní listy a způsob doplnění výsledků.",
  "Tisk i doplnění jmen jsou vyzkoušené."
 ],
 [
  10,
  "Převzít a zkontrolovat ceny",
  "Organizace",
  "Porovnej zásilky s objednávkami, přepočítej sady a prohlédni štítky.",
  "Všechny plánované ceny jsou v pořádku a připravené k převozu."
 ],
 [
  7,
  "Připravit zápisy o utkání",
  "Vedoucí stolku",
  "Zkontroluj čísla zápasů, dvojice, časy a místo pro podpisy. Nachystej záložní formuláře.",
  "Každé utkání má odpovídající zápis."
 ],
 [
  6,
  "Připravit označení šaten",
  "Provoz haly",
  "Přiřaď týmům šatny, ověř klíče a připrav cedule na dveře.",
  "Každý tým najde svou šatnu podle mapy i značení."
 ],
 [
  4,
  "Do šaten připravit rozpis utkání",
  "Sekretariát",
  "Vyznač zápasy daného týmu a datum verze.",
  "Každá šatna má aktuální rozpis."
 ],
 [
  4,
  "Do šaten připravit tabulky skupin",
  "Správce výsledků",
  "Připrav tabulky a urči způsob jejich aktualizace.",
  "Je jasné, kde týmy najdou aktuální pořadí."
 ],
 [
  4,
  "Do šaten připravit tabulku střelců",
  "Správce výsledků",
  "Pokud sleduješ střelce, ověř zdroj statistik a připrav přehled.",
  "Týmy vědí, kde statistiky najdou a kam hlásit opravy."
 ],
 [
  4,
  "Do šaten připravit kontakty",
  "Sekretariát",
  "Uveď spojení na službu pořadatelů a provoz haly určené pro týmy.",
  "Spojení funguje a neobsahuje soukromý adresář."
 ],
 [
  2,
  "Infotabule – program zápasů",
  "Organizace",
  "Vyvěs čitelný rozpis a označ místo pro změny.",
  "Divák najde čas i soupeře dalšího zápasu."
 ],
 [
  2,
  "Infotabule – výsledky a tabulky",
  "Správce výsledků",
  "Připrav pořadí skupin a pavouka podle systému turnaje. Urči službu pro aktualizace.",
  "Je připravený přehled a náhradní způsob zápisu."
 ],
 [
  2,
  "Infotabule – aktuální zprávy",
  "Organizace",
  "Vyhraď místo pro změny programu a pokyny v hale. Urči, kdo stáhne staré zprávy.",
  "Každá zpráva má čas zveřejnění a odpovědnou osobu."
 ],
 [
  1,
  "Zkontrolovat ozvučení a nástup",
  "Moderátor",
  "Vyzkoušej mikrofon, ověř jména hostů a projdi trasu nástupu s obsluhou haly.",
  "Moderátor má finální scénář a funkční techniku."
 ]
])
const clubs=[['ULK','Ústecký kraj','006e65'],['MSK','Moravskoslezský kraj','ca1634'],['BA','Bratislava','0754b5'],['ZLK','Zlínský kraj','14549d'],['BOH','HC Bohemia','a71435'],['JMK','Jihomoravský kraj','643a9c'],['VYS','Vysočina','276d35'],['PHA','Praha','af2410'],['OLK','Olomoucký kraj','006973'],['PAK','Pardubický kraj','b6183b']]
function seed(){return {version:2,start:base,tasks:guide.map(([days,name,owner,how,goal,tip],i)=>({tip,days,name,owner,how,goal,done:i<8})),teams:clubs.map(([code,name,color],i)=>({code,name,color,yes:i<8,roster:i<5?2:i<7?1:0,players:i<7?16+i%4:0,beds:i<8?15+i%5:0,food:i<8?90+i*3:0,paid:i<6}))}}
let data=seed(),filter=0,scope=0,available=true
try{const s=localStorage.getItem(key);if(s)data=JSON.parse(s)}catch{available=false}
if(!data.version){
 const fresh=seed().tasks
 data.tasks.forEach((t,i)=>{
  if(t.custom||!original[i])return
  const keys=['days','name','owner','how','goal']
  if(keys.every((k,j)=>t[k]===original[i][j])&&(!t.done||i===3))Object.assign(t,fresh[i],{done:t.done})
  else if(t.name===original[i][1]&&fresh[i].name===t.name)t.tip=fresh[i].tip
 })
 data.tasks.push(...fresh.slice(original.length))
 data.version=2
 try{localStorage.setItem(key,JSON.stringify(data))}catch{available=false}
}
const date=d=>new Date(d+'T00:00:00Z')
const fmt=d=>d.toLocaleDateString('cs-CZ',{timeZone:'UTC',day:'numeric',month:'numeric',year:'numeric'})
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(new Date())
const due=t=>new Date(+date(data.start)-86400000*t.days)
const late=t=>!t.skip&&!t.done&&due(t)<date(today())
const offset=t=>t.days?t.days+(t.days===1?' den předem':t.days<5?' dny předem':' dní předem'):'Den D'
function el(root,tag,text='',cls=''){let e=document.createElement(tag);e.className=cls;e.textContent=text;root.append(e);return e}
function button(root,title,action,cls=''){let b=el(root,'button',title,cls);b.type='button';b.onclick=action;return b}
function save(financeOnly=false){
 try{localStorage.setItem(key,JSON.stringify(data));available=true;$('saved').textContent='✓ Uloženo v tomto prohlížeči'}catch{available=false;HokejDialog.error('Změny se nepodařilo uložit v tomto prohlížeči.')}
 if(financeOnly===true){
  if(!available)$('saved').textContent='Změny se neukládají. Úložiště není dostupné.'
  economics()
 }else render()
}
function modal(title){$('title').textContent=title;$('inner').replaceChildren();if(!$('detail').open)$('detail').showModal();$('detail').scrollTop=0;return $('inner')}
$('close').onclick=()=>$('detail').close()
function field(form,label,k,v,opts){
 const l=el(form,'label',label),x=el(l,Array.isArray(opts)?'select':'input');x.name=k
 if(Array.isArray(opts))opts.forEach((s,i)=>el(x,'option',s).value=i)
 else if(typeof v==='number'){x.type='number';x.min=0;x.max=opts||9999;x.required=true}
 else{x.maxLength=250;x.required=!!opts}
 x.value=v;return x
}
function edit(title,arr,item,fields,parse){
 const form=el(modal(title),'form','','form')
 fields(form)
 const actions=el(form,'div','','row')
 if(arr.includes(item)&&(arr===data.teams||item.custom))button(actions,'Odebrat',async()=>{
  if(await HokejDialog.ask({title:'Odebrat položku?',text:item.name,scope:'Místní ukázka',ok:'Odebrat',color:'red'})&&arr.includes(item)&&form.isConnected){arr.splice(arr.indexOf(item),1);$('detail').close();save()}})
 el(actions,'button','Uložit','red').type='submit'
 form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));for(const k in f)f[k]=f[k].trim()
 if(!f.name)return HokejDialog.error('Doplň název.')
 const next=parse(f);if(!next)return
 Object.assign(item,next);if(!arr.includes(item))arr.push(item)
 $('detail').close();save();if(available)HokejDialog.notify('Změny v ukázce jsou uložené.')}
}
const states=['Chybí','Ke kontrole','Schválená']
function team(t={name:'',code:'',color:'375b91',players:0,beds:0,food:0,roster:0}){
 edit(t.name||'Nový tým',data.teams,t,f=>{
  field(f,'Název týmu','name',t.name,true).maxLength=42
  field(f,'Zkratka na puku','code',t.code,true).maxLength=4
  field(f,'Účast','yes',+!!t.yes,['Čeká','Potvrzená'])
  field(f,'Soupiska','roster',t.roster,states);field(f,'Hráčů','players',t.players,100)
  field(f,'Rezervovaná lůžka','beds',t.beds,200);field(f,'Porce za turnaj','food',t.food)
  priceField(f,'Vlastní startovné (Kč)','fee',t.fee,data.fee==null?'Společná sazba':money(data.fee))
  field(f,'Startovné','paid',+!!t.paid,['Čeká na úhradu','Uhrazeno'])
  el(f,'p','Zkušební údaje pro přehled. Bez jmen hráčů a bankovních údajů.','hint')
 },f=>{
  const code=f.code.toUpperCase()
  if(!code||data.teams.some(x=>x!==t&&(x.code===code||x.name.toLowerCase()===f.name.toLowerCase())))return HokejDialog.error('Zadej jedinečný název a zkratku.')
  if(+f.roster===2&&+f.players===0)return HokejDialog.error('Schválená soupiska musí mít alespoň jednoho hráče.')
  filter=0
  return {...f,fee:cents(f.fee),code,yes:!!+f.yes,paid:!!+f.paid,roster:+f.roster,players:+f.players,beds:+f.beds,food:+f.food}
 })
}
const phases=['Nezahájeno','Rozjednáno','Objednáno','Zajištěno','Letos nevyužíváme']
const phase=t=>t.skip?4:t.done?3:t.stage||0
const upcoming=(t,now=date(today()))=>!t.done&&!t.skip&&due(t)>=now&&+due(t)<+now+14*86400000
const costs=t=>!t.skip&&(t.estimate!=null||t.actual!=null)
function cents(v){
 const str=v.replace(/[ \u00a0\u202f]/g,'')
 if(!str)return null
 if(!/^\d{1,9}([.,]\d{1,2})?$/.test(str))return NaN
 const [k,h='']=str.split(/[.,]/)
 return Number(k)*100+Number(h.padEnd(2,'0'))
}
const currency=new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK',minimumFractionDigits:0,maximumFractionDigits:2})
const money=v=>v==null?'—':currency.format(v/100)
function amounts(list){
 let estimate=0,actual=0,plans=0,paid=0,paired=0,delta=0
 for(const t of list){
  if(t.skip)continue
  if(t.estimate!=null){estimate+=t.estimate;plans++}
  if(t.actual!=null){actual+=t.actual;paid++}
  if(t.actual!=null&&t.estimate!=null){paired++;delta+=t.actual-t.estimate}
 }
 return {estimate,actual,plans,paid,paired,delta}
}
function management(list){
 const root=$('summary');root.replaceChildren()
 const a=amounts(list),now=date(today())
 const card=(title,value,caption,index,color)=>{
  const b=button(root,'',()=>{scope=index;$('search').value='';plan();$('scope').scrollIntoView()},'metric')
  b.style.setProperty('--accent',color)
  el(b,'div',title+' ›');el(b,'strong',value);el(b,'small',caption)
 }
 card('Příštích 14 dní',list.filter(t=>upcoming(t,now)).length,fmt(now)+' – '+fmt(new Date(+now+13*86400000)),5,'var(--ice)')
 card('Plán nákladů',money(a.plans?a.estimate:null),'Úkoly s odhadem · '+a.plans,9,'var(--gold)')
 card('Skutečné náklady',money(a.paid?a.actual:null),'Úkoly se skutečností · '+a.paid,10,'#86e7c2')
 card('Odchylka od plánu',(a.delta>0?'+':'')+money(a.paired?a.delta:null),'Obě částky vyplněny · '+a.paired,11,a.delta>0?'#ff8b99':'var(--ice)')
}
function task(t={custom:true,name:'',days:30,owner:'Pořadatel',how:'',goal:'',done:false}){
 edit('Řízení úkolu',data.tasks,t,f=>{
  field(f,'Úkol','name',t.name,true)
  field(f,'Stav','stage',phase(t),phases)
  const days=field(f,'Dní před zahájením','days',t.days,730)
  const hint=el(f,'p','','hint')
  days.oninput=()=>{const x={days:+days.value};hint.textContent=days.checkValidity()?'Termín · '+fmt(due(x)):''}
  days.oninput()
  field(f,'Odpovídá (role)','owner',t.owner,true)
  field(f,'Odpovědná osoba','person',t.person||'').placeholder='Na TESTu jen přezdívka'
  const cost=(title,k)=>{
   const x=field(f,title,k,t[k]==null?'':String(t[k]/100).replace('.',','))
   x.inputMode='decimal';x.placeholder='Nezadáno';x.maxLength=18
   x.oninput=()=>{x.setCustomValidity(Number.isNaN(cents(x.value))?'Zadej nezápornou částku do 999 999 999,99 Kč.':'');update()}
   return x
  }
  const estimate=cost('Plán (Kč)','estimate'),actual=cost('Skutečnost (Kč)','actual')
  const diff=el(f,'p','','hint')
  function update(){
   const a=cents(estimate.value),b=cents(actual.value)
   diff.textContent=Number.isFinite(a)&&Number.isFinite(b)?'Odchylka · '+(b>a?'+':'')+money(b-a):'Prázdné pole znamená neznámou částku. Pro bezplatný úkol zadej 0.'
  }
  update()
  const area=(title,k,max)=>{
   const x=el(el(f,'label',title,'wide'),'textarea');x.name=k;x.value=t[k]||'';x.maxLength=max;return x
  }
  area('Interní poznámka','memo',1000).placeholder='Další krok, domluva nebo číslo nabídky'
  el(f,'p','Osoba, náklady a interní poznámka zůstanou mimo čistý plán. Na TESTu používej jen ukázkové údaje.','hint')
  area('Co zařídit','how',750);area('Hotovo, když…','goal',750)
  if(t.tip){
   const details=el(f,'details','','wide practice')
   el(details,'summary','Tip z praxe · nepovinný')
   el(details,'p',t.tip)
  }
  area('Vlastní tip pro další ročník (nepovinné)','ownTip',500).placeholder='Co se osvědčilo? Bez osobních údajů.'
 },f=>{
  if(!f.owner)return HokejDialog.error('Doplň roli.')
  if(!data.tasks.includes(t)){scope=0;$('search').value=''}
  return {...f,days:+f.days,stage:+f.stage,done:f.stage==='3',skip:f.stage==='4',estimate:cents(f.estimate),actual:cents(f.actual)}
 })
}
function choices(id,labels,current,action){
 const root=$(id);root.replaceChildren()
 labels.forEach((s,i)=>button(root,s,()=>action(i)).setAttribute('aria-pressed',String(i===current)))
}
function renderTask(root,t,mini){
 const row=el(root,'div','','task'+(t.done?' done':''))
 const box=el(row,'input');box.type='checkbox';box.disabled=!!t.skip;box.checked=t.done;box.setAttribute('aria-label','Hotovo · '+t.name)
 box.onchange=()=>{t.done=box.checked;t.stage=t.done?3:0;save()}
 const b=button(row,'',()=>task(t),'instruction')
 const name=el(b,'span',t.name);el(name,'small',[t.owner,t.person].filter(Boolean).join(' · ')+(mini?'':' · '+offset(t)))
 if(!mini&&t.how)el(name,'small',t.how,'help')
 if(!mini&&(t.tip||t.ownTip))el(name,'small','Tip z praxe ›','tagtip')
 const meta=el(name,'small','','badges')
 el(meta,'b',phases[phase(t)],'state s'+phase(t))
 if(!mini&&t.memo)el(meta,'b','Poznámka','memo')
 if(!mini&&costs(t)){
  el(meta,'b','Plán '+money(t.estimate))
  el(meta,'b','Skutečnost '+money(t.actual))
  if(t.actual!=null&&t.estimate!=null&&t.actual>t.estimate)el(meta,'b','+'+money(t.actual-t.estimate),'over')
 }
 const time=el(b,'time',fmt(due(t)).replaceAll(' ',''));if(late(t))el(time,'small','Po termínu','over')
}
function plan(){
 const list=[...data.tasks].sort((a,b)=>b.days-a.days),active=list.filter(t=>!t.skip),todo=active.filter(t=>!t.done),num=active.length-todo.length,pct=active.length?Math.round(100*num/active.length):0
 $('percent').textContent=pct+' %';$('percent').parentElement.style.setProperty('--progress',pct+'%')
 $('status').textContent=num+' z '+active.length+' hotovo · '+todo.filter(late).length+' po termínu'
 $('tasks').replaceChildren();todo.slice(0,5).forEach(t=>renderTask($('tasks'),t,true))
 if(!todo.length)el($('tasks'),'div',active.length?'Všechny kroky jsou hotové.':'Všechny kroky jsou vynechané.','empty')
 management(list)
 const groups=[
  ['Vše',()=>true],['Zbývá',t=>!t.done&&!t.skip],['Po termínu',late],['Zajištěno',t=>t.done],['Vynecháno',t=>t.skip],
  ['Do 14 dní',t=>upcoming(t)],['Nezahájeno',t=>phase(t)===0],['Rozjednáno',t=>phase(t)===1],['Objednáno',t=>phase(t)===2],
  ['S plánem',t=>costs(t)&&t.estimate!=null],['Se skutečností',t=>costs(t)&&t.actual!=null],['Obě částky',t=>costs(t)&&t.estimate!=null&&t.actual!=null]
 ]
 choices('scope',groups.map(([title,test])=>title+' ('+list.filter(test).length+')'),scope,i=>{scope=i;plan()})
 const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const q=norm($('search').value.trim())
 const root=$('timeline');root.replaceChildren()
 stages.forEach(([min,label],i)=>{
  const items=list.filter(t=>t.days>=min&&(!i||t.days<stages[i-1][0]))
  const visible=items.filter(t=>groups[scope][1](t)&&norm([t.name,t.owner,t.person,t.memo,t.how,t.goal,t.tip,t.ownTip].join(' ')).includes(q));if(!visible.length)return
  const block=el(root,'section','','phase'),heading=el(block,'h3',label)
  el(heading,'small',(i&&min?stages[i-1][0]-1+' až ':!i?'Nejméně ':'')+(min?min+' dní před turnajem':'den zahájení')+' · '+items.filter(t=>t.done).length+' / '+items.filter(t=>!t.skip).length+' hotovo')
  const panel=el(block,'div','','panel');visible.forEach(t=>renderTask(panel,t,false))
 })
 if(!root.childElementCount)el(root,'p','V tomto výběru nejsou žádné úkoly.')
}
const icons=['M2 21v-3q0-5 7-5t7 5v3M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 4q6 3 0 6m2 4q5 1 4 7','M5 4h14v18H5zM9 2h6v5H9zM8 14l3 3 5-6','M8 3l-6 4 3 5 2-1v10h10V11l2 1 3-5-6-4q-4 6-8 0z','M2 20V4m0 12h20v4m-19-7h19v3M6 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 4V8h7q2 0 2 5','M3 2v7q4 5 8 0V2M7 2v20M20 22V2q-6 4-5 12h5','M2 5h20v14H2zM2 10h20M6 15h4']
function overview(){
 const a=data.teams,n=a.length,yes=a.filter(t=>t.yes).length,r=a.filter(t=>t.roster===2).length,paid=a.filter(t=>t.paid).length
 const sum=k=>a.reduce((s,t)=>s+t[k],0)
 const rows=[['Týmy',yes+' / '+n,'Potvrzené z přihlášených','#83dbff',t=>t.yes?'Potvrzeno':'Čeká'],['Soupisky',r+' / '+n,'Schválené z přihlášených','#7be3bf',t=>states[t.roster]],['Hráči',sum('players'),'Na soupiskách','#89dfff',t=>t.players],['Ubytování',sum('beds'),'Rezervovaná lůžka','#ffd478',t=>t.beds],['Stravování',sum('food'),'Porce za turnaj','#f7a576',t=>t.food],['Startovné',paid+' / '+n,'Uhrazeno za tým','#ff6583',t=>t.paid?'Uhrazeno':'Čeká']]
 const root=$('metrics');root.replaceChildren()
 rows.forEach(([name,v,caption,color,amount],i)=>{
  const m=button(root,'',()=>{const box=modal(name);el(box,'p',caption+' · '+v+' · všechny přihlášky','hint');a.forEach(t=>el(button(box,t.name,()=>team(t),'list'),'b',amount(t)+' ›'))},'metric')
  m.style.setProperty('--accent',color)
  const title=el(m,'div');title.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'
  title.append(name);el(m,'strong',v);el(m,'small',caption)
 })
 choices('filters',['Vše ('+n+')','Čekají ('+(n-yes)+')','Bez schválení ('+(n-r)+')','Neuhrazeno ('+(n-paid)+')'],filter,i=>{filter=i;overview()})
 const teams=$('teams');teams.replaceChildren()
 const head=el(teams,'div','','team head');for(const s of ['Tým','Účast','Soupiska','Hráči'])el(head,'div',s)
 for(const t of a.filter(t=>[true,!t.yes,t.roster!==2,!t.paid][filter])){
  const b=button(teams,'',()=>team(t),'team'),name=el(b,'span','','name')
  el(name,'i',t.code,'puck').style.setProperty('--club','#'+t.color);name.append(t.name)
  el(b,'span',t.yes?'Potvrzená':'Čeká',t.yes?'ok':'wait')
  el(b,'span',states[t.roster],t.roster===2?'ok':'wait');el(b,'span',t.players);el(b,'span','›')
 }
 if(teams.childElementCount===1)el(teams,'p','Žádný tým v tomto výběru.','empty')
}
function tick(){
 const diff=Date.parse(data.start+'T09:00:00'+(data.start>='2027-03-28'&&data.start<'2027-10-31'?'+02:00':'+01:00'))-Date.now()
 const c=$('clock');c.replaceChildren()
 if(diff<=0){c.textContent='Plánovaný začátek již nastal';return}
 c.append('Do startu ')
 for(const [v,s] of [[Math.floor(diff/86400000),'d'],[Math.floor(diff/3600000)%24,'h'],[Math.floor(diff/60000)%60,'min']]){el(c,'b',String(v).padStart(2,'0'));c.append(s)}
}
function priceField(f,title,k,v,placeholder='Nezadáno'){
 const x=field(f,title,k,v==null?'':String(v/100).replace('.',','))
 x.inputMode='decimal';x.placeholder=placeholder;x.maxLength=18
 x.oninput=()=>x.setCustomValidity(Number.isNaN(cents(x.value))?'Zadej nezápornou částku v Kč, nejvýše dvě desetinná místa.':'')
 return x
}
function entry(t={name:'',kind:0,custom:true}){
 edit(t.name||'Přidat položku',data.entries,t,f=>{
  field(f,'Název','name',t.name,true).maxLength=90
  field(f,'Druh','kind',t.kind,['Sponzorský příspěvek','Jiný příjem','Výdaj mimo checklist']).parentElement.className='wide'
  priceField(f,'Plán (Kč)','estimate',t.estimate)
  priceField(f,'Skutečnost (Kč)','actual',t.actual)
  el(f,'p','Startovné i náklady z úkolů se přebírají automaticky. Tady zapisuj jen další položky.','hint')
 },f=>{
  const estimate=cents(f.estimate),actual=cents(f.actual)
  if(estimate==null&&actual==null)return HokejDialog.error('Doplň alespoň jednu částku.')
  return {name:f.name,kind:+f.kind,estimate,actual}
 })
}
function feeEdit(){
 const f=el(modal('Startovné za tým'),'form','','form')
 const x=priceField(f,'Společná částka (Kč)','fee',data.fee)
 el(f,'p','První sazba platí pro týmy bez vlastní částky. Při další změně zůstanou uhrazené částky zachované. Výjimky upravíš v detailu týmu.','hint')
 el(f,'button','Uložit','red wide').type='submit'
 f.onsubmit=e=>{e.preventDefault();const value=cents(x.value);if(data.fee!=null&&value!==data.fee)for(const t of data.teams)if(t.paid&&t.fee==null)t.fee=data.fee;data.fee=value;$('detail').close();save()}
}
function budget(){
 const teams=data.teams.map(t=>{
  const fee=t.fee??data.fee??null
  return {name:t.name,estimate:t.yes?fee:null,actual:t.paid?fee:null,source:t,kind:'team'}
 })
 const count=data.teams.filter(t=>t.yes).length,paid=data.teams.filter(t=>t.paid).length
 const manual=data.planCount!=null,n=data.planCount??count
 if(manual){
  for(const t of teams)t.estimate=null
  teams.unshift({name:'Plán · '+n+' × '+money(data.fee),estimate:data.fee==null?null:n*data.fee,actual:null})
 }
 const groups=[['Startovné',teams],['Sponzoři',data.entries.filter(t=>t.kind===0)],['Ostatní příjmy',data.entries.filter(t=>t.kind===1)],['Výdaje z úkolů',data.tasks.filter(costs)],['Další výdaje',data.entries.filter(t=>t.kind===2)]]
 const other=amounts(groups[1][1].concat(groups[2][1])),inc=amounts(teams.concat(groups[1][1],groups[2][1])),out=amounts(groups[3][1].concat(groups[4][1]))
 const balance={estimate:inc.estimate-out.estimate,actual:inc.actual-out.actual,plans:inc.plans+out.plans,paid:inc.paid+out.paid}
 const totals=[['Příjmy',inc],['Výdaje',out],['Rozdíl',balance]]
 const missing=data.teams.some(t=>(t.paid||(!manual&&t.yes))&&t.fee==null&&data.fee==null)
 const note=(manual?'Ruční plán počítá se společnou sazbou pro všechny týmy.':'Plán vychází z potvrzených týmů a jejich sazeb.')+' Potvrzeno '+count+' · zaplaceno '+paid+'. Skutečnost vychází z evidovaných úhrad.'+(missing||manual&&data.fee==null?' Chybí sazba startovného.':'')
 return {groups,totals,count,n,manual,note,need:out.plans?Math.max(0,out.estimate-other.estimate):null}
}
function splitFee(need,n){return need==null||!Number.isInteger(n)||n<1||n>999?null:100*Math.ceil(need/(100*n))}
function budgetRow(root,name,plan,actual,action,style=''){
 const r=action?button(root,'',action):el(root,'div')
 r.className='finrow '+style
 el(r,'span',name+(action?'  ›':''))
 for(const v of [plan,actual])el(r,'span',typeof v==='string'?v:money(v),style==='net'&&v!=null?(v<0?'negative':'positive'):'')
 return r
}
function totalRow(root,[name,t],net=false,act){
 return budgetRow(root,name,t.plans?t.estimate:null,t.paid?t.actual:null,act,net?'net':'')
}
function economics(){
 data.entries??=[]
 const m=budget(),root=$('figures'),details=$('breakdown')
 root.replaceChildren()
 budgetRow(root,'Za celý turnaj','Plán','Skutečnost',null,'finhead')
 m.totals.forEach((v,i)=>totalRow(root,v,i===2))
 $('financeNote').textContent=m.note
 $('fee').textContent='Startovné za tým · '+(data.fee==null?'Nastavit':money(data.fee))+' ›'
 const n=$('divisor'),answer=$('suggested')
 if(n.valueAsNumber!==m.n)n.value=m.n
 const auto=$('autoTeams'),hint=$('calcHint'),formula=$('formula')
 auto.textContent='Použít potvrzené týmy ('+m.count+')'
 auto.hidden=!m.manual
 auto.onclick=()=>{delete data.planCount;save()}
 const price=splitFee(m.need,m.n),fees=amounts(m.groups[0][1])
 const uniform=m.manual||data.teams.every(t=>!t.yes||t.fee==null||t.fee===data.fee)
 formula.textContent='Plán startovného · '+m.n+(uniform&&data.fee!=null?' × '+money(data.fee):' dle sazeb týmů')
 answer.textContent=money(fees.plans?fees.estimate:null)
 hint.textContent=price!=null?'K pokrytí výdajů při stejné sazbě stačí '+money(price)+' za tým po odečtení ostatních příjmů.':'Po zadání plánovaných výdajů uvidíš i potřebné startovné za tým.'
 if(!fees.plans)hint.textContent='Nastav startovné za tým. '+hint.textContent
 $('exportBudget').disabled=false
 n.oninput=()=>{
  const v=n.valueAsNumber
  if(!Number.isInteger(v)||v<1||v>999){
   formula.textContent='Zadej 1 až 999 týmů.';answer.textContent='—';hint.textContent='Přehled zatím drží poslední platný plán.'
   $('exportBudget').disabled=true;auto.hidden=false;return
  }
  data.planCount=v;save(true)
 }
 const opened=Array.from(details.children,x=>x.open)
 details.replaceChildren()
 m.groups.forEach(([label,rows],i)=>{
  const panel=el(details,'details'),head=el(panel,'summary')
  panel.open=!!opened[i]
  totalRow(head,[i===0?'Startovné · plán '+m.n:label+' ('+rows.length+')',amounts(rows)])
  if(!rows.length)el(panel,'p',i===3?'Náklady doplníš v detailu úkolu.':i===0?'Přidej tým v přehledu.':'Zatím bez položek.','hint')
  for(const t of rows)budgetRow(panel,t.name,t.estimate,t.actual,i===0&&!t.source?null:()=>i===0?team(t.source):i===3?task(t):entry(t))
 })
}
$('fee').onclick=feeEdit
$('addEntry').onclick=()=>entry()
$('exportBudget').onclick=()=>exportDialog(true)

function render(){
 if(!available)$('saved').textContent='Změny se neukládají. Úložiště není dostupné.'
 $('start').value=data.start
 $('venue').textContent=(data.start===base?'19.–21. dubna 2027':'Zkušební start '+fmt(date(data.start)))+' · Lhota u Vsetína'
 tick();overview();plan();economics()
}
$('start').onchange=e=>{if(e.target.value&&e.target.checkValidity()){data.start=e.target.value;save()}else e.target.value=data.start}
$('restore').onclick=()=>{data.start=base;save()}
$('new').onclick=()=>team()
$('addTask').onclick=()=>task()
$('search').oninput=plan
$('all').onclick=()=>{$('search').value='';scope=0;plan();location.hash='osa';$('osa').scrollIntoView()}
$('reset').onclick=async()=>{
 if(await HokejDialog.ask({title:'Obnovit ukázková data?',text:'Týmy, úkoly, rozpočet a termíny se vrátí do původního stavu. Vlastní úpravy ukázky se ztratí.',scope:'Velín · TEST',ok:'Obnovit ukázku',color:'red'})){data=seed();$('search').value='';filter=scope=0;save()}}
function mark(){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===(location.hash||'#prehled')))}
window.addEventListener('hashchange',mark)
let currentDay=today()
mark();render();setInterval(()=>{tick();if(currentDay!==today()){currentDay=today();plan()}},30000)
let chosenPrint=false
const modes=['Checklist','Průvodce']
function buildPaper(start,full,finance=false){
 const paper=$('paper')
 paper.replaceChildren()
 paper.className=finance?'finprint':full?'manual':'brief'
 const tasks=[...data.tasks].sort((a,b)=>b.days-a.days)
 const day=fmt(date(start)),serial=i=>String(i).padStart(2,'0')
 let page,body,last,foot
 const sheets=[]
 function next(){
  page=el(paper,'div','','sheet')
  const head=el(page,'div','','phead')
  const brand=el(head,'div','','pbrand')
  brand.innerHTML=printLogo07
  const info=el(head,'div','','pinfo')
  el(info,'div','ZAHÁJENÍ TURNAJE')
  el(info,'strong',day)
  const title=el(page,'div','','ptitle')
  el(title,'strong',finance?'Ekonomika turnaje':full?'Průvodce pořadatele':'Checklist pořadatele')
  el(title,'span',finance?'TEST / '+start.slice(0,4):tasks.length+' kroků  /  '+start.slice(0,4))
  body=el(page,'div','','pbody')
  foot=el(page,'div','','pfoot')
  el(foot,'span',finance?'HOKEJ ZZS   /   Kontrolní přehled pro pořadatele   ·   TEST':'Doporučené termíny upravte podle smluv a místních podmínek.')
  sheets.push(el(foot,'b',''))
  last=-1
 }
 function heading(s,cont){
  const h=el(body,'div','','pstage')
  el(h,'b',serial(s+1)+'   /   '+stages[s][1]+(cont?' · pokračování':''))
  el(h,'span',['180 dní a více','90 až 179 dní','30 až 89 dní','8 až 29 dní','Posledních 7 dní','Den D'][s])
  return h
 }
 function row(t,i){
  const r=document.createElement('div');r.className='pitem'
  el(r,'i','','pcheck')
  const when=el(r,'div','','pdate')
  el(when,'b',fmt(new Date(+date(start)-86400000*t.days)))
  el(when,'div',offset(t).replace(' předem',''))
  const desc=el(r,'div','','pdesc')
  const top=el(desc,'div','','ptask')
  el(top,'strong',t.name)
  el(top,'span',t.owner)
  if(full){
   if(t.how)el(desc,'div',t.how,'phow')
   if(t.goal){const g=el(desc,'div','','pgoal');el(g,'b','Kontrola  ');g.append(t.goal)}
   for(const tip of [t.tip,t.ownTip])if(tip){const g=el(desc,'div','','ptip');el(g,'b','Nepovinný tip  ');g.append(tip)}
  }
  return r
 }
 next()
 if(finance){
  const m=budget(),n=m.n
  let group=''
  function title(name){
   const h=el(body,'div','','pstage')
   el(h,'b',name);el(h,'span','Plán   /   skutečnost')
  }
  function line(draw){
   let h
   if(group){h=body.lastElementChild;if(!h?.classList.contains('pstage'))h=null}
   const r=draw()
   if(body.scrollHeight>body.clientHeight){
    r.remove();h?.remove();next()
    if(group)title(group+(h?'':' · pokračování'))
    body.append(r)
   }
  }
  budgetRow(body,'Celkem','Plán','Skutečnost',null,'finhead')
  m.totals.forEach((v,i)=>totalRow(body,v,i===2))
  el(body,'div',m.note,'fintext')
  const fee=splitFee(m.need,n)
  if(fee!=null)budgetRow(body,'Průměrné startovné k pokrytí výdajů','Týmů · '+n,fee,null,'finhead')
  for(const [name,items] of m.groups){
   const rows=items.filter(t=>t.estimate!=null||t.actual!=null)
   if(!rows.length)continue
   group=name;title(group)
   for(const t of rows)line(()=>budgetRow(body,t.name,t.estimate,t.actual))
   line(()=>{const row=totalRow(body,['Celkem · '+name,amounts(rows)]);row.classList.add('finhead');return row})
  }
 }else
 tasks.forEach((t,i)=>{
  const s=stages.findIndex(([min])=>t.days>=min)
  const prev=last
  const head=s!==last?heading(s,false):null
  const r=row(t,i);body.append(r)
  if(prev!==-1&&(body.scrollHeight>body.clientHeight||(!full&&body.querySelectorAll('.pitem').length>21))){
   r.remove();head?.remove();next();heading(s,s===prev);body.append(r)
  }
  if(body.scrollHeight>body.clientHeight){
   page.classList.add('long')
   last=-1
   if(i<tasks.length-1)next()
  }else last=s
 })
 sheets.forEach((e,i)=>e.textContent=serial(i+1)+'   /   '+serial(sheets.length))
 for(const b of paper.querySelectorAll('.pbody')){
  if(b.parentElement.classList.contains('long'))continue
  const n=Math.min(4,Math.floor((b.clientHeight-b.lastElementChild.getBoundingClientRect().bottom+b.getBoundingClientRect().top-10)/26))
  if(n>0){const notes=el(b,'div','Poznámky','pnotes');for(let i=0;i<n;i++)el(notes,'div')}
 }
 return sheets.length
}
// Build the PDF from the clean print sheets only. No external fonts, URLs or uploads.
function paintSheet(sheet,canvas){
 const base=sheet.getBoundingClientRect()
 const scale=Math.min(2.25,3600/base.height)
 canvas.width=Math.ceil(base.width*scale);canvas.height=Math.ceil(base.height*scale)
 const c=canvas.getContext('2d',{alpha:false})
 if(!c)throw Error('canvas')
 c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.scale(scale,scale)
 function paint(e){
  const r=e.getBoundingClientRect(),x=r.left-base.left,y=r.top-base.top,w=r.width,h=r.height
  const css=getComputedStyle(e)
  if(e.localName==='svg'){
   c.save();c.translate(x,y);c.scale(w/510,h/116)
   for(const p of e.querySelectorAll('path')){
    c.strokeStyle=p.getAttribute('stroke');c.lineWidth=+p.getAttribute('stroke-width');c.stroke(new Path2D(p.getAttribute('d')))
   }
   for(const t of e.querySelectorAll('text')){
    c.fillStyle=t.getAttribute('fill')
    c.font=(t.getAttribute('font-style')||'normal')+' bold '+t.getAttribute('font-size')+'px Arial, sans-serif'
    c.fillText(t.textContent,+t.getAttribute('x'),+t.getAttribute('y'),t.textContent==='HOKEJ'?190:370)
   }
   c.restore();return
  }
  c.fillStyle=css.backgroundColor;c.fillRect(x,y,w,h)
  for(const s of ['Top','Bottom','Left','Right']){
   const n=parseFloat(css['border'+s+'Width'])
   if(!n)continue
   c.fillStyle=css['border'+s+'Color']
   const horizontal=s==='Top'||s==='Bottom'
   c.fillRect(x+(s==='Right'?w-n:0),y+(s==='Bottom'?h-n:0),horizontal?w:n,horizontal?n:h)
  }
  for(const child of e.childNodes){
   if(child.nodeType===1){paint(child);continue}
   if(child.nodeType!==3||!child.length)continue
   const range=document.createRange(),lines=[]
   // Use actual browser line breaks, including Czech text and long custom notes.
   for(let i=0;i<child.length;){
    const j=i+(child.data.codePointAt(i)>65535?2:1)
    range.setStart(child,i);range.setEnd(child,j)
    const b=range.getBoundingClientRect()
    if(b.height&&b.width){
     let line=lines[lines.length-1]
     if(!line||Math.abs(b.top-line.top)>1){line={top:b.top,left:b.left,height:b.height,text:''};lines.push(line)}
     line.text+=child.data.slice(i,j);line.right=b.right
    }
    i=j
   }
   c.fillStyle=css.color;c.font=css.fontStyle+' '+css.fontWeight+' '+css.fontSize+' '+css.fontFamily
   c.textBaseline='middle'
   for(const line of lines){
    const text=css.textTransform==='uppercase'?line.text.toUpperCase():line.text
    c.fillText(text,line.left-base.left,line.top-base.top+line.height/2,line.right-line.left)
   }
  }
 }
 paint(sheet)
 if(sheet.classList.contains('sheet07')){
  // Crossed hockey sticks and puck, clear of the last row.
  c.save();c.translate(base.width/2,base.height-97)
  c.strokeStyle=c.fillStyle='rgba(22,74,114,.12)';c.lineWidth=4;c.lineCap='round'
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(side*20,-21);c.lineTo(-side*20,15)
   c.lineTo(-side*35,15);c.stroke()
  }
  c.fillRect(-6,11,12,5);c.restore()
 }
}
async function pdfFile(sheets,filename,active){
 const bytes=[],offsets=[0],encoder=new TextEncoder()
 let size=0
 function write(a){const b=typeof a==='string'?encoder.encode(a):a;bytes.push(b);size+=b.length}
 function obj(content,stream){
  const id=offsets.length;offsets.push(size)
  write(id+' 0 obj\n<< '+content+(stream?' /Length '+stream.length:'')+' >>\n')
  if(stream){write('stream\n');write(stream);write('\nendstream\n')}
  write('endobj\n')
 }
 write('%PDF-1.4\n%âãÏÓ\n')
 obj('/Type /Catalog /Pages 2 0 R')
 obj('/Type /Pages /Count '+sheets.length+' /Kids ['+sheets.map((_,i)=>(3+3*i)+' 0 R').join(' ')+']')
 const canvas=document.createElement('canvas')
 try{
  for(const sheet of sheets){
   if(!active())return
   if(typeof sheet==="function")sheet(canvas)
   else paintSheet(sheet,canvas)
   const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92))
   if(!jpeg)throw Error('jpeg')
   const id=offsets.length
   obj('/Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /S '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R')
   obj('/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width '+canvas.width+' /Height '+canvas.height,new Uint8Array(await jpeg.arrayBuffer()))
   const height=Math.min(841.89,595.28*canvas.height/canvas.width),width=height*canvas.width/canvas.height
   obj('',encoder.encode('q '+width.toFixed(3)+' 0 0 '+height.toFixed(3)+' '+((595.28-width)/2).toFixed(3)+' '+(841.89-height).toFixed(3)+' cm /S Do Q'))
  }
 }finally{canvas.width=canvas.height=1}
 const start=size
 write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const pos of offsets.slice(1))write(String(pos).padStart(10,'0')+' 00000 n \n')
 write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
 return new File(bytes,filename,{type:'application/pdf'})
}
$('printPlan').onclick=()=>exportDialog(false)
function exportDialog(finance){
 const box=modal(finance?'Rozpočet turnaje':'Tisk plánu přípravy')
 el(box,'p',finance?'Přehled obsahuje týmy, příjmy, výdaje a výpočet startovného podle aktuálního nastavení. Interní poznámky a odpovědné osoby vynechá.':'Čistý plán zahrnuje i letos vynechané úkoly. Osoby, částky, interní poznámky a zaškrtnutí se netisknou.','hint')
 const d=field(box,'Zahájení turnaje','day',data.start,true);d.type='date';d.min='2027-01-01';d.max='2099-12-31'
 if(finance)d.parentNode.style.display='none'
 const options=el(box,'div','','printoptions')
 let full=false,version=0,url,file,timer
 const caption=el(box,'p','','hint');caption.setAttribute('role','status')
 const save=button(box,'Připravuji PDF…',async()=>{
  if(!file||!d.reportValidity())return
  try{await navigator.share({files:[file]})}
  catch(err){if(err.name!=='AbortError')caption.textContent='Sdílení se nepodařilo. Zkus stáhnout PDF nebo ho otevřít v náhledu.'}
 },'red printaction')
 const links=el(box,'div','','pdfLinks')
 const download=el(links,'a','Stáhnout PDF'),view=el(links,'a','Otevřít PDF ↗')
 view.target='_blank';view.rel='noopener'
 const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches
 const print=button(box,'Tisk přes prohlížeč',()=>{
  if(!d.reportValidity())return
  buildPaper(d.value,full,finance);chosenPrint=true
  $('detail').close();window.print()
 },'printaction')
 if(standalone)print.hidden=true
 function clear(){
  version++;clearTimeout(timer)
  if(url){const old=url;setTimeout(()=>URL.revokeObjectURL(old),60000)}
  file=url=null;links.hidden=true;save.disabled=true;save.hidden=false;save.textContent='Připravuji PDF…'
  download.removeAttribute('href');view.removeAttribute('href')
 }
 // A queued close from an earlier export can arrive after this dialog reopens.
 const dialog=$('detail')
 function release(){
  if(dialog.open&&box.contains(d))return
  dialog.removeEventListener('close',release)
  clear()
 }
 dialog.addEventListener('close',release)
 function refresh(){
  clear()
  const id=version,active=()=>id===version&&$('detail').open&&box.contains(d)
  Array.from(options.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+full)))
  print.disabled=!d.checkValidity()
  if(print.disabled){caption.textContent='Vyber platné datum zahájení.';save.hidden=true;return}
  caption.textContent='Připravuji dokument A4…'
  timer=setTimeout(async()=>{
   try{
    await document.fonts.ready
    if(!active())return
    const count=buildPaper(d.value,full,finance)
    const result=await pdfFile(Array.from($('paper').children),'Hokej-ZZS-'+(finance?'rozpocet':full?'pruvodce':'checklist')+'-'+d.value+'.pdf',active)
    if(!active())return
    file=result;url=URL.createObjectURL(file)
    download.href=view.href=url;download.download=file.name
    let share=false
    try{share=!!navigator.share&&navigator.canShare({files:[file]})}catch{}
    save.hidden=!share;save.disabled=false;save.textContent='Sdílet / uložit PDF'
    links.hidden=false;download.className=share?'':'red'
    caption.textContent='A4 · Počet stran '+count+(share?' · V nabídce sdílení vyber Uložit do Souborů nebo Tisk.':' · PDF můžeš stáhnout nebo otevřít v náhledu.')
   }catch{
    if(!active())return
    save.hidden=true;print.hidden=false;caption.textContent='PDF se nepodařilo připravit. Zkus tisk v prohlížeči.'
   }
  },120)
 }
 if(!finance)modes.forEach((name,i)=>{
  const b=button(options,name,()=>{full=!!i;refresh()})
  el(b,'small',i?'Návody, kontroly a tipy včetně vlastních':'Termíny, úkoly a role k odškrtávání')
 })
 d.oninput=d.onchange=refresh;refresh()
}
window.addEventListener('beforeprint',()=>{if(!chosenPrint)buildPaper(data.start,false)})
window.addEventListener('afterprint',()=>{chosenPrint=false;$('paper').replaceChildren()})
