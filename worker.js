importScripts('motion.js?v=10.0')
onmessage=e=>{
 const {seed,hard,runSeed,trail}=e.data
 const {frames,slots}=simulate(seed,hard,runSeed,trail)
 postMessage({seed,frames,slots},frames.map(frame=>frame.buffer))
}
