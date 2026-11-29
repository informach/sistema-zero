import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
assert.equal(process.env.GITHUB_ACTIONS,'true');
const root=process.cwd(),cwd=resolve('packages/community-kids'),path='packages/community-kids/tests/kids-space-content.test.tsx',directory=resolve('.cache/lg06/kids-harness');
fs.mkdirSync(directory,{recursive:true});
const fixed=fs.readFileSync(path),old=spawnSync('git',['show','25a798f417e96dadea7a569b0bba580ce5b94952:'+path],{encoding:'utf8'});
assert.equal(old.status,0);
let red;
try{fs.writeFileSync(path,old.stdout);red=spawnSync('bun',['--no-env-file','test','tests/kids-space-content.test.tsx'],{cwd,encoding:'utf8',timeout:60000,maxBuffer:1000000});}
finally{fs.writeFileSync(path,fixed);}
const redText=String(red.stdout??'')+String(red.stderr??'');
fs.writeFileSync(directory+'/red.log',redText);
assert.ok(red.status!==0||red.error,'Original fixture unexpectedly passed');
assert.ok(redText.includes('view.reports.length')&&redText.includes('TypeError:'),'Original failure not reproduced');
const results=[];
for(const [name,args,timeout,maxBuffer]of [['boundary',['--no-env-file','test','tests/kids-space-content.test.tsx'],180000,2000000],['whole-kids',['--no-env-file','test','tests'],900000,8000000]]){
 const child=spawnSync('bun',args,{cwd,encoding:'utf8',timeout,maxBuffer});
 const log=String(child.stdout??'')+String(child.stderr??'');fs.writeFileSync(directory+'/'+name+'.log',log);
 const result={name,status:child.status,error:child.error?.code??null,signal:child.signal,pass:[...log.matchAll(/(?:^|\n)\s*(\d+) pass/g)].at(-1)?.[1]??null,fail:[...log.matchAll(/(?:^|\n)\s*(\d+) fail/g)].at(-1)?.[1]??null};
 results.push(result);console.log(JSON.stringify(result));
 fs.writeFileSync(directory+'/progress.json',JSON.stringify(results,null,2));
 assert.equal(child.error,undefined,name+' process failed');assert.equal(child.status,0,name+' failed; inspect bounded log');
}
const changes=spawnSync('git',['diff','--name-only','25a798f417e96dadea7a569b0bba580ce5b94952','HEAD','--','packages'],{encoding:'utf8'});assert.equal(changes.status,0);assert.equal(changes.stdout.trim(),path);
fs.writeFileSync(directory+'/receipt.json',JSON.stringify({at:new Date().toISOString(),workflow:Number(process.env.GITHUB_RUN_ID),source:process.env.GITHUB_SHA,redFailureReproduced:true,redCaptureBounded:true,productFilesChanged:false,fixture:path,results,executionLocation:'GitHub Actions'},null,2));
