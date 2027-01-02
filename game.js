const hard=wolfMode||new URLSearchParams(location.search).get('mode')==='hard'
const layer=document.querySelector('#layer')
const paths={
 mountain:'M2 18L9 6L14 14L17 9L23 18Z M6 11L10 12L12 10 M15 4H16',
 barn:'M2 11L5 6L12 3L19 6L22 11M4 10V21H20V10M9 21V13H15V21M10 8H14',
 play:'M6 3L21 12L6 21Z',pause:'M8 5V19M16 5V19',help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9Q9 6 12 6Q16 6 15 10Q15 11 12 13V14M12 17V17.4',
 back:'M4 12L12 4L20 12V21H15V15H9V21H4Z'}
function icon(k){return '<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'}
const titles=['','一羊来富','云岭牧场','风起八十八'],badges=['','一羊来富','二羊临春','三羊开泰'],secs=[0,10,60,60],sizes=[0,6,88,88],labels=['','第一关','第二关','第三关']
let mode='home',activeDate='solo',seedToken=0,world,clock=0,last=0,target=-1,selected=-1,replay=false,rate=1,previewChase=false,prior='',ticket=0,timer,perfect=false,session=false
let book={at:1,awards:{}}
try{book=JSON.parse(localStorage.getItem('soloTrials1'))||book}catch{}
book.at=Math.max(1,Math.min(3,Number.isInteger(book.at)?book.at:1));if(!book.awards||typeof book.awards!=='object')book.awards={}
function remember(){try{localStorage.setItem('soloTrials1',JSON.stringify(book))}catch{}}
const jobs=new Map()
function prepare(n){
 if(jobs.has(n))return jobs.get(n)
 const seed=Math.floor(Math.random()*2147483647)
 const task=new Promise(resolve=>{
  function fallback(){resolve({seed,offline:true})}
  try{
   const worker=new Worker('worker.js?v=14.0')
   worker.onmessage=e=>{worker.terminate();resolve(e.data)}
   worker.onerror=()=>{worker.terminate();fallback()}
   worker.postMessage({seed,hard:true,stage:n})
  }catch{fallback()}
 })
 jobs.set(n,task);return task
}
function soundButton(){return '<button onclick="sounds.toggle();this.textContent=sounds.label()">'+sounds.label()+'</button>'}
function modal(title,body){layer.innerHTML='<div class="modal"><section class="sheet"><h2>'+title+'</h2>'+body+'</section></div>'}
function home(){
 team=0;marks=[];answers=[]
 clearTimeout(timer);ticket++;sounds.stop();mode='home';configure(book.at);world=shape(0);seedToken=0
 const n=book.at
 layer.innerHTML=`<div class="fade"></div><div class="top"><span class="brand">${icon('mountain')} 牧场</span>${soundButton()}<button onclick="album()">成就卡 · ${Object.keys(book.awards).length+legacyCards().length}</button></div>
 <div class="title"><h1>抓住<b>那只羊</b></h1><p><span class="versus">追着阳光，找回小羊</span></p></div>
 <div class="bottom"><div class="note">${badges[n]}　/　${secs[n]} 秒　/　${sizes[n]} 只羊</div>
 <button class="play" onclick="classicEntry()">${icon('play')}${n>1?'经典闯关 · '+labels[n]:'经典闯关'}</button>
 <button class="play sunlight" onclick="setupSun()">☀ 阳光接力 <small>2–6 人</small></button>
 <div class="switches"><button class="simple" onclick="help()">玩法说明</button></div></div>`
 prepare(n)
}
function classicEntry(){if(book.at===1&&!book.awards[1])return begin(1);listStages()}
function listStages(){
 modal('经典闯关',[1,2,3].map(i=>`<button class="route" ${i<=book.at?'onclick="begin('+i+')"':'disabled'}><b>${labels[i]}　${badges[i]}</b><small>${sizes[i]} 只 · ${secs[i]} 秒　${book.awards[i]?'✓':i<=book.at?'›':'待解锁'}</small></button>`).join('')+'<small>通过当前关卡后自动解锁下一关。</small><button class="simple" onclick="home()">回首页</button>')
}
function help(){
 modal('只盯一只羊','<p>开跑前，记住黄框里的羊。黄框消失后，一直跟着它看。羊群入圈停稳，点选它所在的格子。</p><p>答对后自动进入下一关。答错可以回放或重试本关。三关连续一次通过，额外点亮「慧眼识羊」。阳光接力支持2～6人，按编号接力追踪，入圈后一起选羊，统一揭晓。</p><button class="play" onclick="home()">知道了</button>')
}
function begin(n){if(n<1||n>book.at)return;team=0;perfect=n===1;session=n===1;play(n)}
async function play(n){
 clearTimeout(timer);const key=++ticket
 sounds.stop();sounds.unlock();mode='home'
 modal(team?"阳光接力":badges[n],'<small>'+(team?team+' 人合作':labels[n])+'　·　'+sizes[n]+' 只羊　·　'+secs[n]+' 秒</small><p style="text-align:center">羊群正在集合…</p><button onclick="home()">回首页</button>')
 let data=await prepare(n)
 if(n>=1){
  try{await Promise.all([charge,collieAtlas].map(img=>img.complete&&img.naturalWidth?null:img.decode()))}
  catch{if(key===ticket)modal('动物动画加载失败','<button class="play" onclick="location.reload()">刷新重试</button>');return}
 }
 if(key!==ticket)return
 jobs.delete(n)
 configure(n);seedToken=data.seed
 world=Object.assign(shape(seedToken),data.offline?simulate(seedToken,true):data)
 const ranking=rankRace(world.frames,world.path)
 target=n===1?Math.floor(Math.random()*6):ranking[[0,3,2,0][n]].id
 if(team)prepareSun()
 selected=-1;clock=-3;rate=1;replay=false;last=performance.now();mode='running';hud()
 if(!team&&n<3)prepare(n+1)
 if(document.hidden)pause()
}
function hud(){
 layer.innerHTML=`<div class="fade dark"></div><div class="top hud"><span>${replay?'回放':team?'接力':labels[stage]}　<strong id="count">${stage===1?6:5}</strong> / ${sizes[stage]}</span><span><strong id="time">${secs[stage]}</strong> 秒</span><button onclick="pause()" aria-label="暂停">${icon('pause')}</button><div class="bar"><i id="progress"></i></div></div>`+(replay?'<div class="actions"><button onclick="result()">退出</button><input type="range" aria-label="回放进度" min="0" max="'+finish+'" step=".01" oninput="clock=+this.value"><button onclick="rate=rate===1?.5:1;this.textContent=rate+&quot;×&quot;">'+rate+'×</button></div>':'<div class="status" id="hint"></div>')
}
function pause(){
 if(mode!=='running')return
 sounds.stop();mode='paused';modal('已暂停',soundButton()+'<button class="play" onclick="resume()">继续</button><button class="simple" onclick="retry()">本关重试</button> <button class="simple" onclick="home()">回首页</button>')
}
function resume(){sounds.unlock();mode='running';last=performance.now();hud()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function choose(){
 sounds.stop();mode='choose';if(team)return selectSun(-1)
 layer.innerHTML='<div class="fade dark"></div><div class="end">你盯的羊在哪一格？<small>点选它的编号</small></div><div class="status">'+titles[stage]+'　·　慢慢找，不限时</div>'
}
function pick(i){
 if(mode!=='choose')return
 if(team)return selectSun(i)
 selected=i
 if(i!==world.slots[target]){if(stage)perfect=false;result();return}
 sounds.win()
 if(stage){
  const flawless=!!(stage===3&&session&&perfect)
  book.awards[stage]={slot:i+1,date:new Date().toLocaleDateString('zh-CN'),flawless:flawless||!!book.awards[stage]?.flawless}
 }
 book.at=Math.max(book.at,Math.min(3,stage+1));remember()
 if(stage===3){result();return}
 mode='pass'
 layer.innerHTML='<div class="fade dark"></div><div class="end">'+(stage?badges[stage]+' · 已获成就卡':'体验通过！')+'<small>抓到了 '+(i+1)+' 号羊</small></div><div class="status">下一关　'+titles[stage+1]+'　·　'+secs[stage+1]+' 秒</div>'
 timer=setTimeout(()=>play(stage+1),2100)
}
function retry(){if(stage)perfect=false;play(stage)}
function review(){
 sounds.stop();replay=true;mode='running';clock=0;rate=1;last=performance.now();hud()
}
function result(){
 sounds.stop();mode='result';replay=false;clock=finish
 if(team)return sunResult()
 const right=world.slots[target],won=right===selected
 layer.innerHTML='<div class="fade dark"></div><div class="end">'+(won?'三羊开泰 · 挑战成功！':'目标是 '+(right+1)+' 号羊')+'<small>'+(won?(perfect&&session?'慧眼识羊 · 一气呵成':'三羊开泰成就卡已收藏'):'你点了 '+(selected+1)+' 号，黄色格是目标')+'</small></div><div class="actions"><button onclick="home()">首页</button><button onclick="review()">回放</button>'+(won?'<button class="play" onclick="poster(3)">查看成就卡</button>':'<button class="play" onclick="retry()">本关重试</button>')+'</div>'
}
function album(){
 modal('我的成就卡',[1,2,3].map(i=>'<button class="route" '+(book.awards[i]?'onclick="poster('+i+')"':'disabled')+'><b>'+badges[i]+'</b><small>'+(book.awards[i]?'查看 ›':'通过'+labels[i]+'解锁')+'</small></button>').join('')+''+legacyAlbumButtons()+'<small>进度和成就仅保存在当前浏览器</small><button class="simple" onclick="home()">回首页</button>')
}
function poster(n){
 const a=book.awards[n],out=document.createElement('canvas')
 out.width=900;out.height=1200
 const prev=C;C=out.getContext('2d')
 const grad=C.createLinearGradient(0,0,850,1200)
 grad.addColorStop(0,['','#bc6c33','#33876c','#cd3523'][n]);grad.addColorStop(1,['','#713719','#093e34','#721827'][n]);C.fillStyle=grad;C.fillRect(0,0,900,1200)
 C.strokeStyle='#ffdf8b';C.lineWidth=3;C.strokeRect(38,38,824,1124);C.strokeRect(52,52,796,1096)
 const ink=(s,y,k)=>{C.fillStyle='#ffe7a7';C.font='bold '+k+'px serif';C.textAlign='center';C.fillText(s,450,y)}
 ink('抓住那只羊　 ·　 单人挑战',157,38);ink(badges[n],350,132)
 for(let j=0;j<n;j++){
 const x=450+(j-(n-1)/2)*229,y=(j===1&&n===3)?635:575
 oval(x,y,120,120,'#ffde8526');lamb(x,y,.14*(j-1),1,0,7)
 }
 ink(titles[n]+'　·　'+sizes[n]+' 只羊中找回 '+a.slot+' 号',872,38)
 ink(a.flawless?'慧眼识羊 · 一气呵成':['','新岁添福，财源滚滚','春风得意，喜事成双','三阳开泰，万事胜意'][n],988,48)
 ink(a.date,1090,29);C=prev
 modal('', '<img style="display:block;width:100%;max-height:60dvh;object-fit:contain;user-select:auto;-webkit-touch-callout:default" src="'+out.toDataURL()+'" alt="'+badges[n]+'"><small>长按图片保存</small><button class="simple" onclick="album()">成就册</button> <button class="simple" onclick="home()">回首页</button>')
}
canvas.addEventListener('click',e=>{
 if(mode!=='choose')return
 const scale=unit*zoom(finish)
 const col=Math.floor((e.clientX-W/2)/scale/cellW+penCols/2)
 const row=Math.floor((e.clientY-H/2)/scale/cellH+penRows/2)
 if(col>=0&&col<penCols&&row>=0&&row<penRows)pick(row*penCols+col)
})
function grid(opacity){
 C.save();C.globalAlpha=opacity
 const w=cellW*penCols,h=cellH*penRows
 C.fillStyle='#524027';C.fillRect(-w/2-1.4,-h/2-1.4,w+2.8,h+2.8)
 pens.forEach((p,i)=>{
  const x=p.x-cellW/2,y=-p.y-cellH/2
  C.fillStyle=(Math.floor(i/penCols)+i)%2?'#dcb854':'#edcf7c'
  if(mode==='result'&&i===selected)C.fillStyle='#f37456'
  if(team){
   const picked=answers.includes(i),right=marks.some(m=>m.slot===i)
   if(mode==='choose'&&picked)C.fillStyle='#72d5fa'
   if(mode==='result'&&(right||picked))C.fillStyle=right?(picked?'#53ea86':'#ffed00'):'#ff7857'
  }else if(mode==='result'&&i===world.slots[target])C.fillStyle='#ffed00'
  C.fillRect(x+.55,y+.55,cellW-1.1,cellH-1.1)
 })
 C.restore()
}
function numbers(){
 C.font=stage===2?'800 14px system-ui':'800 11px system-ui';C.textAlign='left';C.fillStyle='#272515'
 pens.forEach((p,i)=>C.fillText(i+1,p.x-cellW/2+1.5,-p.y-cellH/2+(stage===2?14:10.5)))
 if(team&&(mode==='choose'||mode==='result')){
  C.strokeStyle='#fff';C.lineWidth=2.5
  for(const i of answers){let g=pens[i];C.strokeRect(g.x-cellW/2+1.5,-g.y-cellH/2+1.5,cellW-3,cellH-3)}
 }else if(mode==='result'){
  const g=pens[world.slots[target]]
  C.strokeStyle='#fff';C.lineWidth=1.8;C.strokeRect(g.x-cellW/2+1.3,-g.y-cellH/2+1.3,cellW-2.6,cellH-2.6)
 }
}
function scene(now){
 let cover=['home','farm','help'].includes(mode),t=cover?0:Math.max(0,clock),z=cover?2.42:zoom(t),s=distance(t),cx=world.path(s),scale=unit*z
 C.setTransform(density*scale,0,0,density*scale,density*W/2,density*H/2)
 C.translate(-cx,s)
 landscape(world,s,cx,W/(2*scale)+2,H/(2*scale)+2,cover)
 if(cover){
  C.translate(cx,-s)
  let loc=[[-36,-35],[30,-42],[-5,1],[35,29],[-31,46]]
  loc.forEach(([x,y],i)=>lamb(x,y+Math.cos(now*1.8+i)*1.1,[.26,-.13,-.15,.24,-.23][i],now*2+i,.16,i===2?1.29:1.03))
  if(wolfMode)drawHunter(1,55,.07,now*2,.73)
  focus(-5,1,now,1.22);return
 }
 if(t>=Math.max(0,finish-7)){C.save();C.translate(0,-goal);grid(ease((t-finish+7)/1.4));C.restore()}
 C.translate(0,-s)
 const eagle=raptor(t,world.aim);if(stage===3&&t>21&&t<29.5)herdScene(t,s,world);if(stormLight(t))storms(t,cx);if(eagle)eagleScene(t,cx,eagle,world.aim)
 const chase=t+shift
 if(stage>=1&&chase>=38&&chase<45.55){
  let h=hunter(t,world.sign,world.path),next=hunter(t+.04,world.sign,world.path)
  C.save();C.globalAlpha=1-ease((chase-45)/.55)
  const heading=h.heading??Math.atan2(next.x-h.x,Math.max(3,next.y-h.y+10))
  drawHunter(h.x,-h.y,heading,t*19+ease((chase-43.55)/1.3)*7,1.04)
  C.restore()
 }
 const dog=stage===2?classic.collie(t,world.sign):stage>=1?shepherd(chase,cx):null
 if(dog){
  const stride=chase/.8-.115*ease((chase-43.45)/.3)
  drawShepherd(dog.x,-dog.y,dog.heading,stride*22)
 }
 let f=t*hz,idx=Math.floor(f),u=f-idx,p=world.frames[idx],q=world.frames[Math.min(idx+1,hz*finish)],count=p.length/3,settle=ease((t-finish+1.8)/1.8)
 for(let i=0;i<count;i++){
  let a=i*3,x=mix(p[a],q[a],u)+3*settle,y=-mix(p[a+1],q[a+1],u)+(stage===2?4:1.5)*settle,angle=mix(p[a+2],q[a+2],u)
  lamb(x,y,angle,t*(14+i%5*.54)+i*2.1+(wolfMode?Math.max(0,chase-38)*8.7:0),(1-settle)*(clock<0?0:1),lambScale(t))
  if(!duel&&i===target&&(clock<0||replay))focus(x,y,t,1-.19*settle)
 }
 if(stage===3)cloudLayer(t,cx,world.sign)
 if(team)glow(t,p,q,u)
 else if(duel&&(clock<0||replay)){
  let j=target*3
  focus(mix(p[j],q[j],u)+3*settle,-mix(p[j+1],q[j+1],u)+(stage===2?4:1.5)*settle,t,clock<0?1:.78+.22*(1-ease(t/referenceTime)))
 }
 if(t>finish-1){C.save();C.translate(0,s-goal);C.globalAlpha=ease(t-finish+1);numbers();C.restore()}
 if(mode==='running'){
  if(!previewChase){
  document.getElementById('count').textContent=count
  document.getElementById('time').textContent=((finish-t)/pace).toFixed(1)
  document.getElementById('progress').style.width=100*t/finish+'%'
  }
  if(replay)layer.querySelector('input').value=t
  else{let hint=document.getElementById('hint'),msg=clock<0?'记住黄框里的羊　<b>'+Math.ceil(-clock)+'</b>':t>=homeRun?'等羊群停稳，再点选':t<3?'跟紧它':stage===3&&t>=12.8&&t<14.85?'天上有动静…':stage===3&&t>=14.85&&t<15.8?'老鹰俯冲！':stage===3&&t>=15.9&&t<17.05?'右边还有一只！':stage===3&&t>=21.95&&t<22.85?'听，蹄声！':stage===3&&t>=22.85&&t<24?'野牛来了！':stage===3&&t>=25.3&&t<26.45?'还有一群！':stage===3&&t>=29.55&&t<30.55?'起风了…':stage===3&&t>=32.08&&t<33.06?'右边还有一股！':stage>=1&&chase>=38&&chase<39.5?'狼来了！':stage>=1&&chase>=43.32&&chase<44.91?'边牧来了！':!previewChase&&t>=homeRun?'快到家了，等羊群停稳':''
   if(team)msg=relayHint(t,msg)
   if(hint.innerHTML!==msg)hint.innerHTML=msg}
 }
}
function loop(ms){
 requestAnimationFrame(loop)
 if(mode==='running'){
  const dt=Math.max(0,(ms-last)/1000)*rate;last=ms
  clock=Math.min(finish,clock<0?(clock+dt<0?clock+dt:(clock+dt)*pace):clock+dt*pace)
  if(!replay)sounds.update(clock)
  if(clock>=finish){if(replay)result();else choose()}
 }
 const key=mode+W+'_'+H+'_'+seedToken
 if(prior===key&&mode!=='running'&&mode!=='home')return
 prior=key;scene(ms/1000)
}
home();requestAnimationFrame(loop)
