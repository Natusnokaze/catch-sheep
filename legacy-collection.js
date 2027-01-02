// Old formal-site data remain untouched; original keepsake rendering preserved.
const legacySpringType='Spring,"Songti SC","STKaiti",serif'
function legacyRead(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function legacyCards(){return ['springWin','springGoldWin'].map(k=>legacyRead(k,null)).filter(a=>a&&Number.isInteger(a.n)&&a.n>=1&&a.n<=3&&typeof a.day==='string'&&Array.isArray(a.nums))}
function legacyAlbumButtons(){const a=legacyCards();const records=['shortResults','longResults','thirdResults'].some(k=>legacyRead(k,[]).length)||Object.keys(legacyRead('wool27',{})).length;
return (a.length?'<small>旧版纪念卡（原记录保留）</small>'+a.map((c,i)=>'<button class="route" onclick="oldPoster('+i+')"><b>'+badges[c.n]+(c.third?' · 金色典藏':'')+'</b><small>查看 ›</small></button>').join(''):'')+(records?'<button class="route" onclick="oldRecords()"><b>旧版战绩及牧场</b><small>查看 ›</small></button>':'')}
function oldPoster(i){const a=legacyCards()[i];if(!a)return;const pic=legacyPoster(a).toDataURL('image/png');modal('旧版纪念卡','<img style="display:block;width:100%;max-height:60dvh;object-fit:contain;user-select:auto;-webkit-touch-callout:default" alt="旧版纪念卡" src="'+pic+'"><small>长按保存原版纪念卡</small><button class="simple" onclick="album()">返回成就册</button>')}
function oldRecords(){const r=['shortResults','longResults','thirdResults'].map(k=>legacyRead(k,[])),herd=legacyRead('wool27',{});modal('旧版战绩',badges.slice(1).map((b,i)=>'<p><b>'+b+'</b><br>'+r.map((a,j)=>'第'+(j+1)+'关 '+(Number(a[i]?.won)||0)+' 胜 / '+(Number(a[i]?.all)||0)+' 局').join('　')+'</p>').join('')+'<small>旧牧场已领养 '+Object.keys(herd).length+' 只羊，原始记录仍存于本机。</small><button class="simple" onclick="album()">返回成就册</button>')}
function legacyStar(x,y,r,color){
 C.save();C.translate(x,y);C.fillStyle=color;C.beginPath()
 C.moveTo(0,-r);C.quadraticCurveTo(r*.12,-r*.12,r*.72,0);C.quadraticCurveTo(r*.12,r*.12,0,r);C.quadraticCurveTo(-r*.12,r*.12,-r*.72,0);C.quadraticCurveTo(-r*.12,-r*.12,0,-r);C.fill();C.restore()
}
function legacyPoster(data){
 return sprite(360,480,3,()=>{
  const n=data.n
  function textLine(txt,y,size,color,serif=true){
   C.fillStyle=color;C.textAlign='center';C.font='700 '+size+'px '+(serif?legacySpringType:'system-ui');C.fillText(txt,180,y)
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
  textLine(badges[n],99,46,red)
  textLine('✦   '+data.day.replaceAll('-',' . ')+'   ✦',123,11,'#964523',false)
  for(let j=0;j<3;j++){
   C.beginPath();C.moveTo(0,480)
   for(let i=0;i<=360;i+=2)C.lineTo(i,241+j*24+Math.cos((i-180)/49+j*1.5)*18+7*Math.sin(i/28+j))
   C.lineTo(360,480);C.fillStyle=(data.third?['#b78938','#8d6226','#543b16']:['#da7a34','#b64627','#8d221d'])[j];C.fill()
   C.strokeStyle='#f7bf66';C.lineWidth=1.25;C.stroke()
  }
  for(let i=0;i<24;i++)legacyStar(22+(i*53)%316,273+(i*47)%55,i%3+1,gold)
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
