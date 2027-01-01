importScripts('peak-motion.js?v=13.0')
onmessage=e=>{
 const {seed,hard}=e.data
 const {aim,frames,slots}=simulate(seed,hard)
 postMessage({seed,aim,frames,slots},frames.map(frame=>frame.buffer))
}
