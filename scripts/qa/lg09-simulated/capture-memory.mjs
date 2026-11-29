import assert from'node:assert/strict'
import{gpuBoundForDump}from'./memory-guard.mjs'
export async function captureMemory(browser){
 const cdp=await browser.newBrowserCDPSession(),events=[]
 cdp.on('Tracing.dataCollected',part=>events.push(...part.value))
 await cdp.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['disabled-by-default-memory-infra'],excludedCategories:['*'],recordMode:'recordAsMuchAsPossible',traceBufferSizeInKb:32768,memoryDumpConfig:{}}})
 const requested=await cdp.send('Tracing.requestMemoryDump',{deterministic:true,levelOfDetail:'detailed'})
 assert.equal(requested.success,true)
 const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
 await cdp.send('Tracing.end')
 const trace={traceEvents:events,complete:await done}
 await cdp.detach()
 // Perfetto JSON exporter replaces original GUIDs with storage row IDs.
 // Exactly one explicitly requested dump in this trace: identify its sole exported allocator snapshot, never subtract from a GUID.
 const gpuPids=new Set(events.filter(e=>e.name==='process_name'&&/gpu/i.test(e.args?.name??'')).map(e=>e.pid))
 const ids=[...new Set(events.filter(e=>gpuPids.has(e.pid)&&e.args?.dumps?.allocators).map(e=>e.id))]
 assert.equal(ids.length,1,'Expected one exported GPU snapshot')
 const bound=gpuBoundForDump(trace,ids[0])
 return{trace,sample:{...bound,requestedGuid:requested.dumpGuid,exportedSnapshotId:ids[0],correlation:'Single requested dump and single exported GPU allocator snapshot in a dedicated trace'}}
}
