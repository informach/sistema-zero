import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
const code=resolve(process.env.CODE_DIR), evidence=resolve(process.env.EVIDENCE_DIR)
await mkdir(evidence,{recursive:true})
const require=createRequire(join(code,'packages/admin/package.json'))
const {S3Client,GetObjectCommand}=require('@aws-sdk/client-s3')
const auth=JSON.parse(process.env.MORADA_QA_R2_AUTH)
delete process.env.MORADA_QA_R2_AUTH
const s3=new S3Client({region:'auto',endpoint:`https://${auth.accountId}.r2.cloudflarestorage.com`,credentials:{accessKeyId:auth.accessKeyId,secretAccessKey:auth.secretAccessKey}})
const catalogText=await readFile(join(code,'packages/core/src/morada/catalog.generated.ts'),'utf8')
const catalog=JSON.parse(catalogText.slice(catalogText.indexOf('= {')+2).trim())
const allowed=new Set(catalog.files),cache=new Map(),failures=[]
const proxy=createServer(async(req,res)=>{
  const file=decodeURIComponent((req.url??'/').slice(1))
  if(req.method!=='GET'||!allowed.has(file)){res.writeHead(404).end();return}
  try{
    let object=cache.get(file)
    if(!object){
      object=(async()=>{const result=await s3.send(new GetObjectCommand({Bucket:'comunidade-sistema-zero-privado',Key:'morada/'+file}));const bytes=await result.Body.transformToByteArray();const hash=createHash('sha256').update(bytes).digest('hex');if(!file.includes(hash.slice(0,24)))throw Error('Asset hash mismatch');return{bytes,type:result.ContentType??'application/octet-stream'}})()
      cache.set(file,object)
    }
    const value=await object
    res.writeHead(200,{'content-type':value.type,'cache-control':'private,max-age=3600'}).end(value.bytes)
  }catch(error){failures.push({file,error:error.name});res.writeHead(502).end('Asset unavailable')}
})
await new Promise(resolve=>proxy.listen(5285,'127.0.0.1',resolve))
const path=join(code,'packages/member-shell/qa/room-serve.ts'),original=await readFile(path,'utf8')
const needle="return (await f.exists()) ? new Response(f) : new Response('não baixado', { status: 404 })"
if(!original.includes(needle))throw Error('QA asset route changed')
await writeFile(path,original.replace(needle,"return fetch('http://127.0.0.1:5285/' + file)"))
const builderPath=join(code,'packages/member-shell/src/components/cosmetics/room/morada-room-builder.tsx')
const builderOriginal=await readFile(builderPath,'utf8')
if(process.env.ROOM_QA_SCRIPT?.endsWith('room-review-smoke.ts')){
  const instrumented=builderOriginal
    .replace('const placeTrophy = (piece: MoradaPiece) => {', `const placeTrophy = (piece: MoradaPiece) => {
      console.log('MORADA_REVIEW_TROPHY='+JSON.stringify({piece:piece.id,ownedShelf:owned.has(MORADA_TROPHY_SHELF),shelves:draft?.instances.filter(i=>i.pieceId===MORADA_TROPHY_SHELF).length}));`)
    .replace(/(const startPlacing = [\s\S]*?=> \{\n\s*if \(!draft \|\| locked\) return\n)/, `$1console.log('MORADA_REVIEW_START='+JSON.stringify({pieceId,moving,deferred:typeof trophyAfterShelf==='string'?trophyAfterShelf:null}));\n`)
    .replace('usedSession.current = placing.session', `console.log('MORADA_REVIEW_CONFIRM='+JSON.stringify({placing,pending:typeof pendingTrophy==='string'?pendingTrophy:null}));\nusedSession.current = placing.session`)
  await writeFile(builderPath,instrumented)
}
const children=[]
let status=1
const server=spawn('bun',['--no-env-file','packages/member-shell/qa/room-serve.ts'],{cwd:code,env:process.env,stdio:['ignore','pipe','pipe']});children.push(server)
server.stdout.on('data',b=>process.stdout.write(b));server.stderr.on('data',b=>process.stderr.write(b))
try{
  let ready=false
  for(let attempt=0;attempt<120;attempt++){
    if(server.exitCode!==null)throw Error('QA server exited')
    try{const r=await fetch('http://127.0.0.1:5284/');if(r.ok){ready=true;break}}catch{}
    await new Promise(resolve=>setTimeout(resolve,500))
  }
  if(!ready)throw Error('QA server did not become ready')
  const test=spawn('bun',['--no-env-file',process.env.ROOM_QA_SCRIPT??'packages/community-kids/scripts/room-edit-smoke.ts'],{cwd:code,env:{...process.env,ROOM_QA_SHOTS:join(evidence,'desktop')},stdio:'inherit'});children.push(test)
  status=await new Promise(resolve=>test.on('close',code=>resolve(code??1)))
  if (process.env.ROOM_REVIEW_EXPECTED_FAILURES) {
    const expected = process.env.ROOM_REVIEW_EXPECTED_FAILURES.split(',').sort()
    const result = JSON.parse(await readFile(join(evidence,'review-results.json'),'utf8'))
    const actual = result.checks.filter(check=>check.passed===false).map(check=>check.id).sort()
    if (status===1 && JSON.stringify(actual)===JSON.stringify(expected)) {
      console.log(JSON.stringify({state:'RED_REPRODUCTION_VERIFIED',expectedFailures:actual}))
      status=0
    } else throw Error('Baseline did not reproduce exactly the expected failures')
  }
  if(failures.length)status=1
}finally{
  for(const child of children)if(child.exitCode===null)child.kill('SIGTERM')
  proxy.close();await s3.destroy();await writeFile(path,original)
  await writeFile(builderPath,builderOriginal)
  await writeFile(join(evidence,'private-assets.json'),JSON.stringify({state:status===0?(process.env.ROOM_REVIEW_EXPECTED_FAILURES?'RED_REPRODUCTION_VERIFIED':'BROWSER_AND_ASSETS_VERIFIED'):'BROWSER_QUALIFICATION_FAILED',assetsRead:cache.size,failures,mutations:0,artSource:catalog.source},null,2))
}
process.exitCode=status
