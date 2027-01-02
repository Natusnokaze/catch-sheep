let team=0,players=3,marks=[],answers=[],hits=[]
const blessings=['再试一次','一羊来富','二羊临春','三羊开泰','四羊如意','五羊送福','六羊大顺']
const relayTimes={2:[0,20],3:[0,15,30],4:[0,10,20,30],5:[0,9,18,27,36],6:[0,8,16,24,32,40]}
const whenSun=(i,n)=>relayTimes[n][i]
function setupSun(n=players){
 players=n
 modal('阳光接力',`<small>同屏合作 · 60 秒 · 88 只羊</small>
 <div class="people">${[2,3,4,5,6].map(i=>`<button aria-pressed="${n===i}" onclick="setupSun(${i})">${i}人</button>`).join('')}</div>
 <strong>先分好编号，每人只盯一只羊</strong>
 <div class="lineup">${Array.from({length:n},(_,i)=>`<div><b>${i+1}</b> 第 ${+whenSun(i,n).toFixed(1)} 秒 <span>追踪 ${+(60-whenSun(i,n)).toFixed(1)} 秒</span></div>`).join('')}</div>
 <small>看到自己的阳光落下，记住那只羊。<br>入圈后一起选出 ${n} 只，顺序不限。</small>
 <button class="play" onclick="team=players;session=perfect=false;play(2)">准备好了，开始</button><button class="simple" onclick="home()">返回</button>`)
}
function prepareSun(){
 marks=[];answers=[];hits=[]
 for(let i=0;i<team;i++){
  const at=whenSun(i,team),k=Math.round(at*hz),p=world.frames[k]
  let best=-Infinity,id
  for(let j=0;j<p.length/3;j++){
   if(marks.some(m=>m.id===j))continue
   let score=Math.random()*16
   for(let f=k;f<=k+hz*1.6;f+=6){
    const a=world.frames[f],x=a[3*j],y=a[3*j+1],z=zoom(f/hz)
    let gap=56
    for(let l=0;l<a.length;l+=3)if(l!==3*j)gap=Math.min(gap,Math.hypot(a[l]-x,a[l+1]-y))
    score+=(gap-5*Math.max(0,Math.abs(x-world.path(distance(f/hz)))*z-150,Math.abs(y)*z-185))/9
   }
   if(score>best){id=j;best=score}
  }
  marks.push({at,id,slot:world.slots[id]})
 }
}
function relayHint(t,msg){
 if(clock<0)return '① 号准备　<b>'+Math.ceil(-clock)+'</b>'
 for(let i=0;i<team;i++){
  let d=marks[i].at-t
  if(d>0&&d<=2)return (i+1)+' 号准备　'+Math.ceil(d)
  if(d<=0&&d>-2.15)return (i+1)+' 号，跟紧它！'
 }
 return msg
}
function glow(t,p,q,u){
 marks.forEach(({at,id},i)=>{
  let d=clock-at
  if(d<-.65||(!replay&&d>1.9)||id*3>=p.length)return
  let a=id*3,x=mix(p[a],q[a],u),y=-mix(p[a+1],q[a+1],u)
  C.save();C.translate(x,y);C.scale(1/zoom(t),1/zoom(t))
  const drop=ease((d+.65)/.65),r=replay&&d>1.9?14:18
  C.globalAlpha=replay?1:1-ease((d-1.5)/.4)
  C.strokeStyle='#ffda34';C.lineWidth=3;C.beginPath();C.arc(0,0,r+3*(1-drop),0,tau);C.stroke()
  C.translate(0,-r-13-68*(1-drop))
  C.fillStyle='#ffdb42'
  for(let j=0;j<10;j++){C.rotate(tau/10);C.fillRect(-1,14,2,4)}
  C.beginPath();C.arc(0,0,12,0,tau);C.fill();C.lineWidth=1.6;C.strokeStyle='#fff7c6';C.stroke()
  C.textAlign='center';C.textBaseline='middle';C.font='900 16px system-ui';C.fillStyle='#523511';C.fillText(i+1,0,0)
  C.restore()
 })
}
function selectSun(i){
 if(answers.includes(i))answers=answers.filter(x=>x!==i)
 else if(i>=0&&answers.length<team)answers.push(i)
 prior=''
 layer.innerHTML=`<div class="fade dark"></div><div class="end">一起找回 ${team} 只羊 · ${answers.length}/${team}<small>顺序不限，再点一次可取消</small></div><div class="actions"><button onclick="home()">首页</button><button class="play" ${answers.length===team?'':'disabled'} onclick="if(answers.length===team)result()">${team===answers.length?'揭晓答案':'还差 '+(team-answers.length)+' 只'}</button></div>`
}
function sunResult(){
 hits=marks.filter(m=>answers.includes(m.slot))
 layer.innerHTML=`<div class="fade dark"></div><div class="end">${blessings[hits.length]} · 找回 ${hits.length}/${team} 只<small>绿色抓对　黄色漏选　红色选错</small></div><div class="actions sunbar"><button onclick="home()">首页</button><button onclick="review()">回放</button>${hits.length?'<button onclick="sunCard()">成就卡</button>':''}<button class="play" onclick="setupSun()">再来一局</button></div>`
}
function sunCard(){
 const out=document.createElement('canvas');out.width=900;out.height=1200
 const prev=C;C=out.getContext('2d')
 const bg=C.createLinearGradient(0,0,0,1200);bg.addColorStop(0,'#285943');bg.addColorStop(1,'#102f24');C.fillStyle=bg;C.fillRect(0,0,900,1200)
 C.strokeStyle='#efc961';C.lineWidth=4;C.strokeRect(38,38,824,1124)
 function line(s,y,size){C.fillStyle='#ffe39b';C.font='bold '+size+'px system-ui';C.textAlign='center';C.fillText(s,450,y)}
 line('抓住那只羊  ·  阳光接力',162,42);line(blessings[hits.length],360,126)
 hits.forEach((m,i)=>{const x=450+(i-(hits.length-1)/2)*Math.min(200,680/hits.length);lamb(x,570+32*Math.sin(i*3+1),i%2?.22:-.22,1,0,Math.min(7,30/hits.length))})
 line(team+' 人接力，找回 '+hits.length+' 只羊',822,56);line(hits.length===team?'全员默契，圆满收官':'一起追过的 60 秒',964,39);line(new Date().toLocaleDateString('zh-CN'),1080,29);C=prev
 modal('', '<img style="width:100%;max-height:60dvh;object-fit:contain;user-select:auto;-webkit-touch-callout:default" src="'+out.toDataURL()+'"><small>长按保存阳光接力成就卡</small><button class="simple" onclick="result()">返回成绩</button>')
}
