const sounds=(()=>{
 let enabled=true,music=true,ctx,bus,loop,score,howled=false,barked=0,cues={},promises={},duckUntil=0
 const fx=new Set()
 try{enabled=localStorage.wolfSound!=='off';music=localStorage.meadowMusic!=='off'}catch{}
 for(let name of ['meadow',...(wolfMode?['howl','baa','gallop']:[]),...(sunMode?['bell']:[])]){
  promises[name]=fetch(name+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)
 }
 function unlock(){
  if(!enabled&&!music)return
  try{
   if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)()
    bus=ctx.createGain();bus.connect(ctx.destination);bus.gain.value=.66
    // Short original dog-bark sound effect, no extra music/resource download.
    if(sunMode){
     const sample=ctx.createBuffer(1,Math.round(ctx.sampleRate*.29),ctx.sampleRate),data=sample.getChannelData(0)
     let n=0,f=0,noise=random(94073)
     for(let i=0;i<data.length;i++){
      let t=i/ctx.sampleRate,env=Math.min(1,t/.012)*Math.exp(-t*12)
      n=.72*n+.28*(noise()*2-1);f+=2*Math.PI*(238-260*t+28*Math.sin(t*47))/ctx.sampleRate
      data[i]=.78*env*Math.tanh(2.1*(.56*Math.sin(f)+.25*Math.sin(2*f)+.15*Math.sin(4*f)+1.45*n))
     }
     cues.bark=sample
    }
    for(let name in promises)promises[name].then(b=>{if(b)ctx.decodeAudioData(b,d=>cues[name]=d,()=>{})})
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function play(key,volume,repeat=false,offset=0){
  if(!ctx||!cues[key]||offset>=cues[key].duration||(key==='meadow'?!music:!enabled))return null
  const source=ctx.createBufferSource(),gain=ctx.createGain(),track={source,gain}
  source.buffer=cues[key];source.loop=repeat;gain.gain.value=volume
  if(key!=='meadow')fx.add(track)
  source.onended=()=>{fx.delete(track);gain.disconnect();source.disconnect()}
  source.connect(gain);gain.connect(bus);source.start(0,offset)
  return track
 }
 function fade(track){
  if(!track)return
  track.gain.gain.setTargetAtTime(0,ctx.currentTime,.018)
  track.source.stop(ctx.currentTime+.11)
 }
 function stop(){
  for(const track of fx)fade(track)
  fx.clear();fade(score);loop=score=null;duckUntil=0
 }
 function duck(seconds){
  if(!ctx||!enabled)return
  duckUntil=Math.max(duckUntil,ctx.currentTime+seconds)
 }
 function update(t,end=60,trail=false){
  if(!ctx||t<0)return
  let wolfAt=trail?45:50,boost=trail?ease((t-45)/1.5)*(1-ease((t-49)/6)):ease(t-50)
  if(t<wolfAt)howled=false
  if(trail&&t<53)barked=0
  if(wolfMode&&enabled){
   if(!loop)loop=play('gallop',.1,true)
   if(loop){
    loop.gain.gain.value=(.085+.17*t/60+.11*boost)*(1-ease((t-end+1.4)/1.4))
    loop.source.playbackRate.value=.86+.17*t/60+.35*(trail?boost:ease((t-50)/1.5))
   }
   if(!howled&&t>=wolfAt&&t<wolfAt+1){duck(1.65);play('howl',1.05);howled=true}
   if(trail&&t>=53&&t<53.55&&barked===0){play('bark',.82);barked=1}
   if(trail&&t>=53.55&&t<54.1&&barked<2){play('bark',.88);barked=2}
  }
  if(!music)return
  // First-level rounds take one short phrase. Full rounds follow the clock.
  if(!score)score=play('meadow',0,false,t)
  if(score){
   const low=ctx.currentTime<duckUntil
   const v=(low?.14:end===60?.41:.34)*(1-ease((t-end+1.1)/1.1))
   score.gain.gain.setTargetAtTime(v,ctx.currentTime,low?.035:.14)
  }
 }
 function toggle(){
  enabled=!enabled
  if(!enabled){for(const tr of fx)fade(tr);fx.clear();loop=null}else unlock()
  try{localStorage.wolfSound=enabled?'on':'off'}catch{}
  document.querySelectorAll('[data-sound]').forEach(el=>el.textContent=label())
 }
 function toggleMusic(el){
  music=!music
  if(!music){fade(score);score=null}else unlock()
  try{localStorage.meadowMusic=music?'on':'off'}catch{}
  el.textContent=musicLabel()
 }
 function musicLabel(){return music?'音乐开':'音乐关'}
 function label(){return enabled?'音效开':'音效关'}
 function musicButton(){return '<button onclick="sounds.toggleMusic(this)">'+musicLabel()+'</button>'}
 return {ding:()=>{duck(.85);play('bell',.94)},unlock,update,stop,toggle,label,musicButton,toggleMusic,win:()=>{if(wolfMode)play('baa',.55)}}
})()
