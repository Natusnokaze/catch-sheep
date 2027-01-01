// Peak-C-88: source simulator is embedded verbatim; isolated from first and second levels.
const Peak=(()=>{
const duel=true
const wolfMode=duel||new URLSearchParams(location.search).get('mode')==='wolf'
const wolfWaves=duel?[[2,10],[5,16],[7,22],[10,30],[13,35],[17,44],[20,51],[22,59],[25,64],[27,71],[30,76],[33,82],[36,88]]:[[3,10],[6,16],[10,22],[13,28],[17,35],[20,41],[26,48],[29,54],[33,60],[35,66],[41,75],[44,81],[47,88]]
const homeRun=wolfMode?45:55
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(x,y,u)=>x+(y-x)*u
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const hz=duel?60:30, finish=48, step=1/hz, span=duel?218:160
function distance(t){
 if(wolfMode){
  // Integrate an acceleration ramp followed by three seconds of braking.
  let k=clamp(t-38,0,2)
  return span*t+20*k*k+80*Math.max(t-40,0)-40*Math.max(t-45,0)**2
 }
 return span*(t-Math.max(t-56,0)**2/8)}
const goal=distance(finish)
function shape(seed){
 let r=random(seed),phase=r()*6,phase2=r()*6
 if(wolfMode){
  const sign=seed%2?1:-1
  const turns=[[5.64,1.55,49],[10.24,1.85,-58],[20.8,2.1,67],[29.35,2.24,-70],[36.55,2.1,65]]
  function bend(y){
   let t=y/span
   if(t>38.65)return 0
   let shift=0
   for(let [peak,duration,amplitude] of turns)if(Math.abs(t-peak)<duration)
    shift+=amplitude*(1+Math.cos(Math.PI*(t-peak)/duration))*.5
   return sign*(shift+19*Math.sin(t*.64+phase)*ease((36-t)/4)
    +86*Math.sin((t-11)*.92)*ease((t-9)/3)*ease((21-t)/3)
    +54*Math.sin((t-27)*.74)*ease((t-26)/4)*ease((35-t)/3))
  }
  function lane(y){
   const t=y/span
   if(duel)return 64+50*ease((t-2)/3)+34*ease((t-4.65)/2.25)+13*ease((t-16)/5)-25*ease((t-35)/2)+46*ease((t-42)/3)
   return 64+57*ease(t/12)+47*ease((t-16)/5)-61*ease((t-35)/3)+74*ease((t-34)/3)
  }
  const pools=[[6.22,-34,20],[6.53,69,24],[6.93,-89,21],[7.14,12,26],[7.52,95,17],[7.73,-51,25],[8.14,43,23],[8.49,-96,18],[8.79,-13,26],[9.03,85,20]]
   .map(([t,x,r],i)=>({x:bend(t*span)+sign*x,y:t*span,r,water:true,i}))
  const grove=[[9.72,-96,17],[10.20,88,19],[11.10,-19,20],[11.62,107,17],[12.15,-105,20],[12.70,30,18],[13.35,105,17],[14.04,-51,18],[15.0,47,16],
   [9.48,44,15],[10.61,-61,16],[11.72,-40,16],[13.18,-72,17],[14.34,75,16],[19.87,62,18],[21.38,71,17],[29.22,-61,18],[36.41,77,16]]
   .map(([t,x,r])=>({tree:true,x:bend(t*span)+sign*x,y:t*span,r}))
  const rocks=[[20.9,-30,22],[36.85,0,24]].map(([t,x,r])=>({x:bend(t*span)+sign*x,y:t*span,r}))
  function cached(fn){
   let samples=Float64Array.from({length:duel?15800:12000},(_,i)=>fn(i-900))
   return y=>{let i=Math.floor(y);return i< -900||i>=samples.length-901?fn(y):mix(samples[i+900],samples[i+901],y-i)}
  }
  return {path:cached(bend),width:cached(lane),boulders:[...pools,...grove,...rocks],sign}
 }
 function path(y){return (36*Math.sin(y/426+phase)+25*Math.sin(y/263+phase2))*(1-ease((y-goal+1100)/690))}
 function width(y){let t=y/span;return 64+50*ease(t/12)+36*ease((t-16)/10)-19*ease((t-12)/3)*(1-ease((t-16)/4))+31*ease((t-44)/10)}
 const boulders=[{x:0,y:span*32,r:34},{x:21,y:span*33.6,r:26},{x:-46,y:span*41.5,r:35}]
 for(let o of boulders)o.x+=path(o.y)
 return {path,width,boulders}
}
function zoom(t){return 1+1.32*(1-ease(t/19))+.22*(1-ease(t/38))}
function strike(u,n,aim={x:0,y:0}){
 const h=n?-1:1,d=u-(n?3.96:2.6)
 const path=v=>{
  const k=v*(1+.37*Math.exp(-v*v*5)),lead=n?aim:{x:0,y:0}
  return {x:lead.x+h*(298*k-79*k*k*k),y:lead.y+h*(-186*k+227*k*k+65*k*k*k)}
 }
 const a=path(d),b=path(d+.005)
 return {...a,d,h,angle:Math.atan2(b.x-a.x,b.y-a.y)}
}
function raptor(t,aim){
 const u=t-12.8
 if(u<0||u>=7.2)return null
 return {...strike(u,u>=3.32?1:0,aim),u,strength:ease((u-2.08)/.4)*ease((6.65-u)/1.02)}
}
function densePatch(group,cam){
 let max=0,best={x:0,y:0}
 for(const a of group){
  let sx=0,sy=0,sum=0
  for(const b of group){
   let w=Math.max(0,1-((a.x-b.x)**2+(a.y-b.y)**2)/9500)
   sx+=(b.x-cam)*w;sy+=b.y*w;sum+=w
  }
  if(sum>max){max=sum;best={x:clamp(sx/sum,-91,91),y:clamp(sy/sum,-123,123)}}
 }
 return best
}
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
function hunter(t,sign){
 let u=clamp(t-38,0,7)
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
function simulate(seed,hard=false){
 const {path,width,boulders,sign}=shape(seed),r=random(seed^191719),waves=wolfMode?wolfWaves.slice():[[3,9],[6,13],[10,20],[14,25],[18,31],[22,36],[26,42],[30,48],[34,54],[38,61],[42,68],[46,75],[49,81],[52,88]]
 let aim,flock=[],frames=[],center=path(0)
 function add(t,x,y,side){
  let bird={dodgeX:0.1,dodgeY:0.1,gx:0.1,gy:0.1,fear:0.0,alarm:0.0,bank:0,merge:0.0,lastX:x,lastY:y,stride:0.0,until:0.0,cruise:0,slot:0,x0:0.0,y0:0.0,x,y,vx:-side*67,vy:r()*35-18,side,born:t,angle:0,next:t+.3+r()*1.4,tx:x-center,ty:y,phase:r()*6,pace:r()*1.1+.75}
  flock.push(bird)
 }
 ;[[-30,29],[20,40],[-3,0],[33,-22],[-26,-41]].forEach(([x,y])=>add(0,center+x,y,0))
 for(let f=0;f<=finish*hz;f++){
  let t=f/hz,s=distance(t),advance=s-distance(t-step),z=zoom(t),H=230/z,cam=path(s)
  if(waves.length&&waves[0][0]===t){
   let [,num]=waves.shift(),n=num-flock.length,dir=r()<.5?-1:1
   for(let j=0;j<n;j++){let side=j%2?dir:-dir
    add(t,cam+side*(227/z+r()*28),H*((j+.45+r()*.1)/n*1.48-.8),side)}
  }
  if(f===953)aim=densePatch(flock,cam)
  const eye=raptor(t,aim),winds=twins(t),bulls=stampede(t,path,sign)
  const wolf=wolfMode&&t>=38&&t<45.55?hunter(t,sign):null
  if(wolfMode&&t<45)flockMotion(flock,t)
  const dash=duel?(.5-.5*Math.cos(t*2.94+Math.sin(t*3.7)))*ease(t/8):0
  if(duel&&t<45)closePasses(flock,t)
  if(f===homeRun*hz){assignments(flock);for(let b of flock){b.x0=b.x;b.y0=b.y}}
  for(let b of flock){
   b.lastX=b.x;b.lastY=b.y
   if(t>=homeRun){
    let g=pens[b.slot],a=wolfMode?1-((finish-t)/3)**2.25:ease((t-homeRun)/(finish-homeRun))
    b.x=mix(b.x0,g.x,a);b.y=mix(b.y0,g.y,a)
   }else{
    let lane=path(s+b.y),w=Math.min(width(s+b.y)-15,165/z),age=t-b.born
    let vx,vy,x=b.x-lane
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
     let surge=Math.max(...[15,30,38,42].map(mark=>ease(1-Math.abs(t-mark)/2.3)))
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
     if(t>33&&t<36)vx+=Math.sign(x)*53*ease((t-33)/1.6)
     if(!b.stride||t>b.until){
      b.stride=r()<.26?-.72:r()<.47?1.15:.08
      b.until=t+.42+r()*1.22
     }
     vy+=b.stride*89
     vx*=1.28;vy*=1.22
     if(t>=34){
      // Accelerate across neighbouring lines, then spread back into the last straight.
      let drift=Math.sin(t*2.53+(b.y/51))
      vx+=104*drift
      vy+=87*Math.sin((b.x/54)-t*2.13)
     }
     if(wolf){
      let dx=b.x-wolf.x,dy=b.y-wolf.y,dist=Math.hypot(dx,dy)
      b.alarm=Math.max(b.fear,ease((217-dist)/160))
      vx+=b.alarm*231*clamp(dx/60,-1,1)
      vy+=b.alarm*116*clamp((dy+49)/70,.15,1)
      if(dist<70)vx+=(Math.sign(dx)||1)*156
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
      vx/=hyp;vy=clamp(vy/hyp,t>=40?-245:-195,303)
     }else vy=clamp(vy,t>=40?-190:-138,218)
    }
    for(let o of boulders){

     let ahead=o.y-s-b.y,dist=b.x-o.x
     if(o.water){
      if(ahead<125&&ahead>0&&Math.abs(dist)<o.r+27){
       const side=Math.sign(dist)||1
       const intent=Math.abs(o.x-lane)>79&&side===Math.sign(o.x-lane)&&ahead>86?-side:side
       vx=mix(vx,intent*186,.86*ease((125-ahead)/70)*ease((o.r+27-Math.abs(dist))/21))
      }
      continue
     }
     if(ahead<180&&ahead>0&&Math.abs(dist)<o.r+27)vx+=Math.sign(dist||1)*(1-ahead/180)*106
    }
    if(eye&&eye.u<2.44){let crowd=.84*ease((eye.u-.64)/.8)*ease((2.44-eye.u)/.4);vx=mix(vx,-(b.x-cam)*1.6,crowd);vy=mix(vy,-b.y*1.48,crowd)}
    if(eye&&eye.strength){
     const q=eye.u,px=b.x-cam,py=b.y
     const delay=.15*(1+Math.sin(b.phase*7))
     if(!b.flight&&q>=2.31+delay){
      const a=Math.atan2(py,px)+.42*Math.sin(b.phase*3)
      b.flight={x:Math.cos(a),y:Math.sin(a),until:q+.59+.23*Math.sin(b.phase),hit:0}
     }
     const f=b.flight
     if(f){
      if(!f.struck&&aim&&q>=3.70+delay){
       f.struck=true
       let a=Math.atan2(py-aim.y,px-aim.x)+.39*Math.cos(b.phase*4)
       if(Math.hypot(px-aim.x,py-aim.y)>128)a=Math.atan2(-py,-px)+.46*Math.sin(b.phase)
       f.x=Math.cos(a);f.y=Math.sin(a);f.until=q+.52+.21*Math.sin(b.phase)
      }
      const w0=Math.min(165/z,w),dx=px-eye.x,dy=py-eye.y,d=Math.max(1,Math.hypot(dx,dy))
      const proximity=ease((185-d)/126)
      if(q>f.until){
       const a=Math.atan2(-py,-px)+.98*Math.sin(q*6+b.phase*3)
       f.x=Math.cos(a);f.y=Math.sin(a);f.until=q+.58+.24*Math.cos(b.phase*5+q)
      }
      if(x*f.x>0&&Math.abs(x)>w0*.78){f.x=-Math.sign(x)*.86;f.y+=.43*Math.sin(b.phase);f.until=q+.48}
      if(py*f.y>0&&Math.abs(py)>H*.73){f.y=-Math.sign(py)*.84;f.x+=.52*Math.cos(b.phase);f.until=q+.45}
      const speed=248+49*Math.sin(q*6+b.phase)
      let fx=f.x*speed+119*proximity*dx/d,fy=f.y*speed+119*proximity*dy/d
      let norm=Math.max(1,Math.hypot(fx,fy)/300)
      const force=eye.strength*(q<3.16||q>3.65&&q<4.62?1:.82)
      vx=mix(vx,fx/norm,force);vy=mix(vy,clamp(fy/norm,-193,295),force)
     }
    }
    if(t>22&&t<29.8){
     let best=210,foe
     for(const m of bulls){
      let d=m.y-b.y, dx=b.x-m.x-m.v*Math.max(0,d)/420
      if(d> -48&&d<best&&Math.abs(dx)<57){best=d;foe=m}
     }
     if(foe){
      const m=foe
      if(b.foe!==m.id){
       b.foe=m.id;b.struck=(b.struck||0)|(m.id<=4?1:2)
       b.evade=Math.sign(b.x-m.x-m.v*Math.max(0,best)/420)||1
       if(Math.abs(b.x-lane)>110)b.evade=-Math.sign(b.x-lane)
       b.sprint=Math.sin(b.phase*12+m.id)>.12?142:-135
      }
      b.swerve=t
      const delta=b.x-m.x-m.v*Math.max(0,best)/420
      if(best<85&&Math.abs(delta)>18)b.evade=Math.sign(delta)
      const force=ease((210-best)/96)
      vx=mix(vx,clamp((b.evade*53-delta)*7.4,-278,278),force)
      vy=mix(vy,b.sprint,force*.96)
     }else if(t-b.swerve<.66){
      vx=mix(vx,-b.evade*185,.82*ease((.66-t+b.swerve)/.39))
     }
    }
    if(winds.length){
     let ax=0,ay=0,total=0
     for(const m of winds){
      const x=b.x-cam-m.x,y=b.y-m.y,d=Math.max(1,Math.hypot(x,y))
      const power=m.k*ease((242-d)/137)
      if(!power)continue
      const weight=power*power
      const q=m.u,phase=b.phase*3.3+m.dir
      const escape=ease((q-2.34-.32*Math.sin(phase))/.66)
      const orbit=64+29*Math.sin(phase+q*4.4)
      const radial=mix(clamp((orbit-d)*3.7+74*Math.cos(q*5+phase),-203,169),180,escape)
      const spin=spinRate*m.dir*(219+78*Math.sin(phase+q*3.7))*ease(d/25)*(1-.7*escape)
      ax+=weight*((x*radial+y*spin)/d+54*m.dir)
      ay+=weight*((y*radial-x*spin)/d+29*m.dir)
      total+=weight
     }
     if(total>0){
      let strength=Math.min(1,Math.sqrt(total)),norm=Math.max(total,Math.hypot(ax,ay)/(284*spinRate))
      vx=mix(vx,ax/norm,strength);vy=mix(vy,clamp(ay/norm,-195,260*spinRate),strength)
     }
    }
    b.vx+=(duel?.218:hard?.22:.106)*(vx-b.vx);b.vy+=(duel?.201:hard?.2:.096)*(vy-b.vy)
    if(hard){let max=duel?324:211;b.vx=clamp(b.vx,-max,max)}
    b.x+=step*b.vx;b.y+=step*b.vy
   }
  }
  // Elliptical separation, walls and rocks in the same world as the ground.
  let sep=duel?19.5:wolfMode?23.6:hard?24:26,aspect=hard?.865:.79
  const nearby=boulders.filter(o=>Math.abs(o.y-s)<H+65)
  const pairs=[]
  for(let i=0;i<flock.length;i++){
   const b=flock[i],ns=[]
   for(let j=0;j<i;j++){let q=flock[j];if(Math.abs(q.x-b.x)<55&&Math.abs(q.y-b.y)<63)ns.push(q)}
   pairs.push(ns)
  }
  for(let pass=0;pass<9;pass++){
   for(let i=0;i<flock.length;i++){
    let b=flock[i]
    for(let q of pairs[i]){
     let x=b.x-q.x,y=(b.y-q.y)*aspect
     if(Math.abs(x)>26||Math.abs(y)>26)continue
     let d=x*x+y*y
     if(pass===0&&eye&&eye.strength>.1&&d<(sep+1.6)**2&&d>0&&b.flight&&q.flight){
      const l=Math.sqrt(d),nx=x/l,ny=y/l
      const approach=(q.vx-b.vx)*nx+(q.vy-b.vy)*ny
      if(approach>57&&t>b.flight.hit&&t>q.flight.hit){
       const bounce=Math.min(280,approach*.82)
       for(let [runner,sign] of [[b,1],[q,-1]]){
        runner.vx+=sign*nx*bounce;runner.vy+=sign*ny*bounce
        const f=runner.flight,turn=.62*Math.sin(runner.phase*4+t*5)
        f.x=sign*(nx-turn*ny);f.y=sign*(ny+turn*nx)
        f.hit=t+.12;f.until=eye.u+.24+.13*Math.cos(runner.phase+t)
       }
      }
     }
     if(d<sep*sep){let k=(sep/Math.sqrt(d||.0001)-1)*.502
      b.x+=x*k;b.y+=y*k/aspect;q.x-=x*k;q.y-=y*k/aspect}
    }
    b.y=clamp(b.y,Math.max(-H-(b.rear?210*(1-ease((t-b.born)/1.38)):0),b.lastY-advance),H)
    let c=path(s+b.y),w=width(s+b.y)-14
    let grow=b.side?Math.max(0,1-(t-b.born)/2.1)*155:0
    b.x=clamp(b.x,Math.max(c-w,cam-196/z+15)-grow,Math.min(c+w,cam+196/z-15)+grow)
    for(let o of nearby){
     let x=b.x-o.x,y=b.y+s-o.y,d=x*x+y*y
     if(d<(o.r+18)**2){let k=(o.r+18)/Math.sqrt(d||.001);b.x=o.x+x*k;b.y=o.y-s+y*k}
    }
    for(const m of bulls){
     const dy=m.y-b.y,dx=b.x-m.x
     if(Math.abs(dy)<77&&Math.abs(dx)<38){
      const gap=37*ease((77-Math.abs(dy))/41)
      if(Math.abs(dx)<gap)b.x=m.x+(Math.sign(dx)||1)*gap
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
  let frame=new Float32Array(flock.length*3)
  flock.forEach((b,i)=>{
   b.angle=mix(b.angle,clamp(Math.atan2((b.x-b.lastX)*hz,Math.max(45,span+(b.y-b.lastY)*hz)),-.9,.9),.26)
   frame[i*3]=b.x;frame[i*3+1]=b.y;frame[i*3+2]=b.angle
  })
  frames.push(frame)
 }
 return {aim,frames,slots:flock.map(b=>b.slot),flock,path,width,boulders}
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
  for(let k=L;k<45*hz-L;k+=hz/30){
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
    events.push({t:k/hz,other,severity});last=k;risk+=(.6+severity/38)*(k>36*hz?1.45:1)
   }
  }
  return {id,events,risk,min}
 }).sort((a,b)=>b.risk-a.risk)
}




const windDelay=7.2,spinRate=1.5
function stormLight(t){t-=windDelay;return ease((t-22.35)/.88)*ease((28.48-t)/.98)}
function twins(t){t-=windDelay;
 let list=[]
 for(const dir of [1,-1]){
  const u=t-(dir===1?22.96:24.64)
  if(u<=0||u>=3.76)continue
  const v=u/3.76,along=(v-.5)*2,k=ease(u/.69)*ease((3.76-u)/.76)
  list.push({dir,u,k,x:dir*(169*along+78*along**3+28),y:dir*(121*along-59)})
 }
 return list
}

const ranks=[[23.18,-78,0],[23.48,68,0],[23.91,12,101],[24.39,-19,-107],[26.08,-43,92],[26.35,49,-89],[26.85,0,0],[27.34,-28,109],[27.79,23,-106]]
function stampede(t,path,sign){
 let out=[]
 if(t>21.5&&t<29.5)ranks.forEach(([at,base,v],i)=>{
  let a=t-at,y=-a*420
  if(Math.abs(y)>630)return
  let X=path(distance(t)+y),x=sign*(base+v*a)
  out.push({id:i+1,x:X+clamp(x,-116,116),y,v:Math.abs(x)>116?0:sign*v})
 })
 return out
}

function rankAdditional(frames,path,ids,from){
 // Extrapolate the last 1/6 second of motion, look 1/6 second ahead.
 const pos=frames.map((f,i)=>{
  let t=i/hz,c=path(distance(t)),z=zoom(t),p=new Float32Array(f.length)
  for(let j=0;j<f.length;j+=3){p[j]=(f[j]-c)*z;p[j+1]=f[j+1]*z}
  return p
 })
 return ids.map(id=>{
  let i=id*3,events=[],risk=0,last=-hz,min=1e6,L=hz/6
  for(let k=Math.max(L,Math.ceil(from*hz)+L);k<45*hz-L;k+=hz/30){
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
    events.push({t:k/hz,other,severity});last=k;risk+=(.6+severity/38)*(k>36*hz?1.45:1)
   }
  }
  return {id,events,risk,min}
 }).sort((a,b)=>b.risk-a.risk)
}





function lightsFor(w,n){
 const events=[];
 for(let a=0;a<n;a++){
  const from=a*10, hit=from+1.47, start=from*.8, count=w.frames[Math.floor(start*hz)].length/3;
  const candidates=Array.from({length:count},(_,i)=>i).filter(i=>!events.some(e=>e.id===i));
  // Preserve the original solo AI ranking exactly. For new multi-target modes
  // rank eligible sheep by the same post-mark prediction error metric.
  const ranked=a===0?rankRace(w.frames,w.path):rankAdditional(w.frames,w.path,candidates,(from+3)*.8);
  const safe=id=>{
   for(let i=0;i<=12;i++){
    const t=(from+i*.25)*.8,k=Math.min(finish*hz,Math.floor(t*hz)),f=w.frames[k],j=id*3,z=zoom(t);
    if(j+2>=f.length||Math.abs(f[j]-w.path(distance(t)))*z>184||Math.abs(f[j+1])*z>240)return false;
    if(a>0&&i>=4&&i<=9){for(let m=0;m<f.length;m+=3)if(m!==j&&Math.hypot(f[m]-f[j],f[m+1]-f[j+1])*z<18)return false}
   }return true;
  };
  const eligible=ranked.filter(r=>candidates.includes(r.id));
  const winner=(a===0?eligible[0]:eligible.find(r=>safe(r.id))||eligible[0]);
  events.push({id:winner.id,from,hit,word:['一羊来富','二羊临春','三羊开泰'][a],slot:w.slots[winner.id],rang:false});
 }return events;
}
function point(w,id,wall){
 let f=clamp(wall,0,60)*.8*hz,k=Math.floor(f),p=w.frames[k],q=w.frames[Math.min(k+1,w.frames.length-1)],i=id*3;
 if(i+2>=p.length)return null;
 return {x:mix(p[i],q[i],f-k),y:-mix(p[i+1],q[i+1],f-k),angle:mix(p[i+2],q[i+2],f-k)};
}
function renderer(){
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d",{alpha:false})
let C=ctx,W,H,density,unit
const tau=2*Math.PI
function resize(){
 W=innerWidth;H=innerHeight;density=Math.min(devicePixelRatio,2,1850/Math.max(W,H))
 // Same canvas, already sized by formal renderer.
 unit=Math.min(W/400,H/712)
}
// Canvas dimensions managed by the formal site's existing resize handler.
function sprite(w,h,d,paint){
 let o=document.createElement("canvas");o.width=w*d;o.height=h*d;let prev=C;C=o.getContext("2d")
 C.scale(d,d);paint();C=prev;return o
}
function oval(x,y,w,h,fill,angle=0){
 C.fillStyle=fill;C.beginPath();C.ellipse(x,y,w,h,angle,0,tau);C.fill()
}
function line(x,y,u,v,w,col){C.strokeStyle=col;C.lineWidth=w;C.beginPath();C.moveTo(x,y);C.lineTo(u,v);C.stroke()}
function shade(x,y,r,...colors){
 let g=C.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
function stamp(o,x,y,w,h=w){C.drawImage(o,x-w/2,y-h/2,w,h)}
const meadow=sprite(512,512,2,()=>{
 let r=random(5166);C.fillStyle='#94b844';C.fillRect(0,0,512,512)
 for(let i=0;i<1300;i++){
  let x=r()*512,y=r()*512,d=r()*42+5
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   let X=x+a*512,Y=y+b*512
   if(X<-d||Y<-d||X>512+d||Y>512+d)continue
   oval(X,Y,d,d,shade(X,Y,d,i%2?'#f5df622b':'#326d372b','#84ad4400'))
  }
 }
 let pixels=C.getImageData(0,0,1024,1024),p=pixels.data
 for(let i=0;i<p.length;i+=4){let s=(r()+r()-1)*21;for(let j=0;j<3;j++)p[i+j]+=s}
 C.putImageData(pixels,0,0)
 for(let i=0;i<20000;i++){
  let x=r()*512,y=r()*512
  line(x,y,x+r()*2-1,y-r()*2,.3+r()*.55,i%2?'#3e742f4d':'#fff78760')
 }
 for(let i=0;i<580;i++){
  let x=r()*512,y=r()*512
  for(let k=-1;k<2;k++)line(x+k,y,x+2*k,y-r()*3-1,.8,k?'#4d7f348c':'#fff79099')
 }
 for(let i=0;i<45;i++){
  let x=r()*500+6,y=r()*500+6
  for(let j=0;j<5;j++){let a=x+r()*9,b=y+r()*8;oval(a+1,b+1,1.25,1,'#527a33');oval(a,b,.95,.9,i%3?'#ffdf49':'#fffcec')}
 }
})
function crown(seed,leaf){
 return sprite(128,128,2,()=>{
  const r=random(seed)
  C.translate(64,64)
  oval(7,9,56,54,shade(7,9,56,'#162e1ebf','#243e28aa','#24421e00'))
  for(let i=0;i<45;i++){
   let a=i*2.4,d=(1-i/45)*38,x=d*Math.sin(a)-4,y=d*Math.cos(a)-4,rr=13+r()*7
   let cs=leaf?['#adc943','#649c38','#356e35','#194e34']:['#81ae49','#44843e','#256043','#143d35']
   oval(x+2,y+3,rr,rr,'#1a441d44')
   oval(x,y,rr,rr,shade(x-rr*.42,y-rr*.53,rr*1.6,...cs))
   for(let j=0;j<32;j++){
    let k=r()*tau,h=r()*rr*.94
    oval(x+Math.cos(k)*h,y+Math.sin(k)*h,1+r()*2,1,j%2?'#f0f27c45':'#1b4d382c',k)
   }
  }
 })
}
const trees=[crown(8,true),crown(12,false),crown(48,true)]
const stone=sprite(100,100,2,()=>{
 let r=random(144)
 oval(55,58,43,40,'#35441d77')
 for(let i=0;i<8;i++){
  let x=43+Math.cos(i*2.4)*(i===7?0:24),y=44+Math.sin(i*2.4)*(i===7?0:24),d=i===7?28:12+r()*9
  C.fillStyle=shade(x-d*.6,y-d*.7,d*2,'#ebe1b8','#a69f81','#615e55','#46493d');C.beginPath()
  for(let j=0;j<8;j++)C.lineTo(x+Math.sin(j*tau/8)*d,y+Math.cos(j*tau/8)*d*(.86+r()*.24))
  C.closePath();C.fill()
 }
})
const fleece=sprite(32,42,7,()=>{
 C.translate(16,21)
 let r=random(864)
 oval(.8,14.2,2.6,3.4,'#cabea0')
 oval(0,-12.2,5.1,6.5,shade(-1,-15,9,'#685950','#342f2a','#181718'))
 for(let sign of [-1,1]){
  oval(sign*6,-12,4,1.9,'#312b24',-sign*.4);oval(sign*6.8,-12.6,2.2,.62,'#96715e',-sign*.4)
 }
 oval(0,1,10.4,14,'#c7c0a7')
 let wool=shade(-5,-6,23,'#ffffff','#fffdeb','#f5eedb','#d6ceb7','#988d7a')
 for(let i=0;i<23;i++){
  let a=i*tau/23
  oval(8.2*Math.cos(a),1+11.7*Math.sin(a),2.5+r()*.95,3+r()*.42,wool)
 }
 oval(0,1,9.7,13.3,wool)
 for(let i=0;i<195;i++){
  let a=i*2.4,d=Math.sqrt(r()),x=9.3*d*Math.sin(a),y=1+12.6*d*Math.cos(a),z=.6+r()*1.16
  oval(x+.37,y+.4,z,z,'#826e5010');oval(x,y,z,z,'#fffef331')
 }
 oval(-.55,-11,4.35,2.3,'#fffdec')
})
const shadeSheep=sprite(36,48,4,()=>{
 C.shadowColor='#152512c0';C.shadowBlur=7;C.shadowOffsetX=2;C.shadowOffsetY=2
 oval(18,24,10.8,15,'#172c1daf');oval(18,11,5,6,'#1f271ec2')
})
function lamb(x,y,angle,beat,run=1,size=1){
 let sway=Math.sin(beat)*run
 C.save();C.translate(x,y);C.scale(size,size)
 C.save();C.translate(4.5+sway*.65,5.5);C.rotate(angle);stamp(shadeSheep,0,0,36,48);C.restore()
 C.rotate(angle+.044*sway)
 for(let side of [-1,1]){
  oval(side*6,-10-side*4*sway,1.6,3.5,'#3a342b')
  oval(side*6,10+side*4*sway,1.6,3.5,'#3a342b')
 }
 stamp(fleece,0,-1.4*sway,32+sway,42+2.7*sway)
 C.restore()
}
function focus(x,y,t,size=1){
 C.save();C.translate(x,y);C.scale(size,size)
 C.lineCap='round';C.lineJoin='round'
 for(let j=0;j<4;j++){
  C.save();C.scale(j%2?1:-1,j<2?1:-1);C.beginPath();C.moveTo(19,14);C.lineTo(19,19);C.quadraticCurveTo(19,23,15,23);C.lineTo(10,23)
  C.lineWidth=4;C.strokeStyle='#463719aa';C.stroke();C.lineWidth=2.8;C.strokeStyle='#ffdf36';C.stroke();C.restore()
 }
 C.translate(0,-30+Math.sin(t*4)*1.5);C.beginPath();C.moveTo(-5,-5);C.lineTo(5,-5);C.lineTo(0,1);C.closePath();C.fillStyle='#ffe334';C.fill();C.restore()
}
const wavesAt=wolfMode?wolfWaves.map(w=>w[0]):[3,6,10,14,18,22,26,30,34,38,42,46,49,52]
function terrain(scene,s,cx,viewW,viewH,cover){
 let low=s-viewH,high=s+viewH
 for(let x=Math.floor((cx-viewW)/512)*512;x<cx+viewW;x+=512)
  for(let y=Math.floor(low/512)*512;y<high;y+=512)C.drawImage(meadow,x,-y-512,512.15,512.15)
 // Border grasses, trodden tracks and open side gates.
 for(let sign of [-1,1]){
  let pos=(y,k=1)=>scene.path(y)+sign*scene.width(y)*k
  function edge(k,w,color){
   C.beginPath();for(let y=Math.floor(low/14)*14-14;y<=high+14;y+=14)C.lineTo(pos(y,k),-y)
   C.strokeStyle=color;C.lineWidth=w;C.stroke()
  }
  edge(.42,26,'#f8df7113');edge(.42,13,'#f5d48718');edge(.42,5,'#fef4ae0f')
  edge(1,25,'#265d291b');edge(1,14,'#2a622121')
  for(let i=Math.floor(low/27)-3;i<=high/27+3;i++){
   let y=i*27,x=pos(y),next=pos(y+27),r=random(i*47813+sign*4147)
   let gate=!cover&&wavesAt.some(t=>Math.abs(y-span*(t+.52))<110+2.9*t)
   if(!gate){
    line(x+4,-y+5,next+4,-y-22,4,'#30441672')
    line(x,-y,next,-y-27,4.8,'#694831');line(x-1,-y,next-1,-y-27,2.8,'#dfb47b')
    line(x,-y,x+6,-y+8,5,'#243a1780')
    oval(x,-y,3.85,3.85,'#553922');oval(x-.7,-y-1,3.1,3.1,'#f8d499')
   }
   for(let j=0;j<5;j++){
    let X=x+sign*(6+r()*14),Y=-y+r()*27
    if(r()<.45)stamp(trees[j%3],X,Y,7+12*r())
    else for(let k=0;k<5;k++)oval(X+r()*6,Y+r()*5,1.15,1.15,k%3?'#ffe055':'#fffdea')
   }
   if(i%2===0){
    let d=50+r()*58
    if(!gate)stamp(trees[Math.abs(i)%3],x+sign*(d*.42+7+r()*15),-y,d)
    else if(r()>.6)stamp(stone,x+sign*58,-y,18)
    for(let j=0;j<Math.min(12,viewW/50);j++){
     let size=52+r()*95,X=x+sign*(114+j*63+r()*37)
     if(Math.abs(X-cx)<viewW+size&&r()>.26)stamp(trees[j%3],X,-y-r()*30,size)
    }
   }
  }
 }
 for(let rock of scene.boulders)if(Math.abs(rock.y-s)<viewH+180){if(rock.water)pool(rock);else if(rock.tree){
  C.save();C.globalAlpha=.91;stamp(trees[Math.abs(Math.round(rock.y))%3],rock.x,-rock.y,rock.r*2.55);C.restore()
 }else stamp(stone,rock.x,-rock.y,rock.r*2.35)}
}
// Render adjacent strips once and reuse them as the drone moves forward.
let cache=new Map(),signature=''
function landscape(scene,s,cx,vw,vh,cover){
 const half=Math.max(320,Math.ceil((vw+90)/160)*160),depth=192,res=half<=480?2:1.5
 const key=[activeDate,seedToken,half,cover].join('-')
 if(signature!==key){cache.clear();signature=key}
 let lo=Math.floor((s-vh)/depth),hi=Math.floor((s+vh)/depth)
 for(let j of cache.keys())if(j<lo-1||j>hi+1)cache.delete(j)
 for(let j=hi;j>=lo;j--){
  let y=(j+1)*depth
  if(!cache.has(j)){
   cache.set(j,sprite(half*2,depth+4,res,()=>{
    C.translate(half,y+2);terrain(scene,y-depth/2,0,half,depth/2+110,cover)
   }))
  }
  C.drawImage(cache.get(j),-half,-y-2,half*2,depth+4)
 }
}
function pool(o){
 const r=random(964+o.i*435)
 C.save();C.translate(o.x,-o.y);C.rotate((r()-.5)*1.3);C.scale(o.r/23,o.r/23)
 function rim(d,col){
  C.fillStyle=col;C.beginPath()
  for(let i=0;i<55;i++){
   const a=i*tau/55,k=d*(1+.084*Math.cos(a*3+o.i)+.06*Math.sin(5*a))
   C.lineTo(k*Math.cos(a),k*.84*Math.sin(a))
  }
  C.closePath();C.fill()
 }
 rim(25,'#506d3e');rim(23.5,'#c6af77');rim(21.7,shade(-3,-4,26,'#256175','#389d9f','#95dabe'))
 for(let i=0;i<14;i++){
  const a=r()*tau,d=22+2*r()
  oval(d*Math.cos(a),.84*d*Math.sin(a),1+r()*1.8,.9+r(),i%3?'#988962':'#e1d39d',a)
 }
 for(let i=0;i<8;i++){
  const x=r()*22-12,y=r()*19-10
  line(x,y,x+2+r()*5,y-.6,.9,'#d7ffffaa')
 }
 C.restore()
}
// Three soft silhouettes are baked once. All positions follow the clock, including replay.
const mist=[0,1,2].map(i=>sprite(248,156,1.5,()=>{
 let r=random(5771+i*321)
 C.translate(124,78)
 for(let j=0;j<42;j++){
  const x=(r()-.5)*144,y=(r()-.5)*43+Math.sin(x*.06+i)*9,d=18+r()*26
  oval(x,y,d,d,shade(x,y,d,'#fffffff0','#f6faffb8','#eff9ff00'))
 }
}))
const drifts=[[7.53,1,0,.9,.87],[11.57,-1,45,1,.92],[20.87,1,-35,1.06,.95],[36.79,-1,0,1,.92]]
function cloudLayer(t,cx,sign){
 for(let j=0;j<drifts.length;j++){
  const [at,dir,offset,size,opacity]=drifts[j],u=t-at
  if(Math.abs(u)>1.26)continue
  const x=offset*sign+8*Math.sin(u*1.4+j),h=u*252
  C.save();C.translate(cx+x,h);C.rotate(.07*dir*sign)
  C.globalAlpha=opacity*ease((1.26-Math.abs(u))/.39)*(.93+.07*Math.cos(5*u))
  stamp(mist[j%3],0,0,248*size,156*size)
  C.restore()
 }
}
function drawHunter(x,y,rot,beat,k=1){
 C.save();C.translate(x,y);C.rotate(rot);C.scale(k,k)
 let gait=Math.sin(beat)
 oval(6,7,15,33,'#14312478')
 function fur(coords,fill){
  C.beginPath();for(let j=0;j<coords.length;j+=2)C.lineTo(coords[j],coords[j+1])
  C.closePath();C.fillStyle=fill;C.fill()
 }
 C.save();C.translate(0,12);C.rotate(Math.cos(beat*.48)*.38)
 fur([-4,0,-8,11,-6,11,-6,19,-4,18,0,28,6,16,4,16,7,8,4,0],'#202530')
 fur([-5,8,-4,14,0,22,3,14,4,8,0,12],'#646f7d')
 C.restore()
 for(let s of [-1,1]){
  oval(s*8,-13-s*7*gait,2.6,7,'#252933',s*.13)
  oval(s*6,12+s*6*gait,2.2,8,'#272934')
 }
 oval(0,0,12,21,shade(-6,-8,26,'#959ca0','#495261','#161d2b'))
 fur([-10,-5,-14,3,-11,2,-10,10,-7,8,0,20,7,7,11,11,10,1,14,3,10,-8,0,-18],'#323844')
 fur([-7,-7,0,13,6,-9,1,-18],'#1e2530')
 C.translate(0,-14-gait)
 for(let s of [-1,1]){
  C.save();C.scale(s,1)
  fur([1,-9,13,-16,11,-4,15,3,10,2,14,9,5,6,0,11,0,-9],'#1c222e')
  fur([1,-9,11,-13,8,-4,12,1,9,0,10,5,0,10],'#858e98')
  fur([1,-11,9,-6,5,-1,9,2,1,6],'#d5d7d0')
  C.restore()
 }
 fur([-4,-13,-7,-5,-3,-6,-7,3,0,9,7,3,3,-6,7,-5,4,-13],'#424956')
 oval(0,-13,3.7,2.6,'#151924')
 for(let sign of [-1,1])oval(4.6*sign,-7.4,1.6,.89,'#ffbd4e',-.44*sign)
 C.restore()
}

function sunDrop(x,y,t){
 C.save();C.translate(x,y)
 C.globalAlpha=1-ease((t-1.94)/.46)
 let h=1-ease(t/1.26),u=14*Math.sin(h*6),v=-112*h
 oval(0,0,28,28,shade(0,0,28,'#ffbb0055','#ffd43200'))
 C.lineWidth=1.6;C.strokeStyle='#ffde35';C.beginPath();C.arc(0,0,21+Math.sin(t*7),0,tau);C.stroke()
 C.translate(u,v)
 oval(0,0,24,24,shade(0,0,24,'#fff48a','#ffc40088','#ffd00200'))
 C.rotate(t*1.9)
 for(let j=0;j<10;j++){C.rotate(tau/10);line(9,0,12,0,1.3,'#fff284')}
 oval(0,0,7,7,shade(-2,-3,11,'#fffddc','#ffda1a','#fc9000'))
 C.restore()
}
function eagleBody(fold,shadow,bank=0,flap=0){
 const ink='#10191e',dark='#241a17',mid='#654127'
 const color=v=>shadow?ink:v
 function feather(x,y,u,v,w,c){
  C.save();C.translate(x,y);C.rotate(Math.atan2(v-y,u-x))
  let l=Math.hypot(v-y,u-x)
  C.beginPath();C.moveTo(0,-w);C.bezierCurveTo(.37*l,-w*1.3,l,-w*.48,l,0)
  C.bezierCurveTo(.88*l,w,.31*l,w*1.2,0,w);C.fillStyle=color(c);C.fill()
  if(!shadow)line(0,0,l*.82,0,.6,'#f8d9984d')
  C.restore()
 }
 for(let i=-4;i<=4;i++)feather(i*.82,12,i*3.3,37-Math.abs(i)*1.3,3.3,i%2?'#dfd5bf':'#fffdf1')
 for(let h of [-1,1]){
  C.save();C.scale(h,1);C.rotate(.79*fold+.12*h*bank+.09*flap)
  C.scale((1-.32*fold)*(1-.38*Math.max(0,h*bank))*(1-.13*flap),1-.23*fold)
  C.beginPath();C.moveTo(2,-10);C.quadraticCurveTo(23,-30,52,-19);C.lineTo(72,-11);C.lineTo(56,11);C.quadraticCurveTo(23,8,4,16);C.fillStyle=color(dark);C.fill()
  for(let j=0;j<8;j++)feather(44-j,-15+j*1.9,85-1.32*j*j/2,-24+j*6,4.3,j%2?'#2f2522':'#241a19')
  for(let j=0;j<11;j++)feather(7+3.7*j,-10-j*.6,11+4.4*j,15-j*.28,3.95,j%2?'#493022':'#38271e')
  for(let j=0;j<12;j++)feather(7+j*3.9,-10-10*Math.sin(j*.233),13+j*4.1,4-9*Math.sin(j*.22),3.4,j%2?'#785032':mid)
  for(let j=0;j<10;j++)feather(6+j*4.4,-11-10*Math.sin(j*.27),12+j*4.7,-5-9*Math.sin(j*.26),3,j%2?'#94643a':'#704325')
  C.restore()
 }
 oval(0,1,10,23,color(shade(-4,-6,22,'#855838','#412919','#211619')))
 for(let i=-2;i<=2;i++)feather(i*3,-18,i*3.6,-7+Math.abs(i),2.6,'#eee3cf')
 oval(0,-21,8.5,11,color(shade(-3,-25,16,'#fff','#fff4d8','#b29973')))
 feather(0,-29,1,-38,3.3,'#ffb421')
 for(let h of [-1,1])oval(h*5,-26,1.3,2,color('#241408'))
}
function eagleScene(t,cx,e,aim){
 const u=e.u
 function show(x,y,a,k,fold,shadow,alpha,bank=0,wing=0){
  C.save();C.translate(cx+x,-y);C.rotate(a);C.scale(k,k);C.globalAlpha=alpha
  eagleBody(fold,shadow,bank,wing);C.restore()
 }
 // Three silhouettes cross from separate bearings. The last one circles back.
 for(const [begin,len,x,y,size] of [[0,.91,248,235,1.05],[.77,.94,-285,-143,1.26],[1.54,.95,42,-365,1.52],[5.06,1.73,285,201,1.32]]){
  const v=(u-begin)/len
  if(v<0||v>1)continue
  let p=2*v-1
  show(x*p+28*(1-p*p),y*p,Math.atan2(x-56*p,y),size*(.86+.24*v),.12,true,.39*ease(v*6)*ease((1-v)*6),p*.65)
 }
 for(let n=0;n<2;n++){
  const b=strike(u,n,aim),d=b.d
  if(d<-.86||d>1.24||n&&!aim)continue
  const dive=ease((d+.85)/.58),lift=ease((d-.02)/.98)
  const height=1-ease((d+.79)/.8)+lift
  const flare=ease((d+.21)/.31)
  const bank=b.h*(.9-.94*dive+.97*ease((d+.07)/.47))
  const wing=lift*(.5+.5*Math.cos(15*d))
  const fold=.1+.85*dive*(1-flare)+.23*wing
  const alpha=ease((d+.86)/.2)*ease((1.24-d)/.28)
  let size=.67+.48*height
  show(b.x+9+39*height,b.y-9-77*height,b.angle,.64,fold,true,alpha*(.46-.2*height),bank,wing)
  show(b.x,b.y,b.angle,size,fold,false,alpha,bank,wing)
 }
}

const stormDisc=sprite(400,400,2,()=>{
 const r=random(237);C.translate(200,200)
 oval(0,0,195,195,shade(-3,0,192,'#0b1825','#243d51ed','#58717bd1','#8eabb74f','#e5ffff00'))
 for(let j=0;j<245;j++){
  let a=r()*tau,d=14+146*r(),len=.32+r()*1.95
  let thick=(j%5?1+r()*5:12+r()*23)
  C.beginPath()
  for(let i=0;i<=32;i++){
   let u=i/32,m=a+len*u,b=d*(1-u*.32)+4*Math.sin(m*3+d)
   C.lineTo(Math.cos(m)*b,Math.sin(m)*b)
  }
  for(let i=32;i>=0;i--){
   let u=i/32,m=a+len*u,b=d*(1-u*.32)+4*Math.sin(m*3+d)+thick*Math.sin(u*Math.PI)
   C.lineTo(Math.cos(m)*b,Math.sin(m)*b)
  }
  C.closePath();C.fillStyle=j%5?(j%3?'#eaffff38':'#06334744'):'#d4ecff1e';C.fill()
 }
 for(let j=0;j<200;j++){
  let a=j*2.4,d=40+r()*113,x=Math.cos(a)*d,y=Math.sin(a)*d
  oval(x,y,27,27,shade(x,y,27,'#efffff36','#b2d6ea00'))
 }
 oval(0,0,40,40,shade(0,0,40,'#040e1b','#0a2435ea','#1f3b5366','#4d6b7f00'))
})

const wisps=sprite(368,368,1.5,()=>{
 C.translate(184,184)
 for(let j=0;j<44;j++){
  let a=j*2.4,d=19+(j*37%151),l=.24+(j%8)*.13
  C.lineWidth=j%4?1:2.4;C.strokeStyle=j%3?'#efffff91':'#c2f5ff58'
  C.beginPath();C.arc(0,0,d,a,a+l);C.stroke()
 }
})
function storms(t,cx){
 C.save();C.translate(cx,0);C.globalAlpha=stormLight(t)
 C.fillStyle='#09283c72';C.fillRect(-1000,-1000,2000,2000)
 for(let m of twins(t)){
  C.save();C.translate(m.x,-m.y)
  const z=.81+.052*Math.sin(m.u*6)
  C.scale(z,z*m.dir);C.globalAlpha=m.k*.94
  C.rotate(m.u*spinRate*3.75);stamp(stormDisc,0,0,400)
  C.rotate(m.u*spinRate*1.56);stamp(wisps,0,0,368);C.restore()
 }
 C.restore()
}

const charge=new Image();charge.src='peak-charge.png?v=13';charge.decode?.().catch(()=>{})
function herdScene(t,s,w){
 const rush=stampede(t,w.path,w.sign)
 for(const m of rush){
  if(m.y>110&&m.y<590){
   C.save();C.translate(m.x,-Math.min(295,m.y))
   for(let j=0;j<22;j++){
    let p=(t*1.6+j*.287)%1
    oval(Math.sin(j*15)*p*44,60-130*p,12+p*20,9+22*p,'rgba(231,194,129,'+(.09*(1-p)*ease((590-m.y)/165)*ease((m.y-110)/120))+')')
   }C.restore()
  }
  C.save();C.translate(m.x,-m.y);C.rotate(-Math.atan(m.v/420))
  const frame=Math.round((t*.84+m.id*.317)*64)%64
  C.drawImage(charge,(frame%8)*144,(frame>>3)*216,144,216,-36,-63,72,108)
  C.restore()
 }
}

let activeDate='',seedToken=0;
return {loaded:()=>charge.complete&&charge.naturalWidth>0, ready:fn=>{if(charge.complete)fn();else{charge.addEventListener('load',fn,{once:true});charge.addEventListener('error',fn,{once:true});}},
 render(w,wall,mark,drawGrid,drawNumbers){
 resize();activeDate=w.peakSeed;seedToken=w.peakSeed;
 let t=clamp(wall*.8,0,finish),z=zoom(t),s=distance(t),cx=w.path(s),scale=unit*z;
 C.setTransform(density*scale,0,0,density*scale,density*W/2,density*H/2);
 C.translate(-cx,s);
 landscape(w,s,cx,W/(2*scale)+2,H/(2*scale)+2,false);
 if(t>=41){C.save();C.translate(0,-goal);drawGrid(ease((t-41)/1.4));C.restore()}
 C.translate(0,-s);
 const eagle=raptor(t,w.aim);if(t>21&&t<29.5)herdScene(t,s,w);if(stormLight(t))storms(t,cx);if(eagle)eagleScene(t,cx,eagle,w.aim);
 if(wolfMode&&t>=38&&t<45.55){
  let h=hunter(t,w.sign),next=hunter(t+.04,w.sign);
  C.save();C.globalAlpha=1-ease((t-45)/.55);drawHunter(h.x,-h.y,Math.atan2(next.x-h.x,8.2),t*19,1.04);C.restore();
 }
 let f=t*hz,idx=Math.floor(f),u=f-idx,p=w.frames[idx],q=w.frames[Math.min(idx+1,hz*finish)],count=p.length/3,settle=ease((t-46.2)/1.8);
 for(let i=0;i<count;i++){
  let a=i*3,x=mix(p[a],q[a],u)+3*settle,y=-mix(p[a+1],q[a+1],u)+4*settle,angle=mix(p[a+2],q[a+2],u);
  lamb(x,y,angle,t*(14+i%5*.54)+i*2.1+Math.max(0,t-38)*7,(1-settle)*(wall<0?0:1),.63+.37*(1-ease(t/8))+.19*settle);
 }
 cloudLayer(t,cx,w.sign);
 mark(wall,z,cx);
 if(t>47){C.save();C.translate(0,s-goal);C.globalAlpha=ease(t-47);drawNumbers();C.restore()}
 return count;
 }};
}
let draw;
return {simulate,shape,pens,point,lightsFor,rankRace,zoom:t=>zoom(t*.8),distance:t=>distance(t*.8),
 settle:t=>ease((t*.8-46.2)/1.8),size:t=>.63+.37*(1-ease(t*.8/8))+.19*ease((t*.8-46.2)/1.8),
 init:()=>draw||(draw=renderer()),render:(...a)=>draw.render(...a)};
})();
