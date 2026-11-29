import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Run qualification only in GitHub Actions')
const request=JSON.parse(await fs.readFile(new URL('./request.json',import.meta.url),'utf8'))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.equal(git('diff','--name-only',request.functionalSource,'HEAD','--','packages','.railway','scripts/ci'),'','Product differs from qualified production')
const records=[]
for(const path of ['packages/studio/src/examples/jogoEArquivo.generated.ts','packages/studio/src/examples/mundo2kmArquivo.generated.ts','packages/member-shell/src/components/creator/world-measurement-file.generated.ts']){
 const content=await fs.readFile(path,'utf8')
 const name=content.match(/caminho: '([^']+)'/)?.[1],sha=content.match(/sha256: '([a-f0-9]{64})'/)?.[1],bytes=Number(content.match(/bytes: (\d+)/)?.[1])
 assert.ok(name&&sha&&Number.isSafeInteger(bytes)&&bytes>0,path)
 assert.ok(name.endsWith('/'+sha+'.json'))
 records.push({path,name,sha256:sha,bytes,metadataSha256:createHash('sha256').update(content).digest('hex'),assetRemoteAvailabilityNotProvedHere:true})
}
await fs.mkdir('.cache/lg09',{recursive:true})
const report={at:new Date().toISOString(),status:'PRODUCTION_SOURCE_INVENTORIED',productSource:request.functionalSource,operatorSource:git('rev-parse','HEAD'),productsUnchanged:true,records,physicalAcceptance:false,localHeavyExecution:false}
await fs.writeFile('.cache/lg09/inventory.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
