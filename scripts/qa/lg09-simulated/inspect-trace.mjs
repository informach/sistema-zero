import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
assert.equal(process.env.GITHUB_ACTIONS,'true')
const trace=JSON.parse(await fs.readFile('.cache/calibration/trace.json','utf8'))
const failure=JSON.parse(await fs.readFile('.cache/calibration/failure.json','utf8'))
const gpu=trace.traceEvents.filter(e=>e.name==='process_name')
const samples=trace.traceEvents.filter(e=>e.args?.dumps).map(e=>({
 name:e.name,ph:e.ph,pid:e.pid,id:e.id,id2:e.id2,scope:e.scope,keys:Object.keys(e.args.dumps),
 allocatorCount:Object.keys(e.args.dumps.allocators??{}).length,
 textureAllocators:Object.fromEntries(Object.entries(e.args.dumps.allocators??{}).filter(([k])=>/texture|gl\//i.test(k))),
 gpuAllocators:Object.fromEntries(Object.entries(e.args.dumps.allocators??{}).filter(([k])=>k==='gpu'||k.startsWith('gpu/')).slice(0,50))
}))
const markers=trace.traceEvents.filter(e=>/MemoryDump|GlobalDump/.test(e.name));
const report={markers,complete:trace.complete,failure,processes:gpu,samples,eventCount:trace.traceEvents.length}
await fs.writeFile('.cache/calibration/schema.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
