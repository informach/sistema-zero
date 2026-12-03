import { expect,spyOn,test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { createContext } from '../../src/application/pipeline/context'
import { createPipeline } from '../../src/application/pipeline/pipeline'
import { createRouteResolveStage } from '../../src/application/pipeline/stages/route-resolve.stage'
import { createFinalizeStage } from '../../src/application/pipeline/stages/finalize.stage'
import { createAuditStage } from '../../src/application/pipeline/stages/audit.stage'
import type { RateLimiter } from '../../src/application/rate-limit/rate-limiter'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
const canary='PRIVATE_PERSON_AND_TEXT_CANARY',opaqueInput='external_private_request_canary'
const rate:RateLimiter={check:async()=>({allowed:true,limit:1,remaining:1,retryAfterSeconds:0,resetMs:0}),refund:async()=>{}}
async function run(status:number,protectedRoute:boolean,crash=false){
 const logs:string[]=[],spies=[spyOn(console,'log').mockImplementation(x=>logs.push(String(x))),spyOn(console,'warn').mockImplementation(x=>logs.push(String(x))),spyOn(console,'error').mockImplementation(x=>logs.push(String(x)))]
 const emitted:unknown[]=[]
 try{
  const route=routeConfigSchema.parse({id:'protected-intake',methods:['POST'],pathPattern:'/help/:id',service:'helpdesk',telemetry:protectedRoute?'protected':undefined,audit:{}}),registry=new RouteRegistry([route])
  const ctx=createContext({request:new Request(`http://gateway.test/help/${canary}?private=${canary}`,{method:'POST',headers:{'x-request-id':opaqueInput,'user-agent':canary,'x-private':canary},body:canary}),clientIp:'203.0.113.199',logger:createLogger({level:'debug'})})
  const pipeline=createPipeline([createRouteResolveStage({resolver:registry,defaultVersion:'v1',versionHeaders:{accept:'accept',explicit:'x-api-version'},maxBodyBytes:10240}),{name:'effect',run(current){current.principal={kind:'jwt',subject:canary};current.user={id:canary,email:`${canary}@example.test`,firstName:canary,lastName:canary,role:'admin',status:'active'};current.logger.warn(canary,{identity:canary,headers:{secret:canary},error:new Error(canary)});if(crash)throw new Error(canary);return new Response('receipt',{status})}}],[createAuditStage({emitter:{async emit(event){emitted.push(event)}}}),createFinalizeStage(rate,undefined,true)])
  const response=await pipeline.run(ctx)
  return {logs,emitted,response}
 }finally{for(const spy of spies)spy.mockRestore()}
}
for(const status of [200,401,404,503])test(`rota protegida não identifica denunciante em ${status}`,async()=>{
 const r=await run(status,true);expect(r.response.status).toBe(status);expect(r.logs.length).toBeGreaterThan(0);const all=r.logs.join('\n');expect(all).not.toContain(canary);expect(all).not.toContain(opaqueInput);expect(all).not.toContain('203.0.113.199');expect(r.emitted).toEqual([])
 for(const line of r.logs){const data=JSON.parse(line);expect(Object.keys(data).every(k=>['level','time','message','route','method','status','latencyMs','requestId'].includes(k))).toBe(true);expect(data.route).toBe('protected-intake');expect(data.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f-]{27}$/)}
})
test('falha do stage não manda erro privado ao log nem à auditoria comum',async()=>{const r=await run(200,true,true);expect(r.response.status).toBe(500);expect(r.logs.join('\n')).not.toContain(canary);expect(r.emitted).toEqual([])})
test('rota comum mantém diagnóstico, identidade e auditoria previamente configurados',async()=>{const r=await run(200,false);expect(r.logs.join('\n')).toContain(canary);expect(r.logs.join('\n')).toContain(opaqueInput);expect(r.emitted).toHaveLength(1)})
