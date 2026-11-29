import fs from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { prepareSsh } from '../../ci/kids-journey-rollout.mjs';

if(process.env.GITHUB_ACTIONS!=='true')throw Error('Acceptance runs only in GitHub Actions');
const request=JSON.parse(await fs.readFile('scripts/qa/lg06-qualification/public-request.json','utf8'));
assert.ok(Array.isArray(request.targets)&&request.targets.length>0&&request.targets.length<=2);
assert.equal(new Set(request.targets).size,request.targets.length);
for(const target of request.targets){assert.ok(['staging','production'].includes(target));assert.match(request.sources[target],/^[a-f0-9]{40}$/);}
const prepared=JSON.parse(await fs.readFile('.cache/lg06/promotion/receipt.json','utf8'));
assert.equal(prepared.workflow,46197668114);
await fs.mkdir('.cache/lg06/public-acceptance',{recursive:true});
const ssh=prepareSsh(process.env);
try {
  for(const target of request.targets){
    const plan=JSON.parse(await fs.readFile('.cache/lg06/promotion/'+target+'/plan.json','utf8'));
    const metadata=prepared.environments.find(x=>x.environment===target);
    const source=request.sources[target],project='415d5a1c-5f75-432c-8445-b395d0977ce3',service='aa282801-ffba-477c-af6d-394b2f4f9af9',environment=target==='staging'?'f634cff6-aafb-4804-8b69-172fad4e946e':'19c212a5-85c0-493c-9630-a7a0569e8412';
    const delivery=spawnSync(process.execPath,['.cache/lg06/operators/delivery.mjs','--environment',target,'--plan','.cache/lg06/promotion/'+target+'/plan.json','--expect-plan-sha256',metadata.planSha256,'--out','.cache/lg06/public-acceptance/'+target+'-delivery'],{stdio:'inherit',timeout:15*60_000});
    assert.equal(delivery.status,0,'Public delivery failed');
    const deliveryReceipt=JSON.parse(await fs.readFile('.cache/lg06/public-acceptance/'+target+'-delivery/receipt.json','utf8'));
    assert.equal(deliveryReceipt.state,'PASSED');
    assert.equal(deliveryReceipt.manifestSha256,metadata.manifest);
    assert.equal(deliveryReceipt.distributionSha256,metadata.distribution);
    const nonce=randomBytes(12).toString('hex');
    const remote='const e='+JSON.stringify({project,service,environment,source,nonce,selector:metadata.membersPolicySha256})+';if(process.env.RAILWAY_PROJECT_ID!==e.project||process.env.RAILWAY_SERVICE_ID!==e.service||process.env.RAILWAY_ENVIRONMENT_ID!==e.environment||process.env.RAILWAY_GIT_COMMIT_SHA!==e.source||process.env.STUDIO_AUTHORING_POLICY_SHA256!==e.selector||process.env.CENARIOS_MODO!=="aberto"||process.env.CENARIOS_REGIOES!=="true")throw Error("Wrong deployment context");const value=process.env.STUDIO_PYTHON_RUNTIME_TOKEN;if(!value)throw Error("Runtime credential unavailable");console.log("LG06_AUTH:"+JSON.stringify({nonce:e.nonce,value}));';
    const cliEnv={...process.env,RAILWAY_API_TOKEN:process.env.RAILWAY_TOKEN};
    for(const key of ['RAILWAY_TOKEN','RAILWAY_SSH_PRIVATE_KEY','RAILWAY_SSH_KNOWN_HOSTS','GH_TOKEN'])delete cliEnv[key];
    const stdout=await new Promise((resolve,reject)=>{
      const child=spawn('railway',['ssh','-p',project,'-e',environment,'-s',service,'-i',ssh.identity,'--','bun','-e',remote],{env:cliEnv,stdio:['ignore','pipe','pipe']});
      const chunks=[];let size=0;const timer=setTimeout(()=>{child.kill();reject(Error('Guarded credential read timed out'));},45_000);
      child.stdout.on('data',bytes=>{size+=bytes.length;if(size>16_000){child.kill();reject(Error('Excessive guarded response'));}else chunks.push(bytes);});
      child.stderr.resume();child.on('error',error=>{clearTimeout(timer);reject(error)});child.on('close',code=>{clearTimeout(timer);if(code!==0)reject(Error('Guarded context unavailable'));else resolve(Buffer.concat(chunks).toString());});
    });
    const line=stdout.split(/\r?\n/).find(x=>x.startsWith('LG06_AUTH:'));assert.ok(line);
    const credential=JSON.parse(line.slice('LG06_AUTH:'.length));assert.equal(credential.nonce,nonce);assert.equal(typeof credential.value,'string');
    console.log('::add-mask::'+credential.value);
    const parent=target==='staging'?'https://community-kids-staging.up.railway.app':'https://kids.sistemazero.com.br';assert.ok(plan.input.target.parentOrigins.includes(parent));
    const childEnv={...cliEnv,STUDIO_PYTHON_RUNTIME_TOKEN:credential.value};delete childEnv.RAILWAY_API_TOKEN;
    const execution=spawnSync(process.execPath,['.cache/lg06/operators/execution.mjs','run','--environment='+target,'--base-url='+plan.input.target.runtimeOrigin,'--plan=.cache/lg06/promotion/'+target+'/plan.json','--plan-sha256='+metadata.planSha256,'--manifest-sha256='+metadata.manifest,'--distribution-sha256='+metadata.distribution,'--parent-origin='+parent,'--out=.cache/lg06/public-acceptance/'+target+'-execution'],{env:childEnv,stdio:'inherit',timeout:7*60_000});
    assert.equal(execution.status,0,'Runtime execution failed');
    const executionReceipt=JSON.parse(await fs.readFile('.cache/lg06/public-acceptance/'+target+'-execution/receipt.json','utf8'));
    assert.equal(executionReceipt.status,'API_PASSED');
    assert.equal(executionReceipt.apiQualified,true);
    assert.equal(executionReceipt.logicalCleanupConfirmed,true);
    assert.equal(executionReceipt.remoteOutcomeUnknown,false);
    assert.equal(executionReceipt.cases.length,3);
    assert.ok(executionReceipt.cases.every(x=>x.oraclePassed));
    assert.deepEqual(executionReceipt.failures,[]);
    assert.equal(executionReceipt.manifestSha256,metadata.manifest);
    assert.equal(executionReceipt.distributionSha256,metadata.distribution);
    await fs.writeFile('.cache/lg06/public-acceptance/'+target+'-summary.json',JSON.stringify({target,source,policy:metadata.membersPolicySha256,manifest:metadata.manifest,distribution:metadata.distribution,workflow:Number(process.env.GITHUB_RUN_ID),workflowSource:process.env.GITHUB_SHA,at:new Date().toISOString(),localHeavyExecution:false,publicPostsCreated:false},null,2));
  }
} finally {ssh.dispose()}
