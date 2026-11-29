import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash}from'node:crypto'
import {logicalTextureBytes}from'./texture-census.mjs'
assert.equal(process.env.GITHUB_ACTIONS,'true')
const root='.cache/lg09-readback',output=root+'/qualified'
await fs.mkdir(output,{recursive:true})
const runs={
 world:{id:46313645015,sha:'7158c0a75783326628c0564e990125f4ec81f7a1',workflow:'.github/workflows/lg09-texture-census.yml',expected:'success'},
 original:{id:46311453655,sha:'a124e8f6ef3da7d6f70730c1fd5a5848f8bf03a0',workflow:'.github/workflows/lg09-simulated-acceptance.yml',expected:'failure'},
 references:{id:46311940083,sha:'03a4943df0d974a201ddf3627be70b4c3d2b1b65',workflow:'.github/workflows/lg09-simulated-references.yml',expected:'success'},
 calibration:{id:46312585657,sha:'c3c947918aee834a4ef45388fcd4cd5d616a91af',workflow:'.github/workflows/lg09-memory-readback.yml',expected:'failure'},
 calibration2:{id:46313198637,sha:'25ff245f856dc8c0fef02dc6ac7bcb55dd877cc8',workflow:'.github/workflows/lg09-memory-readback.yml',expected:'failure'}
}
const api=async endpoint=>{
 const r=await fetch('https://api.github.com/repos/informach/sistema-zero/'+endpoint,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'}})
 assert.equal(r.status,200,'GitHub read failed: '+endpoint);return r.json()
}
for(const [key,r]of Object.entries(runs)){
 const metadata=await api('actions/runs/'+r.id)
 assert.equal(metadata.head_sha,r.sha);assert.equal(metadata.path,r.workflow);assert.equal(metadata.run_attempt,1);assert.equal(metadata.status,'completed')
 assert.equal(metadata.conclusion,r.expected)
 r.metadata={id:r.id,sha:r.sha,workflow:r.workflow,conclusion:metadata.conclusion,attempt:metadata.run_attempt,url:metadata.html_url}
 const jobs=await api('actions/runs/'+r.id+'/jobs?per_page=100')
 r.jobs=jobs.jobs.map(j=>({id:j.id,name:j.name,conclusion:j.conclusion}))
 for(const j of r.jobs)assert.equal(j.conclusion,key==='original'&&j.name==='current-python2d'?'success':r.expected)
 if(key==='original')assert.deepEqual(r.jobs.map(j=>j.name).sort(),['current-platform-and-pro','current-python2d','full-world-memory'])
}
async function locate(dir,basename){
 const matches=[]
 const visit=async dir=>{for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await visit(p);else if(e.name===basename)matches.push(p)}}
 await visit(dir);assert.equal(matches.length,1,'Expected exactly one '+basename+' in '+dir);return matches[0]
}
const read=async(dir,name)=>JSON.parse(await fs.readFile(await locate(dir,name),'utf8'))
const flat=s=>[...(s.specs??[]),...(s.suites??[]).flatMap(flat)]
function passed(report,expected,projects){
 assert.equal(report.stats.expected,expected)
 for(const k of ['unexpected','skipped','flaky'])assert.equal(report.stats[k],0)
 assert.equal(report.errors?.length??0,0)
 // Playwright reports all declared projects in config even when --project selects a subset; the executed matrix is checked below for every spec.
 assert.ok(projects.every(name=>report.config.projects.some(p=>p.name===name)))
 let executions=0
 for(const s of flat(report)){
  assert.equal(s.ok,true);assert.deepEqual(s.tests.map(t=>t.projectName).sort(),[...projects].sort())
  for(const t of s.tests){assert.equal(t.status,'expected');assert.equal(t.results.length,1);assert.equal(t.results[0].status,'passed');executions++}
 }
 assert.equal(executions,expected)
}
const world=await read(root+'/world','full-world.json')
assert.equal(world.source,runs.world.sha);assert.equal(world.status,'FULL_WORLD_AND_TEXTURE_CENSUS_QUALIFIED')
assert.equal(world.regions.length,16);assert.equal(new Set(world.regions.map(r=>r.id)).size,16)
assert.equal(world.visited.length,16);assert.equal(new Set(world.visited).size,16)
assert.equal(world.rounds.length,5);assert.equal(world.censuses.length,6);assert.deepEqual(world.errors,[])
assert.equal(world.warmResourcesStable,true);assert.equal(world.physicalVramQualified,false);assert.equal(world.physicalAcceptance,false)
for(const round of world.rounds)assert.deepEqual(round.crossings.map(c=>c.id),world.regions.map(r=>r.id))
assert.equal(new Set(world.rounds.slice(-4).map(r=>JSON.stringify(r.resources))).size,1)
for(const c of world.censuses){
 assert.equal(c.complete,true);assert.deepEqual(c.issues,[]);assert.equal(c.inventoryTextures,c.rendererTextures);assert.equal(c.textures.length,c.rendererTextures);assert.ok(c.rendererTextures>0)
 assert.ok(c.textures.some(t=>t.customUniformMaterials>0),'Custom terrain uniforms were not inventoried')
 for(const t of c.textures)assert.equal(t.bytes,t.levels.reduce((n,l)=>n+logicalTextureBytes(l),0))
 assert.equal(c.estimatedLogicalUpperBoundBytes,c.textures.reduce((n,t)=>n+t.bytes,0));assert.ok(c.estimatedLogicalUpperBoundBytes>0&&c.estimatedLogicalUpperBoundBytes<=96*1024*1024)
}
assert.equal(new Set(world.rounds.slice(-4).map(r=>r.textureInventory.estimatedLogicalUpperBoundBytes)).size,1)
const inventory=await read(root+'/world','inventory.json')
assert.equal(inventory.productSource,'f45209fca800525e6e819ce1102ead68dc14278d');assert.equal(inventory.productsUnchanged,true)
const memory={status:'LOGICAL_TEXTURE_INVENTORY_QUALIFIED',maxLogicalUpperBoundBytes:Math.max(...world.censuses.map(c=>c.estimatedLogicalUpperBoundBytes)),budgetBytes:96*1024*1024,coverage:world.censuses.map(c=>({label:c.label,renderer:c.rendererTextures,inventoried:c.inventoryTextures,bytes:c.estimatedLogicalUpperBoundBytes})),physicalVramQualified:false,scope:world.censuses[0].scope}
const calibration={status:'OFFICIAL_GPU_TEXTURE_SENSOR_NOT_QUALIFIED',runs:[runs.calibration.id,runs.calibration2.id],reason:'JSON snapshot IDs differ from CDP GUIDs; singleton correlation resolved, but GPU category did not establish known texture allocation/release. Transfer buffers are not texture memory. No official GPU budget approval.'}
const references=await read(root+'/references','current-references.json')
passed(references,12,['chromium'])
const kits=['canvas-puzzle','canvas-survival','phaser-arcade','phaser-platformer','three-exploration','canvas-grid-arena','phaser-tactics','three-tactics','three-action']
assert.deepEqual(await read(root+'/references','pro-current.json'),kits)
for(const kit of kits)assert.equal(flat(references).filter(s=>s.title===kit+': reaches the real objective with input and restarts; losing states are recoverable').length,1)
assert.equal(flat(references).filter(s=>s.title.startsWith('Reino Zero Ultra ')).length,2)
assert.equal(flat(references).filter(s=>s.title==='Reino Zero abre, programa e joga dentro dos orçamentos de desempenho').length,1)
const python=await read(root+'/python2d','python2d-report.json')
passed(python,20,['chrome','chromium'])
const games=['pong','space-shooter','platformer','monster-battle','pirate-maker','vampire-survivor','pydew-valley','python-monsters','super-pirate-world']
assert.deepEqual(flat(python).filter(s=>s.title.startsWith('Pygame-ce gallery game ')).map(s=>s.title.match(/^Pygame-ce gallery game (.+) runs with assets and input$/)?.[1]),games)
assert.equal(flat(python).filter(s=>s.title==='Pygame-ce update(None) keeps the displayed pixels until a real refresh').length,1)
// Original metadata used Object.keys(array); keep the defect visible and derive names from the actual executed titles.
assert.deepEqual(await read(root+'/python2d','python2d-current.json'),games.map((_,i)=>String(i)))
const original=await read(root+'/failed-references','current-references.json')
assert.equal(original.stats.expected,3);assert.equal(original.stats.unexpected,9);assert.equal(original.stats.skipped,0);assert.equal(original.stats.flaky,0)
assert.equal(original.errors?.length??0,0)
const failed=flat(original).filter(s=>!s.ok)
assert.equal(failed.length,9)
for(const s of failed){
 assert.ok(kits.some(k=>s.title.startsWith(k+': ')))
 assert.equal(s.tests.length,1);assert.equal(s.tests[0].results.length,1)
 const result=s.tests[0].results[0]
 assert.equal(result.status,'failed')
 const message=result.error?.message??''
 assert.match(message,/Cannot find module/);assert.match(message,/packages\/studio-runtime\/runtime\/node_modules\/vite\/bin\/vite\.js/)
}
const receipt={at:new Date().toISOString(),status:'LG09_CURRENT_EXAMPLES_SIMULATED_QUALIFIED',source:process.env.GITHUB_SHA,productSource:inventory.productSource,productsUnchanged:true,
 acceptance:{currentExamples:true,physicalAcceptance:false,expandedAuditTargets:false,localHeavyExecution:false,deployments:0},
 runs:Object.fromEntries(Object.entries(runs).map(([k,r])=>[k,{...r.metadata,jobs:r.jobs}])),
 world:{...world,traceEventCount:world.traceEventCount},memory,calibration,
 currentReferences:{tests:12,kits,platformCases:3},
 python2d:{tests:20,projects:['chrome','chromium'],games,metadataCorrection:'Original metadata has numeric array keys; names independently verified from the actual executed test titles. No heavy suite repeated for this metadata correction.'},
 originalReferenceFailure:{tests:9,reason:'Missing canonical isolated Vite dependency; all nine failed before game execution. Recovered by canonical npm ci, original tests/assertions unchanged.',preserved:true},
 priorEvidence:{contracts:77,engines:14,jogoD:7,python3D:6,world90sProfiles:2,runs:[46306176829,46306510922,46307414272]},
 limits:['Software rendering is diagnostic; no physical FPS or thermal guarantee.','Existing examples only; no certification of expanded audit targets.','Logical texture inventory excludes driver overhead and does not certify physical VRAM; official GPU sensor attempts were rejected.','Legacy page texture estimate omits custom shader samplers and is not used as proof.','No new content, accounts, catalog, deployments or runtime distribution promoted.']}
for(const[name,data]of Object.entries({'acceptance.json':receipt,'world-16-regions.json':world,'memory-qualified.json':memory,'memory-calibration.json':calibration,'python2d-qualified.json':receipt.python2d,'current-references-qualified.json':receipt.currentReferences}))await fs.writeFile(output+'/'+name,JSON.stringify(data,null,2)+'\n')
console.log(JSON.stringify({status:receipt.status,regions:world.regions.length,rounds:world.rounds.length,memoryMax:memory.maxLogicalUpperBoundBytes,warmLogicalBytesStable:true,python2d:20,currentReferences:12,physicalAcceptance:false}))
