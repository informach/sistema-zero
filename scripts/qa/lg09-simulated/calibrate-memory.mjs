import assert from'node:assert/strict'
import fs from'node:fs/promises'
import{createRequire}from'node:module'
import{captureMemory}from'./capture-memory.mjs'
assert.equal(process.env.GITHUB_ACTIONS,'true')
const require=createRequire(new URL('../../../packages/studio/package.json',import.meta.url))
const{chromium}=require('playwright-core')
const path='.cache/lg09-simulated-calibration'
await fs.mkdir(path,{recursive:true})
const args=['--use-gl=angle','--use-angle=swiftshader','--use-cmd-decoder=validating']
const browser=await chromium.launch({headless:true,args})
const page=await browser.newPage(),samples=[]
try{
 await page.goto('about:blank')
 const renderer=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=64;c.height=64;document.body.append(c)
   const gl=c.getContext('webgl2');if(!gl)throw Error('WebGL2 unavailable with validating decoder')
   gl.clear(gl.COLOR_BUFFER_BIT);gl.finish();window.__lg09Calibration={gl,texture:null}
   const d=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
 })
 const dump=async name=>{const r=await captureMemory(browser);await fs.writeFile(path+'/'+name+'-trace.json',JSON.stringify(r.trace));samples.push({name,...r.sample})}
 await dump('baseline')
 await page.evaluate(()=>{
  const q=window.__lg09Calibration,gl=q.gl
  q.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q.texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4194304));gl.finish()
  if(gl.getError()!==gl.NO_ERROR)throw Error('Known texture allocation failed')
 })
 await dump('allocated4MiB')
 await page.evaluate(()=>{const q=window.__lg09Calibration;q.gl.deleteTexture(q.texture);q.texture=null;q.gl.finish()})
 await dump('released')
 const added=samples[1].upperBoundBytes-samples[0].upperBoundBytes
 assert.ok(added>=4194304,'Official sensor omitted the known4MiB texture')
 assert.ok(samples[2].upperBoundBytes<=samples[0].upperBoundBytes+1048576,'Released memory did not return within1MiB')
 const receipt={at:new Date().toISOString(),status:'OFFICIAL_MEMORY_SENSOR_CALIBRATED',source:process.env.GITHUB_SHA,knownAllocationBytes:4194304,observedIncreaseBytes:added,samples,browser:browser.version(),renderer,args,physicalAcceptance:false}
 await fs.writeFile(path+'/qualified.json',JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt))
}catch(error){await fs.writeFile(path+'/failure.json',JSON.stringify({message:String(error),samples,args},null,2)+'\n');throw error}
finally{await browser.close()}
