/** Auth+Hub completos, HTTP e PostgreSQL reais; headers são apenas transporte da borda já verificada. */
import {afterAll,beforeAll,describe,expect,test} from 'bun:test'
import {randomUUID} from 'node:crypto'
import {KIDS_IDENTITY_HEADERS,REGULAR_SESSION_HEADER,SESSION_EXPIRATION_HEADER} from '@sistemazero/core/security'
import {and,eq,sql} from 'drizzle-orm'
import {z} from 'zod'
import {type P102Stack,p102DatabaseUrl,startP102Stack} from './support/p102-stack'
import {familyAccounts,profileGuardians,users} from '../../src/infrastructure/persistence/drizzle/schema'
import {createDbConnection,type DbConnection} from '../../../hub/src/infrastructure/persistence/drizzle/db'
import {channels,generalContentSubjects,generalModerationDecisions,generalModerationOutbox,reactions,spaces,threads} from '../../../hub/src/infrastructure/persistence/drizzle/schema'
const configured=p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 Hub geral: fluxo publicado com autoridade atual real',()=>{
 let stack:P102Stack|undefined,hub:DbConnection|undefined
 beforeAll(async()=>{if(!configured)throw Error('Banco local ausente');stack=await startP102Stack(configured);hub=createDbConnection(stack.hub.databaseUrl,{max:2})},240000)
 afterAll(async()=>{await hub?.close();await stack?.stop()},60000)
 const context=()=>{if(!stack||!hub)throw Error('Stack ausente');return{s:stack,store:hub.db}}
 test('StudyB atual após A removido atravessa criação, revisão, denúncia, recurso e revogação sem adotar origem B',async()=>{
  const {s,store}=context(),home=await s.household(),source=await s.familySource(home.familyId,[{kind:'journey',audience:'kids'}],1),profileId=await s.prepareChild(home,source)
  expect((await s.settleAdmission(profileId)).profile).toBe('ready')
  const guest=await s.inviteGuardian(home,profileId,['read_progress','organize_activities']),study=await s.studySession(guest.guestId,profileId),staff=await s.superadmin()
  await s.db.update(familyAccounts).set({principalUserId:null,state:'recovery_pending'}).where(eq(familyAccounts.id,home.familyId))
  await s.db.delete(users).where(eq(users.id,home.principalId))
  await store.execute(sql`insert into hub.account_deletion_fences(account_id) values(${home.principalId}::uuid)`)
  const childHeaders={'x-auth-user-id':profileId,'x-auth-account-id':guest.guestId,'x-auth-user-role':'customer','x-auth-user-status':'active','x-auth-kids-context':'student',[KIDS_IDENTITY_HEADERS.sessionId]:study.sessionId,[SESSION_EXPIRATION_HEADER]:new Date(Date.now()+60000).toISOString()},staffHeaders={'x-auth-user-id':staff.userId,'x-auth-user-role':'superadmin','x-auth-user-status':'active',[REGULAR_SESSION_HEADER]:staff.sessionId,[SESSION_EXPIRATION_HEADER]:new Date(Date.now()+60000).toISOString()}
  const call=async(path:string,headers:Record<string,string>,body?:unknown,method=body===undefined?'GET':'POST')=>fetch(`${s.hub.url}${path}`,{method,headers:{...headers,'x-internal-token':'p102-hub-internal-token-0123456789abcdef','content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})})
  const spaceId=randomUUID(),channelId=randomUUID(),at=new Date()
  await store.insert(spaces).values({id:spaceId,slug:spaceId,name:'Comunidade factual',audience:'kids',requiresApproval:true,accessConfig:{visibility:'public',courses:[],roles:[]},createdAt:at,updatedAt:at})
  await store.insert(channels).values({id:channelId,spaceId,slug:channelId,name:'Construções',createdAt:at,updatedAt:at})
  const created=await call(`/hub/channels/${channelId}/threads`,childHeaders,{title:'Construção preservada',body:'Meu primeiro protótipo'})
  const createdBody:unknown=await created.json()
  expect({status:created.status,body:createdBody}).toMatchObject({status:201})
  const post=z.object({id:z.string(),status:z.literal('pending')}).parse(createdBody),binding=(await store.select().from(generalContentSubjects).where(eq(generalContentSubjects.targetId,post.id)))[0]
  expect(binding).toMatchObject({subjectKind:'learner_profile',subjectId:profileId,creatorAccountSnapshotId:home.principalId})
  const pending=await call(`/hub/admin/pending?spaceId=${spaceId}`,staffHeaders),pendingBody:unknown=await pending.json()
  expect({status:pending.status,body:pendingBody}).toMatchObject({status:200,body:{items:[{id:post.id,authorKind:'learner_profile',authorAccountId:null}]}})
  expect(JSON.stringify(pendingBody)).not.toContain(home.principalId)
  expect(JSON.stringify(createdBody)).not.toContain(study.sessionId)
  const operationId=randomUUID()
  expect((await call(`/hub/admin/threads/${post.id}/approve`,staffHeaders,{operationId})).status).toBe(200)
  expect((await call(`/hub/admin/threads/${post.id}/approve`,staffHeaders,{operationId})).status).toBe(200)
  expect((await store.select().from(generalModerationOutbox).where(eq(generalModerationOutbox.decisionId,operationId))).length).toBe(1)
  expect((await call(`/hub/threads/${post.id}/reactions`,childHeaders,{emoji:'👍'})).status).toBe(200)
  expect((await call(`/hub/channels/${channelId}/seen`,childHeaders,{})).status).toBe(200)
  expect((await call(`/hub/threads/${post.id}/report`,childHeaders,{reason:'Pedido de conferência'})).status).toBe(200)
  expect((await call(`/hub/admin/threads/${post.id}/hide`,staffHeaders,{operationId:randomUUID(),reason:'Vamos rever este texto.'})).status).toBe(200)
  expect((await call(`/hub/threads/${post.id}/appeal`,childHeaders,{message:'Revisei o meu texto.'})).status).toBe(200)
  const mine=await call('/hub/my-moderation',childHeaders)
  expect({status:mine.status,body:await mine.json()}).toMatchObject({status:200,body:{removed:[{targetId:post.id,appeal:{status:'open'}}]}})
  await s.db.update(profileGuardians).set({state:'revoked',endsAt:new Date(),authorizationVersion:sql`${profileGuardians.authorizationVersion}+1`}).where(and(eq(profileGuardians.profileId,profileId),eq(profileGuardians.userId,guest.guestId)))
  expect((await call(`/hub/channels/${channelId}/threads`,childHeaders,{title:'Não pode nascer',body:'Sessão antiga'})).status).toBe(403)
  expect((await store.select().from(threads).where(eq(threads.channelId,channelId))).length).toBe(1)
  expect((await store.select().from(reactions).where(eq(reactions.targetId,post.id))).length).toBe(1)
  expect((await store.select().from(generalModerationDecisions).where(eq(generalModerationDecisions.id,operationId))).length).toBe(1)
 },15000)
})
