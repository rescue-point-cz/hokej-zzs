// Shared state machine. Only commands cross the network.
export function step11(prev,op,admin=false){
 const r=prev?{...prev}:{state:'ready',period:1,home:0,away:0,v:0}
 const live=r.state==='live',pause=r.state==='pause'
 if(op==='start'&&r.state==='ready')r.state='live'
 else if(op==='pause'&&live)r.state='pause'
 else if(op==='resume'&&pause)r.state='live'
 else if(op==='next'&&pause&&r.period<3){r.period++;r.state='live'}
 else if(op==='end'&&(live||pause))r.state='final'
 else if(op==='reopen'&&admin&&r.state==='final')r.state='pause'
 else if((live||pause)&&['home+','away+','home-','away-'].includes(op)){
  const side=op.slice(0,-1)
  r[side]+=op.endsWith('+')?1:-1
  if(r[side]<0||r[side]>99)return null
 }else return null
 r.v++
 return r
}
