import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {assertStagingDeploymentQualification as check} from './qualification.mjs'
const r=JSON.parse(fs.readFileSync(new URL('./request.json',import.meta.url),'utf8'))
const ci={id:46284221561,sha:r.qualifiedSource,attempt:2,status:'completed',conclusion:'failure',passed:13,jobs:[{name:'deploy-staging',failed:['Calcular serviços afetados e deployar']}]}
const receipt={status:'STAGING_WAVE_OWNER_READBACK_PASSED',source:r.qualifiedSource,target:'staging',projectId:'415d5a1c-5f75-432c-8445-b395d0977ce3',environmentId:'f634cff6-aafb-4804-8b69-172fad4e946e',originalRun:ci.id,originalAttempt:2,originalJob:141449201798,originalFailure:'Staging deployment failed: institutions',validationGroupsPassed:13,backendPublishedVersion:3,providerMutations:false,appPredecessorsRemoved:true,onlyOneActiveDeploymentPerService:true,ownEntries:r.ownEntries.map(x=>({...x,source:r.qualifiedSource,status:'SUCCESS'})),independent:{service:'institutions',serviceId:r.independent.serviceId,originalId:r.independent.originalId,id:r.independent.preservedId,originalStatus:'REMOVED',status:'SUCCESS',descendsFromQualifiedSource:true,source:r.independent.preservedSource},qualifierRun:123,qualifierSource:'a'.repeat(40)}
const run={id:123,sha:'a'.repeat(40),attempt:1,status:'completed',conclusion:'success',path:'.github/workflows/lg07-stage-wave-readback.yml',branch:'ops/lg07-stage-wave-readback-20261129'}
const valid=(a=ci,b=receipt,c=run)=>check(a,b,c,r.qualifiedSource)
test('accepts unchanged successful canonical workflow',()=>assert.doesNotThrow(()=>valid({...ci,conclusion:'success'},null,null)))
test('accepts all20 qualified deployments and the pinned newer independent owner',()=>assert.doesNotThrow(()=>valid()))
test('rejects a missing validation group',()=>assert.throws(()=>valid({...ci,passed:12})))
test('rejects any different failed step',()=>assert.throws(()=>valid({...ci,jobs:[{name:'deploy-staging',failed:['Aplicar configuração de staging antes dos deployments']}]})))
test('rejects any additional workflow failure',()=>assert.throws(()=>valid({...ci,jobs:[...ci.jobs,{name:'ci',failed:['types']}]})))
test('rejects another service failure',()=>assert.throws(()=>valid(ci,{...receipt,originalFailure:'Staging deployment failed: community'})))
test('rejects missing or unfinished own deployments',()=>{assert.throws(()=>valid(ci,{...receipt,ownEntries:receipt.ownEntries.slice(1)}));assert.throws(()=>valid(ci,{...receipt,ownEntries:receipt.ownEntries.map((x,i)=>i?x:{...x,status:'BUILDING'})}))})
test('rejects source drift or a duplicated own deployment',()=>{assert.throws(()=>valid(ci,{...receipt,ownEntries:receipt.ownEntries.map((x,i)=>i?x:{...x,source:'b'.repeat(40)})}));assert.throws(()=>valid(ci,{...receipt,ownEntries:receipt.ownEntries.map((x,i)=>i?x:{...x,id:receipt.ownEntries[1].id})}))})
test('rejects substituting a different service or the retired independent deployment',()=>{assert.throws(()=>valid(ci,{...receipt,independent:{...receipt.independent,service:'members'}}));assert.throws(()=>valid(ci,{...receipt,independent:{...receipt.independent,id:r.independent.originalId}}))})
test('rejects incomplete retirement and unproven independent ancestry',()=>{assert.throws(()=>valid(ci,{...receipt,appPredecessorsRemoved:false}));assert.throws(()=>valid(ci,{...receipt,independent:{...receipt.independent,descendsFromQualifiedSource:false}}))})
test('rejects failure or wrong identity of readonly proof workflow',()=>{assert.throws(()=>valid(ci,receipt,{...run,conclusion:'failure'}));assert.throws(()=>valid(ci,receipt,{...run,sha:'c'.repeat(40)}));assert.throws(()=>valid(ci,receipt,{...run,path:'.github/workflows/other.yml'}))})
test('rejects provider writes or cross-environment proof',()=>{assert.throws(()=>valid(ci,{...receipt,providerMutations:true}));assert.throws(()=>valid(ci,{...receipt,target:'production'}))})
