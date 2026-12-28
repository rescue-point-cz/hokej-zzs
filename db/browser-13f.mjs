import chromium from '@sparticuz/chromium'
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await puppeteer.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true})
try{
const page=await browser.newPage()
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
await page.setRequestInterception(true)
const data={account:'radek',name:'Radek',roles:['admin'],manager:true,expires:Date.now()/1000+1200,tournament:{year:2027,city:'Lhota u Vsetína',arena:'Kapka Resort',phase:'draft'},teams:[],people:[{id:'test-petr',name:'Petr',role:'crew'}],
 items:['verified','submitted','accepted','returned'].map((state,i)=>({state,id:String(i),label:['Nastavit účetnictví turnaje','Uzavřít přihlášky a zkontrolovat platby','Zajistit financování','Dohodnout spolupráci s partnery'][i],workgroup:i===2?'Doprava':'Finance',due:'2026-04-04',responsible:'test-petr',area:'Ekonom',audience:'crew',team:null,version:1}))}
page.on('request',req=>{
 const path=new URL(req.url()).pathname.slice(1)
 if(path==='api/velin/2027'){
  if(req.postData()){const b=JSON.parse(req.postData());Object.assign(data.items[b.id],{state:b.action,return_reason:b.reason});}
  return req.respond({contentType:'application/json',body:JSON.stringify(data)})
 }
 if(path==='api/velin/auth')return req.respond({contentType:'application/json',body:JSON.stringify({accounts:[{account:'radek',name:'Radek',role:'admin',active:1,state:'active'},{account:'test-petr',role:'crew',name:'Petr',active:1,state:'active'}]})})
 if(!['velin-2027.html','velin-print.css','shared.js','shared.css','velin-b3a.js'].includes(path))return req.abort()
 return req.respond({body:fs.readFileSync('public-test/'+path),contentType:path.endsWith('html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'})
})
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(new Date())
const date=n=>new Date(Date.parse(today)+n*86400000).toISOString().slice(0,10)
data.items.forEach((d,i)=>d.due=date([-9,-1,0,-8][i]))
for(const n of [7,8,null])data.items.push({...data.items[2],id:String(data.items.length),workgroup:null,due:n===null?null:date(n)})
await page.goto('https://localhost/velin-2027.html')
await page.click('#syncToggle')
await page.waitForSelector('#syncList article',{timeout:3500})
const widthCheck=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
for(const width of [1440,390,320]){
 await page.setViewport({width,height:844})
 await widthCheck()
 const top=()=>page.$eval('header .row',el=>parseFloat(getComputedStyle(el).paddingTop))
 const before=await top()
 const css=fs.readFileSync('shared.css','utf8').split('/* 13e.1')[1].split('*/')[1].replace('(-webkit-touch-callout: none)','(display: flex)').replace('env(safe-area-inset-top, 0px)','0px')
 const style=await page.addStyleTag({content:css})
 assert.equal(await top()-before,width<=660?10:0)
 await widthCheck()
 await style.evaluate(el=>el.remove())
 await page.screenshot({path:'/tmp/test'+width+'.png'})
}
const ids=()=>page.$$eval('#syncList article',rows=>rows.map(r=>r.dataset.id).join(''))
assert.equal(await ids(),'3124560')
await page.select('#taskOrder','original')
assert.equal(await ids(),'0123456')
await page.select('#taskOrder','due')
for(const [key,expected] of Object.entries({late:'31',today:'2',soon:'4',submitted:'1'})){
 const selector='[data-filter="'+key+'"]'
 await page.click(selector)
 assert.equal(await ids(),expected)
 await page.click(selector)
 assert.equal(await ids(),'3124560')
}
await page.click('#groupOverview summary')
await widthCheck()
assert.equal(await page.$$eval('#groupCards button',a=>a.length),3)
assert.match(await page.$eval('[data-group="g:finance"]',b=>b.textContent),/1 z 3 · 33 %/)
await page.click('[data-group="none"]')
assert.equal(await ids(),'456')
await page.click('[data-group="g:finance"]')
assert.equal(await ids(),'310')
await page.click('[data-filter="today"]')
assert.equal(await ids(),'')
await page.click('[data-filter="late"]')
assert.equal(await ids(),'31')
await page.click('[data-group="g:finance"]')
assert.equal(await ids(),'3124560')
await page.click('#groupOverview summary')
assert.equal(await page.$eval('#signed',s=>s.open),false)
await page.click('#identity');await page.click('#accounts');await page.waitForSelector('.person');await widthCheck();await page.click('#accounts')
await page.select('#groupFilter','g:finance')
assert.equal(await page.$$eval('#syncList article',a=>a.length),3)
await page.select('#syncScope','late')
assert.equal(await page.$$eval('#syncList article',a=>a.length),2)
await page.click('[data-id="1"] button:last-child')
await page.type('textarea','Doplň číslo účtu.')
await widthCheck()
await page.click('[data-id="1"] form button')
await page.waitForSelector('.reason',{timeout:2000})
await page.click('[data-id="1"] button')
await widthCheck()
assert.equal(await page.$eval('[data-id="1"] select',s=>s.selectedOptions[0].text),'Petr (test-petr)')
await page.click('[data-id="1"] form button:last-child')
await page.waitForFunction(()=>!document.querySelector('[data-id="1"] form'))
data.account='test-petr';data.name='Petr';data.roles=['crew'];data.manager=false;data.people=[]
data.items=data.items.filter(d=>d.id==='0'||d.id==='6')
await page.reload()
await page.click('#syncToggle')
await page.waitForSelector('#syncList article')
await page.click('#identity')
assert.ok(await page.$eval('#accounts',b=>b.hidden))
assert.equal(await ids(),'60')
assert.ok(!await page.$('[data-group="g:doprava"]'))
await page.click('#syncToggle')
assert.equal(await page.$$eval('#groupCards button',a=>a.length),0)
assert.deepEqual(errors,[])
console.log('PASS browser')
}finally{await browser.close()}
