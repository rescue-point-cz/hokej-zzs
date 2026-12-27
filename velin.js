'use strict'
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
const clubs=[['ULK','Ústecký kraj','006e65'],['MSK','Moravskoslezský kraj','ca1634'],['BA','Bratislava','0754b5'],['ZLK','Zlínský kraj','14549d'],['BOH','HC Bohemia','a71435'],['JMK','Jihomoravský kraj','643a9c'],['VYS','Vysočina','276d35'],['PHA','Praha','af2410'],['OLK','Olomoucký kraj','006973'],['PAK','Pardubický kraj','b6183b']]
function seed(){return {start:base,tasks:guide.map(([days,name,owner,how,goal],i)=>({days,name,owner,how,goal,done:i<8})),teams:clubs.map(([code,name,color],i)=>({code,name,color,yes:i<8,roster:i<5?2:i<7?1:0,players:i<7?16+i%4:0,beds:i<8?15+i%5:0,food:i<8?90+i*3:0,paid:i<6}))}}
let data=seed(),filter=0,scope=0,available=true
try{const s=localStorage.getItem(key);if(s)data=JSON.parse(s)}catch{available=false}
const date=d=>new Date(d+'T00:00:00Z')
const fmt=d=>d.toLocaleDateString('cs-CZ',{timeZone:'UTC',day:'numeric',month:'numeric',year:'numeric'})
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(new Date())
const due=t=>new Date(+date(data.start)-86400000*t.days)
const late=t=>!t.done&&due(t)<date(today())
const offset=t=>t.days?t.days+(t.days===1?' den předem':t.days<5?' dny předem':' dní předem'):'Den D'
function el(root,tag,text='',cls=''){let e=document.createElement(tag);e.className=cls;e.textContent=text;root.append(e);return e}
function button(root,title,action,cls=''){let b=el(root,'button',title,cls);b.type='button';b.onclick=action;return b}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data));available=true;$('saved').textContent='✓ Uloženo v tomto prohlížeči'}catch{available=false}
 render()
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
 if(arr.includes(item)&&(arr===data.teams||item.custom))button(actions,'Odebrat',()=>{if(confirm('Odebrat tuto položku z ukázky?')){arr.splice(arr.indexOf(item),1);$('detail').close();save()}})
 el(actions,'button','Uložit','red').type='submit'
 form.onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form));for(const k in f)f[k]=f[k].trim()
 if(!f.name)return alert('Doplň název.')
 const next=parse(f);if(!next)return
 Object.assign(item,next);if(!arr.includes(item))arr.push(item)
 $('detail').close();save()}
}
const states=['Chybí','Ke kontrole','Schválená']
function team(t={name:'',code:'',color:'375b91',players:0,beds:0,food:0,roster:0}){
 edit(t.name||'Nový tým',data.teams,t,f=>{
  field(f,'Název týmu','name',t.name,true).maxLength=42
  field(f,'Zkratka na puku','code',t.code,true).maxLength=4
  field(f,'Účast','yes',+!!t.yes,['Čeká','Potvrzená'])
  field(f,'Soupiska','roster',t.roster,states);field(f,'Hráčů','players',t.players,100)
  field(f,'Rezervovaná lůžka','beds',t.beds,200);field(f,'Porce za turnaj','food',t.food)
  field(f,'Startovné','paid',+!!t.paid,['Čeká na úhradu','Uhrazeno'])
  el(f,'p','Zkušební údaje pro přehled. Bez jmen hráčů a bankovních údajů.','hint')
 },f=>{
  const code=f.code.toUpperCase()
  if(!code||data.teams.some(x=>x!==t&&(x.code===code||x.name.toLowerCase()===f.name.toLowerCase())))return alert('Zadej jedinečný název a zkratku.')
  if(+f.roster===2&&+f.players===0)return alert('Schválená soupiska musí mít alespoň jednoho hráče.')
  filter=0
  return {...f,code,yes:!!+f.yes,paid:!!+f.paid,roster:+f.roster,players:+f.players,beds:+f.beds,food:+f.food}
 })
}
function task(t={custom:true,name:'',days:30,owner:'Pořadatel',how:'',goal:'',done:false}){
 edit('Krok přípravy',data.tasks,t,f=>{
  field(f,'Úkol','name',t.name,true)
  field(f,'Dní před zahájením','days',t.days,730).oninput=e=>{hint.textContent=fmt(due({days:+e.target.value}))}
  field(f,'Odpovídá (role)','owner',t.owner,true)
  const hint=el(f,'p',fmt(due(t)),'hint')
  for(const [k,s] of [['how','Co zařídit'],['goal','Hotovo, když…']]){
   const x=el(el(f,'label',s,'wide'),'textarea');x.name=k;x.value=t[k];x.maxLength=750
  }
  field(f,'Stav','done',+t.done,['Zbývá','Hotovo'])
 },f=>{if(!f.owner)return alert('Doplň roli.');scope=0;return {...f,days:+f.days,done:!!+f.done}})
}
function choices(id,labels,current,action){
 const root=$(id);root.replaceChildren()
 labels.forEach((s,i)=>button(root,s,()=>action(i)).setAttribute('aria-pressed',String(i===current)))
}
function renderTask(root,t,mini){
 const row=el(root,'div','','task'+(t.done?' done':''))
 const box=el(row,'input');box.type='checkbox';box.checked=t.done;box.setAttribute('aria-label','Hotovo · '+t.name)
 box.onchange=()=>{t.done=box.checked;save()}
 const b=button(row,'',()=>task(t),'instruction')
 const name=el(b,'span',t.name);el(name,'small',t.owner+(mini?'':' · '+offset(t)))
 if(!mini&&t.how)el(name,'small',t.how,'help');const time=el(b,'time',fmt(due(t)).replaceAll(' ',''));if(late(t))el(time,'small','Po termínu','over')
}
function plan(){
 const list=[...data.tasks].sort((a,b)=>b.days-a.days),todo=list.filter(t=>!t.done),num=list.length-todo.length,pct=Math.round(100*num/list.length)
 $('percent').textContent=pct+' %';$('percent').parentElement.style.setProperty('--progress',pct+'%')
 $('status').textContent=num+' z '+list.length+' hotovo · '+todo.filter(late).length+' po termínu'
 $('tasks').replaceChildren();todo.slice(0,5).forEach(t=>renderTask($('tasks'),t,true))
 if(!todo.length)el($('tasks'),'div','Všechny kroky jsou hotové.','empty')
 choices('scope',['Vše ('+list.length+')','Zbývá ('+todo.length+')','Po termínu ('+todo.filter(late).length+')','Hotovo ('+num+')'],scope,i=>{scope=i;plan()})
 const root=$('timeline');root.replaceChildren()
 stages.forEach(([min,label],i)=>{
  const items=list.filter(t=>t.days>=min&&(!i||t.days<stages[i-1][0]))
  const visible=items.filter(t=>[true,!t.done,late(t),t.done][scope]);if(!visible.length)return
  const block=el(root,'section','','phase'),heading=el(block,'h3',label)
  el(heading,'small',(i&&min?stages[i-1][0]-1+' až ':!i?'Nejméně ':'')+(min?min+' dní před turnajem':'den zahájení')+' · '+items.filter(t=>t.done).length+' / '+items.length+' hotovo')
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
function render(){
 if(!available)$('saved').textContent='Změny se neukládají. Úložiště není dostupné.'
 $('start').value=data.start
 $('venue').textContent=(data.start===base?'19.–21. dubna 2027':'Zkušební start '+fmt(date(data.start)))+' · Lhota u Vsetína'
 tick();overview();plan()
}
$('start').onchange=e=>{if(e.target.value&&e.target.checkValidity()){data.start=e.target.value;save()}else e.target.value=data.start}
$('restore').onclick=()=>{data.start=base;save()}
$('new').onclick=()=>team()
$('addTask').onclick=()=>task()
$('all').onclick=()=>{scope=0;plan();location.hash='osa';$('osa').scrollIntoView()}
$('reset').onclick=()=>{if(confirm('Vrátit ukázkové týmy, úkoly i termíny? Vlastní úpravy tohoto TESTu se zruší.')){data=seed();filter=scope=0;save()}}
function mark(){document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===(location.hash||'#prehled')))}
window.addEventListener('hashchange',mark)
mark();render();setInterval(tick,30000)
$('printPlan').onclick=()=>{
 const box=modal('Čistý plán přípravy')
 el(box,'p','Přenese upravené úkoly a jejich předstihy bez zaškrtnutí. V tiskovém okně můžeš zvolit uložení do PDF.')
 const d=field(box,'Zahájení turnaje','day',data.start,true);d.type='date';d.min='2027-01-01';d.max='2099-12-31'
 button(box,'Tisk / PDF',()=>{
  if(!d.reportValidity())return
  const p=$('paper');p.replaceChildren()
  el(p,'h1','Hokej ZZS · Příprava turnaje')
  el(p,'p','Zahájení '+fmt(date(d.value))+' · Doporučené termíny, které upravte podle smluv a místních podmínek.')
  for(const t of [...data.tasks].sort((a,b)=>b.days-a.days)){
   const section=el(p,'div')
   const when=new Date(+date(d.value)-86400000*t.days)
   el(section,'h3','□  '+fmt(when)+'  ·  '+t.name)
   el(section,'b',t.owner+'  /  '+offset(t))
   if(t.how)el(section,'p',t.how)
   if(t.goal)el(section,'p','Kontrola – '+t.goal)
  }
  $('detail').close();window.print()
 },'red')
}
