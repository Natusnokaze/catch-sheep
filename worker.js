importScripts('motion.js?v=11.0')
onmessage=e=>{
 const {seed,hard,runSeed,trail,third=false}=e.data
 const {frames,slots}=simulate(seed,hard,runSeed,trail,third)
 postMessage({seed,frames,slots},frames.map(frame=>frame.buffer))
}
