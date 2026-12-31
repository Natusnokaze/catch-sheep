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
  return span*t+8*a*a+32*clamp(t-47,0,2)+32*b-32*b*b/12-span*Math.max(t-57,0)**2/6
 }
 if(wolfMode){
  // Integrate an acceleration ramp followed by three seconds of braking.
  let k=clamp(t-50,0,2)
  return span*t+20*k*k+80*Math.max(t-52,0)-40*Math.max(t-57,0)**2
 }
 return span*(t-Math.max(t-56,0)**2/8)}
const goal=distance(60)
function shape(seed,trail=false,third=false){
 if(third)return shapeThird(seed)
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
// Third stage uses the same camera advance and 30 Hz engine, with a new world.
function shapeThird(seed){
 const sign=seed%2?1:-1
 const wave=(t,a,b,am,f)=>am*Math.sin((t-a)*f)*ease((t-a)/1.6)*ease((b-t)/1.6)
 function bend(y){let t=y/span;return sign*(wave(t,0,10,38,.82)+wave(t,10,20,35,.99)+wave(t,20,30,20,.62)+wave(t,30,38,26,.91))}
 function lane(y){let t=y/span;return 65+107*ease(t/7)+10*ease((t-20)/3)-6*ease((t-38)/3)+10*ease((t-54)/2)}
 function cached(fn){let a=Float64Array.from({length:12000},(_,i)=>fn(i-900));return y=>{let i=Math.floor(y);return i< -900||i>=11099?fn(y):mix(a[i+900],a[i+901],y-i)}}
 const boulders=[]
 function add(t,x,r,ry=0,tree=false){let y=distance(t,true);boulders.push({x:bend(y)+sign*x,y,r,...(ry?{water:true,ry}:{}),...(tree?{tree:true}:{})})}
 add(25,0,29,125) // fork: the two clear banks reunite past the long island
 for(let [t,x,r] of [[10.8,-29,22],[14.9,-34,22],[18.7,38,23]])add(t,x,r)
 add(32.8,-82,25,62);add(36.2,82,25,65)
 for(let [t,x,r] of [[30.1,82,14],[33.3,35,13],[37.8,96,14]])add(t,x,r,0,true)
 return {path:cached(bend),width:cached(lane),boulders,sign,trail:true,third:true}
}
const pensThird=Array.from({length:128},(_,i)=>({x:(i%8-3.5)*43,y:(7.5-Math.floor(i/8))*32}))
// All third-stage animal routes are pure continuous functions of time; replay uses the exact same paths.
const springHunts=[
 {at:7,dog:9,end:11.25,side:-1,route:0},
 {at:17,dog:19,end:21.25,side:1,route:0},
 {at:31,dog:34,end:36.15,side:-1,route:1},
 ...Array.from({length:6},(_,i)=>({at:47,dog:51,end:54.9,side:i%2?1:-1,route:i<2?0:i<4?1:2,i}))
]
function paradeRoute(points,u){
 const n=points.length-1,f=clamp(u)*n,j=Math.min(n-1,Math.floor(f)),v=f-j
 // Cubic Hermite with centered tangent makes direction continuous at each waypoint.
 const A=points[Math.max(0,j-1)],B=points[j],D=points[j+1],E=points[Math.min(n,j+2)],v2=v*v,v3=v2*v
 return {x:(2*v3-3*v2+1)*B[0]+(v3-2*v2+v)*.36*(D[0]-A[0])+(-2*v3+3*v2)*D[0]+(v3-v2)*.36*(E[0]-B[0]),
 y:(2*v3-3*v2+1)*B[1]+(v3-2*v2+v)*.36*(D[1]-A[1])+(-2*v3+3*v2)*D[1]+(v3-v2)*.36*(E[1]-B[1])}
}
function springChase(h,t){
 const big=h.at===47,k=h.side,i=h.i??0,u=clamp((t-h.at)/(h.dog-h.at+1.15))
 const Z=zoom(h.at),H=230/Z,W=196/Z
 const pts=h.route===0?(big?[[k*145,-H-32],[k*105,-42],[k*112,51],[k*112,112]]:[[k*(W*.72),-H-26],[k*(W*.67),-H*.55],[k*(W*.44),-18],[k*12,23]]):
 h.route===1?[[k*(W+37),big?60:12],[k*(W*.83),big?18:11],[k*101,big?-38:-8],[k*(big?73:-42),big?-35:35]]:
 [[k*40,-H-35],[k*36,-H*.9],[k*31,-160],[k*36,-104]]

 return paradeRoute(pts,u)
}
function springWolf(h,t){
 if(t<h.at||t>=h.end)return null
 const flee=h.dog+1.15
 if(t<=flee)return springChase(h,t)
 const p=springChase(h,flee),k=h.side,u=(t-flee)/(h.end-flee)
 const exitLane=h.at===47?(h.route===0?116:h.route===1?73:30):85
 return paradeRoute([[p.x,p.y],[k*exitLane,p.y-72],[k*exitLane,-285],[k*(exitLane+65),-425]],u)
}
function springDog(h,t){
 if(t<h.dog||t>=h.end)return null
 const k=h.side,big=h.at===47,i=h.i??0,meet=h.dog+1.15,p=springChase(h,meet),a=clamp((t-h.dog)/1.15)
 if(t<=meet){
  const sx=big?(i<2?k*230:i<4?k*135:k*22):-k*207,sy=230/zoom(h.dog)+42
  return paradeRoute([[sx,sy],[mix(sx,p.x,.44),mix(sy,p.y,.48)],[p.x-k*10,p.y+42]],a)
 }
 const u=(t-meet)/(h.end-meet),w=springWolf(h,Math.min(t,h.end-.001))
 if(!w)return null
 return {x:w.x-k*10*(1-u),y:w.y+42*(1-u)+31*u}
}
const springCrossings=[
 {kind:'deer',at:13,end:15.65,side:-1,y:-42},{kind:'deer',at:13.38,end:16.1,side:-1,y:35},
 {kind:'boar',at:23,end:25.7,side:1,y:10},
 {kind:'deer',at:38,end:40.8,side:-1,y:-96},{kind:'deer',at:38.48,end:41.18,side:1,y:46},{kind:'deer',at:39,end:41.85,side:-1,y:104},
 {kind:'boar',at:42,end:44.85,side:1,y:-75},{kind:'boar',at:42.8,end:45.6,side:-1,y:60}
]
function springCross(h,t){
 if(t<h.at||t>=h.end)return null
 const u=(t-h.at)/(h.end-h.at),k=h.side,y=h.y
 return {x:mix(k*285,-k*285,u),y:y+((h.kind==='deer'?105:45)*(u-.5))+Math.sin(u*Math.PI)*k*27}
}
function springAnimals(t){
 const all=[]
 function add(kind,id,fn,desc){
  const p=fn(desc,t);if(!p)return
  const q=fn(desc,t+.008)||p,prev=fn(desc,t-.008)||p,dx=q.x-prev.x,dy=q.y-prev.y,rot=Math.atan2(dx,dy)
  const long=kind==='wolf'?29:kind==='dog'?30:kind==='deer'?25:23,short=kind==='wolf'?19:kind==='dog'?17:kind==='deer'?15:20
  all.push({...p,kind,id,rot,rx:Math.hypot(short*Math.cos(rot),long*Math.sin(rot)),ry:Math.hypot(long*Math.cos(rot),short*Math.sin(rot))})
 }
 springHunts.forEach((h,i)=>{add('wolf',i,springWolf,h);add('dog',i,springDog,h)})
 springCrossings.forEach((h,i)=>add(h.kind,i,springCross,h))
 return all
}
function thirdWolves(t){return springAnimals(t).filter(a=>a.kind==='wolf')}
function zoom(t){return 1+1.32*(1-ease(t/19))+.22*(1-ease(t/50))}
const pens=Array.from({length:88},(_,i)=>({x:(i%8-3.5)*43,y:(5-Math.floor(i/8))*44}))
function assignments(list,penList=pens){
 // Minimum total squared distance makes straight paths to the pens uncrossed.
 const n=list.length,u=new Float64Array(n+1),v=u.slice(),p=u.slice(),way=u.slice()
 for(let i=1;i<=n;i++){
  p[0]=i;let j=0,min=u.slice().fill(Infinity),seen=u.slice().fill(0)
  do{seen[j]=1;let a=p[j],b=list[a-1],delta=Infinity,k=0
   for(let z=1;z<=n;z++)if(!seen[z]){
    let g=penList[z-1],d=(b.x-g.x)**2+(b.y-g.y)**2-u[a]-v[z]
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
function localIndex(list,r){const bins=new Map();for(const b of list){const k=Math.floor(b.x/r)*128+Math.floor(b.y/r);let cell=bins.get(k);if(!cell)bins.set(k,cell=[]);cell.push(b)}return b=>{let x=Math.floor(b.x/r),y=Math.floor(b.y/r),out=[];for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const q of bins.get(i*128+j)||[])out.push(q);return out}}
function flockMotion(list,t,third=false){
 const around=third?localIndex(list,54):null
 for(let b of list){
  let n=0,vx=0,vy=0,alarm=0
  for(let q of (around?around(b):list)){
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
function simulate(seed,hard=false,runSeed=seed,trail=false,third=false){
 const penList=third?pensThird:pens,scale=third?.92:1
 const {path,width,boulders,sign}=shape(seed,trail,third),r=random(runSeed^191719),waves=wolfMode?wolfWaves.slice():[[3,9],[6,13],[10,20],[14,25],[18,31],[22,36],[26,42],[30,48],[34,54],[38,61],[42,68],[46,75],[49,81],[52,88]]
 let flock=[],frames=[],center=path(0)
 let arrivals=[]
 if(trail)for(const [at,n,duration] of (third?[[6,15,2.4],[13,28,2.5],[20,36,2.6],[27,44,2.7]]:[[7,15,2.4],[16,28,2.5],[26,40,2.6]]))for(let j=0;j<n;j++){
  const side=third?(at===6?-1:at===13?1:at===20?(j%3?-1:1):(j%2?-1:1)):at===7?-1:at===16?1:j%2?-1:1
  arrivals.push({f:Math.round((at+j*duration/(n-1))*hz),side,at,j,n})
 }
 let arrival=0
 const alarmRng=random(runSeed^0x1276cda9),panicClasses=Array.from({length:128},(_,i)=>i<19?.8:i<45?1:i<90?1.3:1.5)
 if(third)for(let i=panicClasses.length-1;i>0;i--){let j=Math.floor(alarmRng()*(i+1));[panicClasses[i],panicClasses[j]]=[panicClasses[j],panicClasses[i]]}

 // Persistent independent route intentions, seeded separately from births and map.
 // Neither trajectory decisions nor collision avoidance know which sheep will be selected.
 const routeRng=random(runSeed^0x95a8e7),weaveRng=random(runSeed^0x9511c3),crossLog=[]
 const region=(x,c,w)=>clamp(Math.floor((x-c+w)/(2*w)*5),0,4)
 const routeGain=1.0, panicGain=1.0, avoidanceGain=.78
 function plan(b,t,f,s,z,lane,w){
  if(!b.routeAt)b.routeAt=Math.max(2.2,b.born+2.12)+routeRng()*2
  if(t>=b.routeAt&&t<53){
   if(b.routeEvent)b.routeEvent.end=f-1
   const start=region(b.x,lane,w),options=[]
   for(let j=0;j<5;j++)if(Math.abs(j-start)>=2&&Math.abs(j-start)<=3)options.push(j)
   let goal=routeRng()<.15||!options.length?start:options[Math.floor(routeRng()*options.length)]
   // Normal route: half of the long traverse, preserving independent intent.
   const fraction=(third?t>=47&&t<51:t>=45&&t<49)?1:.5
   const actual=goal===start?start:start+(goal-start)*fraction
   goal=clamp(Math.round(actual),0,4)
   const duration=2+routeRng()*1.65
   b.routeAt=t+duration;b.routeGoal=actual;b.routeLong=actual!==start
   b.routeEvent={id:b.id,start,goal,f,end:Math.round((t+duration)*hz)-1}
   crossLog.push(b.routeEvent)
   b.lanePace=(routeRng()-.5)*275;b.routePhase=routeRng()*Math.PI*2
   b.turnHand=routeRng()<.5?-1:1
  }
  return b.routeGoal===undefined?b.x:lane+w*(-.8+b.routeGoal*.4)
 }
 // Predict immediate path intersections using the previous frame. Steering is tangential
 // and bounded; the final separation solver remains in force for all sheep and terrain.
 function avoid(b,vx,vy,near,goalX,panic){
  let ax=0,ay=0,brake=0,closest=null,closestDist=Infinity
  for(let q of near){
   const dx=q.x-b.snapX,dy=q.y-b.snapY,rx=vx-q.vx,ry=vy-q.vy,dd=dx*dx+dy*dy
   if(dd<closestDist&&dd<43*43){closestDist=dd;closest={dx,dy,rx,ry}}
   const rel=rx*rx+ry*ry,hit=clamp((dx*rx+dy*ry)/Math.max(1,rel),0,.32)
   const px=dx-rx*hit,py=dy-ry*hit,miss=Math.hypot(px,py*.865)
   if(miss>27||dx*rx+dy*ry<=0||dd>68*68)continue
   const k=avoidanceGain*ease((27-miss)/16)*ease((.36-hit)/.25)
   // If traversing, preserve the lateral intention and choose the available fore/aft gap.
   if(Math.abs(goalX-b.snapX)>24){
    const turn=Math.abs(dy)>3?-Math.sign(dy):b.turnHand||1
    ay+=turn*115*k
    if(Math.abs(dy)<12)brake=Math.max(brake,.08*k)
   }else{
    ax-=Math.sign(dx||b.turnHand||1)*52*k
    ay-=Math.sign(dy||1)*48*k
    brake=Math.max(brake,.16*k)
   }
  }
  if(closest){
   const {dx,dy,rx,ry}=closest,d=Math.sqrt(closestDist)
   if(d>0&&dx*rx+dy*ry> -920){
    // Pick a tangential passing side that progresses toward the destination.
    // Reciprocal tangent: both sheep choose their current passing side using relative velocity.
    const cross=dx*ry-dy*rx
    let hand=Math.abs(cross)>280?Math.sign(cross):Math.sign(-dy*(goalX-b.snapX))||b.turnHand||1
    if(panic)hand=Math.sign(cross)||b.turnHand||1
    const k=ease((43-d)/14)*(panic?1:.92)
    ax+=-dy/d*hand*(panic?190:128)*k
    ay+=dx/d*hand*(panic?210:148)*k
   }
  }
  return [vx*(1-brake)+clamp(ax,-145,145),vy+clamp(ay,-185,185)]
 }
 function add(t,x,y,side){
  let bird={dodgeX:0.1,dodgeY:0.1,gx:0.1,gy:0.1,fear:0.0,alarm:0.0,bank:0,merge:0.0,lastX:x,lastY:y,stride:0.0,until:0.0,cruise:0,slot:0,x0:0.0,y0:0.0,x,y,vx:-side*67,vy:r()*35-18,side,born:t,angle:0,next:t+.3+r()*1.4,tx:x-center,ty:y,phase:r()*6,pace:r()*1.1+.75}
  if(trail&&side){
   // Choose a clear offscreen entry slot rather than resolving born-on-top by a visible jump.
   const available=(x,y)=>flock.every(q=>Math.hypot(x-q.x,(y-q.y)*.865)>=24.2*scale)
   if(!available(x,y)){
    let done=false
    for(let offset=1;offset<=6&&!done;offset++)for(let dy of [offset*28,-offset*28]){
     if(available(x,y+dy)){bird.y=bird.lastY=y+dy;done=true;break}
    }
    if(!done){for(let offset=1;offset<=8;offset++)if(available(x+side*offset*25,y)){bird.x=bird.lastX=x+side*offset*25;break}}
   }
  }
  if(trail){bird.id=flock.length;bird.panicDelay=routeRng()*.8;bird.panicType=routeRng();bird.panicHand=routeRng()<.5?-1:1;bird.routePhase=routeRng()*6;}
  if(third){bird.springPace=panicClasses[flock.length];bird.springDelay=alarmRng()*.6;bird.springDuration=1+alarmRng()*1.5;bird.springHand=alarmRng()<.5?-1:1;}
  flock.push(bird)
 }
 ;[[-30,29],[20,40],[-3,0],[33,-22],[-26,-41]].forEach(([x,y])=>add(0,center+x,y,0))
 for(let f=0;f<=finish*hz;f++){
  let t=f/hz,s=distance(t,trail),advance=s-distance(t-step,trail),z=zoom(t),H=230/z,cam=path(s)
  if(trail){
   while(arrival<arrivals.length&&arrivals[arrival].f===f){
    let a=arrivals[arrival++],group=third?(a.at===6?.32:a.at===13?(a.j%2?1:-1):a.at===20?-a.side*.7:a.side*.8):a.at===16?(a.j%2?1:-1):a.at===26?a.side:0
    let y=H*(group*.43+(r()-.5)*.68)
    add(t,cam+a.side*(220/z+7+r()*12),y,a.side)
    let b=flock[flock.length-1];b.entry=(third?group*.4:a.at===7?.33:a.at===16?group*.34:-a.side*.26)+(r()-.5)*.15
    b.vx=-a.side*154;b.vy=b.entry*150
   }
  }else if(waves.length&&waves[0][0]===t){
   let [,num]=waves.shift(),n=num-flock.length,dir=r()<.5?-1:1
   for(let j=0;j<n;j++){let side=j%2?dir:-dir
    add(t,cam+side*(227/z+r()*28),H*((j+.45+r()*.1)/n*1.48-.8),side)}
  }
  const aheadAnimals=third?springAnimals(t+.18):[]
  const wolf=third?null:wolfMode&&t>=(trail?45:50)&&t<(trail?57:57.55)?hunter(t,sign,trail):null
  const dog=!third&&trail&&t>=53&&t<56.65?shepherd(t,sign):null
  if(wolfMode&&t<57)flockMotion(flock,t,third)
  const dash=duel?(.5-.5*Math.cos(t*2.94+Math.sin(t*3.7)))*ease(t/8):0
  if((duel||trail&&t>=2&&t<55)&&t<57)closePasses(flock,t)
  if(trail&&hard){
   for(const b of flock){b.snapX=b.x;b.snapY=b.y;b.snapVx=b.vx;b.snapVy=b.vy}
   const around=third?localIndex(flock,68):null
   for(const b of flock){
    b.near=[]
    for(const q of (around?around(b):flock)){if(q===b)continue;let x=q.snapX-b.snapX,y=q.snapY-b.snapY;if(x*x+y*y<68*68)b.near.push({x:q.snapX,y:q.snapY,vx:q.snapVx,vy:q.snapVy})}
   }
  }
  if(f===homeRun*hz){assignments(flock,penList);for(let b of flock){b.x0=b.x;b.y0=b.y}}
  for(let b of flock){
   b.lastX=b.x;b.lastY=b.y
   if(t>=homeRun){
    let g=penList[b.slot],a=wolfMode?1-((60-t)/3)**2.25:ease((t-homeRun)/(60-homeRun))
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
     let surge=third?0:trail?ease((t-45)/1.2)*ease((50-t)/2):Math.max(...[15,35,50,54].map(mark=>ease(1-Math.abs(t-mark)/2.3)))
     let speed=b.cruise*strength*(1+(trail?.12:.33)*surge)
     let push=Math.sin(t*2.48+b.phase)
     vx=b.tx*speed+28*push
     vy=b.ty*speed+23*Math.cos(t*3.6+b.phase)
     let turbulence=trail?.20:.48+.4*surge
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
     let draft=trail?((third?t>=47&&t<51:t>=45&&t<49)?0:.045+.035*Math.sin(t*1.67+b.phase)):.12+.1*Math.sin(t*1.67+b.phase)
     vx=mix(vx,b.gx,draft)+road*128
     vy=mix(vy,b.gy,draft)-clamp(curve*x*119,-62,62)
     if(trail&&!third&&t>27.8&&t<34){
      let pond=boulders[0],front=pond.y-pond.ry-(s+b.y)
      if(front<410&&front>-2*pond.ry-15){
       if(!b.bank)b.bank=Math.sign(b.x-pond.x)||1
       const bankX=pond.x+b.bank*(pond.r+42)
       vx=mix(vx,clamp((bankX-b.x)*2.6,-172,172),.90*ease((410-front)/190))
      }
     }
     if(trail&&!third&&t>32&&t<35.5&&b.bank&&s+b.y>boulders[0].y+boulders[0].ry+32){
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
     if(trail&&age>2.1&&t<53){
      const destination=plan(b,t,f,s,z,lane,w),dx=destination-b.x
      const cross=b.routeLong?routeGain:routeGain*.60
      const heading=clamp(dx*3.8,-211,211)
      // The chosen lateral lane persists despite a temporary yielding manoeuvre.
      let intent=cross*.82
      const pond=boulders[0],front=pond.y-pond.ry-(s+b.y)
      if(!third&&front<350&&front>-2*pond.ry-35)intent*=.12
      vx=mix(vx,heading,intent)+road*65
      const baseY=(b.lanePace||0)+122*Math.sin(t*(3.75+1.1*Math.sin(b.phase)) +b.routePhase)
      vy=mix(vy,baseY,.90)
      if(Math.abs(b.y)>H*.75)vy=mix(vy,-Math.sign(b.y)*132,ease((Math.abs(b.y)/H-.75)/.24))
      if(!third&&t>=45&&t<53){
       const panicAt=third?(t>=47?47:43):45
       if(third&&b.panicWave!==panicAt){b.panicWave=panicAt;b.panicStart=0;b.doubleTurn=false}
       const u=t-panicAt-b.panicDelay
       if(u>=0){
        const strength=panicGain*ease(u/.20)*(1-ease((t-(third?panicAt+3:49))/4))
        const type=b.panicType
        let sign=type<.3?-1:type<.6?1:b.panicHand
        // Staggered initial escape, then traverse back toward available gaps rather than pile on walls.
        if(!b.panicStart){b.panicStart=t;b.panicDir=third&&panicAt===47?-sign:sign}
        if(Math.abs(b.x-lane)>w*.73&&Math.sign(b.x-lane)===b.panicDir)b.panicDir*=-1
        if(type>=.9&&u>1.05&&u<1.42&&!b.doubleTurn){b.panicDir*=-1;b.doubleTurn=true}
        let px=b.panicDir*(type<.6?211:type<.8?70:type<.9?84:211)
        let py=type<.6?60+108*Math.sin(b.routePhase):type<.8?208:type<.9?-132:97
        // After initial reflex, use independent alternating longitudinal gaps, not a pack-wide direction.
        if(u>.65){let p=Math.sin(u*(3.7+1.3*Math.sin(b.phase))+b.routePhase);py=mix(py,p*(p>0?218:138),.93)}
        if(Math.abs(b.y)>H*.77)py=mix(py,-Math.sign(b.y)*138,ease((Math.abs(b.y)/H-.77)/.23))
        vx=mix(vx,px,clamp(strength*.87));vy=mix(vy,py,clamp(strength*.89))
       }
      }
     }
     if(trail&&b.side&&age<2.05){
      // Keep incoming diagonal momentum until past the center of the pack.
      let front=boulders[0].y-boulders[0].ry-(s+b.y)
      let force=(1-ease((age-1.35)/.7))*ease((b.side*(b.x-lane)+55)/65)*(!third&&t>27.8?ease((front-30)/250):1)
      vx=mix(vx,-b.side*166,force)
      vy=mix(vy,b.entry*155,force*.85)
     }
     if(dog){
      let ahead=shepherd(t+.32,sign),dx=b.x-ahead.x,dy=b.y-ahead.y,dist=Math.hypot(dx,dy*.70)
      let k=ease((148-dist)/102)
      vx+=k*(Math.sign(dx)||1)*147
      vy+=k*40*clamp(dy/55,-1,1)
     }
     if(third){
      // Each animal casts a short anticipatory avoidance field along its heading; no sheep identity is special.
      for(const a of aheadAnimals){
       let dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)
       const k=ease((125-dist)/98),hand=Math.sign(dx)||b.springHand
       if(a.kind==='wolf'){vx+=hand*96*k;vy+=clamp((dy+25)/55,-.55,1)*72*k}
       else if(a.kind==='dog'){vx+=hand*102*k;vy+=clamp(dy/40,-1,1)*42*k}
       else{
        const side=Math.sign(dy)||b.springHand
        vx+=Math.sin(a.rot)*k*(a.kind==='boar'?45:66)
        vy+=side*k*(a.kind==='boar'?105:88)
        if(a.kind==='boar'&&Math.abs(dx)<58)vy-=k*34
       }
      }
      const u=t-47-b.springDelay,dur=b.springDuration
      if(u>=0&&u<dur+.35){
       let env=ease(u/.13)*ease((dur+.35-u)/.35)
       let side=b.springHand,room=(b.x-lane)/w
       if(Math.abs(room)>.66&&Math.sign(room)===side)side=-side
       vx=mix(vx,side*(65+100*Math.abs(Math.sin(b.routePhase))),env*.52)
       // Multiply the actual forward pace, not the camera. Speed caps remain the stage-2 caps.
       const camera=(distance(t,true)-distance(t-step,true))/step
       vy=mix(vy,(b.springPace<1?span:camera)*b.springPace-camera,env*.94)
       if(b.springPace===.8)vx*=1-.28*env
      }
     }
     if(wolf){
      let dx=b.x-wolf.x,dy=b.y-wolf.y,dist=Math.hypot(dx,dy)
      b.alarm=Math.max(b.fear,ease((217-dist)/160))
      let alarmScale=trail?(t<53?.23*ease((175-dist)/105):.22)*ease((56-t)/2):1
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
     if(o.water){
      if(third){let ahead=o.y-s-b.y,dx=b.x-o.x,lim=o.r+31
       if(ahead> -o.ry-30&&ahead<o.ry+185&&Math.abs(dx)<lim+20){
        let side=Math.sign(dx)||b.turnHand||1,weight=.82*ease((o.ry+185-ahead)/160)*ease((ahead+o.ry+30)/55)*ease((lim+20-Math.abs(dx))/23)
        vx=mix(vx,clamp((side*lim-dx)*3.2,-182,182),weight)
       }
      }
      continue
     }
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
    if(trail&&hard&&age>2.1&&t<53){
     const destination=b.routeGoal===undefined?b.x:lane+w*(-.8+b.routeGoal*.4)
     if(t>=5&&t<45){
      if(!b.weaveAt)b.weaveAt=t+.25+weaveRng()*1.2
      if(t>=b.weaveAt){
       b.weaveAt=t+.9+weaveRng()*1.5
       const close=b.near.filter(q=>Math.hypot(q.x-b.snapX,q.y-b.snapY)<61)
       if(close.length>=2){
        // Short local passes: find the freer lateral shoulder, or yield and let
        // the runners behind pass through. No fixed groups or target information.
        const left=close.filter(q=>q.x<b.snapX).length,right=close.length-left
        const side=left===right?(weaveRng()<.5?-1:1):left<right?-1:1
        const behind=close.some(q=>q.y<b.snapY-9&&b.snapY-q.y<41&&Math.abs(q.x-b.snapX)<28)
        b.weave={start:t,end:t+.55+weaveRng()*.43,side,brake:behind&&weaveRng()<.54}
       }
      }
      const e=b.weave
      if(e&&t<e.end){
       const env=ease((t-e.start)/.17)*ease((e.end-t)/.23)
       if(e.brake){vy=mix(vy,-105,env*.62);vx=mix(vx,e.side*96,env*.32)}
       else{vx=mix(vx,e.side*135,env*.48);vy=mix(vy,(b.turnHand||1)*114,env*.42)}
      }
     }
     const cap=Math.hypot(vx,vy),gain=(third?t>=47&&t<53:t>=45&&t<49)?.76:.56
     // Turning rather than purely boosting lateral speed.
     vx+=clamp(b.dodgeX*gain,-60,60);vy+=clamp(b.dodgeY*gain,-90,90)
     const shrink=Math.max(1,Math.hypot(vx,vy)/Math.max(cap,55));vx/=shrink;vy/=shrink
     ;[vx,vy]=avoid(b,vx,vy,b.near,destination,third?t>=47&&t<53:t>=45&&t<49)
     const magnitude=Math.hypot(vx,vy),limit=(third?t>=47&&t<53:t>=45&&t<49)?224:196
     const m=Math.max(1,magnitude/limit);vx/=m;vy/=m
     vx=clamp(vx,-211,211);vy=clamp(vy,t>=52?-190:-138,218)
    }
    b.vx+=(duel?.218:hard?.22:.106)*(vx-b.vx);b.vy+=(duel?.201:hard?.2:.096)*(vy-b.vy)
    if(hard){let max=duel?324:211;b.vx=clamp(b.vx,-max,max)}
    b.x+=step*b.vx;b.y+=step*b.vy
   }
  }
  // Trail-only solver: advance in small steps, project all constraints together.
  // The previous solver changed y again after projecting rocks, and pushed dogs/wolves
  // horizontally in one jump. Resolve the moving boundary and pair constraints jointly.
  if(trail&&t<homeRun){
   const sub=2,sep=23.6*scale,aspect=.865,maxStep=22
   for(const b of flock){
    b.wantX=b.x-b.lastX;b.wantY=b.y-b.lastY;b.x=b.lastX;b.y=b.lastY
   }
   let edgeH=0,edgeS=0,edgeZ=1,edgeTime=0
   function pushEllipse(b,ox,oy,rx,ry){
    let x=b.x-ox,y=b.y-oy;if(Math.abs(x)>=rx||Math.abs(y)>=ry)return 0;let r=x*x/(rx*rx)+y*y/(ry*ry)
    if(r>=1)return 0
    // A solid obstacle travelling through the back/front screen boundary
    // can pin a sheep against the wall. Resolve along the open tangent
    // rather than repeatedly pushing it in the forbidden direction.
    if(third){
     const grow=b.side?Math.max(0,1-(edgeTime-b.born)/2.1)*155:0
     if(Math.sign(y)*b.y>edgeH+grow-12){
      const reach=rx*Math.sqrt(Math.max(0,1-(y/ry)**2)),c=path(edgeS+b.y),w=width(edgeS+b.y)-14,cam=path(edgeS)
      const lo=Math.max(c-w,cam-196/edgeZ+15)-grow,hi=Math.min(c+w,cam+196/edgeZ-15)+grow
      const left=ox-reach-.05,right=ox+reach+.05
      let dest=x<0?left:right
      if(dest<lo&&right<=hi)dest=right
      else if(dest>hi&&left>=lo)dest=left
      const shift=clamp(dest-b.x,-6,6)
      b.x+=shift
      if(Math.abs(shift)>.001)return Math.abs(shift)
     }
    }
    if(r<1e-8){x=(b.lastX-ox)||1;y=b.lastY-oy;r=x*x/(rx*rx)+y*y/(ry*ry)}
    // Bounded normal projection; a shallow encounter follows the curved boundary.
    let nx=x/(rx*rx),ny=y/(ry*ry),n2=nx*nx+ny*ny||1e-8
    let k=Math.min((1-r)/(2*n2),6/Math.sqrt(n2))
    b.x+=nx*k;b.y+=ny*k
    return Math.hypot(nx*k,ny*k)
   }
   for(let substep=1;substep<=sub;substep++){
    let tt=Math.max(0,t-(1-substep/sub)*step),ss=distance(tt,true),zz=zoom(tt),HH=230/zz,cc=path(ss)
    edgeH=HH;edgeS=ss;edgeZ=zz;edgeTime=tt
    let ww=third?null:tt>=45&&tt<57?hunter(tt,sign,true):null,actors=third?springAnimals(tt):[],dd=!third&&tt>=53&&tt<56.65?shepherd(tt,sign):null
    const solid=third?boulders.filter(o=>Math.abs(o.y-ss)<HH+195+(o.ry||o.r)):boulders
    for(const b of flock){b.x+=b.wantX/sub;b.y+=b.wantY/sub}
    let maxDisp=maxStep*substep/sub
    let passLimit=22
    for(let pass=0;pass<passLimit;pass++){
     let error=0
     // Alternate iteration order to avoid pushing one runner persistently into a boundary.
     const reverse=(pass&1)!==0
     // Third stage: spatial bins for collision candidates. Each pass rebuilds
     // from current positions; neighboring cells cover the full contact radius.
     const bins=third?new Map():null
     if(bins)for(let i=0;i<flock.length;i++){let b=flock[i],k=Math.floor(b.x/38)*128+Math.floor(b.y/38);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i)}
     for(let ii=0;ii<flock.length;ii++){
      let i=reverse?flock.length-1-ii:ii,b=flock[i]
      let near=null
      if(bins){near=[];let bx=Math.floor(b.x/38),by=Math.floor(b.y/38)
       for(let xx=bx-1;xx<=bx+1;xx++)for(let yy=by-1;yy<=by+1;yy++)for(let j of bins.get(xx*128+yy)||[])if(reverse?j>i:j<i)near.push(j)
       near.sort((a,b)=>reverse?b-a:a-b)
      }
      for(let jj=0;jj<(near?near.length:ii);jj++){
       let j=near?near[jj]:reverse?flock.length-1-jj:jj,q=flock[j],dx=b.x-q.x,dy=(b.y-q.y)*aspect
       if(Math.abs(dx)>=sep||Math.abs(dy)>=sep)continue
       let d2=dx*dx+dy*dy;if(d2>=sep*sep)continue;let d=Math.sqrt(d2)
       if(d<1e-5){dx=(b.lastX-q.lastX)||1;dy=(b.lastY-q.lastY)*aspect;d=Math.hypot(dx,dy)||1}
       let k=Math.min(.502*(sep-d),3.5)/d
       b.x+=dx*k;b.y+=dy*k/aspect;q.x-=dx*k;q.y-=dy*k/aspect
       // A nearly horizontal contact pinned against a screen edge has no
       // usable separating normal. Resolve along the open, inward tangent
       // instead of repeatedly pushing both runners into the same wall.
       if(pass>=22&&d<22*scale&&Math.abs(dy)<10&&
          (Math.max(b.y,q.y)<-HH+12||Math.min(b.y,q.y)>HH-12)){
        const inward=b.y+q.y<0?1:-1
        // Pick the runner with an unobstructed tangent. The other may be
        // pinned by a tree as well as the screen edge.
        const score=a=>{
         const y=a.y+inward*12,x=a.x
         let clear=30
         for(const o of boulders){
          if(o.kind||o.water)continue
          clear=Math.min(clear,Math.hypot(x-o.x,y+ss-o.y)-o.r-18)
         }
         return clear+.03*inward*a.y
        }
        const a=score(b)>score(q)?b:q
        a.y+=inward*Math.min(3.5,Math.max(0,Math.sqrt(Math.max(0,sep*sep-dx*dx))/aspect-Math.abs(b.y-q.y)))
       }
       error=Math.max(error,sep-d)
      }
      // Obstacles use the actual interpolated scene positions.
      for(let o of solid){
       if(o.kind){let x=b.x,y=b.y;deflect(b,o,ss);error=Math.max(error,Math.hypot(b.x-x,b.y-y));continue}
       if(o.water)error=Math.max(error,pushEllipse(b,o.x,o.y-ss,o.r+14*scale,o.ry+15*scale))
       else error=Math.max(error,pushEllipse(b,o.x,o.y-ss,o.r+18*scale,o.r+18*scale))
      }
      if(dd)error=Math.max(error,pushEllipse(b,dd.x,dd.y,27,44))
      for(let wp of actors)error=Math.max(error,pushEllipse(b,wp.x,wp.y,wp.rx,wp.ry))
      if(ww)error=Math.max(error,pushEllipse(b,ww.x,ww.y,31,49))
      // Include lane constraints and per-frame continuous displacement in each iteration.
      const oldx=b.x,oldy=b.y,grow=b.side?Math.max(0,1-(tt-b.born)/2.1)*155:0
      b.y=clamp(b.y,-HH-grow,HH+grow)
      // Permit a limited backward lane adjustment if collision avoidance requires it.
      // Still bound total motion; no after-the-fact clipping into terrain.
      b.y=Math.max(b.lastY-8*substep/sub,b.y)
      let c=path(ss+b.y),w=width(ss+b.y)-14
      b.x=clamp(b.x,Math.max(c-w,cc-196/zz+15)-grow,Math.min(c+w,cc+196/zz-15)+grow)
      let dx=b.x-b.lastX,dy=b.y-b.lastY,d=Math.hypot(dx,dy)
      if(d>maxDisp){b.x=b.lastX+dx*maxDisp/d;b.y=b.lastY+dy*maxDisp/d}
      error=Math.max(error,Math.hypot(b.x-oldx,b.y-oldy))
     }
     if(error<.09&&pass>=3)break
     // The normal solver is unchanged in every safe frame. Only a deeply
     // unresolved final contact gets a bounded tangential recovery pass.
     if(substep===sub&&pass===21&&flock.some((a,i)=>flock.slice(0,i).some(b=>Math.hypot(a.x-b.x,(a.y-b.y)*aspect)<18*scale)||(third&&actors.some(o=>((a.x-o.x)/Math.max(1,o.rx-4))**2+((a.y-o.y)/Math.max(1,o.ry-4))**2<1))))passLimit=third?64:44
    }
   }
   // Persist achieved rather than blocked velocity, so following frames do not repeat a penetrating command.
   for(const b of flock){const dx=(b.x-b.lastX)*hz,dy=(b.y-b.lastY)*hz;b.vx=mix(b.vx,clamp(dx,-211,211),.18);b.vy=mix(b.vy,clamp(dy,-190,218),.18)}
  }else{
  // Elliptical separation, walls and rocks in the same world as the ground.
  let sep=third?23.6*scale:duel?19.5:wolfMode?23.6:hard?24:26,aspect=hard?.865:.79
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
    let penH=third&&t>=homeRun?256:H
    b.y=clamp(b.y,duel?Math.max(-penH,b.lastY-advance):-penH,penH)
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
  }
  let frame=new Float32Array(flock.length*3)
  flock.forEach((b,i)=>{
   b.angle=mix(b.angle,clamp(Math.atan2((b.x-b.lastX)*hz,Math.max(45,span+(b.y-b.lastY)*hz)),-.9,.9),.26)
   frame[i*3]=b.x;frame[i*3+1]=b.y;frame[i*3+2]=b.angle
  })
  frames.push(frame)
 }
 return {frames,slots:flock.map(b=>b.slot),flock,path,width,boulders,crossLog,third}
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
