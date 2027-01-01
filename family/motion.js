const duel=true
const wolfMode=duel||new URLSearchParams(location.search).get('mode')==='wolf'
const wolfWaves=[[3.2,36]]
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
function zoom(t){return 2.54-1.19*ease((t-2.88)/1.92)-.2*ease((t-4.8)/1.6)-.15*ease((t-6.4)/31.6)}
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
function originalZoom(t){return 1+1.32*(1-ease(t/19))+.22*(1-ease(t/38))}
const pens=Array.from({length:36},(_,i)=>({x:(i%6-2.5)*58,y:(2.5-Math.floor(i/6))*64}))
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
function simulate(seed,hard=false,players=5){
 players=Math.max(1,Math.min(10,Math.trunc(players)||5))
 const {path,width,boulders,sign}=shape(seed),r=random(seed^191719),waves=wolfMode?wolfWaves.slice():[[3,9],[6,13],[10,20],[14,25],[18,31],[22,36],[26,42],[30,48],[34,54],[38,61],[42,68],[46,75],[49,81],[52,88]]
 let aim,flock=[],frames=[],center=path(0)
 function add(t,x,y,side){
  let bird={dodgeX:0.1,dodgeY:0.1,gx:0.1,gy:0.1,fear:0.0,alarm:0.0,bank:0,merge:0.0,lastX:x,lastY:y,stride:0.0,until:0.0,cruise:0,slot:0,x0:0.0,y0:0.0,x,y,vx:-side*67,vy:r()*35-18,side,born:t,angle:0,next:t+.3+r()*1.4,tx:x-center,ty:y,phase:r()*6,pace:r()*1.1+.75}
  flock.push(bird)
 }
 const original=[[-30,29],[20,40],[-3,0],[33,-22],[-26,-41]]
 const start=players===1?[[0,0]]:players<=5?original.slice(0,players):Array.from({length:players},(_,i)=>{
   const rows=players<=9?3:4,base=Math.floor(players/rows),extra=players%rows
   let row=0,j=i;while(j>=base+(row<extra?1:0)){j-=base+(row<extra?1:0);row++}
   const cols=base+(row<extra?1:0)
   return [(j-(cols-1)/2)*43,((rows-1)/2-row)*49]
 })
 start.forEach(([x,y])=>add(0,center+x,y,0))
 for(let f=0;f<=finish*hz;f++){
  let t=f/hz,s=distance(t),advance=s-distance(t-step),z=zoom(t),H=230/z,cam=path(s)
  if(waves.length&&waves[0][0]===t){
   waves.shift()
   const remaining=36-players,sideCount=Math.round(remaining*24/31),rearCount=remaining-sideCount
   for(let side of [-1,1])for(let j=0;j<(side===-1?Math.ceil(sideCount/2):Math.floor(sideCount/2));j++){
    add(t,cam+side*(109+Math.floor(j/4)*27+r()*5),-77+(j%4)*39+r()*8,side)
   }
   for(let j=0;j<rearCount;j++){
    add(t,cam+(j%4-1.5)*29+(j>3?14:0),-238-32*Math.floor(j/4)-r()*8,0)
    flock.at(-1).rear=true
   }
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
    if(t<3.45){
     let calm=1-ease((t-2.75)/.7)
     vx=mix(vx,12*Math.cos(t*2+b.phase)-.33*x,calm)
     vy=mix(vy,14*Math.sin(t*1.86+b.phase)-.23*b.y,calm)
    }
    if(b.born>0&&age<2.2){
     let rush=1-ease((age-1.04)/1.16)
     vx=mix(vx,b.rear?-x*.45+45*Math.sin(b.phase):-b.side*(148+16*Math.sin(b.phase)),rush)
     vy=mix(vy,b.rear?239:44+42*Math.cos(b.phase),rush)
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
  let sep=duel?19.5*1.15+2*(eye?.strength||0)+1.7*stormLight(t):wolfMode?23.6:hard?24:26,aspect=hard?.865:.79
  for(let pass=0;pass<(wolfMode?9:hard?8:6);pass++){
   for(let i=0;i<flock.length;i++){
    let b=flock[i]
    for(let j=0;j<i;j++){
     let q=flock[j],x=b.x-q.x,y=(b.y-q.y)*aspect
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
    for(let o of boulders){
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
