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
await page.goto('https://localhost/velin-2027.html')
await page.click('#syncToggle')
await page.waitForSelector('#syncList article',{timeout:3500})
const widthCheck=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
for(const width of [1440,390,320]){
 await page.setViewport({width,height:844})
 await widthCheck()
 await page.screenshot({path:'/tmp/test'+width+'.png'})
}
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
assert.deepEqual(errors,[])
console.log('PASS browser')
}finally{await browser.close()}
