import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { mock } from 'bun:test'
const shellRequire=createRequire(process.cwd()+'/packages/member-shell/package.json')
mock.module(shellRequire.resolve('server-only'),()=>({}))
const auth=JSON.parse(process.env.MORADA_CORS_R2_AUTH);delete process.env.MORADA_CORS_R2_AUTH
Object.assign(process.env,{JWT_HS256_SECRET:'cors-qa-fixture-secret-not-a-production-token',R2_ACCOUNT_ID:auth.accountId,R2_ACCESS_KEY_ID:auth.accessKeyId,R2_SECRET_ACCESS_KEY:auth.secretAccessKey,R2_PRIVATE_BUCKET:'comunidade-sistema-zero-privado'})
const {r2PresignGetPrivate}=await import(process.cwd()+'/packages/member-shell/src/server/r2.ts')
const require=createRequire(process.cwd()+'/packages/community-kids/package.json')
const {chromium}=require('@playwright/test')
const origins=['https://comunidade.sistemazero.com.br','https://kids.sistemazero.com.br']
const key='morada/models/a91631cf39b4f56f64b8581b.glb', signingDate=new Date()
const opts={signingDate,expiresInSeconds:300,responseCacheControl:'private, max-age=300, immutable'}
const urls=await Promise.all(origins.map(browserOrigin=>r2PresignGetPrivate(key,{...opts,browserOrigin})))
if(urls[0]===urls[1])throw Error('Different origins share a private cache URL')
if(urls[1]!==await r2PresignGetPrivate(key,{...opts,browserOrigin:origins[1]}))throw Error('Same-origin cache URL is unstable')
const browser=await chromium.launch({headless:true,...(process.env.CORS_BROWSER_PATH?{executablePath:process.env.CORS_BROWSER_PATH}:{})})
const context=await browser.newContext()
const pages=[];const checks=[]
try{
  for(const origin of origins){const page=await context.newPage();const fixture=origin+'/morada-cors-fixture';await page.route(fixture,route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>R2 origin cache fixture</title><p>Private asset delivery</p>'}));await page.goto(fixture);await page.unroute(fixture);const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:false});pages.push(page)}
  for(const index of [0,1,0,1]){
    const result=await pages[index].evaluate(async url=>{const r=await fetch(url);if(!r.ok)throw Error('Private GET rejected');const bytes=await r.arrayBuffer();const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');return{status:r.status,bytes:bytes.byteLength,sha256:hash}},urls[index])
    if(!result.sha256.startsWith('a91631cf39b4f56f64b8581b'))throw Error('Private asset content hash mismatch')
    checks.push({origin:origins[index],...result})
  }
  const result={state:'BOTH_ORIGINS_AND_REPEAT_CACHE_PASSED',distinctSignedUrls:true,sameOriginStable:true,checks,writes:0}
  await writeFile('cors-browser-result.json',JSON.stringify(result,null,2)+'\n')
  console.log(JSON.stringify({state:result.state,checks:checks.length,writes:0}))
}finally{await context.close();await browser.close()}
