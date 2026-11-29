import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {createRequire}from'node:module'
import{gpuBoundForDump}from'./memory-guard.mjs'
assert.equal(process.env.GITHUB_ACTIONS,'true')
const require=createRequire(new URL('../../../packages/studio/package.json',import.meta.url))
const{chromium}=require('playwright-core')
const path='.cache/lg09-simulated-calibration'
await fs.mkdir(path,{recursive:true})
const browser=await chromium.launch({headless:true})
const page=await browser.newPage()
const cdp=await browser.newBrowserCDPSession(),events=[],dumps=[]
cdp.on('Tracing.dataCollected',part=>events.push(...part.value))
let started=false,finished=false
async function end(){
 if(!started||finished)return
 const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
 await cdp.send('Tracing.end')
 const complete=await done
 finished=true
 const trace={traceEvents:events,complete}
 await fs.writeFile(path+'/trace.json',JSON.stringify(trace))
 return trace
}
try{
 await cdp.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['disabled-by-default-memory-infra'],recordMode:'recordAsMuchAsPossible',traceBufferSizeInKb:65536,memoryDumpConfig:{}}})
 started=true
 await page.goto('about:blank')
 await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;document.body.append(canvas)
   const gl=canvas.getContext('webgl2');if(!gl)throw Error('WebGL2 unavailable')
   gl.clear(gl.COLOR_BUFFER_BIT);gl.finish();window.__lg09Calibration={gl,texture:null}
 })
 const dump=async name=>{const r=await cdp.send('Tracing.requestMemoryDump',{deterministic:true,levelOfDetail:'detailed'});assert.equal(r.success,true);dumps.push({name,...r})}
 await dump('baseline')
 await page.evaluate(()=>{
   const q=window.__lg09Calibration,gl=q.gl
   q.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q.texture)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1024,1024);gl.finish()
   if(gl.getError()!==gl.NO_ERROR)throw Error('Texture allocation failed')
 })
 await dump('allocated4MiB')
 await page.evaluate(()=>{const q=window.__lg09Calibration;q.gl.deleteTexture(q.texture);q.texture=null;q.gl.finish()})
 await dump('released')
 const trace=await end()
 const samples=dumps.map(d=>({name:d.name,...gpuBoundForDump(trace,d.dumpGuid)}))
 const added=samples[1].upperBoundBytes-samples[0].upperBoundBytes
 assert.ok(added>=4*1024*1024,'Sensor did not observe the known4MiB allocation')
 assert.ok(samples[2].upperBoundBytes<=samples[0].upperBoundBytes+1024*1024,'Released texture memory did not return within1MiB')
 const receipt={at:new Date().toISOString(),status:'OFFICIAL_MEMORY_SENSOR_CALIBRATED',source:process.env.GITHUB_SHA,knownAllocationBytes:4*1024*1024,observedIncreaseBytes:added,samples,physicalAcceptance:false}
 await fs.writeFile(path+'/qualified.json',JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt))
}catch(error){
 await fs.writeFile(path+'/failure.json',JSON.stringify({message:String(error),dumps},null,2)+'\n')
 throw error
}finally{try{await end()}finally{await browser.close()}}
