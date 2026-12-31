const sunMode=typeof document!=='undefined'&&['sun',null].includes(new URLSearchParams(location.search).get('mode'))
const duel=new URLSearchParams(location.search).get('mode')==='duel'
const wolfMode=sunMode||duel||new URLSearchParams(location.search).get('mode')==='wolf'
const wolfWaves=duel?[[2,10],[5,16],[7,22],[10,30],[13,35],[17,44],[20,51],[26,59],[29,64],[33,71],[36,76],[41,82],[45,88]]:[[3,10],[6,16],[10,22],[13,28],[17,35],[20,41],[26,48],[29,54],[33,60],[35,66],[41,75],[44,81],[47,88]]
const homeRun=wolfMode?57:55
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(x,y,u)=>x+(y-x)*u
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const hz=duel?60:30, finish=60, step=1/hz, span=duel?218:160
function distance(t,trail=false){
 if(trail&&wolfMode){
  // Same cruise speed; brief 45s acceleration, then return to cruise before the pens.
  let a=clamp(t-45,0,2),b=clamp(t-49,0,6)
  return span*t+16*a*a+64*clamp(t-47,0,2)+64*b-64*b*b/12-span*Math.max(t-57,0)**2/6
 }
 if(wolfMode){
  // Integrate an acceleration ramp followed by three seconds of braking.
  let k=clamp(t-50,0,2)
  return span*t+20*k*k+80*Math.max(t-52,0)-40*Math.max(t-57,0)**2
 }
 return span*(t-Math.max(t-56,0)**2/8)}
const goal=distance(60)
function shape(seed,trail=false){
 let r=random(seed),phase=r()*6,phase2=r()*6
 if(wolfMode){
  const sign=seed%2?1:-1
  function bend(y){
   let t=y/span
   if(trail){
    if(t>=45)return 0
    const wave=(a,b,amp,f)=>amp*Math.sin((t-a)*f)*ease((t-a)/1.7)*ease((b-t)/1.7)
    return sign*(wave(8,15,40,.95)+wave(15,22,51,.86)+wave(22,26,17,.80)+wave(38,45,53,.95))
   }
   if(t>49)return 0
   return sign*(19*Math.sin(t*.64+phase)*ease((48-t)/4)
    +86*Math.sin((t-11)*.92)*ease((t-9)/3)*ease((21-t)/3)
    +54*Math.sin((t-27)*.74)*ease((t-26)/4)*ease((38-t)/4))
  }
  function lane(y){
   const t=y/span
   if(trail)return 64+80*ease(t/9)+13*ease((t-12)/4)-47*ease((t-21)/2)+64*ease((t-25)/2)-16*ease((t-35)/2)-30*ease((t-37)/2)+8*ease((t-38)/2)+42*ease((t-54)/2)
   if(duel)return 64+42*ease(t/10)+55*ease((t-16)/5)-63*ease((t-34)/4)+38*ease((t-40)/3)+46*ease((t-54)/3)
   return 64+57*ease(t/12)+47*ease((t-16)/5)-61*ease((t-35)/3)+74*ease((t-40)/3)
  }
  const pond=trail?{x:bend(32*span),y:32*span,r:53,ry:152,water:true}:{x:bend(24*span),y:24*span,r:53,ry:152,water:true}
  const rocks=(trail?[[15.75,-34,36],[18.40,33,38],[21.0,-32,34]]:[[9,0,18],[16,9,20],[31,-40,28],[32.2,37,26]]).map(([t,x,r])=>({x:bend(t*span)+sign*x,y:t*span,r}))
  // World coordinates are shared by drawing, steering, and solid boundaries.
  function add(kind,t,x,r,dx=0,dy=0){
   const y=distance(t)
   rocks.push({kind,x:bend(y)+sign*x,y,r,dx:dx*sign,dy})
  }
  if(trail){
   // Irregular, mostly small canopies, with traversable gaps. No fixed rows.
   for(const [t,x,r] of [[33.72,-96,17],[34.20,88,19],[35.10,-19,20],[35.62,107,17],[36.15,-105,20],[36.70,30,18],[37.35,105,17],[38.04,-51,18],[39.0,47,16]]){
    let y=distance(t,true)
    rocks.push({tree:true,x:bend(y)+sign*x,y,r})
   }
  }else rocks.push({x:bend(43*span),y:43*span,r:33})
  function cached(fn){
   let samples=Float64Array.from({length:duel?15800:12000},(_,i)=>fn(i-900))
   return y=>{let i=Math.floor(y);return i< -900||i>=samples.length-901?fn(y):mix(samples[i+900],samples[i+901],y-i)}
  }
  return {path:cached(bend),width:cached(lane),boulders:[pond,...rocks],sign,trail}
 }
 function path(y){return (36*Math.sin(y/426+phase)+25*Math.sin(y/263+phase2))*(1-ease((y-goal+1100)/690))}
 function width(y){let t=y/span;return 64+50*ease(t/12)+36*ease((t-16)/10)-19*ease((t-12)/3)*(1-ease((t-16)/4))+31*ease((t-44)/10)}
 const boulders=[{x:0,y:span*32,r:34},{x:21,y:span*33.6,r:26},{x:-46,y:span*41.5,r:35}]
 for(let o of boulders)o.x+=path(o.y)
 return {path,width,boulders}
}
function zoom(t){return 1+1.32*(1-ease(t/19))+.22*(1-ease(t/50))}
const pens=Array.from({length:88},(_,i)=>({x:(i%8-3.5)*43,y:(5-Math.floor(i/8))*44}))
function assignments(list){
 // Minimum total squared distance makes straight paths to the pens uncrossed.
 const n=list.length,u=new Float64Array(n+1),v=u.slice(),p=u.slice(),way=u.slice()
 for(let i=1;i<=n;i++){
  p[0]=i;let j=0,min=u.slice().fill(Infinity),seen=u.slice().fill(0)
  do{seen[j]=1;let a=p[j],b=list[a-1],delta=Infinity,k=0
   for(let z=1;z<=n;z++)if(!seen[z]){
    let g=pens[z-1],d=(b.x-g.x)**2+(b.y-g.y)**2-u[a]-v[z]
    if(d<min[z]){min[z]=d;way[z]=j}
    if(min[z]<delta){delta=min[z];k=z}
   }
   for(let z=0;z<=n;z++)if(seen[z]){u[p[z]]+=delta;v[z]-=delta}else min[z]-=delta
   j=k
  }while(p[j])
  do{let k=way[j];p[j]=p[k];j=k}while(j)
 }
 for(let j=1;j<=n;j++)list[p[j]-1].slot=j-1
}
function shepherd(t,sign){
 let u=clamp((t-53)/3.65)
 return {x:sign*(-52+139*ease(u)+43*Math.sin(u*2*Math.PI)),y:mix(310,-395,u)}
}
function hunter(t,sign,trail=false){
 if(trail&&t>=54.05){
  const h=hunter(54.049999,sign,true),u=clamp((t-54.05)/2.35)
  return {x:mix(h.x,sign*104,ease(u)),y:mix(h.y,-430,ease(u))}
 }
 let u=trail?clamp((t-45)*.64,0,7):clamp(t-50,0,7)
 return {x:sign*(127-203*ease((u-.08)/2.5)+195*ease((u-2.5)/2.1)-167*ease((u-4.6)/2)),
 y:-355+214*ease(u/1.6)+35*Math.sin(u*2.2)-218*ease((u-6)/1.55)}
}
// Local alignment and alarm spread use only previous positions, never the selected target.
function flockMotion(list,t){
 for(let b of list){
  let n=0,vx=0,vy=0,alarm=0
  for(let q of list){
   let dx=q.x-b.x,dy=q.y-b.y
   if(b===q||dx*dx+dy*dy>54*54)continue
   n++;vx+=q.vx;vy+=q.vy;alarm=Math.max(alarm,q.alarm||0)
  }
  b.gx=n?vx/n:b.vx;b.gy=n?vy/n:b.vy
  b.fear=Math.max((b.alarm||0)*(duel?.979:.959),alarm*.83)
 }
}
function deflect(b,o,s){
 const dx=b.x-o.x,dy=b.y+s-o.y,margin=o.r+15
 if(Math.abs(dy)>Math.abs(o.dy)+margin||Math.abs(dx)>Math.abs(o.dx)+margin)return
 const k=clamp((dx*o.dx+dy*o.dy)/(o.dx*o.dx+o.dy*o.dy||1),-1,1)
 const x=dx-o.dx*k,y=dy-o.dy*k,d=Math.sqrt(x*x+y*y)
 if(d>=margin)return
 const push=margin-d
 b.x+=push*x/(d||1)
 b.y+=push*y/(d||1)
}
function simulate(seed,hard=false,runSeed=seed,trail=false){
 const {path,width,boulders,sign}=shape(seed,trail),r=random(runSeed^191719),waves=wolfMode?wolfWaves.slice():[[3,9],[6,13],[10,20],[14,25],[18,31],[22,36],[26,42],[30,48],[34,54],[38,61],[42,68],[46,75],[49,81],[52,88]]
 let flock=[],frames=[],center=path(0)
 let arrivals=[]
 if(trail)for(const [at,n,duration] of [[7,15,2.4],[16,28,2.5],[26,40,2.6]])for(let j=0;j<n;j++){
  const side=at===7?-1:at===16?1:j%2?-1:1
  arrivals.push({f:Math.round((at+j*duration/(n-1))*hz),side,at,j,n})
 }
 let arrival=0
 // Independent seeded choreography: no knowledge of the eventual target.
 const style=random(runSeed^0x93ac57), windows=[[10.4,13.2,0],[19.1,21.5,1],[23.0,24.7,2],[35.0,37.5,0],[40.2,42.5,1],[43.1,44.8,2],[47.2,49.1,0],[50.6,52.3,2],[53.5,54.9,1]].map(([a,b,k])=>{let j=(style()-.5)*.32;return {a:a+j,b:b+j,k,hand:style()<.5?-1:1,ids:null}})
 let active=null
 // Local encounters independent of the future target. Staggered bursts leave quiet gaps.
 const encounterRng=random(runSeed^0x94b438), encounters=[], eventLog=[];let liveEncounters=[]
 const bursts=[11.1,13.4,17.2,21.65,24.9,29.0,34.1,37.7,40.8,44.85,47.8,49.5,52.45,53.55].map((a,i)=>({a:a+encounterRng()*.15,k:i%3,fired:false}))
 function encounter(t,s,z){
  if(t<10||t>=55)return
  for(const e of bursts)if(!e.fired&&t>=e.a){
   e.fired=true
   const eligible=flock.filter(b=>t-b.born>2.1&&Math.abs(b.x-path(s+b.y))<width(s+b.y)-40&&Math.abs(b.y)<205/z-25&&!boulders.some(o=>Math.abs(s+b.y-o.y)<(o.ry||o.r+Math.abs(o.dy||0))+45&&Math.abs(b.x-o.x)<o.r+Math.abs(o.dx||0)+42))
   const choices=[]
   for(const a of eligible){
    const close=eligible.filter(b=>b!==a&&Math.hypot(b.x-a.x,b.y-a.y)<67).sort((b,c)=>Math.hypot(b.x-a.x,b.y-a.y)-Math.hypot(c.x-a.x,c.y-a.y))
    if(close.length>=(e.k===2?3:1))choices.push({a,close,weight:close.length+encounterRng()*3})
   }
   choices.sort((a,b)=>b.weight-a.weight)
   // Different local groups; no coordinated movement across the whole flock.
   const used=new Set()
   for(let g=0;g<3;g++){
    const pick=choices.find(q=>!used.has(q.a)&&q.close.filter(b=>!used.has(b)).length>=(e.k===2?3:1))
    if(!pick)break
    const a=pick.a,others=pick.close.filter(b=>!used.has(b)),group=[a,...others.slice(0,e.k===2?3:1)]
    group.forEach(b=>used.add(b))
    const start=t+g*.24
    function add(kind,b,q,at){
     encounters.push({kind,b,q,at,d:kind===0?.3+encounterRng()*.2:.72+encounterRng()*.22,ratio:.3+encounterRng()*.2,hand:encounterRng()<.5?-1:1,started:false})
    }
    if(e.k===0){
     // Brake the forward member; the trailing one remains autonomous.
     group.sort((b,c)=>c.y-b.y);add(0,group[0],group[1],start)
    }else if(e.k===1)add(1,a,others[0],start)
    else{
     group.sort((b,c)=>c.y-b.y);add(0,group[0],group[1],start)
     add(1,group[1],group[2],start+.39)
     add(1,group[2],group[3],start+.94)
    }
   }
  }
  for(const e of encounters){
   if(e.started||t<e.at)continue
   e.started=true
   // Only trigger if the participants are actually still close, not scripted to meet.
   if(Math.hypot(e.b.x-e.q.x,e.b.y-e.q.y)>80)continue
   e.live=true;e.at=t
   e.heading=Math.atan2(e.b.vx,span+e.b.vy)
   e.hand=Math.sign(e.b.x-e.q.x)||e.hand
   eventLog.push({kind:e.kind,t,ids:[flock.indexOf(e.b),flock.indexOf(e.q)]})
  }
  liveEncounters=encounters.filter(e=>e.live&&t<=e.at+e.d+.18)
 }

 function add(t,x,y,side){
  let bird={dodgeX:0.1,dodgeY:0.1,gx:0.1,gy:0.1,fear:0.0,alarm:0.0,bank:0,merge:0.0,lastX:x,lastY:y,stride:0.0,until:0.0,cruise:0,slot:0,x0:0.0,y0:0.0,x,y,vx:-side*67,vy:r()*35-18,side,born:t,angle:0,next:t+.3+r()*1.4,tx:x-center,ty:y,phase:r()*6,pace:r()*1.1+.75}
  flock.push(bird)
 }
 ;[[-30,29],[20,40],[-3,0],[33,-22],[-26,-41]].forEach(([x,y])=>add(0,center+x,y,0))
 for(let f=0;f<=finish*hz;f++){
  let t=f/hz,s=distance(t,trail),advance=s-distance(t-step,trail),z=zoom(t),H=230/z,cam=path(s)
  if(trail){
   while(arrival<arrivals.length&&arrivals[arrival].f===f){
    let a=arrivals[arrival++],group=a.at===16?(a.j%2?1:-1):a.at===26?a.side:0
    let y=H*(group*.43+(r()-.5)*.68)
    add(t,cam+a.side*(220/z+7+r()*12),y,a.side)
    let b=flock[flock.length-1];b.entry=(a.at===7?.33:a.at===16?group*.34:-a.side*.26)+(r()-.5)*.15
    b.vx=-a.side*154;b.vy=b.entry*150
   }
  }else if(waves.length&&waves[0][0]===t){
   let [,num]=waves.shift(),n=num-flock.length,dir=r()<.5?-1:1
   for(let j=0;j<n;j++){let side=j%2?dir:-dir
    add(t,cam+side*(227/z+r()*28),H*((j+.45+r()*.1)/n*1.48-.8),side)}
  }
  const wolf=wolfMode&&t>=(trail?45:50)&&t<(trail?57:57.55)?hunter(t,sign,trail):null
  const dog=trail&&t>=53&&t<56.65?shepherd(t,sign):null
  if(wolfMode&&t<57)flockMotion(flock,t)
  const dash=duel?(.5-.5*Math.cos(t*2.94+Math.sin(t*3.7)))*ease(t/8):0
  if((duel||trail&&t>=38&&t<55)&&t<57)closePasses(flock,t)
  if(trail){
   active=windows.find(e=>t>=e.a&&t<e.b)||null
   if(active&&active.k===2){
    if(!active.ids){
     let eligible=flock.filter(b=>t-b.born>2.1),anchor=eligible[Math.floor(style()*eligible.length)]
     active.ids=new Set(eligible.sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y)).slice(0,6+Math.floor(style()*5)))
    }
    let x=0,y=0;for(let b of active.ids){x+=b.x;y+=b.y}
    active.x=x/active.ids.size;active.y=y/active.ids.size
   }
  }
  if(trail&&hard)encounter(t,s,z)
  if(f===homeRun*hz){assignments(flock);for(let b of flock){b.x0=b.x;b.y0=b.y}}
  for(let b of flock){
   b.lastX=b.x;b.lastY=b.y
   if(t>=homeRun){
    let g=pens[b.slot],a=wolfMode?1-((60-t)/3)**2.25:ease((t-homeRun)/(60-homeRun))
    b.x=mix(b.x0,g.x,a);b.y=mix(b.y0,g.y,a)
   }else{
    let lane=path(s+b.y),w=Math.min(width(s+b.y)-15,165/z),age=t-b.born
    let vx,vy
    if(hard){
     // Change stride and turn before reaching the edge of the group.
     let x=b.x-lane, y=b.y, u=x/w, v=y/H
     if(!b.cruise||t>=b.next){
      b.next=duel?t+.39+r()*.65:t+.68+r()*1.05
      let bearing=r()*Math.PI*2
      b.cruise=108+63*r()
      b.tx=Math.cos(bearing);b.ty=Math.sin(bearing)
     }
     let strength=.66+.34*ease((t-2)/11)
     let surge=trail?ease((t-45)/1.2)*ease((50-t)/2):Math.max(...[15,35,50,54].map(mark=>ease(1-Math.abs(t-mark)/2.3)))
     let speed=b.cruise*strength*(1+.33*surge)
     let push=Math.sin(t*2.48+b.phase)
     vx=b.tx*speed+28*push
     vy=b.ty*speed+23*Math.cos(t*3.6+b.phase)
     let turbulence=.48+.4*surge
     // Bands of runners cross diagonally in opposite directions.
     vx+=turbulence*110*Math.sin(y/48+t*1.58)
     vy+=turbulence*106*Math.sin(x/43-t*2.05)
     if(b.side&&age<1.12)vx=-b.side*133
     let ax=clamp((Math.abs(u)-.42)/.55),ay=clamp((Math.abs(v)-.43)/.48)
     vx=mix(vx,-Math.sign(u)*speed,ax)
     vy=mix(vy,-Math.sign(v)*speed,ay)
     if(ax>.73)b.tx=-Math.sign(u)*(.7+Math.abs(b.tx)*.28)
     if(ay>.73)b.ty=-Math.sign(v)*(.7+Math.abs(b.ty)*.28)
     if(surge>.2){vx+=-u*surge*58;vy+=-v*surge*53}
     let m=Math.max(1,Math.hypot(vx,vy)/(185+surge*44))
     vx/=m;vy=Math.max(-127,vy/m)
    }else{
    if(t>=b.next){
     b.next=t+1.6+r()*2.7
     b.tx=(r()*2-1)*w;b.ty=(r()*2-1)*H
    }
    let inward=b.side&&age<1.6
    let dx=lane+b.tx-b.x+17*Math.sin(t*1.54+b.phase),dy=b.ty-b.y+26*Math.cos(t*1.23+b.phase)
    vx=inward?-b.side*(58+15*b.pace):clamp(dx*.74,-51,51)*b.pace
    vy=clamp(dy*.54,-43,43)*b.pace
    }
    if(wolfMode){
     let x=b.x-lane
     // Keep the entire pack moving with the bend and shorten the inside stride.
     let road=(path(s+b.y+32)-path(s+b.y-32))/64
     let curve=(path(s+b.y+64)-2*lane+path(s+b.y-64))/4096
     let draft=.12+.1*Math.sin(t*1.67+b.phase)
     vx=mix(vx,b.gx,draft)+road*128
     vy=mix(vy,b.gy,draft)-clamp(curve*x*119,-62,62)
     if(trail&&t>27.8&&t<34){
      let pond=boulders[0],front=pond.y-pond.ry-(s+b.y)
      if(front<355&&front>-2*pond.ry-15){
       if(!b.bank)b.bank=Math.sign(b.x-pond.x)||1
       const bankX=pond.x+b.bank*(pond.r+42)
       vx=mix(vx,clamp((bankX-b.x)*2.6,-172,172),.79*ease((355-front)/175))
      }
     }
     if(trail&&t>32&&t<35.5&&b.bank&&s+b.y>boulders[0].y+boulders[0].ry+32){
      if(!b.merge)b.merge=t
      vx=mix(vx,clamp(-b.bank*125,-125,125),.64*ease((t-b.merge)/.6)*ease((b.merge+2-t)/.7))
     }
     if(!trail&&t>19&&t<27){
      let front=24*span-(s+b.y)
      if(front<415&&front>0&&Math.abs(b.x-boulders[0].x)<94){
       if(!b.bank)b.bank=Math.sign(b.x-boulders[0].x)||1
       vx=mix(vx,(boulders[0].x+b.bank*106-b.x)*3.2,.85*ease((415-front)/180))
      }
     }
     if(!trail&&t>25&&t<30&&b.bank){
      if(!b.merge&&s+b.y>24*span+180)b.merge=t
      if(b.merge)vx=mix(vx,-b.bank*181,.87*ease((t-b.merge)/.45)*ease((b.merge+1.48-t)/.4))
     }
     if(!trail&&t>40&&t<43)vx+=Math.sign(x)*53*ease((t-40)/1.6)
     if(!b.stride||t>b.until){
      b.stride=r()<.26?-.72:r()<.47?1.15:.08
      b.until=t+.42+r()*1.22
     }
     vy+=b.stride*89
     vx*=1.28;vy*=1.22
     if(trail&&t>=38&&t<55){
      // Local shoulder passes, not extra constant running speed.
      let gain=.45*ease((t-38)/1.2)*ease((55-t)/2.0)+.42*ease((t-45)/1.2)*ease((50-t)/2)
      const base=Math.hypot(vx,vy)
      vx+=clamp(b.dodgeX*gain,-55,55)+35*gain*Math.sin(b.y/44+t*1.35)
      vy+=clamp(b.dodgeY*gain,-48,48)+45*gain*Math.sin(x/38-t*1.65)
      let cap=Math.max(1,Math.hypot(vx,vy)/Math.max(base,45))
      vx/=cap;vy/=cap
     }
     if(!trail&&t>=44){
      // Accelerate across neighbouring lines, then spread back into the last straight.
      let drift=Math.sin(t*2.53+(b.y/51))
      vx+=104*drift
      vy+=87*Math.sin((b.x/54)-t*2.13)
     }
     if(trail&&active&&age>2.1){
      // Change only bearing, not the magnitude of the existing desired velocity.
      const u=(t-active.a)/(active.b-active.a),env=ease(u/.23)*ease((1-u)/.24),hand=active.hand
      let dx=0,dy=0
      if(active.k===0){
       let band=Math.sin(b.y/48+active.a*.83)>0?1:-1
       dx=band*hand;dy=.55*Math.sin(b.phase+active.a)
      }else if(active.k===1){
       let band=Math.sin(b.phase*2+active.a)>0?1:-1
       dx=band*hand*(u<.48?1:Math.cos(Math.PI*(u-.48)/.52));dy=.38*Math.cos(b.phase)
      }else if(active.ids.has(b)){
       let x=b.x-active.x,y=b.y-active.y
       dx=-hand*y*.82-x*.16;dy=hand*x*.65-y*.12
      }
      let d=Math.hypot(dx,dy),speed=Math.hypot(vx,vy)
      if(d>.01&&speed>0){
       const k=env*(active.k===2?.91:.79)
       vx=mix(vx,speed*dx/d,k);vy=mix(vy,speed*dy/d,k)
       const cap=Math.max(1,Math.hypot(vx,vy)/speed);vx/=cap;vy/=cap
      }
     }
     if(trail&&b.side&&age<2.05){
      // Keep incoming diagonal momentum until past the center of the pack.
      let front=boulders[0].y-boulders[0].ry-(s+b.y)
      let force=(1-ease((age-1.35)/.7))*ease((b.side*(b.x-lane)+55)/65)*(t>27.8?ease((front-30)/250):1)
      vx=mix(vx,-b.side*166,force)
      vy=mix(vy,b.entry*155,force*.85)
     }
     if(dog){
      let ahead=shepherd(t+.32,sign),dx=b.x-ahead.x,dy=b.y-ahead.y,dist=Math.hypot(dx,dy*.70)
      let k=ease((148-dist)/102)
      vx+=k*(Math.sign(dx)||1)*147
      vy+=k*40*clamp(dy/55,-1,1)
     }
     if(wolf){
      let dx=b.x-wolf.x,dy=b.y-wolf.y,dist=Math.hypot(dx,dy)
      b.alarm=Math.max(b.fear,ease((217-dist)/160))
      let alarmScale=trail?(1-.78*ease((t-49)/4))*ease((56-t)/2):1
      vx+=b.alarm*231*clamp(dx/60,-1,1)*alarmScale
      vy+=b.alarm*116*clamp((dy+49)/70,.15,1)*alarmScale
      if(dist<70)vx+=(Math.sign(dx)||1)*156*alarmScale
     }
     if(duel){
      let k=ease((t-1)/8), gain=1+k*(.19+.56*dash)
      let kick=Math.sin(5.4*t+b.phase*3)
      // Local tangential steering breaks straight-line predictions without an identity switch.
      vx=gain*vx+k*(b.dodgeX+kick*68)
      vy=gain*vy+k*(b.dodgeY+Math.cos(t*4.6+b.phase)*94)
      let lateral=Math.abs(x)/w, forward=Math.abs(b.y)/H
      if(age>1.15){
       vx-=x*k*(.46+dash*.23)
       vy-=b.y*k*(.65+dash*.41)
       if(lateral>.83)vx=mix(vx,-Math.sign(x)*207,clamp((lateral-.83)*6))
       if(forward>.78)vy=mix(vy,-Math.sign(b.y)*186,clamp((forward-.78)*5))
      }
      let cap=246+dash*97,hyp=Math.max(1,Math.hypot(vx,vy)/cap)
      vx/=hyp;vy=clamp(vy/hyp,t>=52?-245:-195,303)
     }else vy=clamp(vy,t>=52?-190:-138,218)
    }
    for(let o of boulders){
     if(o.water)continue
     let ahead=o.y-s-b.y,dist=b.x-o.x
     if(o.kind){
      const half=Math.abs(o.dx)+o.r,limit=half+31,lead=o.kind==='log'?340:204
      if(ahead> -40&&ahead<lead&&Math.abs(dist)<limit+15){
       const side=Math.sign(dist)||1
       const desired=side*limit
       const weight=ease((lead-ahead)/(lead*.66))*ease((ahead+40)/36)*ease((limit+15-Math.abs(dist))/19)
       vx=mix(vx,clamp((desired-dist)*5,-196,196),weight)
      }
      continue
     }
     if(trail&&ahead> -o.r&&ahead<310&&Math.abs(dist)<o.r+42){
      const side=Math.sign(dist)||1,desired=side*(o.r+35)
      let weight=.85*ease((310-ahead)/180)*ease((o.r+42-Math.abs(dist))/24)
      vx=mix(vx,clamp((desired-dist)*3,-182,182),weight)
     }else if(!trail&&ahead<180&&ahead>0&&Math.abs(dist)<o.r+27)vx+=Math.sign(dist||1)*(1-ahead/180)*106
    }
    if(trail&&hard&&age>2.1&&t>=10&&t<55){
     for(const e of liveEncounters){
      if(!e.live||t<e.at||t>e.at+e.d+.18||(e.b!==b&&e.q!==b))continue
      const u=t-e.at
      const strength=ease(u/.11)*ease((e.d+.18-u)/.18)
      // Work in forward world velocity (the camera advances at the unchanged cruise).
      // Never increase the current command magnitude; obey existing component limits.
      const forward=Math.max(0,span+vy),speed=Math.hypot(vx,forward)
      if(e.kind===0&&e.b===b){
       const k=1-strength*(1-e.ratio)
       vx*=k;vy=forward*k-span
      }else if(e.kind===1){
       const heading=e.b===b?clamp(e.heading+e.hand*1.12*ease(u/.28),-1.35,1.35):e.heading
       let nx=speed*Math.sin(heading),ny=speed*Math.cos(heading)
       vx=mix(vx,nx,strength*.82);vy=mix(forward,ny,strength*.82)-span
      }
      vx=clamp(vx,-211,211);vy=clamp(vy,t>=52?-190:-138,218)
     }
    }
    b.vx+=(duel?.218:hard?.22:.106)*(vx-b.vx);b.vy+=(duel?.201:hard?.2:.096)*(vy-b.vy)
    if(hard){let max=duel?324:211;b.vx=clamp(b.vx,-max,max)}
    b.x+=step*b.vx;b.y+=step*b.vy
   }
  }
  // Elliptical separation, walls and rocks in the same world as the ground.
  let sep=duel?19.5:wolfMode?23.6:hard?24:26,aspect=hard?.865:.79
  for(let pass=0;pass<(trail?14:wolfMode?9:hard?8:6);pass++){
   for(let i=0;i<flock.length;i++){
    let b=flock[i]
    for(let j=0;j<i;j++){
     let q=flock[j],x=b.x-q.x,y=(b.y-q.y)*aspect
     if(Math.abs(x)>26||Math.abs(y)>26)continue
     let d=x*x+y*y
     if(d<sep*sep){let k=(sep/Math.sqrt(d||.0001)-1)*.502
      b.x+=x*k;b.y+=y*k/aspect;q.x-=x*k;q.y-=y*k/aspect}
    }
    b.y=clamp(b.y,duel?Math.max(-H,b.lastY-advance):-H,H)
    let c=path(s+b.y),w=width(s+b.y)-14
    let grow=b.side?Math.max(0,1-(t-b.born)/2.1)*155:0
    b.x=clamp(b.x,Math.max(c-w,cam-196/z+15)-grow,Math.min(c+w,cam+196/z-15)+grow)
    for(let o of boulders){
     if(o.kind){deflect(b,o,s);continue}
     let x=b.x-o.x,y=b.y+s-o.y,d=x*x+y*y
     if(o.water){
      if(Math.abs(y)<o.ry+15){
       let bound=(o.r+14)*Math.sqrt(Math.max(0,1-(y/(o.ry+15))**2))
       if(Math.abs(x)<bound){
        if(duel&&Math.abs(y)>132){
         let far=(o.ry+15)*Math.sqrt(1-(x/(o.r+14))**2)
         b.y=o.y-s+Math.sign(y)*far
         b.x+=Math.sign(x||1)*Math.min(1.35,bound-Math.abs(x))
        }else b.x=o.x+(Math.sign(x)||1)*bound
       }
      }
      continue
     }
     if(d<(o.r+18)**2){let k=(o.r+18)/Math.sqrt(d||.001);b.x=o.x+x*k;b.y=o.y-s+y*k}
    }
    if(dog){
     let dx=b.x-dog.x,dy=b.y-dog.y
     if((dx/27)**2+(dy/44)**2<1){
      let reach=27*Math.sqrt(Math.max(0,1-(dy/44)**2))
      b.x=dog.x+(Math.sign(dx)||1)*reach
     }
    }
    if(wolf){
     let dx=b.x-wolf.x,dy=b.y-wolf.y
     if(Math.abs(dx)<31&&Math.abs(dy)<49){
      let h=49*Math.sqrt(1-(dx/31)**2)
      let theta=Math.atan2(dy/49,dx/31)
      b.x=wolf.x+31*Math.cos(theta)
      b.y=wolf.y+49*Math.sin(theta)
     }
    }
   }
  }
  if(duel&&t<homeRun){
   for(let b of flock){
    let dx=b.x-b.lastX,dy=b.y-b.lastY
    let maxStep=7.1,d=Math.hypot(dx,dy)
    if(d>maxStep){b.x=b.lastX+dx*maxStep/d;b.y=b.lastY+dy*maxStep/d}
   }
  }
  if(t<homeRun)for(let b of flock)b.y=Math.max(b.lastY-(duel?advance:span*step*.94),b.y)
  if(t>38&&t<55)for(const b of flock)for(const o of boulders)if(o.kind)deflect(b,o,s)
  if(dog)for(const b of flock){
   let dy=b.y-dog.y,dx=b.x-dog.x
   if(Math.abs(dy)<44){
    const reach=27*Math.sqrt(1-(dy/44)**2)
    if(Math.abs(dx)<reach)b.x=dog.x+(Math.sign(dx)||1)*reach
   }
  }
  let frame=new Float32Array(flock.length*3)
  flock.forEach((b,i)=>{
   b.angle=mix(b.angle,clamp(Math.atan2((b.x-b.lastX)*hz,Math.max(45,span+(b.y-b.lastY)*hz)),-.9,.9),.26)
   frame[i*3]=b.x;frame[i*3+1]=b.y;frame[i*3+2]=b.angle
  })
  frames.push(frame)
 }
 return {frames,slots:flock.map(b=>b.slot),flock,path,width,boulders,eventLog}
}

// Keep heading through a gap or veer along a neighbour's shoulder.
// All runners follow the same rules. The race is generated before the target is chosen.
function closePasses(list,t){
 for(let b of list){b.dodgeX=0;b.dodgeY=0}
 for(let i=0;i<list.length;i++){
  let b=list[i]
  for(let j=0;j<i;j++){
   let a=list[j],x=b.x-a.x,y=b.y-a.y
   if(Math.abs(x)>38||Math.abs(y)>38)continue
   let d=Math.hypot(x,y)
   if(!d||d>38)continue
   let along=(b.vx-a.vx)*x+(b.vy-a.vy)*y
   if(along>1000)continue
   let hand=Math.sign((b.vy-a.vy)*x-(b.vx-a.vx)*y)||1
   let impulse=hand*clamp((38-d)/14)*125/d
   b.dodgeX-=y*impulse;b.dodgeY+=x*impulse
   a.dodgeX+=y*impulse;a.dodgeY-=x*impulse
  }
 }
}
function rankRace(frames,path){
 // Extrapolate the last 1/6 second of motion, look 1/6 second ahead.
 const pos=frames.map((f,i)=>{
  let t=i/hz,c=path(distance(t)),z=zoom(t),p=new Float32Array(f.length)
  for(let j=0;j<f.length;j+=3){p[j]=(f[j]-c)*z;p[j+1]=f[j+1]*z}
  return p
 })
 return [0,1,2,3,4].map(id=>{
  let i=id*3,events=[],risk=0,last=-hz,min=1e6,L=hz/6
  for(let k=L;k<57*hz-L;k+=hz/30){
   const now=pos[k],past=pos[k-L],next=pos[k+L],z=zoom(k/hz)
   const x=2*now[i]-past[i],y=2*now[i+1]-past[i+1]
   let miss=Math.hypot(x-next[i],y-next[i+1])/z,best=Infinity,other=-1
   for(let j=0;j<now.length;j+=3)if(i!==j){
    let distanceNow=Math.hypot(now[i]-now[j],now[i+1]-now[j+1])/z
    min=Math.min(min,distanceNow)
    if(distanceNow>33)continue
    let d=Math.hypot(x-next[j],y-next[j+1])/z
    if(d<best){best=d;other=j/3}
   }
   if(k-last>=hz/2&&best<15&&miss>best+8){
    let severity=Math.min(42,miss-best)
    events.push({t:k/hz,other,severity});last=k;risk+=(.6+severity/38)*(k>45*hz?1.45:1)
   }
  }
  return {id,events,risk,min}
 }).sort((a,b)=>b.risk-a.risk)
}


// Evaluate the five initial sheep, without changing any trajectory.
function rankTrial(w){
 const scores=[]
 for(let id=0;id<5;id++){
  let i=id*3,score=0,contacts=0,last=-100,chain=0,minStart=Infinity,margin=Infinity,unsafe=0,prevAngle=0
  for(let f=3;f<57*hz-6;f+=3){
   let t=f/hz,a=w.frames[f],p=w.frames[f-3],n=w.frames[f+6],x=a[i],y=a[i+1],z=zoom(t)
   let dx=x-p[i],dy=y-p[i+1],near=0,cross=0,closest=Infinity,swap=0,pass=0
   const ex=x+dx*2,ey=y+dy*2,miss=Math.hypot(ex-n[i],ey-n[i+1])
   const old=w.frames[Math.max(0,f-9)],before=Math.hypot(p[i]-old[i],p[i+1]-old[i+1]+span*.2)/2
   const current=Math.hypot(dx,dy+span*.1)
   for(let j=0;j<a.length;j+=3)if(j!==i){
    let d=Math.hypot(x-a[j],(y-a[j+1])*.865)
    closest=Math.min(closest,d)
    if(d<42){near++;if(j<p.length){
     let px=p[i]-p[j],py=p[i+1]-p[j+1],nx=n[i]-n[j],ny=n[i+1]-n[j+1]
     let turn=Math.abs(Math.atan2(px*ny-py*nx,px*nx+py*ny))
     if(turn>.30&&d<34)cross++
     if(d<42&&j<n.length&&miss>9&&Math.hypot(ex-n[j],ey-n[j+1])+5<miss)swap++
     if(d<40&&before>8&&current<before*.58&&py>0&&ny<0)pass++
    }}
   }
   if(t<3){minStart=Math.min(minStart,closest);margin=Math.min(margin,200-Math.abs(x-w.path(distance(t,true)))*z,252-Math.abs(y)*z);continue}
   if(closest<10||Math.hypot(dx,dy)>75)unsafe++
   if(t<10||t>55)continue
   let angle=Math.atan2(dx,dy+span*.1),change=Math.abs(Math.atan2(Math.sin(angle-prevAngle),Math.cos(angle-prevAngle)));prevAngle=angle
   if(near>=3)score+=.09*(near-2)
   if((cross||swap||pass)&&f-last>=9){
    chain=f-last<42?chain+1:0;last=f;contacts++;
    score+=(1+Math.min(3,cross)*.35+Math.min(4,chain)*.52+change*.55+Math.min(2,swap)*1.8+Math.min(2,pass)*1.6)*(t>=45?1.5:1)
   }
  }
  scores.push({id,score,contacts,minStart,margin,unsafe})
 }
 return scores.sort((a,b)=>b.score-a.score)
}
