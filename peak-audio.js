const peakAudio=(()=>{
 const wolfMode=true, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)), ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const windDelay=7.2,stormLight=t=>{t-=windDelay;return ease((t-22.35)/.88)*ease((28.48-t)/.98)},raptor=t=>t>=12.8&&t<20?{u:t-12.8}:null;
 let enabled=true,ctx,bus,loop,voice,howled=false,cues={},promises={}
 try{enabled=localStorage.wolfSound!=='off'}catch{}
 function prepare(){for(let name of ['howl','baa','gallop'])if(!promises[name])promises[name]=fetch(name+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)}
 function unlock(){
  if(sounds.label()!=='音效开')return;enabled=true;prepare();if(!sounds.context())return;
  try{
   if(!ctx){
    ctx=sounds.context()
    bus=ctx.createGain();bus.connect(ctx.destination);bus.gain.value=.66
    for(let name in promises)promises[name].then(b=>{if(b)ctx.decodeAudioData(b,d=>cues[name]=d,()=>{})})
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function emit(key,volume,repeat=false){
  if(!ctx||!cues[key]||!enabled)return null
  let source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=cues[key];source.loop=repeat;gain.gain.value=volume
  source.connect(gain);gain.connect(bus);source.start()
  return {source,gain}
 }
 let gust=null,noise=null,cry=null
 function silence(){if(cry){cry.o.stop();cry=null}if(gust)gust.o.stop();gust=null}
 function swoop(t){
  const wind=stormLight(t),e=wind?{u:0}:raptor(t)
  if(!e||e.u>6.8){silence();return}
  if(!gust){
   if(!noise){
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    let d=noise.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   }
   let o=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter()
   o.buffer=noise;o.loop=true;g.gain.value=0;f.type='lowpass';f.Q.value=3
   o.connect(f);f.connect(g);g.connect(bus);o.start();gust={o,g,f}
  }
  let a=ctx.currentTime
  if(wind){
   if(cry){cry.o.stop();cry=null}
   const p=Math.exp(-((t-windDelay-24.42)**2)/.47)+Math.exp(-((t-windDelay-26.14)**2)/.56)
   gust.g.gain.setTargetAtTime(wind*(.35+.53*p),a,.055)
   gust.f.frequency.setTargetAtTime(260+wind*(174+110*Math.sin(5*t)+602*p),a,.04)
   return
  }
  let pulse=Math.exp(-((e.u-2.6)**2)/.097)+Math.exp(-((e.u-3.96)**2)/.097)
  gust.g.gain.setTargetAtTime(.055+.72*pulse,a,.04)
  gust.f.frequency.setTargetAtTime(340+1260*pulse,a,.035)
  if(e.u>=5.08&&!cry){
   let o=ctx.createOscillator(),g=ctx.createGain()
   o.type='triangle';g.gain.value=0;o.connect(g);g.connect(bus);o.start();cry={o,g}
  }
  if(cry){
   const q=e.u-5.08
   cry.o.frequency.setTargetAtTime(1390+615*ease(q/.15)-1080*ease((q-.15)/.61)+48*Math.sin(q*89),a,.017)
   cry.g.gain.setTargetAtTime(.098*ease(q/.075)*ease((.79-q)/.47),a,.018)
  }
 }
 function stop(){
  silence()
  if(loop)loop.source.stop();if(voice)voice.source.stop()
  loop=voice=null
 }

 let lastHoof=-1
 function update(t){
  if(sounds.label()!=='音效开'||t<0)return;if(!ctx)unlock();if(!ctx)return
  swoop(t)
  let thunder=Math.max(ease((t-21.9)/.95)*ease((25.3-t)/.86),ease((t-24.95)/.94)*ease((28.8-t)/.86))
  let n=Math.floor(t*8)
  if(thunder>0&&n!==lastHoof){
   lastHoof=n
   const o=ctx.createOscillator(),g=ctx.createGain(),a=ctx.currentTime
   o.frequency.setValueAtTime(155+(n%3)*12,a);o.frequency.exponentialRampToValueAtTime(54,a+.099)
   g.gain.setValueAtTime(.001,a);g.gain.linearRampToValueAtTime(thunder*(n%2?.18:.31),a+.008);g.gain.exponentialRampToValueAtTime(.001,a+.14)
   o.connect(g);g.connect(bus);o.start();o.stop(a+.15)
  }
  let rush=ease((t-3.16)/.32)*ease((6.9-t)/1.7)
  if(!loop)loop=emit('gallop',.1,true)
  if(loop){
   loop.gain.gain.value=(.085+.42*rush+.39*thunder+.17*t/48+.11*ease(t-38))*(1-ease((t-46)/2))
   loop.source.playbackRate.value=.86+.46*rush-.24*thunder+.17*t/48+.35*ease((t-38)/1.5)
  }
  if(t<38)howled=false
  if(!howled&&t>=38&&t<39){voice=emit('howl',1.05);howled=true}
 }
 function toggle(){
  enabled=!enabled
  if(!enabled)stop();else unlock()
  try{localStorage.wolfSound=enabled?'on':'off'}catch{}
  document.querySelectorAll('[data-sound]').forEach(el=>el.textContent=label())
 }
 function label(){return enabled?'音效开':'音效关'}
 return {prepare,unlock,update,stop,toggle,label,win:()=>{if(wolfMode)voice=emit('baa',.55)}}
})()
