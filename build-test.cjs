const fs=require('node:fs')
const out='public-test/'
fs.mkdirSync(out,{recursive:true})
const web='https://hokej-test.habza.cz'
const read=f=>fs.readFileSync(f,'utf8').replaceAll('https://balicek-02-uvodni-stranka.hokej-zzs-web.pages.dev',web)
const write=(f,s)=>fs.writeFileSync(out+f,s)
const manifest=JSON.parse(read('manifest.webmanifest'))
function homeIcon(key,name,start,filename){
 const icons=[192,512].map(size=>({src:'/'+key+'-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any'}))
 for(const size of [180,192,512]){
  const file=key+'-'+size+'.png'
  fs.copyFileSync('icons12/'+file,out+file)
 }
 write(filename,JSON.stringify({...manifest,name,short_name:name,id:start,start_url:start,scope:start,icons}))
 return '<meta name="application-name" content="'+name+'"><meta name="apple-mobile-web-app-title" content="'+name+'">'+
  '<link rel="manifest" href="/'+filename+'"><link rel="icon" type="image/png" sizes="192x192" href="'+icons[0].src+'">'+
  '<link rel="apple-touch-icon" sizes="180x180" href="/'+key+'-180.png">'
}
const appHead=homeIcon('app','Hokej APP','/','manifest.webmanifest')
const velinHead=homeIcon('velin','Hokej VELÍN','/velin-2027','velin.webmanifest')
const entry='<a href="/zive-2027" style="display:block;color:#ffdc81;padding:12px;font-weight:bold">Živé výsledky · TEST ›</a><div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin:10px 0 15px;font-weight:bold"><a style="color:#8ce4ff;padding:12px 0" href="'+web+'/">← Web turnaje</a><a href="/velin-2027" style="border-radius:8px;color:white;background:#cc0738;padding:13px 15px;text-decoration:none">Velín pořadatele · TEST ›</a></div>'
const html=read('index.html').replace('<title>HOKEJ ZZS – Oficiální aplikace turnaje','<meta name="robots" content="noindex,nofollow"><title>HOKEJ ZZS · TEST')
 .replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g,'')
 .replace(/<meta name="apple-mobile-web-app-title"[^>]*>/,appHead)
 .replace('s=renderHomeYears()', 's='+JSON.stringify(entry)+'+renderHomeYears()')
 .replaceAll('./velin-2027.html','/velin-2027').replaceAll('https://zzs-hokej.webnode.cz/',web+'/')
 .replace('Otevřít současný web','Otevřít testovací web')
 .replace('let swReloaded=false;', 'let swReloaded=!navigator.serviceWorker.controller;')
if(!html.includes('Velín pořadatele · TEST ›'))throw Error('Chybí vstup do Velínu')
write('index.html',html)
const velin=read('velin-2027.html')
 .replace('</nav>', '<a class="app-test" href="/">Aplikace TEST</a></nav>')
 .replace('<title>',velinHead+'<meta name="apple-mobile-web-app-capable" content="yes"><title>')
 .replace('<footer class="row">','<footer class="row"><a href="/" style="color:#8ce4ff">← Aplikace TEST</a>').replace('href="#prehled"><img','href="/" aria-label="Zpět do aplikace"><img')
if(!velin.includes('class="app-test"'))throw Error('Chybí návrat z Velínu')
write('velin-2027.html',velin
 .replace('<h2>Řízení příprav</h2>','<h2>Řízení příprav · místní ukázka</h2>')
 .replace('<div id="summary"', '<p class="hint">Změny v ukázce zůstanou v tomto prohlížeči. Pro skutečný stav příprav otevři Společné úkoly → Harmonogram.</p><div id="summary"')
 .replace('<main id="prehled">','<div class="wrap" style="padding-block:12px"><button id="syncToggle" class="red">Společné úkoly</button></div><main id="prehled">')
 .replace('</body>','<a class="rescueLink13" href="/velin-2027-stolek">Offline stolek · obnovit zápas</a></body>')
 .replace('</body>',read('shared.html').replace('<section ','<section hidden ')+'<script src="/shared.js"></script></body>')
 .replace('</head>','<link rel="stylesheet" href="/shared.css"></head>'))
write('shared.css',read('shared.css')+'\n'+read('dashboard07.css')+'\n'+read('stage10c.css')+'\n'+read('pad13.css'))
// Označení sestavení pro kontrolu nasazení bez zveřejnění identifikátoru účtu.
const contactSetup=process.env.VELIN_SYNC==='enabled' && process.env.WEB_ORGANIZER_OWNER?.trim() ? 'configured' : 'pending'
write('shared.js','/* VELÍN 14a.1 TEST | organizer: '+contactSetup+' */\n'+read('db/draw10.mjs').replaceAll('export function','function')+'\n'+read('rehearsal10e.mjs').replace('export function','function')+'\n'+read('protocol10d.js')+'\n'+read('stage10c.js')+'\n'+read('db/score11.mjs').replaceAll('export function','function')+'\n'+read('db/standings11.mjs').replaceAll('export function','function')+'\n'+read('db/stats11.mjs').replaceAll('export function','function')+'\n'+read('db/audience11.mjs').replace(/^import .*\n/,'').replace('export function','function')+'\n'+read('diploma11.js')+'\n'+read('offline13.js')+'\n'+read('pad13.js')+'\n'+read('desk11.js')+'\n'+read('rules12.js')+'\n'+read('matches10.js')+'\n'+read('roster09c.mjs').replace('export function','function')+'\n'+read('print07.js')+'\n'+read('economy06.js')+'\n'+read('lodging06.js')+'\n'+read('teams06.js')+'\n'+read('chronicle06.js')+'\n'+read('consult06.js')+'\n'+read('dashboard07.js')+'\n'+read('db/workgroups07.mjs').replace('export const','const')+'\n'+read('shared.js'))
write('velin-print.css',read('velin-print.css')+`
nav a.app-test {
 display:inline-flex;align-items:center;justify-content:center;min-height:44px;
 padding:8px 18px;white-space:nowrap;line-height:1.1;color:white;
 border:1px solid #ff7789;border-radius:8px;background:linear-gradient(120deg,#ff0032,#c90b37);
 box-shadow:0 4px 18px #ff002742,inset 0 1px 5px #ff91a466
}
nav a.app-test:hover{filter:brightness(1.13)}
nav a.app-test:focus-visible{outline:2px solid white;outline-offset:3px}
@media(max-width:1250px){
 header .row{flex-wrap:wrap;padding-top:10px;gap:6px}
 header nav{order:3;width:100%;justify-content:space-between;gap:6px;padding-bottom:8px}
 header nav a{line-height:42px}
}
@media(max-width:660px){
 header nav{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:2px 6px;text-align:center}
 header nav a{font-size:clamp(15px,4vw,18px)}
 header nav a.app-test{padding:6px 3px}
 header .test{font-size:12px;padding:4px}
 header img{max-width:42vw}
}
`)
const files=['dialog05e.js','dialog05e.css','hokej-hero.jpg','hokej-banner.jpg','hokej-banner-mobil.jpg','icon-192.png','icon-512.png','apple-touch-icon.png','velin-b3a.js']
for(const f of files)fs.copyFileSync(f,out+f)
write('zive-2027.html',read('audience11.html'))
write('arena11.js',read('db/standings11.mjs').replaceAll('export function','function')+'\n'+read('db/audience11.mjs').replace(/^import .*\n/,'').replace('export function','function')+'\n'+read('db/draw10.mjs').replaceAll('export function','function')+'\n'+read('arena11.js'))
const padSource=[read('db/score11.mjs').replaceAll('export function','function'),read('offline13.js'),read('pad13.js')].join('\n')
write('velin-2027-stolek.html',read('offline13.html').replace('PAD_STYLE',()=>read('pad13.css')).replace('PAD_SOURCE',()=>padSource))
const version=require('node:crypto').createHash('sha256')
for(const f of fs.readdirSync(out).sort())if(!['sw.js','_headers'].includes(f))version.update(fs.readFileSync(out+f))
write('sw.js',read('sw.js').replace('hokej-zzs-v3-20261011','hokej-test-'+version.digest('hex').slice(0,12))
 .replace('await self.skipWaiting();', "if(!await cache.match('/velin-2027-stolek'))throw Error('Chybí offline stolek');await self.skipWaiting();")
 .replace("startsWith('hokej-zzs-')","startsWith('hokej-test-')")
 .replace("'./index.html',","'./', './velin-2027-stolek', './velin.webmanifest', './app-180.png', './app-192.png', './app-512.png', './velin-180.png', './velin-192.png', './velin-512.png', './velin-2027', './velin-b3a.js', './shared.js', './shared.css', './dialog05e.js', './dialog05e.css', './velin-print.css?v=2',")
 .replace("url.origin !== self.location.origin","url.origin !== self.location.origin || !['/','/velin-2027','/velin-b3a.js','/velin-print.css','/manifest.webmanifest',...ASSETS.map(a=>new URL(a,self.location.href).pathname)].includes(url.pathname)")
 .replace("cache.put('./index.html', response.clone())","cache.put(url.pathname, response.clone())")
 .replace("cache.match('./index.html')","cache.match(url.pathname)"))
write('_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache\n/velin-2027*\n  X-Frame-Options: DENY\n  Content-Security-Policy: frame-ancestors \'none\'; form-action \'self\'; base-uri \'none\'\n  Referrer-Policy: no-referrer\n')
write('_routes.json',JSON.stringify({version:1,include:['/api/*'],exclude:[]}))
