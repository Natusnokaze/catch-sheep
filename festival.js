const blessings=['一羊来富','二羊临春','三羊开泰']
const springType='Spring,"Songti SC","STKaiti",serif'
let level=3,lights=[],picks=[],answers=[],hits=0,winAt=0,replayIndex=-1,cardData=null,historyCard=null,goldHistoryCard=null
if(sunMode){
 document.title='抓住那只羊 · 云岭牧场'
 try{historyCard=JSON.parse(localStorage.springWin||'null')}catch{}
 try{goldHistoryCard=JSON.parse(localStorage.springGoldWin||'null')}catch{}
}
function festivalHelp(){
 mode='help'
 modal('阳光落在哪只羊身上？',`<p>选择一只、两只或三只。可以一个人玩，也可以分工，按阳光出现的顺序各盯一只。</p>
 <p><b>一羊来富</b>　开跑后前 3 秒<br><b>二羊临春</b>　第 10～15 秒<br><b>三羊开泰</b>　第 20～25 秒</p>
 <p>听见叮声，就跟着阳光看。被照亮的小羊会变回白色，第 45 秒狼会追上来。</p>
 <p>60 秒后点出对应数量的小羊，再点一次可取消。顺序不限，全部正确即可保存海报。每天首次成功可领养当天的小羊。</p>
 <button class="play fPlay" onclick="start()">${level===1?'独自出发':'一起出发'}</button><button class="simple" onclick="home()">回首页</button>`)
}
// Select only runners already on screen, scoring separation during each landing.
function routePoint(w,id,t){
 if(w.peak)return Peak.point(w,id,t);
 let f=clamp(t,0,60)*hz,k=Math.floor(f),p=w.frames[k],q=w.frames[Math.min(k+1,w.frames.length-1)],i=id*3
 return {x:mix(p[i],q[i],f-k),y:-mix(p[i+1],q[i+1],f-k),angle:mix(p[i+2],q[i+2],f-k)}
}
function planLights(w,n,rng=Math.random){
 if(w.peak)return Peak.lightsFor(w,n);
 if(w.trail&&n===1){
  const ranked=rankTrial(w),valid=ranked.filter(a=>a.unsafe===0&&a.minStart>=18&&a.margin>=12)
  const pool=(valid.length?valid:ranked.filter(a=>a.unsafe===0)).slice(0,2)
  if(pool.length){let id=pool[Math.floor(rng()*pool.length)].id
   return [{id,from:0,hit:1.47,word:blessings[0],slot:w.slots[id],rang:false}]}
 }
 let events=[]
 for(let a=0;a<n;a++){
  let from=a?10*a+rng()*2:0, candidates=[]
  let count=w.frames[Math.floor(from*hz)].length/3
  for(let i=0;i<count;i++){
   if(events.some(l=>l.id===i))continue
   let dist=999,margin=999,space=999
   for(let j=0;j<=9;j++){
    let t=from+1.05+.21*j, v=routePoint(w,i,t),c=w.path(distance(t,w.trail)),z=zoom(t)
    margin=Math.min(margin,200-Math.abs(v.x-c)*z,252-Math.abs(v.y)*z)
    for(let prev of events){
     let p=routePoint(w,prev.id,t)
     dist=Math.min(dist,Math.hypot(p.x-v.x,p.y-v.y)*z)
    }
    if(j<5){
     let frame=w.frames[Math.floor(t*hz)]
     for(let m=0;m<frame.length;m+=3)if(m!==3*i)space=Math.min(space,Math.hypot(v.x-frame[m],v.y+frame[m+1])*z)
    }
   }
   candidates.push({id:i,score:Math.min(80,margin)*1.5+Math.min(150,dist)+Math.min(55,space)+rng()*44})
  }
  candidates.sort((a,b)=>b.score-a.score)
  let id=candidates[0].id
  events.push({id,from,hit:from+1.47,word:blessings[a],slot:w.slots[id],rang:false})
 }
 return events
}
function newSunRound(){
 lights=planLights(world,level)
 picks=[];answers=lights.map(l=>l.slot);hits=0;cardData=null;replayIndex=-1
}
function sunHint(){
 if(clock<0)return (world.third?'第三关':'第二关')+' · '+(level>1?'各盯一只　':'准备接福　')+'<b>'+Math.ceil(-clock)+'</b>'
 if(world.peak){
  const t=clock*.8;
  if(t>=12.8&&t<17.05)return t<14.85?'天上有动静…':t<15.8?'老鹰俯冲！':'右边还有一只！';
  if(t>=21.95&&t<26.45)return t<22.85?'听，蹄声！':t<24?'野牛来了！':t>=25.3?'还有一群！':'';
  if(t>=29.55&&t<33.06)return '起风了…';
  if(t>=38&&t<39.5)return '狼来了！';
 }else if(world.third&&clock>=47&&clock<48.5)return '六狼围猎！';if(!world.peak&&world.third&&clock>=51&&clock<52.3)return '六犬救场！'
 if(!world.third&&clock>=(world.trail?45:50)&&clock<(world.trail?46.5:51.5))return '狼来了！'
 if(clock>=57)return '等羊群停稳，再选小羊'
 let n=lights.filter(l=>l.hit<=clock).length
 return n===0?'跟着阳光看':('已落下　'+n+' / '+level+'　粒阳光')
}
const goldCoat=sunMode?sprite(32,42,6,()=>{
 stamp(fleece,16,21,32,42)
 C.globalCompositeOperation='source-atop'
 let g=C.createLinearGradient(7,10,23,36)
 g.addColorStop(0,'#ffed65');g.addColorStop(.55,'#ffc214');g.addColorStop(1,'#ee8303')
 C.globalAlpha=.88;C.fillStyle=g;C.fillRect(0,10,32,29)
}):null
function star(x,y,r,color){
 C.save();C.translate(x,y);C.fillStyle=color;C.beginPath()
 C.moveTo(0,-r);C.quadraticCurveTo(r*.12,-r*.12,r*.72,0);C.quadraticCurveTo(r*.12,r*.12,0,r);C.quadraticCurveTo(-r*.12,r*.12,-r*.72,0);C.quadraticCurveTo(-r*.12,-r*.12,0,-r);C.fill();C.restore()
}
function sunDisc(x,y,r,phase){
 C.save();C.translate(x,y);C.rotate(phase*.45)
 oval(0,0,r*3.4,r*3.4,shade(0,0,r*3.4,'#fffcb7','#ffce39ad','#ffb20000'))
 for(let i=0;i<12;i++){
  C.rotate(tau/12);line(0,r*1.22,0,r*(i%2?1.65:2.04),r*.15,'#fff8a1')
 }
 oval(0,0,r,r,'#fffdd0');oval(0,0,r*.83,r*.83,shade(-r*.24,-r*.22,r*1.13,'#fffed1','#ffdf47','#ff9811'))
 C.restore()
}
function sunCover(now){
 const shift=-6
 C.save();C.translate(0,shift)
 let arr=level===3?[[-32,11,.17],[32,11,-.17],[0,-10,0]]:level===2?[[-20,0,.11],[20,0,-.11]]:[[0,0,0]]
 for(let [x,y,r] of arr){
  oval(x,y,28,28,shade(x,y,28,'#fff67d9e','#ffda3600'))
  lamb(x,y,r,now*2+x,.15,1.15)
  C.save();C.translate(x,y);C.rotate(r);C.globalAlpha=.56;stamp(goldCoat,0,0,36.8,48.3);C.restore()
  sunDisc(x,y-28+1.7*Math.sin(x+now*2),3.75,now)
 }
 for(let i=0;i<25;i++){
  let phase=(now*.16+i*.383)%1
  C.globalAlpha=Math.sin(Math.PI*phase)*.91
  star(Math.sin(i*92.2)*54,42-91*phase,.75+1.2*Math.abs(Math.sin(i)),'#ffefa6')
 }
 C.restore()
}
function drawWord(text,y,alpha){
 C.save();C.globalAlpha=alpha;C.font='700 28px '+springType;C.textAlign='center';C.textBaseline='middle'
 C.shadowColor='#402c09';C.shadowBlur=6;C.strokeStyle='#503a0caa';C.lineWidth=3;C.lineJoin='round'
 C.strokeText(text,0,y);C.fillStyle='#fff1a3';C.fillText(text,0,y)
 star(-74,y,6,'#ffe05f');star(74,y,6,'#ffe05f');C.restore()
}
function sunTrail(t,z,cx){
 if(clock<0)return
 C.save()
 C.setTransform(density*unit,0,0,density*unit,density*W/2,density*H/2)
 let sourceY=-H/(2*unit)+Math.max(86,88/unit)
 for(let [idx,l] of lights.entries()){
  let age=t-l.from
  if(age<0)continue
  if(!replay&&!l.rang){l.rang=true;sounds.ding()}
  if(age>3&&!replay)continue
  if(!routePoint(world,l.id,t))continue;
  let b=routePoint(world,l.id,t),k=world.peak?Peak.settle(t):ease((t-58.2)/1.8)
  let x=(b.x-cx+3*k)*z,y=(b.y+4*k)*z
  if(age<3){
   let dest=routePoint(world,l.id,l.hit),zx=world.peak?Peak.zoom(l.hit):zoom(l.hit),endX=(dest.x-world.path(world.peak?Peak.distance(l.hit):distance(l.hit,world.trail)))*zx,endY=dest.y*zx
   if(age<1.47){
    let u=clamp((age-.37)/1.1),side=idx%2?-1:1
    function at(v){
     let p=v*v*(2-v)
     return [endX*p+side*Math.sin(v*Math.PI)*29,mix(sourceY+14,endY,p)]
    }
    let [X,Y]=at(u)
    C.save()
    for(let j=20;j>0;j--){
     let v=u-j*.012;if(v<0)continue
     let [a,d]=at(v),[a2,d2]=at(v+.012)
     C.globalAlpha=(1-j/21)*.96;line(a,d,a2,d2,6*(1-j/21),'#ffe46c')
     if(j%3===0)star(a+Math.sin(j*5+t*4)*8,d,4,'#fffcc2')
    }
    C.globalAlpha=ease(age/.32)
    sunDisc(X,Y,8.5+1.4*Math.sin(t*5),t*3);C.restore()
   }else{
    let a=age-1.47,fade=1-ease((a-.98)/.55),radius=(world.peak?Peak.size(t):(.83+.17*(1-ease(t/10)))*(world.third?.92:1))*z
    C.save();C.globalAlpha=fade
    let rad=radius*25+9
    oval(x,y,rad,rad,shade(x,y,rad,'#ffdb5099','#ffb92477','#ffaf0000'))
    C.translate(x,y);C.rotate(b.angle)
    stamp(goldCoat,0,0,32*radius,42*radius)
    C.restore()
    C.save();C.globalAlpha=fade;C.strokeStyle='#ffed72';C.lineWidth=2.2
    C.beginPath();C.arc(x,y,18*radius+4,0,tau);C.stroke()
    if(a<.75){
     C.globalAlpha=1-a/.75;C.strokeStyle='#ffffda';C.beginPath();C.arc(x,y,(12+34*ease(a/.75))*radius,0,tau);C.stroke()
     for(let j=0;j<9;j++)star(x+Math.cos(j*tau/9)*(17+19*a)*radius,y+Math.sin(j*tau/9)*(17+19*a)*radius,5,'#fff2ad')
    }
    C.globalAlpha=fade;sunDisc(x,y,6*radius*(1-ease(a/.8))+.6,t)
    C.restore()
   }
   drawWord(l.word,sourceY-9,ease(age/.28)*(1-ease((age-1.55)/.72)))
  }
  if(replay&&age>=1.47&&(replayIndex===-1||replayIndex===idx)){
   C.save()
   C.lineWidth=2.4;C.strokeStyle='#fff36b';C.beginPath();C.arc(x,y,17*z,0,tau);C.stroke()
   oval(x,y-18*z,9,9,'#ffdc4a');C.textAlign='center';C.fillStyle='#493316';C.font='bold 13px system-ui';C.fillText(idx+1,x,y-18*z+4);C.restore()
  }
 }
 C.restore()
}
const chapters=[0,39,44.4,49.5],thirdChapters=[0,13,31,47],peakChapters=[0,16,27.5,47.5]
function sunReplayBar(){
 let div=document.createElement('div');div.className='sunReplay'
 if(world.peak&&level===1)div.innerHTML=['开场','飞鹰','野牛','狼来了'].map((name,i)=>'<button onclick="sunSeek('+i+')">'+name+'</button>').join('')
 else if(world.third&&level===1)div.innerHTML=['开场','鹿群','追逐','六狼'].map((name,i)=>'<button onclick="sunSeek('+i+')">'+name+'</button>').join('')
 else if(level===1)div.innerHTML=['开场','草堆','栅栏','倒木'].map((name,i)=>'<button onclick="sunSeek('+i+')">'+name+'</button>').join('')
 else div.innerHTML='<button onclick="sunSeek(-1)">全部</button>'+lights.map((l,i)=>'<button onclick="sunSeek('+i+')">第'+(i+1)+'只</button>').join('')
 layer.append(div);sunReplayTime(clock)
}
function sunReplayTime(t){
 document.querySelectorAll('.sunReplay button').forEach((b,i)=>b.classList.toggle('active',level===1?i===(world.peak?peakChapters:world.third?thirdChapters:chapters).filter(x=>x<=t).length-1:i-1===replayIndex))
}
function sunSeek(i){
 if(level===1){replayIndex=-1;clock=(world.peak?peakChapters:world.third?thirdChapters:chapters)[i];last=performance.now();return}
 replayIndex=i;clock=i<0?0:lights[i].from;last=performance.now()
}
function sunChoose(){
 mode='choose';clock=60;picks=[]
 layer.innerHTML=`<div class="fade dark"></div><div class="end">阳光落在哪${level===1?'':'几'}只羊身上？<small>点选 ${level} 只 · 再点取消${level>1?' · 不分先后':''}</small></div><div class="actions"><div class="fCount"></div><button class="play confirm" onclick="submitSun()" disabled>接福回家</button></div>`
 updateChoices()
}
function updateChoices(){
 layer.querySelector('.fCount').innerHTML=Array.from({length:level},(_,i)=>picks[i]===undefined?'<span>？</span>':'<span class="on">'+(picks[i]+1)+'</span>').join('')
 layer.querySelector('.confirm').disabled=picks.length!==level
 prevMode=''
}
function sunToggle(i){
 let j=picks.indexOf(i)
 if(j!==-1)picks.splice(j,1)
 else if(picks.length<level)picks.push(i)
 else if(level===1)picks=[i]
 else return
 updateChoices()
}
function penColor(i,color){
 if(mode==='choose'||mode==='sunrise')return picks.includes(i)?'#ffe348':color
 if(mode==='result'){
  if(answers.includes(i))return picks.includes(i)?'#8be893':'#ffef48'
  if(picks.includes(i))return '#ff8662'
 }
 return color
}
function sunRings(){
 if(!['choose','sunrise','result'].includes(mode))return
 C.save()
 const show=mode==='result'?[...new Set(picks.concat(answers))]:picks
 for(let i of show){
  let p=activePens()[i],h=compactPens()?32:44
  C.strokeStyle=mode==='result'?'#fffcec':'#fff3a4'
  C.lineWidth=2.4;C.strokeRect(p.x-19.9,-p.y-h/2+1.6,39.8,h-3.2)
  C.beginPath();C.arc(p.x+3,-p.y+3.8,compactPens()?12:15.5,0,tau)
  C.lineWidth=2;C.strokeStyle=mode==='result'&&!answers.includes(i)?'#c33825':'#da7900';C.stroke()
  oval(p.x+14.5,-p.y-(compactPens()?9:14.5),6.2,6.2,'#193e2a')
  C.fillStyle='#fff8da';C.font='bold 10px system-ui';C.textAlign='center'
  C.fillText(mode==='result'?(answers.includes(i)?answers.indexOf(i)+1:'×'):'✓',p.x+14.5,-p.y-(compactPens()?5.5:11))
 }
 C.restore()
}
function submitSun(){
 if(mode!=='choose'||picks.length!==level||new Set(picks).size!==level)return
 hits=picks.filter(i=>answers.includes(i)).length
 if(world.third){try{let r=JSON.parse(localStorage.thirdResults||'[]'),v=r[level-1]??={all:0,won:0,best:0};v.all++;v.best=Math.max(v.best,hits);if(hits===level)v.won++;localStorage.thirdResults=JSON.stringify(r)}catch{}}else sprint.log(level,hits,true)
 if(hits!==level){sunResult();return}
 if(!herd[activeDate])herd[activeDate]=prize
 cardData={n:level,day:activeDate,nums:answers.map(i=>i+1),...(world.third?{third:true,...(world.peak?{sheep:88}:{})}:{})}
 if(world.third)goldHistoryCard=cardData;else historyCard=cardData
 try{localStorage.wool27=JSON.stringify(herd);localStorage[world.third?'springGoldWin':'springWin']=JSON.stringify(cardData)}catch{saved=false}
 mode='sunrise';layer.innerHTML='';winAt=performance.now()/1000;sounds.win()
}
function teamMessage(found,total){
 if(total===1)return '这只羊溜走啦'
 if(!found)return '小羊跑散了，下次一起找回来'
 if(found===2)return '两份福气到家了，还差一只！'
 return total===2?'一份福气到家了，还差一只！':'第一份福气到家了，还有两只！'
}
function sunResult(){
 clock=60;mode='result';replay=false;replayIndex=-1
 let ok=hits===level
 layer.innerHTML=`<div class="fade dark"></div><div class="fOutcome"><strong>${ok?blessings[level-1]+(world.third?' · 金色典藏':' · 全部找回！'):teamMessage(hits,level)}</strong><div>阳光落在 ${answers.map(i=>i+1).join('、')} 号</div><small>${ok?(saved?'今日小羊「'+herd[activeDate].name+'」已在牧场':'本次记录未能保存，请先存下海报'):(level>1?'下局换个顺序，每人认领一粒阳光':'绿色选对　<i>金色漏选</i>　红色选错')}</small></div>
 <div class="actions"><button aria-label="首页" onclick="home()">${icon('back')}</button><button onclick="start(true)">回放</button>${ok?'<button onclick="showPoster(false)">晒海报</button>':'<button onclick="start(true,48)">看追逐</button>'}<button class="play" onclick="start()">${world.third?'重试第三关':'再来一局'}</button></div>`
}
function sunRise(now){
 let t=now-winAt
 C.save()
 C.setTransform(density*unit,0,0,density*unit,W*density/2,H*density/2)
 C.fillStyle='rgba(16,50,41,'+(.92*ease(t/2.2))+')';C.fillRect(-W/unit,-H/unit,W*2/unit,H*2/unit)
 for(let [i,id] of answers.entries()){
  let a=ease((t-.12*i)/1.7),p=activePens()[id]
  let x=mix(p.x,0,a)+35*(i-(level-1)/2)*Math.sin(a*Math.PI),y=mix(-p.y,-92,a)
  if(a<1)sunDisc(x,y,8+6*a,t)
 }
 let a=world.third?ease((t-1.55)/1.1):ease(t/.28)
 if(a>0){
  C.globalAlpha=a;sunDisc(0,-92,51*a,t)
  for(let i=0;i<44;i++)star(181*Math.sin(764*i),260*Math.cos(653*i-t*.21),2.5+2*Math.cos(i+t*5),'#ffda7c')
  C.textAlign='center';C.font='700 53px '+springType;C.fillStyle='#ffdc82';C.fillText(blessings[level-1],0,40)
  C.font='600 18px system-ui';C.fillStyle='#fff8d7';C.fillText(['一缕阳光，财源广进','两缕阳光，双喜临门','三缕阳光，三份福气'][level-1],0,93)
  C.fillText(world.third?'愿新的一年，阖家安康，万事顺遂':'第二关通过 · 即将挑战第三关',0,134)
 }
 C.restore()
 if(!world.third&&t>=2){beginThird();return}
 if(world.third&&t>=4.6){sunResult();showPoster(false)}
}
// A local, portrait-format keepsake. No image leaves the browser.
function poster(data){
 return sprite(360,480,3,()=>{
  const n=data.n
  function textLine(txt,y,size,color,serif=true){
   C.fillStyle=color;C.textAlign='center';C.font='700 '+size+'px '+(serif?springType:'system-ui');C.fillText(txt,180,y)
  }
  const red=data.third?'#77501c':'#a02b1f',gold='#ffdc8e',cream='#fff2c9'
  let sky=C.createLinearGradient(0,0,0,310)
  sky.addColorStop(0,'#fff6d6');sky.addColorStop(.62,'#ffdb86');sky.addColorStop(1,data.third?'#bd8a30':'#ec7835')
  C.fillStyle=sky;C.fillRect(0,0,360,480)
  C.save();C.translate(180,218)
  for(let i=0;i<72;i++){C.rotate(tau/72);line(0,84,0,i%2?107:99,.6,'#dc7937')}
  oval(0,0,78,78,'#dc592f');oval(0,0,73,73,shade(0,15,100,'#ffc557','#fa8e35','#e65926'))
  for(let i=0;i<11;i++)line(-80,8+6*i,80,8+6*i,.75,'#ffe59caa')
  C.restore()
  for(let side of [-1,1]){
   let x=180+side*139
   line(x,0,x,94,1.3,'#b34b28')
   for(let i=-2;i<=2;i++)line(x+i,87,x+1.4*i,103+Math.cos(i)*2,.9,red)
   oval(x,59,20,24,red)
   for(let i=0;i<3;i++){C.beginPath();C.ellipse(x,59,6+6*i,23,0,0,tau);C.strokeStyle='#fbb254';C.lineWidth=.8;C.stroke()}
   for(let y of [34,82]){C.fillStyle='#813a20';C.fillRect(x-9,y,18,3)}
   oval(x,89,3,3,'#e28f2e')
   for(let j=0;j<3;j++){
    let y=153+j*24,a=180+side*(131+Math.sin(j*1.2)*33)
    oval(a,y,36,3,'#fff3c4');oval(a-10,y-3,11,6,'#fff3c4');oval(a+6,y-4,9,10,'#fff3c4')
   }
  }
  textLine(data.third?'✦　金 色 典 藏　✦':'抓 住 那 只 羊',46,12,red)
  textLine(blessings[n-1],99,46,red)
  textLine('✦   '+data.day.replaceAll('-',' . ')+'   ✦',123,11,'#964523',false)
  for(let j=0;j<3;j++){
   C.beginPath();C.moveTo(0,480)
   for(let i=0;i<=360;i+=2)C.lineTo(i,241+j*24+Math.cos((i-180)/49+j*1.5)*18+7*Math.sin(i/28+j))
   C.lineTo(360,480);C.fillStyle=(data.third?['#b78938','#8d6226','#543b16']:['#da7a34','#b64627','#8d221d'])[j];C.fill()
   C.strokeStyle='#f7bf66';C.lineWidth=1.25;C.stroke()
  }
  for(let i=0;i<24;i++)star(22+(i*53)%316,273+(i*47)%55,i%3+1,gold)
  function mascot(x,y,k,tilt){
   C.save();C.translate(x,y);C.scale(k,k);C.rotate(tilt)
   oval(0,38,32,5,'#64232377')
   for(let s of [-1,1])oval(s*16,30,5.5,11,'#462b28')
   for(let i=0;i<17;i++)oval(29*Math.cos(tau*i/17),25*Math.sin(tau*i/17),11,11,'#ffe2a1')
   for(let i=0;i<17;i++)oval(28*Math.cos(tau*i/17),23*Math.sin(tau*i/17)-2,11,11,'#fff6d8')
   oval(0,0,32,29,'#fff6d8')
   for(let s of [-1,1]){oval(s*27,-8,11,5.5,'#49302b',s*.38);oval(s*29,-7,6,2.5,'#d99271',s*.38)}
   oval(0,-3,22,21,'#442c29')
   for(let i=-2;i<=2;i++)oval(i*7,-22+Math.abs(i)*2,7.6,6.9,'#fff8df')
   for(let s of [-1,1]){
    oval(s*14,5,4,2,'#c37050')
    C.beginPath();C.arc(s*9,-.5,3.2,Math.PI,tau);C.strokeStyle=cream;C.lineWidth=1.8;C.stroke()
   }
   oval(0,4,2.5,1.5,cream);C.beginPath();C.arc(0,5,4,.45,2.7);C.lineWidth=1.35;C.stroke()
   C.beginPath();C.arc(0,-3,26,.78,2.36);C.lineWidth=5;C.strokeStyle='#d23622';C.stroke()
   oval(0,24,5,5,'#ffb328');oval(-1,22,1.8,1.8,cream)
   C.restore()
  }
  if(n===3){mascot(96,259,.99,-.15);mascot(264,259,.99,.15);mascot(180,271,.82,0)}
  else if(n===2){mascot(128,258,1.16,.09);mascot(232,258,1.16,-.09)}
  else mascot(180,254,1.38,0)
  textLine(data.third?'60 秒 · '+(data.sheep||128)+' 只羊 · 找回 '+n+' 只福羊':'从 88 只羊里，找回了'+['一','两','三'][n-1]+'只福羊',348,data.third?15:16,cream,false)
  textLine('—   '+data.nums.map(i=>i+'号').join('   ·   ')+'   —',372,12,gold,false)
  textLine('愿新的一年',406,14,cream)
  textLine('我们依然能在人海中一眼找到彼此',433,16,cream)
  textLine('云 岭 牧 场',459,10,gold)
  C.strokeStyle='#da9a40';C.lineWidth=1.5;C.strokeRect(8,8,344,464)
  C.strokeStyle='#ffdf87';C.lineWidth=.6;C.strokeRect(12,12,336,456)
 })
}
function showPoster(old,gold=false){
 let data=old?(gold?goldHistoryCard:historyCard):cardData
 if(old&&data)level=data.n
 if(!data)return
 let picture=poster(data).toDataURL('image/png')
 mode='poster'
 layer.innerHTML=`<div class="posterBackdrop"><img alt="${blessings[data.n-1]}${data.third?'金色典藏':'成就'}海报"><p>长按图片可保存到相册</p><div><button onclick="${old?'home()':'sunResult()'}">${old?'回首页':'看结果'}</button><a download="${blessings[data.n-1]}${data.third?'-金色典藏':''}-${data.day}.png">保存海报</a>${old?'':data.third?'<button onclick="home()">回首页</button>':'<button onclick="start()">再来一局</button>'}</div>${old&&goldHistoryCard&&!gold?'<button onclick="showPoster(true,true)">金色典藏</button>':''}${old&&gold&&historyCard?'<button onclick="showPoster(true)">普通纪念卡</button>':''}</div>`
 layer.querySelector('img').src=picture;layer.querySelector('a').href=picture
}
