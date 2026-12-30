// One rink. Minutes from local midnight, including the last resurfacing.
export function plan10(p){
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 const {seeds,groups:g,days,game,ice,rest}=p
 if(!Array.isArray(seeds)||new Set(seeds).size!==seeds.length||!seeds.every(x=>typeof x==='string'&&x.length&&x.length<=128)||
    !int(g,2,3)||!int(seeds.length/g,3,6))throw Error('Zvol dvě nebo tři stejně velké skupiny po 3 až 6 týmech.')
 if(!int(game,10,120)||!int(ice,0,45)||!int(rest,0,240))throw Error('Zkontroluj délku zápasu, úpravu ledu a odpočinek.')
 if(p.draw!==undefined)checkDraw10(p)
 const size=seeds.length/g,groups=Array.from({length:g},()=>[])
 seeds.forEach((id,i)=>groups[Math.floor(i/g)%2?g-1-i%g:i%g].push(id))
 const ring=Array.from({length:size},(_,i)=>i)
 if(size%2)ring.push(null)
 const games=[]
 for(let r=1;r<ring.length;r++){
  for(let i=0;i<ring.length/2;i++){
   const x=ring[i],y=ring[ring.length-1-i]
   if(x==null||y==null)continue
   groups.forEach((group,j)=>{
    const [a,b]=(r+i)%2?[x,y]:[y,x]
    games.push({phase:'ABC'[j],pair:[group[a],group[b]],possible:[group[a],group[b]]})
   })
  }
  ring.splice(1,0,ring.pop())
 }
 const preliminary=games.length
 for(const [a,b] of g===3?[[0,1],[2,0],[1,2]]:[[0,1]]){
  for(let rank=size;rank>0;rank--){
   const pair=[a,b].map(j=>rank+'. ze skupiny '+'ABC'[j])
   games.push({phase:'O '+((rank-1)*g+1)+'.–'+(rank*g)+'. místo',rank,pair,possible:[...groups[a],...groups[b]]})
  }
 }
 if(!Array.isArray(days)||days.length!==3||!days.every(d=>d&&int(d.start,0,1439)&&int(d.count,1,games.length)&&int(d.after,0,d.count)&&int(d.pause,0,360)&&(!d.pause||d.after>0&&d.after<d.count))||
  days.reduce((n,d)=>n+d.count,0)!==games.length)throw Error('Rozděl všech '+games.length+' utkání do tří dnů. Pauza musí být mezi zápasy.')
 let n=0
 days.forEach((d,day)=>{
  let time=d.start
  for(let i=0;i<d.count;i++){
   const m=games[n]
   if(i===d.after)time+=d.pause
   const earliest=time
   for(let j=0;j<n;j++){
    const prev=games[j]
    // Different finishing ranks cannot contain the same team.
    if(m.rank&&prev.rank&&m.rank!==prev.rank)continue
    if(!prev.possible.some(x=>m.possible.includes(x)))continue
    time=Math.max(time,prev.end+rest-(day-prev.day)*1440)
   }
   Object.assign(m,{no:++n,day,start:time,end:time+game,extra:time-earliest})
   time=m.end+ice
   if(time>1440)throw Error('Den '+(day+1)+' přesahuje půlnoc. Uprav začátek, počet zápasů nebo délky bloků.')
  }
 })
 return {groups,games,preliminary}
}

// Physical draws proceed A, B, C in every bowl. Convert to planner snake slots.
function slot10(i,g){
 return Math.floor(i/g)%2?i+g-1-2*(i%g):i
}
function checkDraw10({draw,seeds,groups:g}){
 const {mode,order}=draw||{}
 if(!['free','snake','last','rating','pots','live','custom'].includes(mode)||
    !Array.isArray(order)||order.length!==seeds.length||new Set(order).size!==order.length||
    !order.every(id=>seeds.includes(id)))throw Error('Zkontroluj pořadí týmů pro losování.')
 if(['snake','last','rating'].includes(mode)&&order.some((id,i)=>seeds[i]!==id))
  throw Error('Rozdělení neodpovídá nasazení.')
 if(['live','pots'].includes(mode)&&seeds.some((id,i)=>Math.floor(order.indexOf(id)/g)!==Math.floor(i/g)))
  throw Error('Každá skupina musí mít jeden tým z každého koše.')
}
function shuffle10(ids,width){
 const out=ids.slice()
 const random=new Uint32Array(1)
 for(let start=0;start<ids.length;start+=width){
  for(let n=width;n>1;n--){
   do{crypto.getRandomValues(random)}while(random[0]>=4294967296-4294967296%n)
   const a=start+n-1,b=start+random[0]%n
   ;[out[a],out[b]]=[out[b],out[a]]
  }
 }
 return out
}
