const hard=wolfMode||new URLSearchParams(location.search).get('mode')==='hard'
const layer=document.querySelector('#layer')
const paths={
 mountain:'M2 18L9 6L14 14L17 9L23 18Z M6 11L10 12L12 10 M15 4H16',
 barn:'M2 11L5 6L12 3L19 6L22 11M4 10V21H20V10M9 21V13H15V21M10 8H14',
 play:'M6 3L21 12L6 21Z',pause:'M8 5V19M16 5V19',help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9Q9 6 12 6Q16 6 15 10Q15 11 12 13V14M12 17V17.4',
 back:'M4 12L12 4L20 12V21H15V15H9V21H4Z'}
function icon(k){return '<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'}
let record=[0,0],duelSpent=false,seedToken=0,prediction,clip=false
try{let a=JSON.parse(localStorage.duelRecord);if(Array.isArray(a)&&a.length===2&&a.every(Number.isSafeInteger))record=a}catch{}
function score(){return '你　'+record[0]+'　∶　'+record[1]+'　AI'}
function roundLabel(){return '<span class="versus">'+score()+'</span>'}
function duelScore(win){
 record[win?0:1]++
 try{localStorage.duelRecord=JSON.stringify(record)}catch{}
 duelSpent=true
}
function danger(){
 let events=prediction.events
 if(!events.length)return 49
 return Math.max(0,events.reduce((x,y)=>x.severity>y.severity?x:y).t-1.2)
}
let mode='home' ,world,activeDate,prize,herd={},saved=true,loading=false,ready=false,waiting=false,clock=0,last=0,rate=1,replay=false,target=-1,selected=-1,message='',pauseFrom,worker,prior=-1
const datestr=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
try{herd=JSON.parse(localStorage.wool27||'{}')}catch{saved=false}
// The terrain is daily. Runs have independent trajectories. Keep the last
// completed world intact for replay while the next run loads off-thread.
let upcoming=null,thirdUpcoming=null,roundStage=2
const runCache=stage=>stage===3?thirdUpcoming:upcoming
function setRunCache(stage,job){if(stage===3)thirdUpcoming=job;else upcoming=job}
const activePens=()=>world?.peak?Peak.pens:world?.third?pensThird:pens
const compactPens=()=>world?.third&&!world?.peak
function nextRun(n,stage=2){
 const day=datestr(),trail=true,third=stage===3
 const cached=runCache(stage)
 if(cached&&cached.day===day&&cached.trail===trail&&cached.third===third)return cached
 cached?.worker?.terminate()
 const seed=+day.replaceAll('-',''),runSeed=Math.floor(Math.random()*4294967296)
 let job={day,trail,third,seed,runSeed,worker:null,data:null};if(third){Peak.init();peakAudio.prepare()}setRunCache(stage,job)
 function done(data){
  job.worker?.terminate();job.worker=null
  if(runCache(stage)!==job)return
  job.data=data
  if(waiting&&roundStage===stage&&!document.hidden)start()
 }
 function fallback(){
  job.worker?.terminate();job.worker=null
  setTimeout(()=>{if(job===runCache(stage))done(third?Peak.simulate(runSeed,true):simulate(seed,true,runSeed,trail,third))},5)
 }
 try{
  let w=job.worker=new Worker(third?'peak-worker.js?v=13.0':'worker.js?v=12.0&mode=wolf')
  w.onmessage=e=>done(e.data)
  w.onerror=fallback
  w.postMessage({seed:third?runSeed:seed,hard:true,runSeed,trail,third})
 }catch{fallback()}
 return job
}
function prepare(){
 let day=datestr()
 if(day===activeDate&&!(duel&&duelSpent))return
 duelSpent=false
 activeDate=day
 let n=Math.floor(Date.parse(day)/86400000)
 prize={name:['奶糖','桃桃','青团','小满','豆花','云朵','金栗'][n%7],color:['#c2895c','#ff8191','#28b98c','#f15440','#aa83ed','#49a7eb','#ffac15'][n%7],rare:n%7===6?'稀有':'普通',id:day.replaceAll('-','')}
 let seed=duel?Math.floor(Math.random()*2147483647):+prize.id
 if(sunMode){world=shape(seed);return}
 seedToken=seed
 world=shape(seed);ready=false;loading=true
 function done(data){if(seed!==seedToken)return;Object.assign(world,data);if(duel)prediction=rankRace(world.frames,world.path)[0];ready=true;loading=false;if(waiting)start()}
 function fallback(){if(!ready&&day===activeDate)done(simulate(seed,hard))}
 try{
  if(!worker||!duel){worker?.terminate();worker=new Worker('worker.js?v=12.0'+(duel?'&mode=duel':wolfMode?'&mode=wolf':''))}
  worker.onmessage=e=>{if(e.data.seed!==seed)return;if(!duel)worker.terminate();done(e.data)}
  worker.onerror=()=>{worker.terminate();worker=null;fallback()};worker.postMessage({seed,hard})
 }catch{setTimeout(fallback,5)}
}
function soundButton(){
 return wolfMode?'<button class="audio" data-sound onclick="sounds.toggle()">'+sounds.label()+'</button>':''
}
function home(){
 sounds.stop()
 mode='home';waiting=false;roundStage=2;prepare()
 if(sunMode){mode='sprint';layer.innerHTML='';sprint.home();return}
 layer.innerHTML=`<div class="fade"></div><div class="top"><span class="brand">${icon('mountain')}${duel?'巅峰对决':'云岭牧场'}</span>${soundButton()}<button onclick="farm()">${icon('barn')} 我的牧场 · ${Object.keys(herd).length}</button></div>
 <a class="festivalLink" href="?mode=sun">☀ 抓住那只羊</a><div class="title"><h1>抓住<b>那只羊</b></h1><p>${duel?roundLabel():wolfMode?'狼来了，别跟丢你的小羊':hard?'别眨眼，跟紧它':'盯住它，别让它跑丢了'}</p></div>
 <div class="bottom"><div class="note">${duel?'一局定胜负':wolfMode?'狼来了':hard?'别眨眼':'经典'}　/　60 秒　/　88 只羊</div><button class="play" onclick="start()">${icon('play')} ${duel?'接受挑战':wolfMode?'挑战「狼来了」':hard?'挑战「别眨眼」':'开始挑战'}</button><div class="switches">${duel?'<a href="?mode=wolf">狼来了</a>':'<a href="?mode=duel">决斗版</a>'}${wolfMode?'<a href="?mode=classic">经典版</a><a href="?mode=hard">别眨眼</a>':'<a href="?mode=wolf">狼来了</a><a href="?mode='+(hard?'classic':'hard')+'">'+(hard?'经典版':'别眨眼')+'</a>'}<button class="simple" onclick="help()">${icon('help')} 玩法说明</button></div></div>`
}
function modal(title,body){layer.innerHTML=`<div class="modal"><section class="sheet"><h2>${title}</h2>${body}</section></div>`}
function help(){
 if(sunMode)return festivalHelp()
 mode='help'
 modal("找回你的小羊",`<p><b>01　认准它</b><br>你有 3 秒记住黄框里的小羊。标记消失后，一路用眼睛跟着它。</p><p><b>02　跟住 60 秒</b><br>${duel?'我会在开跑前选好一只最容易和其他羊混淆的羊。它一路保持同一身份。':wolfMode?'绕过池塘、冲出窄道。最后 10 秒，小心身后的狼！':hard?'羊群会突然加速、斜穿和超越。':'其他羊会从两侧跑进来。'}等羊群在终点停稳，点选你一直盯着的那只。</p><p><b>03　带回牧场</b><br>每天首次抓对就能领养当天的小羊。${duel?'每局新路线，抓对你得一分，抓错 AI 得一分。回放、退出都不计分。':'北京时间零点更新路线，重玩会换目标。'}</p><button class="play" onclick="start()">开始挑战</button><button class="simple" onclick="home()">回首页</button>`)
}
function farm(){
 mode='farm';let keys=Object.keys(herd).sort().reverse()
 modal('我的牧场 · '+keys.length+' 只',`<small>${herd[activeDate]?'今天的小羊已经回家了':'今日小羊「'+prize.name+'」等你带回家'}</small><div class="list">${keys.map(k=>{
 let p=herd[k],o=sprite(80,85,2,()=>{C.translate(40,43);C.scale(1.95,1.95);lamb(0,0,-.3,0);oval(-2,-8,6,1.7,p.color,-.3);oval(2,-10,2,2,'#ffcb31')})
 return '<div class="card"><img alt="" src="'+o.toDataURL()+'"><b>'+p.name+' · '+p.rare+'</b><small>'+k+'<br>#'+p.id+'</small></div>'
 }).join('')}</div><small>${saved?'仅保存在当前浏览器，清除数据后会丢失。':'浏览器存储不可用，关闭页面后会丢失。'}</small>${sunMode?'':'<button class="play" onclick="start()">'+(keys.length?'再跑一趟':'去抓羊')+'</button>'}<button class="simple" onclick="home()">回首页</button>`)
}
function start(review=false,from=0,slow=false){
 sounds.stop();sounds.unlock()
 if(!review)prepare()
 if(sunMode&&!review){
  const job=nextRun(level,roundStage)
  if(!job.data){
   waiting=true;mode='help';modal('羊群正在集合…','<button onclick="home()">返回首页</button>');return
  }
  if(job.third&&!Peak.init().loaded()){
   waiting=true;mode='help';modal('野牛正在集合…','<button onclick="home()">返回首页</button>');
   Peak.init().ready(()=>{if(waiting&&roundStage===3&&Peak.init().loaded())start();else if(waiting)modal('野牛动画未加载','<button onclick="location.reload()">重新加载</button>')});return
  }
  world=job.third?Object.assign(Peak.shape(job.runSeed),job.data,{third:true,peak:true,peakSeed:job.runSeed}):Object.assign(shape(job.seed,job.trail,job.third),job.data)
  seedToken=job.runSeed;ready=true;setRunCache(roundStage,null);if(!job.third)primeSpringAnimals()
  if(typeof Worker!=='undefined'){nextRun(level,roundStage);if(roundStage===2)nextRun(level,3)}
 }
 if(!ready){waiting=true;mode='help';modal(duel?'正在挑选对手…':'羊群正在集合…','<button onclick="home()">返回</button>');return}
 waiting=false;replay=review;clip=slow;rate=slow?.25:1
 if(sunMode&&!review){newSunRound();target=-1;selected=-1}
 else if(!review){target=duel?prediction.id:prior<0?Math.floor(Math.random()*5):(prior+1+Math.floor(Math.random()*4))%5;prior=target;selected=-1}
 clock=review?from:sunMode?-2:-3;mode='running';last=performance.now();hud();if(slow)layer.querySelector('.actions button:last-child').textContent='0.25×'
}
function hud(){
 layer.innerHTML=`<div class="fade dark"></div><div class="top hud"><span><strong id="count">5</strong> / ${world.third&&!world.peak?128:88} 只</span><span>${replay?'回放':'剩余'}　<strong id="time">60.0</strong> 秒</span><button aria-label="暂停" onclick="pause()">${icon('pause')}</button><div class="bar"><i id="progress"></i></div></div>${replay?'<div class="actions"><button onclick="result()">退出</button><input aria-label="回放进度" type="range" min="0" max="60" step=".05" oninput="clip=false;clock=+this.value"><button onclick="clip=false;rate=rate===1?.5:rate===.5?.25:1;this.textContent=rate+\'×\'">1×</button></div>':'<div class="status" id="hint"></div>'}`
 if(sunMode&&replay)sunReplayBar()
}
function pause(){
 if(mode!=='running')return
 sounds.stop();mode='paused';modal(replay?'回放暂停':'已暂停','<div class="soundRow">'+sounds.musicButton()+soundButton()+'</div><button class="play" onclick="resume()">继续</button>'+(sunMode&&!replay?'<button class="simple retry" onclick="start()">跟丢了，重新出发</button>':'')+'<button class="simple" onclick="home()">返回首页</button>')
}
function resume(){sounds.unlock();mode='running';last=performance.now();hud();if(replay)layer.querySelector('.actions button:last-child').textContent=rate+'×'}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(sunMode&&waiting&&runCache(roundStage)?.data)start()})
function choose(){
 sounds.stop()
 if(sunMode)return sunChoose()
 mode='choose'
 layer.innerHTML='<div class="fade dark"></div><div class="end">你盯着的小羊在哪一格？<small>点选一个编号</small></div><div class="status">羊群已停稳，慢慢找</div>'
}
function pick(i){
 if(mode!=='choose')return
 if(sunMode)return sunToggle(i)
 selected=i
 let ok=i===world.slots[target]
 message=ok?'今天已经领过这只羊啦':'黄色是目标羊，红色是你选的羊'
 if(ok&&!herd[activeDate]){
  herd[activeDate]=prize;message='「'+prize.name+'」已回到你的牧场'
  try{localStorage.wool27=JSON.stringify(herd)}catch{saved=false;message='本次已收养，关闭页面后记录会丢失'}
 }
 if(duel)duelScore(ok)
 result();if(ok)sounds.win()
}
function result(){
 sounds.stop()
 if(sunMode)return sunResult()
 clock=60;replay=false;mode='result'
 let correct=world.slots[target],ok=selected===correct
 layer.innerHTML=`<div class="fade dark"></div><div class="end">${duel?(ok?'你赢了！':'这局我赢了！')+'　'+(correct+1)+' 号':(ok?'抓到了！':'跟丢啦，目标是 ')+(correct+1)+' 号'}<small>${duel?score()+'　·　':''}${message}</small></div><div class="actions"><button aria-label="首页" onclick="home()">${icon('back')}</button><button onclick="start(true)">回放</button>${duel?'<button onclick="start(true,danger(),true)">慢看交会</button>':wolfMode?'<button onclick="start(true,48)">看追逐</button>':''}${ok?'<button onclick="farm()">去牧场</button>':''}<button class="play" onclick="start()">再来一局</button></div>`
}
canvas.addEventListener('click',e=>{
 if(mode!=='choose')return
 let third=compactPens(),rows=third?16:11,dy=third?32:44
 let col=Math.floor((e.clientX-W/2)/unit/43+4),row=Math.floor((e.clientY-H/2)/unit/dy+rows/2)
 if(col>=0&&col<8&&row>=0&&row<rows)pick(row*8+col)
})
function grid(opacity){
 C.save();C.globalAlpha=opacity
 let h=compactPens()?32:44,hh=compactPens()?256:245
 C.fillStyle='#524027';C.fillRect(-175,-hh,350,hh*2)
 activePens().forEach((p,i)=>{
  let x=p.x-21.5,y=-p.y-h/2
  C.fillStyle=(Math.floor(i/8)+i)%2?'#dcb854':'#edcf7c'
  if(mode==='result'&&i===selected)C.fillStyle='#f37456'
  if(sunMode)C.fillStyle=penColor(i,C.fillStyle)
  if(mode==='result'&&i===world.slots[target])C.fillStyle='#ffed00'
  C.fillRect(x+.65,y+.65,41.7,h-1.3)
 })
 C.restore()
}
function numbers(){
 C.font=(compactPens()?'800 11px':'800 14px')+' system-ui';C.textAlign='left';C.fillStyle='#272515'
 activePens().forEach((p,i)=>C.fillText(i+1,p.x-19,-p.y-(compactPens()?6:7)))
 if(sunMode){sunRings();return}
 if(mode==='result'){
  let g=pens[world.slots[target]]
  C.strokeStyle='#fff';C.lineWidth=3;C.strokeRect(g.x-20,-g.y-21,40,42)
 }
}
function peakScene(now){
 const count=Peak.render(world,clock,(t,z,cx)=>{if(['running','paused'].includes(mode))sunTrail(t,z,cx)},grid,numbers);
 if(mode==='sunrise')sunRise(now);
 if(mode==='running'){
  document.getElementById('count').textContent=count;
  document.getElementById('time').textContent=(60-Math.max(0,clock)).toFixed(1);
  document.getElementById('progress').style.width=100*Math.max(0,clock)/60+'%';
  if(replay){layer.querySelector('input').value=Math.max(0,clock);sunReplayTime(clock)}
  else{let hint=document.getElementById('hint'),msg=sunHint();if(hint.innerHTML!==msg)hint.innerHTML=msg}
 }
}
function scene(now){
 if(world?.peak&&!['home','farm','help','poster'].includes(mode))return peakScene(now);
 let cover=['home','farm','help','poster'].includes(mode),t=cover?0:Math.max(0,clock),z=cover?2.42:zoom(t),s=distance(t,world.trail),cx=world.path(s),scale=unit*z
 C.setTransform(density*scale,0,0,density*scale,density*W/2,density*H/2)
 C.translate(-cx,s)
 landscape(world,s,cx,W/(2*scale)+2,H/(2*scale)+2,cover)
 if(cover){
  C.translate(cx,-s)
  if(sunMode)return sunCover(now)
  let loc=[[-36,-35],[30,-42],[-5,1],[35,29],[-31,46]]
  loc.forEach(([x,y],i)=>lamb(x,y+Math.cos(now*1.8+i)*1.1,[.26,-.13,-.15,.24,-.23][i],now*2+i,.16,i===2?1.29:1.03))
  if(wolfMode)drawHunter(1,55,.07,now*2,.73)
  focus(-5,1,now,1.22);return
 }
 let raceGoal=world.trail?distance(60,true):goal
 if(t>=53){C.save();C.translate(0,-raceGoal);grid(ease((t-53)/1.4));C.restore()}
 C.translate(0,-s)
 if(world.third){
  for(const a of springAnimals(t))drawSpringAnimal(a,t)
 }else if(wolfMode&&t>=(world.trail?45:50)&&t<(world.trail?57:57.55)){
  let h=hunter(t,world.sign,world.trail),next=hunter(t+.04,world.sign,world.trail)
  C.save();C.globalAlpha=world.trail?1:1-ease((t-57)/.55)
  drawHunter(h.x,-h.y,world.trail&&t>=54.05?mix(Math.atan2(next.x-h.x,8.2),Math.atan2(next.x-h.x,next.y-h.y),ease((t-54.05)/.45)):Math.atan2(next.x-h.x,8.2),t*19,1.04)
  C.restore()
 }
 let f=t*hz,idx=Math.floor(f),u=f-idx,p=world.frames[idx],q=world.frames[Math.min(idx+1,hz*finish)],count=p.length/3,settle=ease((t-58.2)/1.8)
 for(let i=0;i<count;i++){
  let a=i*3,x=mix(p[a],q[a],u)+3*settle,y=-mix(p[a+1],q[a+1],u)+4*settle,angle=mix(p[a+2],q[a+2],u)
  lamb(x,y,angle,t*(14+i%5*.54)+i*2.1+(wolfMode?(world.trail?7*clamp(t-45,0,4)+7*(clamp(t-49,0,6)-clamp(t-49,0,6)**2/12):Math.max(0,t-50)*7):0),(1-settle)*(clock<0?0:1),(duel?.63+.37*(1-ease(t/8))+.19*settle:hard?.83+.17*(1-ease(t/10))-.01*settle:1-.18*settle)*(world.third?mix(.92,.70,ease((t-57)/3)):1))
  if(!duel&&i===target&&(clock<0||replay))focus(x,y,t,1-.19*settle)
 }
 if(!world.third&&world.trail&&t>=53&&t<56.65){
  let d=shepherd(t,world.sign),n=shepherd(t+.035,world.sign)
  drawShepherd(d.x,-d.y,Math.atan2(n.x-d.x,n.y-d.y),t*22)
 }
 if(sunMode&&['running','paused'].includes(mode))sunTrail(t,z,cx)
 if(duel&&(clock<0||replay)){
  let j=target*3
  focus(mix(p[j],q[j],u)+3*settle,-mix(p[j+1],q[j+1],u)+4*settle,t,clock<0?1:.78)
 }
 if(t>59){C.save();C.translate(0,s-raceGoal);C.globalAlpha=ease(t-59);numbers();C.restore()}
 if(mode==='sunrise')sunRise(now)
 if(mode==='running'){
  document.getElementById('count').textContent=count
  document.getElementById('time').textContent=(60-t).toFixed(1)
  document.getElementById('progress').style.width=100*t/60+'%'
  if(replay){layer.querySelector('input').value=t;if(sunMode)sunReplayTime(t)}
  else{let hint=document.getElementById('hint'),msg=sunMode?sunHint():clock<0?'盯住黄框里的羊　<b>'+Math.ceil(-clock)+'</b>':t<3?'跟紧它':wolfMode&&t>=50&&t<51.5?'狼来了！':t>=homeRun?'快到家了，等羊群停稳':''
   if(hint.innerHTML!==msg)hint.innerHTML=msg}
 }
}
let prevMode='',prevSize='',drawAt=0
function loop(ms){
 requestAnimationFrame(loop)
 if(mode==='sprint'){prevMode='sprint';sprint.render(ms);return}
 if(mode==='running'){
  clock=Math.min(60,clock+Math.max(0,(ms-last)/1000)*rate);last=ms
  if(clip&&clock>danger()+3){clip=false;rate=1;layer.querySelector('.actions button:last-child').textContent='1×'}
  if(!replay){sounds.update(clock,60,world.trail,world.third,world.peak);if(world.peak)peakAudio.update(clock*.8)}
  if(clock>=60){if(replay)result();else choose()}
 }
 let size=W+'x'+H
 if(prevMode===mode&&size===prevSize&&mode!=='running'&&mode!=='sunrise'&&(mode!=='home'||ms-drawAt<45))return
 scene(ms/1000);drawAt=ms;prevSize=size;prevMode=mode
}
function beginThird(){if(roundStage!==2||hits!==level||!cardData)return;roundStage=3;waiting=false;start()}
function enterLong(n,action='start'){
 sprint.leave();level=n;mode='home';roundStage=2
 if(action==='farm')return farm()
 if(action==='poster')return showPoster(true)
 if(action==='help')return festivalHelp()
 start()
}
home();requestAnimationFrame(loop)
