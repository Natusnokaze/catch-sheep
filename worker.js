importScripts('motion.js?v=14.0')
onmessage=e=>{
 configure(e.data.stage)
 const {seed,hard}=e.data
 const {aim,frames,slots}=simulate(seed,hard)
 postMessage({seed,aim,frames,slots},frames.map(frame=>frame.buffer))
}
