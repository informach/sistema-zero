if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Heavy qualification runs in GitHub Actions only')
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {preparePythonPromotion} from '../../../packages/studio-runtime/scripts/python-promotion-plan'
const request=JSON.parse(await readFile('scripts/qa/lg06-qualification/request.json','utf8'))
assert.equal(request.productionWrites,false)
assert.equal(request.imageWorkflow,46129084968)
assert.equal(request.imageArtifact,15257262721)
const api=async(path:string)=>{const r=await fetch('https://api.github.com/repos/informach/sistema-zero/'+path,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'X-GitHub-Api-Version':'2022-11-28',Accept:'application/vnd.github+json'}});assert.equal(r.status,200);return r.json()}
const run=await api('actions/runs/'+request.imageWorkflow)
assert.equal(run.head_sha,request.imageSource);assert.equal(run.conclusion,'success');assert.equal(run.run_attempt,1)
const artifact=await api('actions/artifacts/'+request.imageArtifact)
assert.equal(artifact.expired,false);assert.equal(artifact.workflow_run.id,request.imageWorkflow)
assert.equal(artifact.name,'studio-runtime-image-'+request.imageSource)
const changes=execFileSync('git',['diff','--name-only',request.expectedSource,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean)
assert.ok(changes.every(p=>p==='.github/workflows/lg06-qualification.yml'||p.startsWith('scripts/qa/lg06-qualification/')),'Qualification source contains unreviewed product changes')
const closure=['packages/studio/src/runtime/python','packages/studio/scripts/build-python-runtime.ts','packages/studio/scripts/python','packages/studio/src/python','packages/pinta/src/export','packages/core/src/studio']
assert.equal(execFileSync('git',['diff','--name-only',request.imageSource,request.expectedSource,'--',...closure],{encoding:'utf8'}).trim(),'','Python inputs changed since the qualified image')
const image=resolve('.cache/lg06/image'),qualified=resolve('.cache/lg06/qualified')
assert.equal((await readFile(image+'/source-sha.txt','utf8')).trim(),request.imageSource)
assert.equal(JSON.parse(await readFile(image+'/validation-profile.json','utf8')).runtimeFingerprint,request.profile)
const hash=(await readFile(image+'/python-distribution-sha.txt','utf8')).trim()
assert.match(hash,/^[a-f0-9]{64}$/)
const directory=image+'/python/'+hash
const previous=JSON.parse(await readFile('docs/plans/evidencias/2026-11-23-python-versao-unica/plano-staging.json','utf8'))
const input={...previous.input,distribution:{directory,sha256:hash},release:{...previous.input.release,releaseId:request.releaseId},baseline:previous.configuration}
const plan=await preparePythonPromotion(input,process.cwd())
assert.equal(plan.input.distribution.sha256,hash)
for(const feature of ['pinta-scene-regions-v1','molda-scene-assets-v1','molda-scene-regions-v1','molda-scene-relevo-v1'])assert.ok(plan.deployment.distribution.features.includes(feature),feature)
assert.equal(plan.configuration.members.releases.filter(r=>r.status==='active').length,1)
await mkdir(qualified,{recursive:true})
await cp(directory,qualified+'/python/'+hash,{recursive:true,errorOnExist:true,force:false})
await writeFile(qualified+'/release.json',JSON.stringify(plan.deployment.release,null,2)+'\n')
await writeFile(qualified+'/plan-staging-qualification.json',JSON.stringify(plan,null,2)+'\n')
const receipt={preparedAt:new Date().toISOString(),workflow:Number(process.env.GITHUB_RUN_ID),workflowSource:process.env.GITHUB_SHA,testedSource:request.expectedSource,imageSource:request.imageSource,imageWorkflow:request.imageWorkflow,imageArtifact:request.imageArtifact,distributionSha256:hash,release:request.releaseId,manifestSha256:plan.deployment.release.manifestSha256,profile:request.profile,files:plan.deployment.distribution.files.length,features:plan.deployment.distribution.features,executionLocation:'GitHub Actions',productionWrites:false}
await writeFile(qualified+'/receipt.json',JSON.stringify(receipt,null,2)+'\n')
console.log(JSON.stringify(receipt))
