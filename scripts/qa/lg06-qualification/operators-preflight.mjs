import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.versions.node,'24.22.0');
const prepared=JSON.parse(await fs.readFile('.cache/lg06/promotion/receipt.json','utf8'));
await fs.mkdir('.cache/lg06/operators-preflight',{recursive:true});
const invalid=spawnSync(process.execPath,['.cache/lg06/operators/delivery.mjs'],{encoding:'utf8',timeout:10000});
assert.equal(invalid.status,1,'Delivery CLI must reject missing pins before network');
for(const target of ['staging','production']){
 const meta=prepared.environments.find(x=>x.environment===target);
 const plan=JSON.parse(await fs.readFile('.cache/lg06/promotion/'+target+'/plan.json','utf8'));
 const out='.cache/lg06/operators-preflight/'+target;
 const args=['.cache/lg06/operators/execution.mjs','preflight','--environment='+target,'--base-url='+plan.input.target.runtimeOrigin,'--plan=.cache/lg06/promotion/'+target+'/plan.json','--plan-sha256='+meta.planSha256,'--manifest-sha256='+meta.manifest,'--distribution-sha256='+meta.distribution,'--parent-origin='+plan.input.target.parentOrigins[0],'--out='+out];
 const result=spawnSync(process.execPath,args,{encoding:'utf8',timeout:60000,maxBuffer:1000000});
 assert.equal(result.status,0,result.stderr);
 const receipt=JSON.parse(await fs.readFile(out+'/receipt.json','utf8'));
 assert.equal(receipt.status,'PREFLIGHT_ONLY');assert.equal(receipt.apiQualified,false);assert.equal(receipt.cases.length,3);assert.equal(receipt.manifestSha256,meta.manifest);assert.equal(receipt.distributionSha256,meta.distribution);
 console.log(JSON.stringify({target,status:receipt.status,cases:receipt.cases.length,node:process.versions.node,manifest:meta.manifest,remoteMutations:false}));
}
