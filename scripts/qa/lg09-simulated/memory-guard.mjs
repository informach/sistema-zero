import assert from 'node:assert/strict'
export const TEXTURE_BUDGET=96*1024*1024
export const WARM_VARIATION=1024*1024
const guid=value=>{
  assert.match(String(value),/^(?:0x)?[a-f0-9]+$/i,'Invalid memory dump GUID')
  return String(value).toLowerCase().replace(/^0x/,'').replace(/^0+/,'')||'0'
}
export function scalarBytes(attribute){
  assert.equal(attribute?.type,'scalar')
  assert.equal(attribute.units,'bytes')
  assert.match(attribute.value,/^(?:0x)?[a-f0-9]+$/i)
  const value=Number(BigInt('0x'+attribute.value.replace(/^0x/i,'')))
  assert.ok(Number.isSafeInteger(value)&&value>=0)
  return value
}
export function allocatorBound(allocators){
  const tree={children:new Map(),size:0},names=[]
  for(const [name,allocator]of Object.entries(allocators)){
    if(name!=='gpu'&&!name.startsWith('gpu/'))continue
    const size=allocator.attrs?.size
    if(!size)continue
    const bytes=scalarBytes(size)
    names.push({name,bytes})
    let node=tree
    for(const part of name.split('/')){
      if(!node.children.has(part))node.children.set(part,{children:new Map(),size:0})
      node=node.children.get(part)
    }
    node.size=Math.max(node.size,bytes)
  }
  const total=node=>Math.max(node.size,[...node.children.values()].reduce((sum,child)=>sum+total(child),0))
  return {bytes:total(tree),allocations:names}
}
export function gpuBoundForDump(trace,dumpGuid){
  assert.equal(trace.complete.dataLossOccurred,false,'Memory trace lost data')
  const gpuPids=new Set(trace.traceEvents.filter(e=>e.name==='process_name'&&/gpu/i.test(e.args?.name??'')).map(e=>e.pid))
  assert.ok(gpuPids.size>0,'GPU process metadata missing')
  const matching=trace.traceEvents.filter(e=>gpuPids.has(e.pid)&&e.args?.dumps?.allocators&&guid(e.id??e.id2?.global??e.id2?.local)===guid(dumpGuid))
  assert.ok(matching.length>0,'Memory dump missing: '+dumpGuid)
  const perPid=new Map()
  for(const event of matching){
    const previous=perPid.get(event.pid)??{}
    Object.assign(previous,event.args.dumps.allocators)
    perPid.set(event.pid,previous)
  }
  const processes=[...perPid].map(([pid,allocators])=>({pid,...allocatorBound(allocators)}))
  const upperBoundBytes=processes.reduce((sum,p)=>sum+p.bytes,0)
  assert.ok(upperBoundBytes>0,'No GPU allocation bytes measured')
  return {dumpGuid,upperBoundBytes,processes}
}
export function qualifyMemoryTrace(trace,world){
  assert.equal(world.status,'FULL_WORLD_AND_MEMORY_TRACE_COLLECTED')
  assert.equal(world.regions.length,16);assert.equal(new Set(world.visited).size,16)
  assert.equal(world.rounds.length,5);assert.equal(world.dumps.length,5)
  assert.equal(world.warmResourcesStable,true);assert.equal(world.errors.length,0)
  const samples=world.dumps.map(dump=>{
    const sample=gpuBoundForDump(trace,dump.dumpGuid)
    assert.ok(sample.upperBoundBytes<=TEXTURE_BUDGET,'Conservative GPU allocation bound exceeds the96MiB texture budget')
    assert.ok(dump.resources.textures>0)
    return {round:dump.round,...sample}
  })
  const warm=samples.slice(-4).map(s=>s.upperBoundBytes),variation=Math.max(...warm)-Math.min(...warm)
  assert.ok(variation<=WARM_VARIATION,'GPU allocation bound did not stabilize within1MiB across warm rounds')
  return {status:'OFFICIAL_GPU_MEMORY_QUALIFIED',scope:'Conservative bound for all GPU-category allocations in GPU process; includes more than material textures. Software renderer, not physical VRAM.',
    textureBudgetBytes:TEXTURE_BUDGET,maxUpperBoundBytes:Math.max(...samples.map(s=>s.upperBoundBytes)),warmVariationBytes:variation,warmVariationLimitBytes:WARM_VARIATION,samples,physicalAcceptance:false}
}
