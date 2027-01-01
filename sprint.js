const sprint=(()=>{
const cream='#fff7dc'
const names=['一羊来富','二羊临春','三羊开泰'],counts=[6,8,12],times=[10,12,15],hz=60
function match(ps,slots){
 // Minimum total squared displacement keeps the final approach short and uncrossed.
 const costs=new Map()
 function best(i,mask){
  if(i===ps.length)return [0,[]]
  if(costs.has(mask))return costs.get(mask)
  let min=[Infinity,[]]
  slots.forEach(({x,y},j)=>{
   if(mask & 1<<j)return
   let [sum,rest]=best(i+1,mask|1<<j)
   sum+=(ps[i].x-x)**2+(ps[i].y-y)**2
   if(sum<min[0])min=[sum,[j,...rest]]
  })
  costs.set(mask,min);return min
 }
 return best(0,0)[1]
}
function makeRun(level,r=Math.random){
 const count=counts[level-1],end=times[level-1],cols=level===1?2:4,rows=count/cols,d=level===1?99:78
 const slots=Array.from({length:count},(_,i)=>({x:(i%cols-(cols-1)/2)*d,y:(Math.floor(i/cols)-(rows-1)/2)*d}))
 const runners=[],frames=[],lights=[],speed=[112,140,160][level-1],settle=end-3
 let order,entry
 function add(x,y){runners.push({x,y,vx:0,vy:0,a:r()*6,b:r()*6,phase:r()*6,angle:0})}
 if(level===1)add(0,0)
 else for(let i=-1;i<=1;i++)add(i*84,(r()-.5)*90)
 const start=runners.length
 const offset=r()*6
 for(let f=0;f<=end*hz;f++){
  let t=f/hz
  if(runners.length<count&&t>=(level===1?1.45:.65)+(.81+.08*(level===3))*(runners.length-start)){
   add((runners.length%2?1:-1)*(58+r()*69),330)
  }
  if(t===settle){
   order=match(runners,slots)
   entry=frames[f-1]
  }
  if(order){
   const remaining=(end-t)/3, progress=1-remaining**2.25
   frames.push(entry.map((p,i)=>{
    const dest=slots[order[i]],dx=dest.x-p.x,dy=dest.y-p.y
    const angle=Math.atan2(dx,320-dy)
    const aim=mix(p.angle,angle,ease((t-settle)/.38))
    return {x:mix(p.x,dest.x,progress),y:mix(p.y,dest.y,progress),phase:p.phase,angle:aim*ease(remaining*2)}
   }))
   continue
  }
  for(const [i,p] of runners.entries()){
   let k=[.68,1.02,1.2][level-1],a=k*t+p.a,b=t*k*.88+p.b
   let x=111*Math.sin(a)+20*Math.sin(b*2.17)+15*Math.sin(t+offset),y=108*Math.cos(b)+24*Math.sin(a*1.7)
   let gain=2.15
   let vx=(x-p.x)*gain,vy=(y-p.y)*gain
   let ratio=Math.min(1,(speed*.86)/(Math.hypot(vx,vy)||1))
   p.vx=mix(p.vx,vx*ratio,.105);p.vy=mix(p.vy,vy*ratio,.115)
   p.x+=p.vx/hz;p.y+=p.vy/hz
  }
  for(let iter=0;iter<5;iter++)for(const [i,p] of runners.entries()){
   for(let j=0;j<i;j++){
    let q=runners[j],dx=p.x-q.x,dy=(p.y-q.y)*.81,m=Math.hypot(dx,dy)||.0001
    if(m>=42)continue
    let k=(42-m)*.5/m
    p.x+=dx*k;q.x-=dx*k;p.y+=dy*k/.81;q.y-=dy*k/.81
   }
   p.x=clamp(p.x,-143,143);p.y=Math.max(-172,p.y)
  }
  frames.push(runners.map((p,i)=>{
   let last=frames[f-1]?.[i]
   p.angle=mix(p.angle,last?Math.atan2((p.x-last.x)*hz,Math.max(65,speed-(p.y-last.y)*hz)):0,.14)
   return {x:p.x,y:p.y,angle:p.angle,phase:p.phase}
  }))
 }
 for(let a=0;a<level;a++){
  let hit=1+a*4,frame=frames[hit*hz],best=-1,id
  frame.forEach((p,i)=>{
   if(p.y>153||lights.some(l=>l.id===i))return
   let gap=Math.min(145,...lights.map(l=>Math.hypot(frame[l.id].x-p.x,frame[l.id].y-p.y)))
   let score=r()*95+gap
   if(score>best){best=score;id=i}
  })
  lights.push({hit,id,slot:order[id]})
 }
 return {level,count,end,speed,slots,cols,d,frames,lights,order}
}

// Same camera braking curve as the 88-sheep course. Keep the pen fixed on the ground.
function travelled(g,t){
 const entry=g.end-3, len=1.5, cruise=240
 const u=clamp(t-entry+len,0,len)
 const v=clamp(t-entry,0,3)
 return Math.min(t,entry)*g.speed+(cruise-g.speed)*u*u/(2*len)+cruise*(v-v*v/6)
}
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
const host=document.getElementById('hub')
const root=host.attachShadow({mode:'open'})
root.innerHTML=`<style>*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
:host{margin:0;overflow:hidden;background:#204c35;color:#fff9db;font:600 16px system-ui,"PingFang SC",sans-serif;user-select:none;-webkit-user-select:none}
canvas,#stage{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%)}
canvas{height:100%;width:100%}
#stage{width:400px;height:712px;text-align:center;transform-origin:center}
button{font:inherit;border:none;cursor:pointer;background:#153c31da;border-radius:24px;color:inherit;padding:11px 16px;box-shadow:0 2px 1px #122e2288;min-height:43px}
button:active{transform:translateY(2px)}
button:disabled{opacity:.65;cursor:auto}
header,footer{position:absolute;left:18px;right:18px;display:flex;align-items:center;justify-content:space-between;gap:8px}
header{top:6px;font-size:15px}header span{display:flex;align-items:center;gap:7px;letter-spacing:2px}
svg{width:25px;height:25px;vertical-align:middle}
header button{padding:8px 12px;font-size:14px;background:#0b31298a;border:1px solid #fff3b844}
footer{bottom:15px;justify-content:center}
h1{font:700 55px/1.2 Spring,serif;letter-spacing:2px;color:#fff6cc;margin:0;text-shadow:0 3px #88461a,0 5px 6px #24391c}
.hero{position:absolute;top:67px;width:100%}
.ribbon{display:inline-block;background:linear-gradient(#e64d2d,#bc2819);color:#ffe9a7;padding:5px 28px 6px 34px;letter-spacing:6px;clip-path:polygon(0 0,50% 6%,100% 0,94% 50%,100% 100%,50% 94%,0 100%,6% 50%);margin-top:9px;font-size:17px}
.menu{position:absolute;top:341px;left:42px;width:316px;display:grid;gap:16px}
.menu button{display:flex;align-items:center;justify-content:space-between;background:linear-gradient(#fffde8,#ffedbc);border:2px solid #fff4c2;border-radius:22px;color:#50331a;box-shadow:0 4px #bd803b,0 8px 12px #1e351955;height:80px;padding:8px 23px}
.menu b{font:700 26px/1.2 Spring,serif;letter-spacing:2px}
.menu span{background:#31624a;color:#fff7d4;font-size:15px;border-radius:20px;padding:7px 13px}
.menu button:nth-child(2) span{background:#995522}
.menu button:nth-child(3) span{background:#b73721}
.menu button:nth-child(4){height:56px;padding:8px 16px}.menu button:nth-child(4) b{font-size:22px;letter-spacing:1px}.menu button:nth-child(4) span{font-size:12px;padding:6px 8px;background:#315d40}
.cover{top:100px}
.cover h1{font-size:57px;letter-spacing:3px;text-shadow:0 2px #934316,0 4px #742f19,0 8px 13px #123429}
.cover .ribbon{margin-top:18px}
.launch{position:absolute;bottom:111px;left:73px;width:254px;height:74px;background:linear-gradient(#f85932,#c02819);border:3px solid #ffe498;box-shadow:inset 0 0 0 3px #ac2c15,inset 0 6px 2px #ff9064,0 5px #873316,0 10px 20px #19331d8c;color:#fff5cd;font-size:27px;letter-spacing:5px;border-radius:42px;text-shadow:0 2px #9a2117;padding-left:21px}
.launch:before,.launch:after{content:'✦';color:#ffdb76;font-size:16px;vertical-align:middle;margin:0 8px}
.duo{display:flex;gap:8px;justify-content:center;margin:8px 0 15px}.tools{display:grid;gap:12px}.tools a{padding:10px}.tools h2{margin-bottom:0}
.pass{position:absolute;bottom:56px;color:#ffedaa;text-shadow:0 2px 5px #11331b;left:0;right:0;font-size:21px}
small{display:block;margin-top:4px;font-size:14px;font-weight:550}
.tip{position:absolute;top:303px;width:100%;font-size:17px;text-shadow:0 1px 4px #062514,0 0 10px #163c20}
a{color:#fff2ca;text-decoration:none}
.prompt{position:absolute;top:48px;left:0;right:0;text-shadow:0 2px 5px #112b19}
h2{font-size:28px;margin:0 0 9px;color:#fff4b7}
.bar{position:absolute;left:20px;right:20px;top:53px;height:4px;background:#153b32;border-radius:5px;overflow:hidden}
.bar i{display:block;background:#fdd55e;height:100%;transform-origin:left}
.bottom{position:absolute;bottom:26px;width:100%;text-shadow:0 1px 4px #173425}
.gold,.on{color:#4a2a11;background:linear-gradient(#fff2a6,#ffc554);box-shadow:0 3px #a75620}
.gold{font-size:18px;min-width:85px}
.sheet{position:absolute;top:50%;width:348px;left:26px;transform:translateY(-50%);background:#123c32f7;border-radius:26px;border:1px solid #eacf86;padding:32px 22px;line-height:1.75}
.sheet p{text-align:left;font-weight:500}
.slot{position:absolute;padding:0;background:transparent;border:0;border-radius:0;box-shadow:none}
.recap{bottom:88px}.recap button{padding:8px 13px}
input{width:195px;accent-color:#ffd665}
.note{font-weight:500;line-height:1.8}

:host([hidden]){display:none}
:host{background:none}
header{gap:6px;text-shadow:0 1px 3px #06251d,0 0 6px #143428}header span{margin-right:auto}
.tip{top:302px;font-size:16px}
.sheet{line-height:1.6}.sheet small{color:#f7dfa0}
.sheet p{margin:14px 0;font-size:16px}
.sheet b{color:#ffe198}
.prompt,.bottom{text-shadow:0 1px 2px #15321c,0 1px 8px #0b281a}
</style><main id="stage"></main>`
const ui=root.getElementById('stage')
const mountain='<svg viewBox="0 0 30 26" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path d="M2 22 13 4l11 18H2M18 12l4-5 7 15h-5M9 11l4 2 3-3"/><circle fill="#ffe684" stroke="none" cx="5" cy="6" r="3"/></svg>'

let state='home',g,t=0,previous=0,picks=[],watch=-1,rate=1,paused=false,record=[],replay=false
try{record=JSON.parse(localStorage.shortResults||'[]')}catch{}
function fit(){ui.style.transform='translate(-50%,-50%) scale('+unit+')'}
fit();addEventListener('resize',fit)
function sound(){return '<button data-sound onclick="sounds.toggle();this.textContent=sounds.label()">'+sounds.label()+'</button>'}

let longRecord=[]
try{longRecord=JSON.parse(localStorage.longResults||'[]')}catch{}
function log(n,score,long=false){
 let list=long?longRecord:record
 let stats=list[n-1]??={all:0,won:0,best:0}
 stats.all++;stats.best=Math.max(stats.best,score)
 if(score===n)stats.won++
 try{localStorage[long?'longResults':'shortResults']=JSON.stringify(list)}catch{}
}
function leave(){host.hidden=true;ui.innerHTML='';tile=null;state='off';paused=false;sounds.stop()}
function home(){
 state='home';host.hidden=false;replay=false;paused=false;sounds.stop();g=null
 ui.innerHTML='<div class="hero cover"><h1>抓住那只羊</h1><div class="ribbon">福羊迎春</div></div><button class="launch" aria-label="开始游戏" onclick="sprint.modes()">开始游戏</button>'
}
function modes(){
 state='modes';replay=false;paused=false;sounds.stop();g=null
 ui.innerHTML=`<header><button onclick="sprint.home()">返回</button><button onclick="sprint.tools()">更多</button></header>
 <div class="hero"><h1>抓住那只羊</h1><div class="ribbon">选择模式</div></div>
 <div class="tip">盯住被阳光照亮的羊，进圈后找出来</div>
 <div class="menu">${names.map((name,i)=>`<button onclick="sprint.start(${i+1})"><b>${name}</b><span>${['单人模式','双人模式','三人模式'][i]}</span></button>`).join('')}<button onclick="location.href='family/'"><b>合家欢竞技</b><span>1～10人 · 36只羊</span></button></div>`
}
function tools(){
 state='info'
 ui.innerHTML=`<div class="sheet tools"><h2>云岭牧场</h2><div class="duo">${sounds.musicButton()}${sound()}</div><button onclick="sprint.info()">怎么玩</button><button onclick="sprint.info(true)">我的战绩</button><button onclick="enterLong(1,'farm')">我的牧场 · ${Object.keys(herd).length}</button>${historyCard?'<button onclick="enterLong(1,\'poster\')">成就海报</button>':''}<a href="?mode=wolf">其他玩法</a><button class="gold" onclick="sprint.modes()">返回</button></div>`
}
function info(stats=false){
 state='info'
 const line=s=> (s?.won||0)+' 胜 / '+(s?.all||0)+' 局'
 ui.innerHTML='<div class="sheet"><h2>'+(stats?'我的战绩':'跟着阳光看')+'</h2>'+(stats?names.map((name,i)=>'<p><b>'+name+'</b><br>第一关　'+line(record[i])+'　最好 '+(record[i]?.best||0)+' / '+(i+1)+'<br>第二关　'+line(longRecord[i])+'　最好 '+(longRecord[i]?.best||0)+' / '+(i+1)+'</p>').join('')+'<small>战绩仅保存在当前浏览器</small>':'<p>选一、二或三只福羊。看清阳光照到了谁，金光消失后继续盯着它。多人可以一人盯一只。</p><p><b>第一关</b>　阳光在第 1、5、9 秒依次落下。找齐本关福羊，自动进入第二关。</p><p><b>第二关</b>　前 3 秒、第 10～15 秒和第 20～25 秒分别出现阳光。第 45 秒，小心狼！</p><p><b>第三关</b>　第二关通关后自动挑战 128 只羊，百兽闹春，六狼围猎与六犬救场，成功可保存金色典藏纪念卡。</p><p>进圈后点出目标，顺序不限，再点取消。全部找对就获胜，第二关获胜还能领养当日小羊、保存海报。</p>')+'<br><button class="gold" onclick="sprint.tools()">返回</button></div>'
}
function start(level){
 nextRun(level);sounds.stop();sounds.unlock();g=makeRun(level);t=level===1?-1.5:-3;watch=-1;paused=replay=false;rate=1;picks=[];previous=performance.now();state='run';hud()
}
function hud(){
 ui.innerHTML='<header><span id="count"></span><strong id="sec"></strong><button onclick="sprint.pause()">暂停</button></header><div class="bar"><i></i></div>'+(replay?'<footer class="recap">'+['全部',...g.lights.map((_,j)=>'第'+(j+1)+'只')].map((b,i)=>'<button class="'+(watch===i-1?'on':'')+'" onclick="sprint.review('+(i-1)+')">'+b+'</button>').join('')+'</footer><footer><button onclick="sprint.result()">退出</button><input aria-label="回放进度" type="range" min="0" step=".01" max="'+g.end+'" oninput="sprint.seek(this.value)"><button onclick="sprint.speed(this)">'+rate+'×</button></footer>':'<div id="hint" class="bottom"></div>')
}
function pause(){
 if(state!=='run'||paused)return
 paused=true;sounds.stop()
 ui.innerHTML='<div class="sheet"><h2>已暂停</h2><div class="duo">'+sounds.musicButton()+sound()+'</div>'+(replay?'':'<button onclick="sprint.start('+g.level+')">跟丢了，重新出发</button><br><br>')+'<button class="gold" onclick="sprint.resume()">继续</button> <button onclick="sprint.modes()">换模式</button></div>'
}
function resume(){paused=false;previous=performance.now();hud();sounds.unlock()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function review(i=-1){
 replay=true;paused=false;watch=i;t=i<0?0:g.lights[i].hit-.99;state='run';previous=performance.now();hud()
}
function pick(j){
 if(state!=='choose')return
 if(picks.includes(j))picks.splice(picks.indexOf(j),1)
 else if(picks.length<g.level)picks.push(j)
 choose()
}
function choose(){
 state='choose';sounds.stop()
 ui.innerHTML='<div class="prompt"><h2>阳光落在了哪里？</h2>选出 '+g.level+' 只羊，顺序不限</div>'+g.slots.map(({x,y},i)=>'<button class="slot" aria-label="'+(i+1)+'号羊" aria-pressed="'+picks.includes(i)+'" onclick="sprint.pick('+i+')" style="width:'+g.d+'px;height:'+g.d+'px;left:'+(200+x-g.d/2)+'px;top:'+(356+y-g.d/2)+'px"></button>').join('')+'<div class="bottom" style="bottom:110px">已选 '+picks.length+' / '+g.level+' 只　·　再点一次取消</div><footer><button onclick="sprint.modes()">换模式</button><button class="gold" onclick="sprint.submitPicks()" '+(picks.length===g.level?'':'disabled')+'>接福回家</button></footer>'
}
function hits(){return g.lights.filter(l=>picks.includes(l.slot)).length}
function submitPicks(){
 if(state!=='choose'||picks.length!==g.level)return
 log(g.level,hits())
 if(hits()===g.level)sounds.win()
 result()
}
let advanceAt=0
function result(){
 t=g.end;state='result';paused=replay=false
 if(hits()===g.level){
  state='pass';advanceAt=performance.now()+1750
  ui.innerHTML='<div class="prompt"><h2>第一关通过！</h2>'+names[g.level-1]+' · 全部找回</div><div class="pass">第二关　来试试 88 只羊！</div>'
  return
 }
 ui.innerHTML='<div class="prompt"><h2>'+teamMessage(hits(),g.level)+'</h2><div class="note">阳光落在 '+g.lights.map(l=>l.slot+1).join('、')+' 号<br>'+(g.level===1?'金色是被阳光照亮的羊':'下局换个顺序，每人认领一粒阳光')+'</div></div><footer><button onclick="sprint.modes()">换模式</button><button onclick="sprint.review()">回放</button><button class="gold" onclick="sprint.start('+g.level+')">再试一次</button></footer>'
}
const field={width:()=>171,path:()=>0,boulders:[]}
let tile
function background(s,cover){
 let ww=W/unit/2,hh=H/unit/2,k=cover?0:Math.floor(s/600)
 if(!tile||tile.k!==k||tile.w!==ww||tile.h!==hh||tile.cover!==cover){
  let d=Math.min(unit*density,1.25,3800/(2*ww),3900/(2*hh+606))
  tile={k,w:ww,h:hh,cover,image:sprite(ww*2+2,hh*2+606,d,()=>{
   C.translate(ww+1,hh+603+k*600)
   terrain(field,k*600+300,0,ww+4,hh+305,true)
  })}
 }
 const src=tile.image
 C.drawImage(src,src.width/(ww*2+2),(603-s+k*600)*src.height/(hh*2+606),src.width*ww/(ww+1),src.height*hh/(hh+303),-ww,-hh,ww*2,hh*2)
 let grad=C.createLinearGradient(0,-hh,0,hh)
 for(let [u,c] of (cover?[[0,'#052e2afc'],[.15,'#0b392bc4'],[.32,'#325c2410'],[.43,'#1a481e90'],[.76,'#113c2ad1'],[1,'#062a27fa']]:[[0,'#0c3026ed'],[.21,'#1a421f00'],[.77,'#1a421f00'],[1,'#062f2af2']]))grad.addColorStop(u,c)
 C.fillStyle=grad;C.fillRect(-ww,-hh,2*ww,2*hh)
}
function coverScene(now){
 const r=random(738)
 oval(0,-10,303,303,shade(0,-10,303,'#fffaa1cf','#ffe65355','#ffda3200'))
 C.save();C.translate(0,-62);C.rotate(.025*Math.sin(now*.7))
 for(let j=0;j<28;j++){
  C.rotate(tau/28);C.beginPath();C.moveTo(0,0);C.lineTo(-13,220);C.lineTo(13,220);C.fillStyle='#fff59415';C.fill()
 }
 C.restore()
 for(let side of [-1,1]){
  C.save();C.translate(side*140,-302);C.rotate(.035*Math.cos(now+side))
  line(0,-320,0,0,2,'#f7bc5c')
  for(let j=-2;j<=2;j++)line(j*1.65,16,j*1.95+1,39+Math.cos(j)*3,1.8,'#ffb740')
  oval(0,0,22,20,shade(-8,-6,33,'#ff9354','#ef3b25','#af2013'))
  for(let k of [8,16]){C.strokeStyle='#ffca6488';C.lineWidth=1.2;C.beginPath();C.ellipse(0,0,k,19,0,0,tau);C.stroke()}
  for(let y of [-20,20])line(-10,y,10,y,4,'#ffd16c')
  C.restore()
 }
 for(let j=0;j<44;j++){
  let x=r()*312-156,y=105-((r()*250+now*11)%250)
  star(x,y,1.5+3*Math.abs(Math.sin(j+now*1.6)),'#fffbb5')
 }
 for(let i of [-1,1,0]){
  const x=i*102,y=i?-24:17,k=i?1.28:1.82
  oval(x,y+k*35,42*k,10*k,'#20421e66')
  mascot(x,y+4*Math.sin(now*2.6+i*1.6),k,i*.13+.027*Math.cos(now*2.6+i))
 }
 for(let side of [-1,1])for(let j=0;j<12;j++){
  let x=side*(66+r()*88),y=90+r()*42-23*(Math.abs(x)-66)/88,size=r()*2+1.2
  for(let k=0;k<6;k++)oval(x+Math.sin(k*tau/6)*size,y+Math.cos(k*tau/6)*size,size*.73,size*.89,'#fffae5')
  oval(x,y,size*.75,size*.75,'#ffb825')
 }
}
function intro(now){
 oval(0,-116,161,100,shade(0,-106,159,'#fff9a1bc','#ffeb6400'))
 for(let j=0;j<34;j++){
  let x=158*Math.sin(j*127),y=-171+(j*17)%105+3*Math.cos(j+now)
  star(x,y,2.7+1.7*Math.sin(now*2+j),'#fff69e')
 }
 for(let i of [-1,1,0]){
  let x=i*91,y=i?-120:-110,k=i?1.04:1.30
  oval(x,y+k*33,42*k,9*k,'#19320d44')
  mascot(x,y+3*Math.sin(now*3+i*2),k,i*.13+.025*Math.cos(now*3))
 }
}
function grid(a,offset,label){
 C.save();C.translate(0,offset)
 C.save();C.globalAlpha=a
 let d=g.d
 g.slots.forEach(({x,y},i)=>{
  let yes=state!=='run'&&picks.includes(i),right=(state==='result'||state==='pass')&&g.lights.some(l=>l.slot===i)
  C.fillStyle='#613d22';C.fillRect(x-d/2-.8,y-d/2-.8,d+1.6,d+1.6)
  C.fillStyle=yes?(state==='result'&&!right?'#ea8b72':'#78ca89'):right?'#ffbf27':'#fce49a'
  C.fillRect(x-d/2+1.5,y-d/2+1.5,d-3,d-3)
  C.save();C.globalAlpha=label;C.font='bold 15px system-ui';C.fillStyle='#332514';C.textAlign='left'
  C.fillText(i+1,x-d/2+6,y-d/2+18);C.restore()
  if(yes||right){oval(x+d/2-13,y-d/2+14,10,10,yes&&!right&&state==='result'?'#9a271b':'#245131')
   C.textAlign='center';C.fillStyle='#fff';C.fillText(yes?(state==='result'&&!right?'×':'✓'):'☀',x+d/2-13,y-d/2+19)}
 })
 C.restore();C.restore()
}
function light(l,i,frame){
 let a=t-l.hit
 if(a< -1)return
 let dest=g.frames[l.hit*hz][l.id],p=frame[l.id]
 if(!replay&&!l.rang){sounds.ding();l.rang=true}
 if(a<1.15){
  drawWord(names[i],-267,1-ease((a-.35)/.56))
  if(a<0){
   let u=clamp((a+1)/1),at=v=>[dest.x*v+(i%2?-35:35)*Math.sin(v*Math.PI),mix(-241,dest.y,v*v*(2-v))]
   for(let j=16;j>0;j--){let v=u-j*.016;if(v<0)continue;line(...at(v),...at(v+.016),5*(1-j/17),'#fff39cbd')}
   sunDisc(...at(u),10,t*3)
  }else{
   C.save();C.globalAlpha=1-ease((a-.55)/.6);C.translate(p.x,p.y);C.rotate(p.angle)
   oval(0,0,46,46,shade(0,0,46,'#ffe44a','#ffbd0f00'));stamp(goldCoat,0,0,46,60)
   C.strokeStyle='#ffed68';C.lineWidth=2.5;C.beginPath();C.arc(0,0,29+a*5,0,tau);C.stroke();C.restore()
  }
 }
 if(replay&&a>=0&&(watch===i||watch===-1)){
  C.strokeStyle='#fff172';C.lineWidth=3;C.beginPath();C.arc(p.x,p.y,25,0,tau);C.stroke()
  oval(p.x,p.y-25,10,10,'#a33616');C.fillStyle='#fff';C.font='bold 14px system-ui';C.textAlign='center';C.fillText(i+1,p.x,p.y-20)
 }
}
function render(now){

 C.setTransform(density*unit,0,0,density*unit,density*W/2,density*H/2)
 let dt=Math.max(0,(now-previous)/1000);previous=now
 let key=[state,paused,picks.join(','),canvas.width,canvas.height,W,H].join('|')
 if(render.last===key&&(state==='choose'||state==='result'||state==='info'||paused))return
 render.last=key
 if(['home','info','modes'].includes(state)){
  background(0,true)
  if(state==='home')coverScene(now/1000)
  else intro(now/1000)
  return
 }
 if(state==='pass'&&now>=advanceAt&&!document.hidden){enterLong(g.level);return}
 if(state==='run'&&!paused){
  t=Math.min(g.end,t+dt*rate)
  if(t>=g.end){sounds.stop();if(replay)result();else choose()}
 }
 let time=Math.max(t,0),f=Math.min(g.frames.length-1,Math.round(time*hz)),frame=g.frames[f],slow=Math.max(0,time-g.end+3)
 const travel=travelled(g,time),offset=travel-travelled(g,g.end)
 background(travel,false)
 if(offset>-H/(2*unit)-160)grid(1,offset,ease(time-g.end+1))
 for(let p of frame){
  C.save();C.globalAlpha=1-ease((p.y-222)/104)
  lamb(p.x,p.y,p.angle,p.phase+t*(g.speed/10),t<0?.06:1-ease((slow-1.2)/1.8),1.44);C.restore()
 }
 if(state!=='run')return
 if(!paused&&!replay)sounds.update(t,g.end)
 if(t<0)drawWord(names[g.level-1],-252,1)
 else g.lights.forEach((l,i)=>light(l,i,frame))
 if(paused)return
 root.getElementById('count').textContent=replay?'回放':frame.length+' / '+g.count+' 只'
 root.getElementById('sec').textContent=(g.end-time).toFixed(1)+' 秒'
 ui.querySelector('.bar i').style.transform='scaleX('+(1-time/g.end)+')'
 if(replay)ui.querySelector('input').value=time
 else root.getElementById('hint').textContent=t<0?'第一关　·　'+(g.level===1?'盯住阳光照亮的羊':g.level===2?'分好工，谁盯第一粒阳光？':'先分好第一、第二、第三只'):slow>0?'等小羊站稳，再点选':t<1?'跟着阳光看':'已落下 '+g.lights.filter(l=>t>=l.hit).length+' / '+g.level+' 粒阳光'
}
return {home,modes,tools,info,start,pick,submitPicks,review,resume,pause,result,render,leave,log,seek:v=>{t=+v},speed:el=>{rate=rate===1?.5:1;el.textContent=rate+"×"}}

})()