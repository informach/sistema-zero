import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { sql } from 'drizzle-orm'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'
import { createDbConnection, type DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleReactionRepository } from '../../src/infrastructure/persistence/drizzle/reaction.repository'
import { hubSubjectSnapshot } from '../../src/domain/identity/hub-general-context'
import { DrizzleGeneralModerationRepository } from '../../src/infrastructure/persistence/drizzle/general-moderation.repository'
import { DrizzleGeneralModerationDecisionRepository } from '../../src/infrastructure/persistence/drizzle/general-moderation-decision.repository'
import { GeneralRestrictionCommandSchema, GeneralModerationCommandSchema } from '../../src/domain/moderation/general-moderation-decision'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import { DrizzleAttachmentRepository } from '../../src/infrastructure/persistence/drizzle/attachment.repository'
import { DrizzleReadStateRepository } from '../../src/infrastructure/persistence/drizzle/read-state.repository'
import { attachments, channels, generalContentSubjects, generalModerationDecisions, generalModerationOutbox, moderationActions, mutesBans, reactions, readState, spaces, threads } from '../../src/infrastructure/persistence/drizzle/schema'

const baseUrl = process.env.HUB_GENERAL_TEST_DATABASE_URL
// Prova SQL real; não afirma que os dois UUIDs classificam identidade no Auth.
// A assinatura recebe a prova explícita; a base antiga ainda a descarta antes do efeito.
describe.skipIf(!baseUrl)('consumidores gerais Hub: namespace físico e cerca terminal', () => {
  let connection: DbConnection
  let admin: ReturnType<typeof postgres>
  const databaseName = `p102_hub_general_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Informe base loopback descartável')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw new Error('Loopback required')
    admin = postgres(url.toString(), { max: 1 })
    await admin.unsafe(`create database "${databaseName}"`)
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    await migrate(connection.db, { migrationsFolder: path.join(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations'), migrationsTable: 'hub_migrations', migrationsSchema: 'drizzle' })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin) {
      await admin.unsafe(`drop database if exists "${databaseName}"`)
      await admin.end({ timeout: 5 })
    }
  })
  async function fixture() {
    const spaceId = randomUUID(), channelId = randomUUID(), threadId = randomUUID(), same = randomUUID(), now = new Date()
    await connection.db.insert(spaces).values({ id: spaceId, slug: spaceId, name: 'SQL geral', audience: 'kids', accessConfig: { visibility: 'public', courses: [], roles: [] }, createdAt: now, updatedAt: now })
    await connection.db.insert(channels).values({ id: channelId, spaceId, slug: channelId, name: 'Geral', createdAt: now, updatedAt: now })
    await connection.db.insert(threads).values({ id: threadId, channelId, authorId: randomUUID(), title: 'Alvo público', slug: threadId, body: 'Conteúdo', createdAt: now, lastActivityAt: now })
    return { same, channelId, threadId, now }
  }
  test('conta e perfil de UUID igual precisam manter duas reações independentes', async () => {
    const f = await fixture(), ids = hubGeneralIdentityFixture(f.same), repo = new DrizzleReactionRepository(connection.db)
    await repo.add('thread', f.threadId, f.same, '👍', f.now, { kind: 'channel', channelId: f.channelId }, ids.adult())
    await repo.add('thread', f.threadId, f.same, '👍', f.now, { kind: 'channel', channelId: f.channelId }, ids.child())
    expect((await connection.db.select().from(reactions).where(eq(reactions.targetId, f.threadId))).length).toBe(2)
  })
  test('conta e perfil de UUID igual precisam manter duas marcas de leitura independentes', async () => {
    const f = await fixture(), ids = hubGeneralIdentityFixture(f.same), repo = new DrizzleReadStateRepository(connection.db)
    await repo.markSeen(f.same, f.channelId, f.now, ids.adult())
    await repo.markSeen(f.same, f.channelId, new Date(f.now.getTime() + 1000), ids.child())
    expect((await connection.db.select().from(readState).where(eq(readState.channelId, f.channelId))).length).toBe(2)
  })
  test('reação nova depois do recibo terminal adulto não pode recriar estado', async () => {
    const f = await fixture(), ids = hubGeneralIdentityFixture(f.same), repo = new DrizzleReactionRepository(connection.db)
    // O predicado de writers lê a existência deste recibo; não é um propósito Auth de purga.
    await connection.db.execute(sql`insert into hub.adult_removal_peer_receipts(operation_id,target_account_id,purpose_hash,request_hash,record,receipt_hash,completed_at) values (${randomUUID()}::uuid,${f.same}::uuid,'proof','proof','{}'::jsonb,'proof',now())`)
    const error = await repo.add('thread', f.threadId, f.same, '👍', f.now, { kind: 'channel', channelId: f.channelId }, ids.adult()).then(() => null, (error: unknown) => error)
    expect(error).toBeInstanceOf(Error)
    expect((await connection.db.select().from(reactions).where(eq(reactions.targetId, f.threadId))).length).toBe(0)
  })
  test('autoria e pendentes distinguem conta/perfil iguais sem adotar o tópico público legado',async()=>{
    const f=await fixture(), ids=hubGeneralIdentityFixture(f.same), repo=new DrizzleGeneralThreadRepository(connection.db), adult=ids.adult(), child=ids.child()
    const create=(context:typeof adult,title:string)=>repo.createThread({context,id:randomUUID(),channelId:f.channelId,authorId:f.same,authorAccountId:context.kind==='adult_account'?f.same:ids.creator,authorDisplayName:null,authorPublic:false,title,slug:randomUUID(),body:title,status:'pending',attachmentIds:[],now:f.now})
    const adultPost=await create(adult,'Somente adulto'), childPost=await create(child,'Somente perfil')
    const page=await repo.listThreads(f.channelId,{context:child,viewerId:f.same,includeAllPending:false,cursor:null,limit:20})
    expect(page.items.map(row=>row.id)).toContain(childPost.id)
    expect(page.items.map(row=>row.id)).not.toContain(adultPost.id)
    expect((await repo.findThreadById(f.threadId,child))?.authorSubject).toBeNull()
    expect((await repo.findThreadById(childPost.id,child))?.authorSubject).toMatchObject({subjectKind:'learner_profile',creatorAccountSnapshotId:ids.creator})
    const denied=await repo.updateThread({...adultPost,body:'Não pertence ao perfil'},child).then(()=>null,(error:unknown)=>error)
    expect(denied).toBeInstanceOf(Error)
    expect((await repo.findThreadById(adultPost.id,adult))?.body).toBe('Somente adulto')
  })
  test('cerca do criador não apaga identidade infantil; anexo do adultoUUIDigual não pode ser consumido pelo perfil',async()=>{
    const f=await fixture(), ids=hubGeneralIdentityFixture(f.same), repo=new DrizzleGeneralThreadRepository(connection.db), files=new DrizzleAttachmentRepository(connection.db), adult=ids.adult(), child=ids.child()
    await connection.db.execute(sql`insert into hub.account_deletion_fences(account_id) values(${ids.creator}::uuid)`)
    const file=await files.create({context:adult,id:randomUUID(),ownerId:f.same,kind:'image',storageRef:'r2ugc:opaque-test-key',mime:'image/png',sizeBytes:10,originalName:'desenho.png',now:f.now})
    const input={context:child,id:randomUUID(),channelId:f.channelId,authorId:f.same,authorAccountId:ids.creator,authorDisplayName:null,authorPublic:false,title:'Perfil preservado',slug:randomUUID(),body:'Construção infantil',status:'pending' as const,attachmentIds:[file.id],now:f.now}
    const denied=await repo.createThread(input).then(()=>null,(error:unknown)=>error)
    expect(denied).toBeInstanceOf(Error)
    expect((await connection.db.select().from(threads).where(eq(threads.id,input.id))).length).toBe(0)
    expect((await connection.db.select().from(generalContentSubjects).where(eq(generalContentSubjects.targetId,input.id))).length).toBe(0)
    expect((await files.findById(file.id,adult))?.status).toBe('pending_upload')
    const own=await repo.createThread({...input,id:randomUUID(),attachmentIds:[]})
    expect(own.authorSubject).toMatchObject({subjectKind:'learner_profile',subjectId:f.same,creatorAccountSnapshotId:ids.creator})
  })
  test('a janela original expira durante a espera da trava e reverte conteúdo e binding',async()=>{
    const f=await fixture(), ids=hubGeneralIdentityFixture(f.same), context=ids.child(), repo=new DrizzleGeneralThreadRepository(connection.db), entered=Promise.withResolvers<void>(), release=Promise.withResolvers<void>(), id=randomUUID()
    const blocker=connection.db.transaction(async tx=>{
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${f.same}`},0))`)
      entered.resolve(); await release.promise
    })
    await entered.promise
    const pending=repo.createThread({context,id,channelId:f.channelId,authorId:f.same,authorAccountId:ids.creator,authorDisplayName:null,authorPublic:false,title:'Atrasado',slug:randomUUID(),body:'Não pode gravar',status:'pending',attachmentIds:[],now:f.now}).then(()=>null,(error:unknown)=>error)
    try{
      let blocked=false
      for(let i=0;i<200;i++){
        const waiters=await connection.db.execute(sql`select 1 from pg_stat_activity where datname=current_database() and cardinality(pg_blocking_pids(pid))>0 and query like '%pg_advisory_xact_lock%'`)
        if(waiters.length){blocked=true;break}
        await Bun.sleep(5)
      }
      expect(blocked).toBe(true)
      ids.setTime(ids.started+2000)
    }finally{release.resolve();await blocker}
    expect(await pending).toBeInstanceOf(Error)
    expect((await connection.db.select().from(threads).where(eq(threads.id,id))).length).toBe(0)
    expect((await connection.db.select().from(generalContentSubjects).where(eq(generalContentSubjects.targetId,id))).length).toBe(0)
  })

  async function moderationFixture(){
    const f=await fixture(), ids=hubGeneralIdentityFixture(f.same),child=ids.child(),staffIds=hubGeneralIdentityFixture(),staff=staffIds.adult('staff'),repo=new DrizzleGeneralThreadRepository(connection.db)
    const thread=await repo.createThread({context:child,id:randomUUID(),channelId:f.channelId,authorId:f.same,authorAccountId:ids.creator,authorDisplayName:null,authorPublic:false,title:'Contribuição',slug:randomUUID(),body:'Fato privado do autor',status:'pending',attachmentIds:[],now:f.now})
    const target={subject:hubSubjectSnapshot(child),active:true,checkedAt:child.checkedAt,validUntil:child.validUntil,assertCurrent:child.assertCurrent},command=GeneralModerationCommandSchema.parse({operationId:randomUUID(),targetType:'thread',targetId:thread.id,expectedVersion:0,action:'approve',reason:null,moderatorName:null,appealId:null,expectedChannelId:f.channelId})
    return {...f,ids,child,staff,thread,target,command,decisions:new DrizzleGeneralModerationDecisionRepository(connection.db)}
  }
  test('aprovação aceita grava status+auditoria+recibo+evento atomicamente e replay não duplica',async()=>{
    const f=await moderationFixture()
    const first=await f.decisions.decide(f.staff,f.target,f.command,f.now)
    expect(first).toMatchObject({targetId:f.thread.id,status:'visible',version:1})
    expect(await f.decisions.decide(f.staff,f.target,f.command,f.now)).toEqual(first)
    const events=await connection.db.select().from(generalModerationOutbox).where(eq(generalModerationOutbox.decisionId,f.command.operationId))
    expect(events).toHaveLength(1)
    expect(events[0]?.payload).toMatchObject({kind:'community_contribution',subject:{subjectKind:'learner_profile',creatorAccountSnapshotId:f.ids.creator},contentId:f.thread.id})
    expect(JSON.stringify(events)).not.toContain(f.child.actor.kind==='learner_profile'?f.child.actor.actor.sessionId:'unreachable')
    expect((await connection.db.select().from(moderationActions).where(eq(moderationActions.id,f.command.operationId))).length).toBe(1)
    const conflicting=await f.decisions.decide(f.staff,f.target,{...f.command,reason:'Comando alterado'},f.now).then(()=>null,(error:unknown)=>error)
    expect(conflicting).toBeInstanceOf(Error)
  })
  test('falha ao gravar evento privado reverte decisão inteira e não expõe SQL/corpo',async()=>{
    const f=await moderationFixture()
    await connection.db.execute(sql`create function hub.qa_general_outbox_fail() returns trigger language plpgsql as $$ begin raise exception 'Fato privado do autor: %',NEW.payload; end $$`)
    await connection.db.execute(sql`create trigger qa_general_outbox_fail before insert on hub.general_moderation_outbox for each row execute function hub.qa_general_outbox_fail()`)
    let error:unknown
    try{error=await f.decisions.decide(f.staff,f.target,f.command,f.now).then(()=>null,(error:unknown)=>error)}
    finally{
      await connection.db.execute(sql`drop trigger qa_general_outbox_fail on hub.general_moderation_outbox`)
      await connection.db.execute(sql`drop function hub.qa_general_outbox_fail()`)
    }
    expect(error).toBeInstanceOf(Error)
    expect(String(error)).not.toContain('Fato privado do autor')
    expect(String(error)).not.toContain('insert into')
    expect((await connection.db.select().from(threads).where(eq(threads.id,f.thread.id)))[0]).toMatchObject({status:'pending',version:0})
    expect((await connection.db.select().from(generalModerationDecisions).where(eq(generalModerationDecisions.id,f.command.operationId))).length).toBe(0)
    expect((await connection.db.select().from(moderationActions).where(eq(moderationActions.id,f.command.operationId))).length).toBe(0)
    expect((await connection.db.select().from(generalModerationOutbox).where(eq(generalModerationOutbox.decisionId,f.command.operationId))).length).toBe(0)
  })

  test('equipe atual oculta um alvo legado concreto sem atribuir autor ou gerar efeito privado',async()=>{
    const f=await fixture(),operator=hubGeneralIdentityFixture().adult('staff'),decisions=new DrizzleGeneralModerationDecisionRepository(connection.db),command=GeneralModerationCommandSchema.parse({operationId:randomUUID(),targetType:'thread',targetId:f.threadId,expectedVersion:0,action:'hide',reason:'Segurança do espaço',moderatorName:null,appealId:null,expectedChannelId:f.channelId})
    const result=await decisions.decide(operator,null,command,f.now)
    expect(result).toMatchObject({status:'hidden',legacyState:'classification_pending'})
    expect((await connection.db.select().from(generalModerationDecisions).where(eq(generalModerationDecisions.id,command.operationId)))[0]?.subject).toBeNull()
    expect((await connection.db.select().from(generalContentSubjects).where(eq(generalContentSubjects.targetId,f.threadId))).length).toBe(0)
    expect((await connection.db.select().from(generalModerationOutbox).where(eq(generalModerationOutbox.decisionId,command.operationId))).length).toBe(0)
    const prohibited=await decisions.decide(operator,null,{...command,operationId:randomUUID(),action:'approve',expectedVersion:1},f.now).then(()=>null,(error:unknown)=>error)
    expect(prohibited).toBeInstanceOf(Error)
    expect((await connection.db.select().from(threads).where(eq(threads.id,f.threadId)))[0]?.status).toBe('hidden')
    const invalidDbDecision=await connection.db.insert(generalModerationDecisions).values({id:randomUUID(),moderatorId:operator.authorizerAccountId,targetType:'thread',targetId:f.threadId,expectedVersion:1,action:'approve',subject:null,legacyState:'classification_pending',commandHash:'0'.repeat(64),result:{...result,operationId:randomUUID(),status:'visible'},createdAt:f.now}).then(()=>null,(error:unknown)=>error)
    expect(invalidDbDecision).toBeInstanceOf(Error)
    const child=hubGeneralIdentityFixture().child(),subject=hubSubjectSnapshot(child),payload={kind:'mural_moderation_message' as const,subject,contentId:f.threadId,channelId:f.channelId,transitionId:command.operationId,reason:'Não pode sair',title:'Legado',moderatorName:null}
    const invalidOutbox=await connection.db.insert(generalModerationOutbox).values({id:randomUUID(),decisionId:command.operationId,decisionAction:'hide',subject,payload,payloadHash:'0'.repeat(64),nextAttemptAt:f.now}).then(()=>null,(error:unknown)=>error)
    expect(invalidOutbox).toBeInstanceOf(Error)
    expect((await connection.db.select().from(generalModerationOutbox).where(eq(generalModerationOutbox.decisionId,command.operationId))).length).toBe(0)
  })
  test('restrição e visto de moderação separam adulto/perfil iguais; ban legado ambíguo não é ignorado',async()=>{
    const f=await fixture(),ids=hubGeneralIdentityFixture(f.same),adult=ids.adult(),child=ids.child(),staff=hubGeneralIdentityFixture().adult('staff'),decisions=new DrizzleGeneralModerationDecisionRepository(connection.db),moderation=new DrizzleGeneralModerationRepository(connection.db)
    const target=(context:typeof adult)=>({subject:hubSubjectSnapshot(context),active:true,checkedAt:context.checkedAt,validUntil:context.validUntil,assertCurrent:context.assertCurrent})
    const command=(context:typeof adult)=>GeneralRestrictionCommandSchema.parse({operationId:randomUUID(),action:'apply',restriction:'ban',subject:context.identity.kind==='adult_account'?{kind:'adult_account',accountId:f.same}:{kind:'learner_profile',profileId:f.same},spaceId:(awaitedSpace),channelId:f.channelId,expiresAt:null,reason:'Regra explícita'})
    const [channel]=await connection.db.select().from(channels).where(eq(channels.id,f.channelId))
    if(!channel)throw new Error('Canal ausente')
    const awaitedSpace=channel.spaceId
    const adultCommand=command(adult),childCommand=command(child)
    await decisions.restrict(staff,target(adult),adultCommand,f.now)
    await decisions.restrict(staff,target(child),childCommand,f.now)
    expect((await connection.db.select().from(mutesBans).where(eq(mutesBans.spaceId,channel.spaceId))).length).toBe(2)
    expect((await moderation.findActiveForUser(f.same,channel.spaceId,f.channelId,f.now,child))?.id).toBe(childCommand.operationId)
    await decisions.restrict(staff,target(adult),{...adultCommand,operationId:randomUUID(),action:'remove'},f.now)
    expect(await moderation.findActiveForUser(f.same,channel.spaceId,f.channelId,f.now,adult)).toBeNull()
    expect((await moderation.findActiveForUser(f.same,channel.spaceId,f.channelId,f.now,child))?.id).toBe(childCommand.operationId)
    await moderation.markModerationSeen(f.same,f.now,adult)
    expect(await moderation.getModerationSeenAt(f.same,child)).toBeNull()
    await connection.db.insert(mutesBans).values({id:randomUUID(),userId:f.same,spaceId:channel.spaceId,channelId:null,kind:'ban',expiresAt:null,reason:'Legado sem prova',createdBy:staff.authorizerAccountId,createdAt:f.now})
    const unknown=await moderation.findActiveForUser(f.same,channel.spaceId,f.channelId,f.now,child).then(()=>null,(error:unknown)=>error)
    expect(unknown).toBeInstanceOf(Error)
  })

})
