const hard=true,layer=document.querySelector('#layer'),activeDate=new Date().toISOString().slice(0,10)
let mode='home',players=3,world=shape(1),clock=0,last=0,worker=null,seedToken=0,memoryAt=0,picks=[],lastPick=-Infinity,round=0
function modal(title,body){layer.innerHTML='<div class="modal"><section class="sheet"><h2>'+title+'</h2>'+body+'</section></div>'}
function soundButton(){return '<button class="audio" data-sound onclick="sounds.toggle()">'+sounds.label()+'</button>'}
function home(){
 sounds.stop();worker?.terminate();worker=null;round++;mode='home'
 modal('合家欢竞技','<small>同屏追踪 · 60秒 · 36只羊</small><p>选几位玩家？每人认准自己的编号羊，终点轮流作答，全部提交后统一揭晓。</p><div class="people">'+Array.from({length:10},(_,i)=>'<button aria-pressed="'+(players===i+1)+'" onclick="setPlayers('+(i+1)+')">'+(i+1)+'人</button>').join('')+'</div><button class="play" onclick="prepare()">准备这一局</button><div class="resultactions">'+soundButton()+'<button onclick="location.href=\'../\'">返回原牧场</button></div>')
}
function setPlayers(n){players=n;home()}
function prepare(){
 if(mode!=='home'&&mode!=='result'&&mode!=='error')return
 sounds.stop();sounds.unlock();worker?.terminate();worker=null;mode='preparing';let token=++round
 const seed=Math.floor(Math.random()*2147483647);seedToken=seed;world=shape(seed);clock=0;picks=[];lastPick=-Infinity
 modal('羊群正在集合…','<small>正在准备完整跑道</small><button class="simple" onclick="home()">取消</button>')
 const fail=()=>{if(token!==round)return;worker?.terminate();worker=null;mode='error';modal('暂时无法准备','<small>请检查网络后重试。</small><button class="play" onclick="prepare()">重新准备</button><button class="simple" onclick="home()">返回</button>')}
 const done=data=>{if(token!==round||mode!=='preparing')return;worker?.terminate();worker=null;Object.assign(world,data);if(world.frames[0].length!==players*3||world.slots.length!==36||new Set(world.slots).size!==36)return fail();
  if(!charge.complete){charge.onload=()=>done(data);charge.onerror=fail;return}
  if(!charge.naturalWidth)return fail()
  mode='memory';memoryAt=performance.now()
  layer.innerHTML='<div class="fade dark"></div><div class="end memorytop">认准自己的编号羊<small>每人记住1只，准备好再开跑</small></div><div class="bottom memorybottom"><button class="play" onclick="start()">开始追踪</button><div class="switches"><button class="simple" onclick="home()">返回</button></div></div>'
 }
 try{worker=new Worker('worker.js?v=family1');worker.onmessage=e=>{if(e.data.seed===seed)done(e.data)};worker.onerror=()=>{worker?.terminate();worker=null;setTimeout(()=>{if(token===round)try{done(simulate(seed,hard,players))}catch(e){fail()}},5)};worker.postMessage({seed,hard,players})}catch(e){setTimeout(()=>{if(token===round)try{done(simulate(seed,hard,players))}catch(e){fail()}},5)}
}
function numberedSun(x,y,n,alpha,drop){
 C.save();C.globalAlpha=alpha;C.translate(x,y)
 C.strokeStyle='#ffdc49';C.lineWidth=1.3;C.beginPath();C.ellipse(0,0,15,21,0,0,tau);C.stroke()
 C.translate(0,-19*(1-ease(drop)))
 oval(0,0,11,11,shade(-3,-4,13,'#fff7ad','#ffcf38','#ee9418'))
 C.strokeStyle='#7d4c11';C.lineWidth=.8;C.beginPath();C.arc(0,0,10.8,0,tau);C.stroke()
 C.font='900 13px system-ui';C.fillStyle='#503310';C.textAlign='center';C.textBaseline='middle';C.fillText(n,0,.5);C.restore()
}
function start(){if(mode!=='memory')return;sounds.unlock();clock=0;last=performance.now();mode='running';hud()}
function hud(){
 layer.innerHTML='<div class="fade dark"></div><div class="top hud"><span><strong id="count">'+players+'</strong> / 36 只</span><span>剩余　<strong id="time">60.0</strong> 秒</span><button aria-label="暂停" onclick="pause()">Ⅱ</button><div class="bar"><i id="progress"></i></div></div><div class="status" id="hint"></div>'
}
function pause(){if(mode!=='running')return;sounds.stop();mode='paused';modal('已暂停',soundButton()+'<button class="play" onclick="resume()">继续</button><button class="simple" onclick="home()">返回人数选择</button>')}
function resume(){if(mode!=='paused')return;sounds.unlock();mode='running';last=performance.now();hud()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function choose(){sounds.stop();clock=finish;mode='choose';lastPick=-Infinity;askPlayer()}
function askPlayer(){layer.innerHTML='<div class="fade dark"></div><div class="end">玩家 '+(picks.length+1)+' / '+players+'，轮到你啦<small>点选自己一直追踪的羊 · 提交后不显示答案</small></div><div class="status">所有人提交后统一揭晓</div>'}
function pick(i){
 if(mode!=='choose'||!Number.isInteger(i)||i<0||i>=36||performance.now()-lastPick<350)return
 lastPick=performance.now();picks.push(i)
 if(picks.length===players){result();return}
 askPlayer()
}
canvas.addEventListener('click',e=>{
 if(mode!=='choose')return
 let col=Math.floor((e.clientX-W/2)/unit/58+3),row=Math.floor((e.clientY-H/2)/unit/64+3)
 if(col>=0&&col<6&&row>=0&&row<6)pick(row*6+col)
})
function results(){return picks.map((v,i)=>({player:i+1,pick:v+1,answer:world.slots[i]+1,ok:v===world.slots[i]}))}
function result(){
 sounds.stop();clock=finish;mode='result'
 const rows=results(),won=rows.filter(r=>r.ok).length
 if(won)sounds.win()
 modal('本轮 '+won+'/'+players+' 人抓住了自己的羊','<small>答对的玩家共同获胜，不比较用时。</small><table class="results"><thead><tr><th>玩家</th><th>选择</th><th>正确目标</th><th>结果</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r.player+'</td><td>'+r.pick+'号</td><td>'+r.answer+'号</td><td class="'+(r.ok?'win':'lose')+'">'+(r.ok?'抓对了':'跟丢了')+'</td></tr>').join('')+'</tbody></table><button class="play" onclick="prepare()">再玩一局</button><div class="resultactions"><button onclick="home()">重新选人数</button><button onclick="saveCard()">合影成绩卡</button></div><small id="cardHint" aria-live="polite"></small>')
}
function makeCard(){
 const out=document.createElement('canvas');out.width=900;out.height=480+players*82;const c=out.getContext('2d')
 const sheet=c.createLinearGradient(0,0,0,out.height);sheet.addColorStop(0,'#183d31');sheet.addColorStop(1,'#315334')
 c.fillStyle=sheet;c.fillRect(0,0,out.width,out.height);c.strokeStyle='#f3cf7a';c.lineWidth=4;c.strokeRect(30,30,out.width-60,out.height-60)
 c.textAlign='center';c.fillStyle='#ffe296';c.font='bold 48px system-ui';c.fillText('合家欢竞技',450,100);c.font='bold 30px system-ui';c.fillText('抓住那只羊 · 云岭牧场',450,151)
 c.fillStyle='#fffbea';c.font='bold 42px system-ui';const rows=results();c.fillText('本轮 '+rows.filter(r=>r.ok).length+'/'+players+' 人抓住了自己的羊',450,224)
 c.font='26px system-ui';c.fillText('60 秒 · 36 只羊 · 同屏 '+players+' 人',450,273)
 // use authentic sheep sprite from the original artwork
 rows.forEach((r,i)=>{let y=321+i*82;c.fillStyle=i%2?'#45694c':'#385d43';c.fillRect(72,y,756,70);c.drawImage(edged,92,y+5,46,60);c.font='bold 27px system-ui';c.fillStyle='#fffbea';c.textAlign='left';c.fillText('玩家 '+r.player,154,y+44);c.font='24px system-ui';c.fillText('选择 '+r.pick+'号  /  目标 '+r.answer+'号',328,y+44);c.textAlign='right';c.fillStyle=r.ok?'#ffe07e':'#dce7d7';c.fillText(r.ok?'抓对了':'跟丢了',802,y+44)})
 c.textAlign='center';c.font='24px system-ui';c.fillStyle='#e9dfba';c.fillText('一起玩，就是好时光。',450,out.height-85);return out
}
async function saveCard(){
 let c=makeCard(),hint=document.querySelector('#cardHint')
 // Show a real PNG in-page as well, so WeChat/iOS can long-press even without download support.
 const img=document.createElement('img');img.src=c.toDataURL('image/png');img.alt='本轮合影成绩卡';img.style.cssText='display:block;width:100%;height:auto;margin-top:12px;border-radius:12px';hint.replaceChildren(img,document.createTextNode(' 长按图片保存或分享。'))
 let a=document.createElement('a');a.textContent='下载成绩卡';a.href=img.src;a.download='合家欢竞技-成绩卡.png';a.style.cssText='display:block;padding:12px;color:#33552d';hint.append(a)
}
function grid(opacity){
 C.save();C.globalAlpha=opacity
 C.fillStyle='#524027';C.fillRect(-177,-195,354,390)
 pens.forEach((p,i)=>{
  let x=p.x-29,y=-p.y-32
  C.fillStyle=(Math.floor(i/6)+i)%2?'#dcb854':'#edcf7c'
  C.fillRect(x+.65,y+.65,56.7,62.7)
 })
 C.restore()
}
function numbers(){
 C.font='800 14px system-ui';C.textAlign='left';C.fillStyle='#272515'
 pens.forEach((p,i)=>C.fillText(i+1,p.x-25,-p.y-14))
}
function scene(now){
 let cover=['home','preparing','error'].includes(mode),t=cover?0:Math.max(0,clock),z=cover?2.42:zoom(t),s=distance(t),cx=world.path(s),scale=unit*z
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
 if(t>=41){C.save();C.translate(0,-goal);grid(ease((t-41)/1.4));C.restore()}
 C.translate(0,-s)
 const eagle=raptor(t,world.aim);if(t>21&&t<29.5)herdScene(t,s,world);if(stormLight(t))storms(t,cx);if(eagle)eagleScene(t,cx,eagle,world.aim)
 if(wolfMode&&t>=38&&t<45.55){
  let h=hunter(t,world.sign),next=hunter(t+.04,world.sign)
  C.save();C.globalAlpha=1-ease((t-45)/.55)
  drawHunter(h.x,-h.y,Math.atan2(next.x-h.x,8.2),t*19,1.04)
  C.restore()
 }
 let f=t*hz,idx=Math.floor(f),u=f-idx,p=world.frames[idx],q=world.frames[Math.min(idx+1,hz*finish)],count=p.length/3,settle=ease((t-46.2)/1.8)
 for(let pass=1;pass<=2;pass++)for(let i=0;i<count;i++){
  let a=i*3,x=mix(p[a],q[a],u)+3*settle,y=-mix(p[a+1],q[a+1],u)+4*settle,angle=mix(p[a+2],q[a+2],u)
  const lift=0
  lamb(x,y,angle,t*(14+i%5*.54)+i*2.1+(wolfMode?Math.max(0,t-38)*7:0),(1-settle)*(mode==='memory'?0:1),Math.max(.63+.37*(1-ease(t/8)),.63*originalZoom(13.5)/z)+.16*settle,pass,lift)
 }
 cloudLayer(t,cx,world.sign)
 // All players have distinct, fixed initial identities; only show markers in the memory stage
 if(mode==='memory'||(mode==='running'&&t<.48)){
   const a=mode==='memory'?1:1-ease(t/.48)
   for(let i=0;i<players;i++){
     let j=i*3,x=mix(p[j],q[j],u),y=-mix(p[j+1],q[j+1],u)
     numberedSun(x,y,i+1,a,mode==='memory'?Math.min(1,(performance.now()-memoryAt)/700):1)
   }
 }
 if(t>47){C.save();C.translate(0,s-goal);C.globalAlpha=ease(t-47);numbers();C.restore()}
 if(mode==='running'){
  document.getElementById('count').textContent=count
  document.getElementById('time').textContent=((finish-t)/.8).toFixed(1)
  document.getElementById('progress').style.width=100*t/finish+'%'
  {let hint=document.getElementById('hint'),msg=t<3.2?'跟紧自己的羊':t>=12.8&&t<14.85?'天上有动静…':t>=14.85&&t<15.8?'老鹰俯冲！':t>=15.9&&t<17.05?'右边还有一只！':t>=21.95&&t<22.85?'听，蹄声！':t>=22.85&&t<24?'野牛来了！':t>=25.3&&t<26.45?'还有一群！':t>=29.55&&t<30.55?'起风了…':t>=32.08&&t<33.06?'右边还有一股！':wolfMode&&t>=38&&t<39.5?'狼来了！':t>=homeRun?'快到家了，等羊群停稳':''
   if(hint.innerHTML!==msg)hint.innerHTML=msg}
 }
}
let prevMode='',prevSize='',drawAt=0
function loop(ms){
 requestAnimationFrame(loop)
 if(mode==='running'){
  clock=Math.min(finish,clock+Math.max(0,ms-last)*.0008);last=ms;sounds.update(clock)
  if(clock>=finish)choose()
 }
 const size=W+'x'+H
 if(prevMode===mode&&size===prevSize&&mode!=='running'&&mode!=='memory'&&(mode!=='home'||ms-drawAt<45))return
 if(mode==='memory'&&prevMode===mode&&size===prevSize&&ms-memoryAt>900)return
 scene(ms/1000);drawAt=ms;prevSize=size;prevMode=mode
}
home();requestAnimationFrame(loop)
