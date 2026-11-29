import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import{textureCensus,logicalTextureBytes}from'./texture-census.mjs'
import {servirPasta} from '../../../packages/studio/e2e/helpers/servirPasta'
assert.equal(process.env.GITHUB_ACTIONS,'true','Heavy browser qualification runs only in GitHub')
const require=createRequire(new URL('../../../packages/studio/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const output=resolve('.cache/lg09-simulated')
await fs.mkdir(output,{recursive:true})
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const browser=await chromium.launch({headless:true,args:['--enable-precise-memory-info']})
const server=await servirPasta(resolve('output/cenarios-reforma/mundo-2km'))
const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1})
const page=await context.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
const rounds=[],censuses=[]
async function census(label){
 const report=await page.evaluate('('+textureCensus.toString()+')('+logicalTextureBytes.toString()+')')
 censuses.push({label,...report})
 await fs.writeFile(output+'/texture-inventory.json',JSON.stringify(censuses,null,2)+'\n')
 assert.equal(report.complete,true,'Texture inventory incomplete: '+report.issues.join(';'))
 assert.ok(report.estimatedLogicalUpperBoundBytes<=96*1024*1024,'Logical texture budget exceeds96MiB')
 return report
}
async function ready(regionId){
  await page.waitForFunction(id=>{
    const h=window.__qaJogoE?.cena?._sceneHandle
    if(!h)return false
    const s=h.estadoDasRegioes?.()
    if(s?.falhas?.length)throw Error('Region load failed: '+s.falhas.join(','))
    const terrain=h.estadoDoRelevo?.()
    return s?.atual===id&&s.carregadas.includes(id)&&s.carregando.length===0&&(!terrain||terrain.faltam===0)
  },regionId,{timeout:120000,polling:250})
}
async function stableHome(homeId){
  await ready(homeId)
  await page.evaluate(()=>{window.__lg09Stability=null})
  await page.waitForFunction(id=>{
    const scene=window.__qaJogoE?.cena,h=scene?._sceneHandle,s=h?.estadoDasRegioes?.(),t=h?.estadoDoRelevo?.()
    if(s?.falhas?.length)throw Error('Region failed')
    const info=scene?.renderer?.info
    if(!info||s?.atual!==id||s.carregando.length||t?.faltam){window.__lg09Stability=null;return false}
    const key=JSON.stringify({g:info.memory.geometries,t:info.memory.textures,p:info.programs?.length??0,loaded:[...s.carregadas].sort()})
    const now=performance.now(),last=window.__lg09Stability
    if(!last||last.key!==key){window.__lg09Stability={key,since:now,frames:1};return false}
    last.frames++
    return last.frames>=30&&now-last.since>=3000
  },homeId,{timeout:180000})
}
try{
  await page.goto(server.base+'/regioes.html')
  await page.waitForFunction(()=>!!window.__qaJogoE?.cena?._sceneHandle,undefined,{timeout:180000})
  const regions=await page.evaluate(()=>window.__qaJogoE.cena._sceneHandle.dados.regioes.map(r=>({id:r.id,name:r.nome,box:r.caixa})))
  assert.equal(regions.length,16)
  assert.equal(new Set(regions.map(r=>r.id)).size,16)
  const renderer=await page.evaluate(()=>{
    const gl=window.__qaJogoE.cena.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
    return String(gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
  })
  assert.match(renderer,/swiftshader|llvmpipe|software|basic render/i)
  await stableHome(regions[0].id)
  await census('initial-home')
  const visited=new Set()
  for(let round=0;round<5;round++){
    const crossings=[]
    for(const region of regions){
      const start=Date.now()
      await page.evaluate(region=>{
        const q=window.__qaJogoE,h=q.cena._sceneHandle
        const x=(region.box.x0+region.box.x1)/2,z=(region.box.z0+region.box.z1)/2
        const y=Number(h.alturas?.(x,z)??0)+2
        if(!Number.isFinite(x+z+y))throw Error('Invalid region coordinates')
        window.SZGame3D.setPosition(q.heroi,x,y,z)
      },region)
      await ready(region.id)
      visited.add(region.id)
      crossings.push({id:region.id,name:region.name,loadedMs:Date.now()-start})
    }
    const home=regions[0]
    await page.evaluate(region=>{
      const q=window.__qaJogoE,h=q.cena._sceneHandle
      const x=(region.box.x0+region.box.x1)/2,z=(region.box.z0+region.box.z1)/2
      window.SZGame3D.setPosition(q.heroi,x,Number(h.alturas?.(x,z)??0)+2,z)
    },home)
    await stableHome(home.id)
    const resources=await page.evaluate(()=>{
      const q=window.__qaJogoE,h=q.cena._sceneHandle,info=q.cena.renderer.info,s=h.estadoDasRegioes()
      return {geometries:info.memory.geometries,textures:info.memory.textures,programs:info.programs?.length??0,loaded:[...s.carregadas].sort()}
    })
    const textureInventory=await census('home-round-'+round)
    rounds.push({round,crossings,resources,textureInventory})
    console.log(JSON.stringify({status:'ROUND_COMPLETE',round,regions:crossings.length,resources,textureBytes:textureInventory.estimatedLogicalUpperBoundBytes}))
  }
  assert.equal(visited.size,16)
  assert.deepEqual(errors,[])
  const warm=rounds.slice(-4).map(r=>JSON.stringify(r.resources))
  assert.equal(new Set(warm).size,1,'Resources grew or changed across the four warm rounds at the same location')
  assert.equal(new Set(rounds.slice(-4).map(r=>r.textureInventory.estimatedLogicalUpperBoundBytes)).size,1,'Logical texture bytes changed across four warm rounds')
  const receipt={at:new Date().toISOString(),status:'FULL_WORLD_AND_TEXTURE_CENSUS_QUALIFIED',source,
    productSource:'f45209fca800525e6e819ce1102ead68dc14278d',browser:browser.version(),renderer,
    viewport:{width:1366,height:768,dpr:1},regions,visited:[...visited],rounds,censuses,errors,
    warmResourcesStable:true,physicalVramQualified:false,method:'Read-only logical texture inventory, including compiled shader uniforms; exact equality with renderer texture handle count required',physicalAcceptance:false,localHeavyExecution:false}
  await fs.writeFile(output+'/full-world.json',JSON.stringify(receipt,null,2)+'\n')
  console.log(JSON.stringify({status:receipt.status,regions:visited.size,rounds:rounds.length,logicalTextureBytes:Math.max(...censuses.map(c=>c.estimatedLogicalUpperBoundBytes))}))
}catch(error){
  await fs.writeFile(output+'/probe-error.json',JSON.stringify({at:new Date().toISOString(),message:String(error),rounds,censuses,errors},null,2)+'\n')
  throw error
}finally{
  await browser.close();await server.fechar()
}
