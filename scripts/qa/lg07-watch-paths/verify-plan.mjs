import fs from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {validatePinnedPlan} from '../../ci/railway-config.mjs'
import {watchPathsPatch} from '../../ci/staging-watch-paths.mjs'
const request=JSON.parse(await fs.readFile('operator/scripts/qa/lg07-watch-paths/request.json','utf8'))
const sha='6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2'
const run=(cmd,args)=>{const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:3000000,timeout:60000});assert.equal(r.status,0,'Readonly command failed');return r.stdout.trim()}
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(request.qualifiedSource,sha);assert.equal(run('git',['rev-parse','HEAD']),sha);assert.equal(request.target,'staging');assert.equal(request.skipDeploys,true);assert.ok(['verify','apply'].includes(request.mode))
const dir='.cache/lg07/watch-paths-recovery';await fs.mkdir(dir,{recursive:true})
const save=(name,data)=>fs.writeFile(dir+'/'+name,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(hash(await fs.readFile('scripts/ci/staging-watch-paths.mjs')),request.expectedGuardSha256)
assert.equal(await fs.readFile(dir+'/red-reproduced.txt','utf8'),'MEMBERS_WATCH_PATHS_REPRODUCED\n')
const api=async path=>{const r=await fetch('https://api.github.com/repos/informach/sistema-zero/'+path,{headers:{authorization:'Bearer '+process.env.GH_TOKEN,accept:'application/vnd.github+json'},signal:AbortSignal.timeout(20000)});assert.ok(r.ok,'GitHub proof read refused');return r.json()}
const original=await api('actions/runs/'+request.canonicalRun);assert.equal(original.head_sha,sha);assert.equal(original.path,'.github/workflows/ci.yml')
const jobs=(await api('actions/runs/'+request.canonicalRun+'/attempts/1/jobs?per_page=100')).jobs
const names=['ci','desktop-windows','studio-storage-macos','community-kids-e2e','studio-e2e-chromium-1','studio-e2e-chromium-2','studio-e2e-chromium-3','studio-e2e-firefox','studio-e2e-webkit','studio-python-extensions','arquipelago','molda-cenarios-e2e','members-image']
for(const name of names){const found=jobs.filter(j=>j.name===name);assert.equal(found.length,1);assert.equal(found[0].conclusion,'success');assert.equal(found[0].head_sha,sha)}
await save('canonical-validation.json',{source:sha,run:request.canonicalRun,attempt:1,groupsPassed:13,wholeOriginalWorkflowConclusion:original.conclusion,proofOnly:true})
const planPath=process.argv[2];assert.ok(planPath);const plan=JSON.parse(await fs.readFile(planPath,'utf8'));const tree=run('git',['rev-parse','HEAD:.railway']);validatePinnedPlan(plan,'staging',tree)
const ids={'service.admin':'e00eca0b-5323-4424-9b58-fdb073cfce82','service.members':'aa282801-ffba-477c-af6d-394b2f4f9af9'};const config={services:{}};const reviewed=[]
for(const change of plan.changeSet.changes){assert.ok(Object.hasOwn(ids,change.address),'Unexpected service drift');assert.equal(change.field,'build');assert.equal(change.kind,'resource.update');assert.equal(change.severity,'safe');assert.equal(change.details.length,1);assert.ok(change.details[0].startsWith('build.watchPatterns ('));const id=ids[change.address];assert.ok(!Object.hasOwn(config.services,id),'Duplicate service');config.services[id]={build:change.before};reviewed.push({service:change.address,id,before:change.before.watchPatterns,after:change.after.watchPatterns})}
const patch=watchPathsPatch(plan,config,tree);const planned={at:new Date().toISOString(),source:sha,operatorSource:process.env.GITHUB_SHA,guardSha256:request.expectedGuardSha256,tree,mode:request.mode,changes:reviewed,patch,skipDeploys:true,realApplicationDeployment:false,localHeavyExecution:false};await save('plan-review.json',planned)
if(request.mode==='verify'){await save('receipt.json',{...planned,status:'WATCH_PATHS_PLAN_VERIFIED',configurationMutation:false});console.log('WATCH_PATHS_PLAN_VERIFIED');process.exit(0)}
assert.ok(Number.isSafeInteger(request.approvedVerificationRun));const proof=await api('actions/runs/'+request.approvedVerificationRun);assert.equal(proof.head_sha,request.approvedVerificationSource);assert.equal(proof.path,'.github/workflows/lg07-watch-paths-qualification.yml');assert.equal(proof.conclusion,'success');assert.equal(proof.run_attempt,1)
const previousGuard=await api('contents/scripts/ci/staging-watch-paths.mjs?ref='+request.approvedVerificationSource);assert.equal(previousGuard.sha,run('git',['hash-object','scripts/ci/staging-watch-paths.mjs']))
await save('intent.json',{...planned,operation:'Canonical watchPaths reconciliation only',approvedVerificationRun:request.approvedVerificationRun})
const applied=spawnSync('node',['scripts/ci/staging-watch-paths.mjs',planPath],{encoding:'utf8',maxBuffer:300000,timeout:480000});await fs.writeFile(dir+'/reconciliation-output.log',applied.stdout??'',{flag:'wx'})
if(applied.status!==0){await save('unknown.json',{at:new Date().toISOString(),outcome:'Read current configuration and operation ACK before any repetition',exitCode:applied.status});throw Error('Reconciliation not confirmed; inspect outcome, never repeat blindly')}
await save('ack.json',{at:new Date().toISOString(),status:'WATCH_PATHS_RECONCILED',skipDeploys:true,changes:reviewed.length,source:sha,guardSha256:request.expectedGuardSha256,realApplicationDeployment:false,output:applied.stdout})
const verifiedPath=planPath+'.verified.json';run('node',['scripts/ci/railway-config.mjs','plan','staging',verifiedPath]);const checked=JSON.parse(await fs.readFile(verifiedPath,'utf8'));validatePinnedPlan(checked,'staging',tree);assert.equal(checked.changeSet.changes.length,0,'Remote configuration still differs')
await save('receipt.json',{...planned,status:'WATCH_PATHS_RECONCILED_AND_VERIFIED',configurationMutation:reviewed.length>0,remotePlanChanges:0,approvedVerificationRun:request.approvedVerificationRun});console.log('WATCH_PATHS_RECONCILED_AND_VERIFIED')
