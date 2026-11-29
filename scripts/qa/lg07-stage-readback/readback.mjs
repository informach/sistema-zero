import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {monitorStagingDeployments} from '../../ci/staging-deploy-monitor.mjs'
import {railwayReadQuery} from '../../ci/railway-read-query.mjs'
const r=JSON.parse(await fs.readFile('operator/scripts/qa/lg07-stage-readback/request.json','utf8'))
const project='415d5a1c-5f75-432c-8445-b395d0977ce3',environment='f634cff6-aafb-4804-8b69-172fad4e946e'
assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(r.target,'staging');assert.equal(r.providerMutations,false);assert.equal(r.qualifiedSource,'6062c44f270d4d55e4e0d5356cf3d3dbb13b80c2');assert.equal(r.ownEntries.length,20)
const deadline=Date.parse(r.deadline);assert.ok(Date.now()<deadline,'Original application deadline elapsed')
const watchdog=setTimeout(()=>{console.error('ORIGINAL_APPLICATION_DEADLINE_EXCEEDED');process.exit(1)},deadline-Date.now());watchdog.unref()
const dir='.cache/lg07/stage-wave-readback';await fs.mkdir(dir,{recursive:true})
const save=(name,obj)=>fs.writeFile(dir+'/'+name,JSON.stringify(obj,null,2)+'\n',{flag:'wx'})
const gh=async path=>{const q=await fetch('https://api.github.com/repos/informach/sistema-zero/'+path,{headers:{authorization:'Bearer '+process.env.GH_TOKEN,accept:'application/vnd.github+json'},signal:AbortSignal.timeout(20000)});assert.ok(q.ok,'GitHub evidence unavailable');return q}
const original=await(await gh('actions/runs/'+r.originalRun)).json();assert.equal(original.head_sha,r.qualifiedSource);assert.equal(original.run_attempt,2);assert.equal(original.conclusion,'failure');assert.equal(original.path,'.github/workflows/ci.yml')
const jobs=(await(await gh('actions/runs/'+r.originalRun+'/attempts/2/jobs?per_page=100')).json()).jobs
const names=['ci','desktop-windows','studio-storage-macos','community-kids-e2e','studio-e2e-chromium-1','studio-e2e-chromium-2','studio-e2e-chromium-3','studio-e2e-firefox','studio-e2e-webkit','studio-python-extensions','arquipelago','molda-cenarios-e2e','members-image']
for(const name of names){const hits=jobs.filter(x=>x.name===name);assert.equal(hits.length,1);assert.equal(hits[0].conclusion,'success');assert.equal(hits[0].head_sha,r.qualifiedSource)}
const failed=jobs.filter(x=>x.conclusion==='failure');assert.equal(failed.length,1);assert.equal(failed[0].id,r.originalJob);assert.equal(failed[0].name,'deploy-staging');assert.deepEqual(failed[0].steps.filter(x=>x.conclusion==='failure').map(x=>x.name),['Calcular serviços afetados e deployar'])
const log=await(await gh('actions/jobs/'+r.originalJob+'/logs')).text()
const actualErrors=log.split('\n').filter(l=>/^\d/.test(l)&&l.includes('##[error]')).map(l=>l.slice(l.indexOf('##[error]')+'##[error]'.length).trim())
assert.ok(actualErrors.includes(r.originalFailure));assert.ok(actualErrors.every(x=>[r.originalFailure,'Process completed with exit code 1.'].includes(x)),'Unrelated deployment failure cannot be reconciled')
const acks=new Map([...log.matchAll(/([a-z][a-z-]*) → deployment ([a-f0-9-]{36})/g)].map(m=>[m[1],m[2]]))
acks.set('members',log.match(/"stage":"members-deploy-ack","deployment":"([a-f0-9-]{36})"/)?.[1]);acks.set('auth',log.match(/"stage":"auth-deploy-ack","deployment":"([a-f0-9-]{36})"/)?.[1]);assert.equal(acks.size,21)
for(const e of r.ownEntries)assert.equal(acks.get(e.service),e.id);assert.equal(acks.get('institutions'),r.independent.originalId)
const version=Number(log.match(/"kind":"kids-journey-release-barrier","status":"published","version":(\d+)/)?.[1]);assert.equal(version,3)
await save('original-evidence.json',{run:r.originalRun,attempt:2,source:r.qualifiedSource,validationGroupsPassed:13,failure:r.originalFailure,backendPublishedVersion:version,logSha256:createHash('sha256').update(log).digest('hex'),acks:Object.fromEntries(acks)})
const token=process.env.RAILWAY_TOKEN;assert.ok(token)
const query=(q,v)=>railwayReadQuery(q,v,{token,now:Date.now,deadline})
const foreign=r.independent
assert.equal(foreign.service,'institutions');assert.equal(foreign.serviceId,'3c791a84-6eff-49a1-b282-8953447eab9b')
let ancestry=spawnSync('git',['merge-base','--is-ancestor',r.qualifiedSource,foreign.preservedSource],{encoding:'utf8'})
if(ancestry.status!==0){const fetched=spawnSync('git',['fetch','origin',foreign.preservedSource],{encoding:'utf8',timeout:30000});assert.equal(fetched.status,0,'Pinned independent source unavailable');ancestry=spawnSync('git',['merge-base','--is-ancestor',r.qualifiedSource,foreign.preservedSource],{encoding:'utf8'})}assert.equal(ancestry.status,0,'Independent source must preserve the qualified source')
await monitorStagingDeployments({entries:r.ownEntries,sha:r.qualifiedSource,token},{now:Date.now})
await monitorStagingDeployments({entries:[{service:foreign.service,serviceId:foreign.serviceId,id:foreign.preservedId}],sha:foreign.preservedSource,token},{now:Date.now})
const all=[...r.ownEntries,{service:foreign.service,serviceId:foreign.serviceId,id:foreign.preservedId}]
const declarations=['$environment:String!',...all.map((_,i)=>'$s'+i+':String!')].join(',')
const fields=all.map((_,i)=>'a'+i+':serviceInstance(serviceId:$s'+i+',environmentId:$environment){activeDeployments{id status meta}}').join(' ')
const variables={environment,...Object.fromEntries(all.map((e,i)=>['s'+i,e.serviceId]))}
for(;;){assert.ok(Date.now()<deadline,'Original application deadline elapsed');const state=await query('query('+declarations+'){'+fields+'}',variables);let retiring=false
 for(let i=0;i<all.length;i++){const e=all[i],rows=state['a'+i]?.activeDeployments;assert.ok(Array.isArray(rows));if(rows.length!==1||rows[0]?.id!==e.id||rows[0]?.status!=='SUCCESS'){if(rows.some(x=>x.id===e.id&&['SUCCESS','DEPLOYING'].includes(x.status))){retiring=true;continue}throw Error('Deployment ownership changed during readback: '+e.service)}assert.equal(rows[0].meta?.commitHash,e.service==='institutions'?foreign.preservedSource:r.qualifiedSource)}
 if(!retiring)break;await new Promise(resolve=>setTimeout(resolve,2000))
}
const old=[{id:foreign.originalId,serviceId:foreign.serviceId},...r.appPredecessors];const ov=Object.fromEntries(old.map((e,i)=>['d'+i,e.id]));const oq='query('+old.map((_,i)=>'$d'+i+':String!').join(',')+'){'+old.map((_,i)=>'d'+i+':deployment(id:$d'+i+'){id projectId environmentId serviceId status}').join(' ')+'}';const retired=await query(oq,ov)
for(let i=0;i<old.length;i++){const got=retired['d'+i];assert.equal(got.id,old[i].id);assert.equal(got.projectId,project);assert.equal(got.environmentId,environment);assert.equal(got.serviceId,old[i].serviceId);assert.equal(got.status,'REMOVED')}
const receipt={at:new Date().toISOString(),status:'STAGING_WAVE_OWNER_READBACK_PASSED',source:r.qualifiedSource,target:r.target,projectId:project,environmentId:environment,originalRun:r.originalRun,originalAttempt:r.originalAttempt,originalJob:r.originalJob,originalFailure:r.originalFailure,validationGroupsPassed:13,backendPublishedVersion:version,providerMutations:false,originalAppDeadline:r.deadline,appPredecessorsRemoved:true,onlyOneActiveDeploymentPerService:true,ownEntries:r.ownEntries.map(e=>({...e,status:'SUCCESS',source:r.qualifiedSource})),independent:{service:foreign.service,serviceId:foreign.serviceId,originalId:foreign.originalId,originalStatus:'REMOVED',id:foreign.preservedId,source:foreign.preservedSource,status:'SUCCESS',descendsFromQualifiedSource:true},qualifierRun:Number(process.env.GITHUB_RUN_ID),qualifierSource:process.env.GITHUB_SHA,qualifierAttempt:Number(process.env.GITHUB_RUN_ATTEMPT),historicalCanonicalConclusion:'failure',localHeavyExecution:false}
await save('receipt.json',receipt);clearTimeout(watchdog);console.log(JSON.stringify({status:receipt.status,ownDeployments:20,preservedIndependentDeployments:1,providerMutations:false,historicalCanonicalConclusion:'failure'}))
