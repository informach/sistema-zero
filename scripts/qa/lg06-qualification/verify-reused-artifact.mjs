if(process.env.GITHUB_ACTIONS!=='true')throw Error('Qualification runs in GitHub Actions only');
import fs from'node:fs';import{spawnSync}from'node:child_process';import assert from'node:assert/strict';
const r=JSON.parse(fs.readFileSync('.cache/lg06/qualified/receipt.json','utf8')),s=JSON.parse(fs.readFileSync('scripts/qa/lg06-qualification/diagnostics.json','utf8'));
assert.equal(r.workflow,46195427017);assert.equal(r.testedSource,'998851970b1da4ad707528a0fa8d759ca6667a0a');assert.equal(r.distributionSha256,s.distribution);assert.equal(r.manifestSha256,s.manifest);assert.equal(r.productionWrites,false);
const closure=['packages/studio/src/runtime/python','packages/studio/scripts/build-python-runtime.ts','packages/studio/scripts/python','packages/studio/src/python','packages/pinta/src/export','packages/core/src/studio'];
const diff=spawnSync('git',['diff','--name-only',r.testedSource,s.candidate,'--',...closure],{encoding:'utf8'});assert.equal(diff.status,0);assert.equal(diff.stdout.trim(),'','Runtime inputs changed');
const release=JSON.parse(fs.readFileSync('.cache/lg06/qualified/release.json','utf8'));assert.equal(release.manifestSha256,s.manifest);const policy=JSON.parse(fs.readFileSync('packages/studio/scripts/raylib/tests/image-comparison-policy.json','utf8'));assert.equal(policy.channelDifference,48);assert.equal(policy.maxDifferentPercent,0.5);
console.log(JSON.stringify({candidate:s.candidate,distribution:s.distribution,manifest:s.manifest,runtimeInputsExact:true,productionWrites:false}));
