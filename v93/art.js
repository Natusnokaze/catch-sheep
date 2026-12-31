const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d",{alpha:false})
let C=ctx,W,H,density,unit
const tau=2*Math.PI
function resize(){
 W=innerWidth;H=innerHeight;density=Math.min(devicePixelRatio,2,1850/Math.max(W,H))
 canvas.width=Math.round(W*density);canvas.height=Math.round(H*density)
 unit=Math.min(W/400,H/712)
}
resize();addEventListener('resize',resize)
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
   let gate=!cover&&(scene.trail?[[7,-1],[16,1],[26,0]].some(([t,side])=>(!side||side===sign)&&y>=distance(t,true)-175&&y<=distance(t+2.7,true)+175):wavesAt.some(t=>Math.abs(y-span*(t+.52))<110+2.9*t))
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
 for(let rock of scene.boulders)if(Math.abs(rock.y-s)<viewH+(scene.trail&&rock.water?rock.ry+15:180)){if(rock.tree){C.save();C.globalAlpha=.91;stamp(trees[Math.abs(Math.round(rock.y))%3],rock.x,-rock.y,rock.r*2.55);C.restore()}else if(rock.kind)trailProp(rock);else if(rock.water)pool(rock);else stamp(stone,rock.x,-rock.y,rock.r*2.35)}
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
// A narrow pond with a gravel bank, rushes and lily pads.
function pool(o){
 let r=random(312121)
 C.save();C.translate(o.x,-o.y);if(o.r!==53||o.ry!==152)C.scale(o.r/53,o.ry/152)
 oval(0,0,55,155,'#55763f');oval(0,0,52,152,'#dac486')
 let g=C.createLinearGradient(-51,0,51,0)
 ;['#5ecbad','#2b9390','#246785','#3e9e96','#97e1b6'].forEach((c,i)=>g.addColorStop(i/4,c))
 oval(0,0,47,146,g)
 for(let i=0;i<94;i++){
  let a=r()*tau,x=Math.sin(a),y=Math.cos(a)
  oval(x*51,y*150,2+r()*3,2+r()*4,i%3?'#897b57':'#c9bd91',a)
  if(i%4===0)stamp(trees[i%3],x*53,y*153,8+r()*9)
  if(i%6===0){
   oval(x*40,y*126,4,3,'#397458');oval(x*40,y*126-1,4,3,'#98c253')
   if(i%2===0)oval(x*40+1,y*126-2,1.5,1.5,'#ffe2f1')
  }
  let d=r()*.82
  line(x*44*d,y*140*d,x*44*d+r()*8+1,y*140*d,.7,'#d4ffe869')
 }
 C.restore()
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

function drawShepherd(x,y,rot,beat){
 const fur=(coords,fill)=>{C.beginPath();for(let j=0;j<coords.length;j+=2)C.lineTo(coords[j],coords[j+1]);C.closePath();C.fillStyle=fill;C.fill()}
 C.save();C.translate(x,y);C.rotate(rot);C.scale(.91,.91)
 oval(4,7,15,30,'#15352955')
 // Top-down border collie: animated jogging paws under the long coat.
 C.save();C.translate(0,15);C.rotate(.38*Math.sin(beat*.48))
 fur([-3,-1,-7,8,-6,17,-3,24,1,29,5,23,7,14,6,7,3,-1],shade(-3,6,26,'#51585b','#272b30','#171d22'))
 fur([-4,16,0,23,1,29,5,23,6,17,1,19],'#eeeae0');C.restore()
 for(let side of [-1,1]){
  const fore=Math.sin(beat+side*1.57),hind=Math.sin(beat+side*1.57+2.5)
  oval(side*8,-12+fore*6,2.9,9,'#272c30',side*.19)
  oval(side*8,-17+fore*7,2.6,4,'#f8f3e7')
  oval(side*7,13+hind*7,3.2,9,'#292e32',-side*.18)
  oval(side*7,18+hind*8,2.6,4,'#f7f3e8')
 }
 fur([-8,-18,-12,-9,-10,-5,-13,1,-10,6,-11,12,-6,20,0,23,6,20,11,12,10,6,13,1,10,-5,12,-9,8,-18],shade(-6,-8,30,'#555b60','#30363a','#1b2026'))
 fur([-8,-17,-13,-11,-10,-4,-7,-1,-5,-5,0,-3,6,-5,8,-1,12,-7,12,-13,8,-18],shade(-6,-13,18,'#fffdf5','#eeeae2','#c9c9c2'))
 for(let side of [-1,1]){
  C.save();C.scale(side,1)
  fur([4,-20,11,-23,10,-14,8,-11,4,-14], '#23282d')
  fur([7,-20,9,-21,8,-15,6,-14],'#66696b');C.restore()
 }
 oval(0,-19,8,9,shade(-3,-23,15,'#62696a','#292e33','#14191d'))
 fur([-2,-27,-3,-23,-2,-19,-4,-15,0,-12,4,-15,2,-19,3,-23,2,-27],'#f6f2e7')
 oval(0,-26,3.7,3.5,'#f7f4eb');oval(0,-29,2.65,1.9,'#1a1e24')
 C.restore()
}
function trailProp(o){
 const r=random(Math.round(o.y*10)),a=o.r
 C.save()
 C.translate(o.x,-o.y)
 C.lineCap='round'
 if(o.kind==='hay'){
  oval(4,6,a+4,a+3,shade(5,6,a+4,'#573515ce','#57351599','#38411200'))
  oval(1,3,a,a,'#925017')
  oval(0,0,a,a,shade(-a*.35,-a*.35,1.6*a,'#fff3a4','#eab343','#b26119'))
  for(let i=0;i<235;i++){
   const u=r()*tau,v=a*Math.sqrt(r()),x=v*Math.cos(u),y=v*Math.sin(u),phi=u+1.45+r()*.45
   line(x,y,x+Math.cos(phi)*4,y+Math.sin(phi)*4,.45+r()*.9,['#86471c66','#fff1a9bf','#cc73267e'][i%3])
  }
  C.beginPath()
  for(let i=0;i<235;i++){let t=i*.13;C.lineTo(t*.59*Math.cos(t),t*.59*Math.sin(t))}
  C.lineWidth=.85;C.strokeStyle='#994f1d88';C.stroke()
  for(let j of [-1,1]){
   let k=j*a*.49
   line(k-2,-a*.84,k+3,a*.83,2.4,'#7d401d')
   line(k-2.5,-a*.84,k+2.5,a*.83,1,'#ffe192')
  }
 }else if(o.kind==='fence'){
  const d=Math.abs(o.dx)
  line(-d+3,5,d+4,5,12,'#2d321455')
  for(let y of [-3,3]){
   line(-d,y,d,y,5.7,'#4b301c')
   line(-d,y-.6,d,y-.6,3.6,'#b6662e')
   line(-d,y-1.6,d,y-1.6,1.4,'#ffda93')
  }
  for(let x of [-d,0,d]){
   oval(x+1,2,5.8,5.8,'#4c2717')
   oval(x,0,5.3,5.3,'#f8d899')
   oval(x,0,4.1,4.1,'#af6a36')
   oval(x-.6,-.6,2.8,2.8,'#f5c78a')
   oval(x,0,1.35,1.35,'#664323')
  }
 }else{
  let len=Math.hypot(o.dx,o.dy)
  C.rotate(-Math.atan(o.dy/o.dx))
  line(-len+5,6,len+4,6,21,'#3b321660')
  line(-len,0,len,0,20,'#4b2919')
  const bark=C.createLinearGradient(0,-9,0,9)
  ;['#5a301f','#ba7134','#91542b','#67331c','#442115'].forEach((col,i)=>bark.addColorStop(i/4,col))
  line(-len,0,len,0,18,bark)
  for(let j=0;j<64;j++){
   const x=(r()*2-1)*(len-7),y=(r()-.5)*16
   line(x,y,Math.min(len,x+3+r()*12),y+r()*2-1,.6+r(),j%3?'#36190977':'#ffb57477')
  }
  for(const x of [-len,len]){
   oval(x,0,5,10,'#482517');oval(x,0,4,8.6,'#ffcf82')
   oval(x,0,3,6,'#bf7337');oval(x,0,2,4.6,'#ecae65')
  }
  for(let x of [-22,12]){
   const y=x<0?-1:1
   line(x,3*y,x+6,12*y,6,'#57321a')
   oval(x+6,12*y,2.8,2.1,'#dfa560')
   oval(x-4,0,5,2.4,'#572a17')
   oval(x-4,.2,2.7,1,'#c0783e')
  }
 }
 C.restore()
}
