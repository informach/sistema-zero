import {test}from'node:test'
import assert from'node:assert/strict'
import{allocatorBound,scalarBytes,qualifyMemoryTrace}from'./memory-guard.mjs'
const size=value=>({attrs:{size:{type:'scalar',units:'bytes',value}}})
const fixture=()=>{
 const traceEvents=[{name:'process_name',pid:10,args:{name:'GPU Process'}},{name:'process_name',pid:20,args:{name:'Renderer'}}]
 const dumps=Array.from({length:5},(_,round)=>({round,dumpGuid:String(round+1),resources:{textures:4}}))
 for(const dump of dumps)traceEvents.push({pid:10,id:'0x'+dump.dumpGuid,args:{dumps:{allocators:{'gpu/gl/textures/one':size('100000'),'gpu/gl/buffers/one':size('100000')}}}})
 return{trace:{complete:{dataLossOccurred:false},traceEvents},world:{status:'FULL_WORLD_AND_MEMORY_TRACE_COLLECTED',regions:Array(16).fill(null),visited:Array.from({length:16},(_,i)=>String(i)),rounds:Array(5).fill(null),dumps,warmResourcesStable:true,errors:[]}}
}
test('scalar bytes are hexadecimal, not decimal',()=>assert.equal(scalarBytes({type:'scalar',units:'bytes',value:'100'}),256))
test('reject invalid units and malformed scalar',()=>{assert.throws(()=>scalarBytes({type:'scalar',units:'objects',value:'10'}));assert.throws(()=>scalarBytes({type:'scalar',units:'bytes',value:'bad value'}))})
test('parent allocation is not counted again with its children',()=>assert.equal(allocatorBound({'gpu/gl':size('1000'),'gpu/gl/texture':size('100')}).bytes,4096))
test('zero parent cannot hide allocated children',()=>assert.equal(allocatorBound({'gpu/gl':size('0'),'gpu/gl/texture':size('100')}).bytes,256))
test('children cannot be undercounted by smaller parent',()=>assert.equal(allocatorBound({'gpu/gl':size('100'),'gpu/gl/a':size('100'),'gpu/gl/b':size('100')}).bytes,512))
test('all GPU categories form a conservative bound',()=>assert.equal(allocatorBound({'gpu/gl/a':size('100'),'gpu/vulkan/b':size('100'),'malloc':size('ffff')}).bytes,512))
test('qualify all five official dumps and current coverage',()=>{const f=fixture();assert.equal(qualifyMemoryTrace(f.trace,f.world).maxUpperBoundBytes,2*1024*1024)})
test('ignore duplicate renderer-process view',()=>{const f=fixture();f.trace.traceEvents.push({pid:20,id:'1',args:{dumps:{allocators:{'gpu/gl/duplicate':size('ffffffff')}}}});assert.doesNotThrow(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject absent GPU process metadata',()=>{const f=fixture();f.trace.traceEvents=f.trace.traceEvents.filter(e=>e.name!=='process_name');assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject missing or different dump GUID',()=>{const f=fixture();f.world.dumps[0].dumpGuid='abcdef';assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject lost trace data',()=>{const f=fixture();f.trace.complete.dataLossOccurred=true;assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject unmeasured zero',()=>{const f=fixture();f.trace.traceEvents.find(e=>e.pid===10&&e.args?.dumps).args.dumps.allocators={};assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject insufficient region coverage',()=>{const f=fixture();f.world.visited.pop();assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject GPU bound exceeding budget',()=>{const f=fixture();f.trace.traceEvents.find(e=>e.args?.dumps).args.dumps.allocators={'gpu/gl/large':size('10000000')};assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
test('reject unbounded warm growth',()=>{const f=fixture();const events=f.trace.traceEvents.filter(e=>e.args?.dumps);events[4].args.dumps.allocators={'gpu/gl/growth':size('500000')};assert.throws(()=>qualifyMemoryTrace(f.trace,f.world))})
