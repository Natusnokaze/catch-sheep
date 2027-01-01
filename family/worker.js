importScripts('motion.js?v=family1')
onmessage=e=>{
 const {seed,hard,players}=e.data
 const {aim,frames,slots}=simulate(seed,hard,players)
 postMessage({seed,aim,frames,slots},frames.map(frame=>frame.buffer))
}
