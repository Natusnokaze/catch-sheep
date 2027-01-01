const sounds=(()=>{
 let enabled=true,music=true,ctx,bus,loop,score,howled=false,howled2=false,barked=0,cues={},promises={},duckUntil=0,paradePlayed=new Set()
 const fx=new Set()
 try{enabled=localStorage.wolfSound!=='off';music=localStorage.meadowMusic!=='off'}catch{}
 for(let name of ['meadow',...(wolfMode?['howl','baa','gallop']:[]),...(sunMode?['bell','collie-barks']:[])]){
  promises[name]=fetch(name+'.mp3'+(name==='collie-barks'?'?v=12.0':'')).then(r=>r.arrayBuffer()).catch(()=>null)
 }
 function unlock(){
  if(!enabled&&!music)return
  try{
   if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)()
    bus=ctx.createGain();bus.connect(ctx.destination);bus.gain.value=.66
    for(let name in promises)promises[name].then(b=>{if(b)ctx.decodeAudioData(b,d=>cues[name]=d,()=>{})})
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function play(key,volume,repeat=false,offset=0,delay=0,pitch=1){
  if(!ctx||!cues[key]||offset>=cues[key].duration||(key==='meadow'?!music:!enabled))return null
  const source=ctx.createBufferSource(),gain=ctx.createGain(),track={source,gain}
  source.buffer=cues[key];source.loop=repeat;gain.gain.value=volume
  if(key!=='meadow')fx.add(track)
  source.onended=()=>{fx.delete(track);gain.disconnect();source.disconnect()}
  source.connect(gain);gain.connect(bus);source.playbackRate.value=pitch;source.start(ctx.currentTime+delay,offset)
  return track
 }
 function fade(track){
  if(!track)return
  track.gain.gain.setTargetAtTime(0,ctx.currentTime,.018)
  track.source.stop(ctx.currentTime+.11)
 }
 function stop(){
  if(typeof peakAudio!=='undefined')peakAudio.stop();
  for(const track of fx)fade(track)
  fx.clear();fade(score);loop=score=null;duckUntil=0
 }
 function duck(seconds){
  if(!ctx||!enabled)return
  duckUntil=Math.max(duckUntil,ctx.currentTime+seconds)
 }
 function update(t,end=60,trail=false,third=false,peak=false){
  if(!ctx||t<0)return
  let wolfAt=third?43:trail?45:50,boost=third?0:trail?ease((t-45)/1.5)*(1-ease((t-49)/6)):ease(t-50)
  if(third&&t<1)paradePlayed.clear()
  if(t<wolfAt)howled=false
  if(t<47)howled2=false
  if(trail&&t<53)barked=0
  if(wolfMode&&enabled&&!peak){
   if(!loop)loop=play('gallop',.1,true)
   if(loop){
    loop.gain.gain.value=(.085+.17*t/60+.11*boost)*(1-ease((t-end+1.4)/1.4))
    loop.source.playbackRate.value=.86+.17*t/60+.35*(trail?boost:ease((t-50)/1.5))
   }
   if(!third&&!howled&&t>=wolfAt&&t<wolfAt+1){duck(1.65);play('howl',1.05);howled=true}
   if(third){
    const events=[[7,'howl',.48],[9,'collie-barks',.46],[17,'howl',.48],[19,'collie-barks',.46],[31,'howl',.54],[34,'collie-barks',.50],[47,'howl',.67],[51,'collie-barks',.68]]
    for(const [at,key,vol] of events)if(t>=at&&t<at+.7&&cues[key]&&!paradePlayed.has(at)){
     paradePlayed.add(at);duck(at>=47?2.2:1.3);play(key,vol)
     if(at>=47){play(key,.29,false,0,.21,.89);play(key,.24,false,0,.49,1.12);play(key,.18,false,0,.78,.98)}
    }
   }
   if(!third&&trail&&!barked&&t>=53&&t<54.4&&cues['collie-barks']){
    if(play('collie-barks',.86)){barked=1;duck(1.34)}
   }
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
  if(typeof peakAudio!=='undefined'&&!enabled)peakAudio.stop();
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
 return {context:()=>ctx,ding:()=>{duck(.85);play('bell',.94)},unlock,update,stop,toggle,label,musicButton,toggleMusic,win:()=>{if(wolfMode)play('baa',.55)}}
})()
