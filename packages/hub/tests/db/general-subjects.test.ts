import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  HubAccessCheckRequestSchema,
  ResolvedHubAccessCheckSchema,
} from '@sistemazero/core/hub-access'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { beginHubOperationAccess } from '../../src/domain/access/hub-operation-access'
import {
  HubInstitutionAuthorityUnavailableError,
  hubSubjectSnapshot,
} from '../../src/domain/identity/hub-general-context'
import {
  GeneralModerationCommandSchema,
  GeneralRestrictionCommandSchema,
} from '../../src/domain/moderation/general-moderation-decision'
import { DrizzleAttachmentRepository } from '../../src/infrastructure/persistence/drizzle/attachment.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGeneralModerationRepository } from '../../src/infrastructure/persistence/drizzle/general-moderation.repository'
import { DrizzleGeneralModerationDecisionRepository } from '../../src/infrastructure/persistence/drizzle/general-moderation-decision.repository'
import { readGeneralActivityForSubjects } from '../../src/infrastructure/persistence/drizzle/general-subject-activity.reader'
import { withGeneralHubOperation } from '../../src/infrastructure/persistence/drizzle/general-subject-context'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import { DrizzleReactionRepository } from '../../src/infrastructure/persistence/drizzle/reaction.repository'
import { DrizzleReadStateRepository } from '../../src/infrastructure/persistence/drizzle/read-state.repository'
import {
  channels,
  generalContentSubjects,
  generalModerationDecisions,
  generalModerationOutbox,
  moderationActions,
  mutesBans,
  reactions,
  readState,
  reports,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

const baseUrl = process.env.HUB_GENERAL_TEST_DATABASE_URL
// Prova SQL real; não afirma que os dois UUIDs classificam identidade no Auth.
// RED histórico: a implementação anterior descartava a prova explícita antes do efeito.
describe.skipIf(!baseUrl)('consumidores gerais Hub: namespace físico e cerca terminal', () => {
  let connection: DbConnection
  let admin: ReturnType<typeof postgres>
  const databaseName = `p102_hub_general_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Informe base loopback descartável')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Loopback required')
    admin = postgres(url.toString(), { max: 1 })
    await admin.unsafe(`create database "${databaseName}"`)
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin) {
      await admin.unsafe(`drop database if exists "${databaseName}"`)
      await admin.end({ timeout: 5 })
    }
  })
  async function fixture() {
    const spaceId = randomUUID(),
      channelId = randomUUID(),
      threadId = randomUUID(),
      same = randomUUID(),
      now = new Date()
    await connection.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'SQL geral',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Geral',
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(threads).values({
      id: threadId,
      channelId,
      authorId: randomUUID(),
      title: 'Alvo público',
      slug: threadId,
      body: 'Conteúdo',
      createdAt: now,
      lastActivityAt: now,
    })
    return { same, channelId, threadId, now }
  }
  test('conta e perfil de UUID igual precisam manter duas reações independentes', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      repo = new DrizzleReactionRepository(connection.db)
    await repo.add(
      'thread',
      f.threadId,
      f.same,
      '👍',
      f.now,
      { kind: 'channel', channelId: f.channelId },
      ids.adult(),
    )
    await repo.add(
      'thread',
      f.threadId,
      f.same,
      '👍',
      f.now,
      { kind: 'channel', channelId: f.channelId },
      ids.child(),
    )
    expect(
      (await connection.db.select().from(reactions).where(eq(reactions.targetId, f.threadId)))
        .length,
    ).toBe(2)
  })
  test('conta e perfil de UUID igual precisam manter duas marcas de leitura independentes', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      repo = new DrizzleReadStateRepository(connection.db)
    await repo.markSeen(f.same, f.channelId, f.now, ids.adult())
    await repo.markSeen(f.same, f.channelId, new Date(f.now.getTime() + 1000), ids.child())
    expect(
      (await connection.db.select().from(readState).where(eq(readState.channelId, f.channelId)))
        .length,
    ).toBe(2)
  })
  test('reação nova depois do recibo terminal adulto não pode recriar estado', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      repo = new DrizzleReactionRepository(connection.db)
    // O predicado de writers lê a existência deste recibo; não é um propósito Auth de purga.
    await connection.db.execute(
      sql`insert into hub.adult_removal_peer_receipts(operation_id,target_account_id,purpose_hash,request_hash,record,receipt_hash,completed_at) values (${randomUUID()}::uuid,${f.same}::uuid,'proof','proof','{}'::jsonb,'proof',now())`,
    )
    const error = await repo
      .add(
        'thread',
        f.threadId,
        f.same,
        '👍',
        f.now,
        { kind: 'channel', channelId: f.channelId },
        ids.adult(),
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error).toBeInstanceOf(Error)
    expect(
      (await connection.db.select().from(reactions).where(eq(reactions.targetId, f.threadId)))
        .length,
    ).toBe(0)
  })
  test('autoria e pendentes distinguem conta/perfil iguais sem adotar o tópico público legado', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      repo = new DrizzleGeneralThreadRepository(connection.db),
      adult = ids.adult(),
      child = ids.child()
    const create = (context: typeof adult, title: string) =>
      repo.createThread({
        context,
        id: randomUUID(),
        channelId: f.channelId,
        authorId: f.same,
        authorAccountId: context.kind === 'adult_account' ? f.same : ids.creator,
        authorDisplayName: null,
        authorPublic: false,
        title,
        slug: randomUUID(),
        body: title,
        status: 'pending',
        attachmentIds: [],
        now: f.now,
      })
    const adultPost = await create(adult, 'Somente adulto'),
      childPost = await create(child, 'Somente perfil')
    const page = await repo.listThreads(f.channelId, {
      context: child,
      viewerId: f.same,
      includeAllPending: false,
      cursor: null,
      limit: 20,
    })
    expect(page.items.map((row) => row.id)).toContain(childPost.id)
    expect(page.items.map((row) => row.id)).not.toContain(adultPost.id)
    expect((await repo.findThreadById(f.threadId, child))?.authorSubject).toBeNull()
    expect((await repo.findThreadById(childPost.id, child))?.authorSubject).toMatchObject({
      subjectKind: 'learner_profile',
      creatorAccountSnapshotId: ids.creator,
    })
    const denied = await repo
      .updateThread({ ...adultPost, body: 'Não pertence ao perfil' }, child)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(denied).toBeInstanceOf(Error)
    expect((await repo.findThreadById(adultPost.id, adult))?.body).toBe('Somente adulto')
  })
  test('cerca do criador não apaga identidade infantil; anexo do adultoUUIDigual não pode ser consumido pelo perfil', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      repo = new DrizzleGeneralThreadRepository(connection.db),
      files = new DrizzleAttachmentRepository(connection.db),
      adult = ids.adult(),
      child = ids.child()
    await connection.db.execute(
      sql`insert into hub.account_deletion_fences(account_id) values(${ids.creator}::uuid)`,
    )
    const file = await files.create({
      context: adult,
      id: randomUUID(),
      ownerId: f.same,
      kind: 'image',
      storageRef: 'r2ugc:opaque-test-key',
      mime: 'image/png',
      sizeBytes: 10,
      originalName: 'desenho.png',
      now: f.now,
    })
    const input = {
      context: child,
      id: randomUUID(),
      channelId: f.channelId,
      authorId: f.same,
      authorAccountId: ids.creator,
      authorDisplayName: null,
      authorPublic: false,
      title: 'Perfil preservado',
      slug: randomUUID(),
      body: 'Construção infantil',
      status: 'pending' as const,
      attachmentIds: [file.id],
      now: f.now,
    }
    const denied = await repo.createThread(input).then(
      () => null,
      (error: unknown) => error,
    )
    expect(denied).toBeInstanceOf(Error)
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, input.id))).length,
    ).toBe(0)
    expect(
      (
        await connection.db
          .select()
          .from(generalContentSubjects)
          .where(eq(generalContentSubjects.targetId, input.id))
      ).length,
    ).toBe(0)
    expect((await files.findById(file.id, adult))?.status).toBe('pending_upload')
    const own = await repo.createThread({ ...input, id: randomUUID(), attachmentIds: [] })
    expect(own.authorSubject).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: f.same,
      creatorAccountSnapshotId: ids.creator,
    })
  })
  test('a janela original expira durante a espera da trava e reverte conteúdo e binding', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      context = ids.child(),
      repo = new DrizzleGeneralThreadRepository(connection.db),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      id = randomUUID()
    const blocker = connection.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${f.same}`},0))`,
      )
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = repo
      .createThread({
        context,
        id,
        channelId: f.channelId,
        authorId: f.same,
        authorAccountId: ids.creator,
        authorDisplayName: null,
        authorPublic: false,
        title: 'Atrasado',
        slug: randomUUID(),
        body: 'Não pode gravar',
        status: 'pending',
        attachmentIds: [],
        now: f.now,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    try {
      let blocked = false
      for (let i = 0; i < 200; i++) {
        const waiters = await connection.db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and cardinality(pg_blocking_pids(pid))>0 and query like '%pg_advisory_xact_lock%'`,
        )
        if (waiters.length) {
          blocked = true
          break
        }
        await Bun.sleep(5)
      }
      expect(blocked).toBe(true)
      ids.setTime(ids.started + 2000)
    } finally {
      release.resolve()
      await blocker
    }
    expect(await pending).toBeInstanceOf(Error)
    expect((await connection.db.select().from(threads).where(eq(threads.id, id))).length).toBe(0)
    expect(
      (
        await connection.db
          .select()
          .from(generalContentSubjects)
          .where(eq(generalContentSubjects.targetId, id))
      ).length,
    ).toBe(0)
  })

  async function moderationFixture() {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      child = ids.child(),
      staffIds = hubGeneralIdentityFixture(),
      staff = staffIds.adult('admin'),
      repo = new DrizzleGeneralThreadRepository(connection.db)
    const thread = await repo.createThread({
      context: child,
      id: randomUUID(),
      channelId: f.channelId,
      authorId: f.same,
      authorAccountId: ids.creator,
      authorDisplayName: null,
      authorPublic: false,
      title: 'Contribuição',
      slug: randomUUID(),
      body: 'Fato privado do autor',
      status: 'pending',
      attachmentIds: [],
      now: f.now,
    })
    const target = {
        subject: hubSubjectSnapshot(child),
        active: true,
        checkedAt: child.checkedAt,
        validUntil: child.validUntil,
        assertCurrent: child.assertCurrent,
      },
      command = GeneralModerationCommandSchema.parse({
        operationId: randomUUID(),
        targetType: 'thread',
        targetId: thread.id,
        expectedVersion: 0,
        action: 'approve',
        reason: null,
        moderatorName: null,
        appealId: null,
        expectedChannelId: f.channelId,
      })
    return {
      ...f,
      ids,
      child,
      staff,
      thread,
      target,
      command,
      decisions: new DrizzleGeneralModerationDecisionRepository(connection.db),
    }
  }
  test('aprovação aceita grava status+auditoria+recibo+evento atomicamente e replay não duplica', async () => {
    const f = await moderationFixture()
    const first = await f.decisions.decide(f.staff, f.target, f.command, f.now)
    expect(first).toMatchObject({ targetId: f.thread.id, status: 'visible', version: 1 })
    expect(await f.decisions.decide(f.staff, f.target, f.command, f.now)).toEqual(first)
    const events = await connection.db
      .select()
      .from(generalModerationOutbox)
      .where(eq(generalModerationOutbox.decisionId, f.command.operationId))
    expect(events).toHaveLength(1)
    expect(events[0]?.payload).toMatchObject({
      kind: 'community_contribution',
      subject: { subjectKind: 'learner_profile', creatorAccountSnapshotId: f.ids.creator },
      contentId: f.thread.id,
    })
    expect(JSON.stringify(events)).not.toContain(
      f.child.actor.kind === 'learner_profile' ? f.child.actor.actor.sessionId : 'unreachable',
    )
    expect(
      (
        await connection.db
          .select()
          .from(moderationActions)
          .where(eq(moderationActions.id, f.command.operationId))
      ).length,
    ).toBe(1)
    const conflicting = await f.decisions
      .decide(f.staff, f.target, { ...f.command, reason: 'Comando alterado' }, f.now)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(conflicting).toBeInstanceOf(Error)
  })
  test('falha ao gravar evento privado reverte decisão inteira e não expõe SQL/corpo', async () => {
    const f = await moderationFixture()
    await connection.db.execute(
      sql`create function hub.qa_general_outbox_fail() returns trigger language plpgsql as $$ begin raise exception 'Fato privado do autor: %',NEW.payload; end $$`,
    )
    await connection.db.execute(
      sql`create trigger qa_general_outbox_fail before insert on hub.general_moderation_outbox for each row execute function hub.qa_general_outbox_fail()`,
    )
    let error: unknown
    try {
      error = await f.decisions.decide(f.staff, f.target, f.command, f.now).then(
        () => null,
        (error: unknown) => error,
      )
    } finally {
      await connection.db.execute(
        sql`drop trigger qa_general_outbox_fail on hub.general_moderation_outbox`,
      )
      await connection.db.execute(sql`drop function hub.qa_general_outbox_fail()`)
    }
    expect(error).toBeInstanceOf(Error)
    expect(String(error)).not.toContain('Fato privado do autor')
    expect(String(error)).not.toContain('insert into')
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, f.thread.id)))[0],
    ).toMatchObject({ status: 'pending', version: 0 })
    expect(
      (
        await connection.db
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, f.command.operationId))
      ).length,
    ).toBe(0)
    expect(
      (
        await connection.db
          .select()
          .from(moderationActions)
          .where(eq(moderationActions.id, f.command.operationId))
      ).length,
    ).toBe(0)
    expect(
      (
        await connection.db
          .select()
          .from(generalModerationOutbox)
          .where(eq(generalModerationOutbox.decisionId, f.command.operationId))
      ).length,
    ).toBe(0)
  })

  test('equipe atual oculta um alvo legado concreto sem atribuir autor ou gerar efeito privado', async () => {
    const f = await fixture(),
      operator = hubGeneralIdentityFixture().adult('admin'),
      decisions = new DrizzleGeneralModerationDecisionRepository(connection.db),
      command = GeneralModerationCommandSchema.parse({
        operationId: randomUUID(),
        targetType: 'thread',
        targetId: f.threadId,
        expectedVersion: 0,
        action: 'hide',
        reason: 'Segurança do espaço',
        moderatorName: null,
        appealId: null,
        expectedChannelId: f.channelId,
      })
    const result = await decisions.decide(operator, null, command, f.now)
    expect(result).toMatchObject({ status: 'hidden', legacyState: 'classification_pending' })
    expect(
      (
        await connection.db
          .select()
          .from(generalModerationDecisions)
          .where(eq(generalModerationDecisions.id, command.operationId))
      )[0]?.subject,
    ).toBeNull()
    expect(
      (
        await connection.db
          .select()
          .from(generalContentSubjects)
          .where(eq(generalContentSubjects.targetId, f.threadId))
      ).length,
    ).toBe(0)
    expect(
      (
        await connection.db
          .select()
          .from(generalModerationOutbox)
          .where(eq(generalModerationOutbox.decisionId, command.operationId))
      ).length,
    ).toBe(0)
    const prohibited = await decisions
      .decide(
        operator,
        null,
        { ...command, operationId: randomUUID(), action: 'approve', expectedVersion: 1 },
        f.now,
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(prohibited).toBeInstanceOf(Error)
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, f.threadId)))[0]?.status,
    ).toBe('hidden')
    const invalidDbDecision = await connection.db
      .insert(generalModerationDecisions)
      .values({
        id: randomUUID(),
        moderatorId: operator.authorizerAccountId,
        targetType: 'thread',
        targetId: f.threadId,
        expectedVersion: 1,
        action: 'approve',
        subject: null,
        legacyState: 'classification_pending',
        commandHash: '0'.repeat(64),
        result: { ...result, operationId: randomUUID(), status: 'visible' },
        createdAt: f.now,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(invalidDbDecision).toBeInstanceOf(Error)
    const child = hubGeneralIdentityFixture().child(),
      subject = hubSubjectSnapshot(child),
      payload = {
        kind: 'mural_moderation_message' as const,
        subject,
        contentId: f.threadId,
        channelId: f.channelId,
        transitionId: command.operationId,
        reason: 'Não pode sair',
        title: 'Legado',
        moderatorName: null,
      }
    const invalidOutbox = await connection.db
      .insert(generalModerationOutbox)
      .values({
        id: randomUUID(),
        decisionId: command.operationId,
        decisionAction: 'hide',
        subject,
        payload,
        payloadHash: '0'.repeat(64),
        nextAttemptAt: f.now,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(invalidOutbox).toBeInstanceOf(Error)
    expect(
      (
        await connection.db
          .select()
          .from(generalModerationOutbox)
          .where(eq(generalModerationOutbox.decisionId, command.operationId))
      ).length,
    ).toBe(0)
  })
  test('restrição e visto de moderação separam adulto/perfil iguais; ban legado ambíguo não é ignorado', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      adult = ids.adult(),
      child = ids.child(),
      staff = hubGeneralIdentityFixture().adult('admin'),
      decisions = new DrizzleGeneralModerationDecisionRepository(connection.db),
      moderation = new DrizzleGeneralModerationRepository(connection.db)
    const target = (context: typeof adult) => ({
      subject: hubSubjectSnapshot(context),
      active: true,
      checkedAt: context.checkedAt,
      validUntil: context.validUntil,
      assertCurrent: context.assertCurrent,
    })
    const command = (context: typeof adult) =>
      GeneralRestrictionCommandSchema.parse({
        operationId: randomUUID(),
        action: 'apply',
        restriction: 'ban',
        subject:
          context.identity.kind === 'adult_account'
            ? { kind: 'adult_account', accountId: f.same }
            : { kind: 'learner_profile', profileId: f.same },
        spaceId: awaitedSpace,
        channelId: f.channelId,
        expiresAt: null,
        reason: 'Regra explícita',
      })
    const [channel] = await connection.db
      .select()
      .from(channels)
      .where(eq(channels.id, f.channelId))
    if (!channel) throw new Error('Canal ausente')
    const awaitedSpace = channel.spaceId
    const adultCommand = command(adult),
      childCommand = command(child)
    await decisions.restrict(staff, target(adult), adultCommand, f.now)
    await decisions.restrict(staff, target(child), childCommand, f.now)
    expect(
      (await connection.db.select().from(mutesBans).where(eq(mutesBans.spaceId, channel.spaceId)))
        .length,
    ).toBe(2)
    expect(
      (await moderation.findActiveForUser(f.same, channel.spaceId, f.channelId, f.now, child))?.id,
    ).toBe(childCommand.operationId)
    await decisions.restrict(
      staff,
      target(adult),
      { ...adultCommand, operationId: randomUUID(), action: 'remove' },
      f.now,
    )
    expect(
      await moderation.findActiveForUser(f.same, channel.spaceId, f.channelId, f.now, adult),
    ).toBeNull()
    expect(
      (await moderation.findActiveForUser(f.same, channel.spaceId, f.channelId, f.now, child))?.id,
    ).toBe(childCommand.operationId)
    await moderation.markModerationSeen(f.same, f.now, adult)
    expect(await moderation.getModerationSeenAt(f.same, child)).toBeNull()
    await connection.db.insert(mutesBans).values({
      id: randomUUID(),
      userId: f.same,
      spaceId: channel.spaceId,
      channelId: null,
      kind: 'ban',
      expiresAt: null,
      reason: 'Legado sem prova',
      createdBy: staff.authorizerAccountId,
      createdAt: f.now,
    })
    const unknown = await moderation
      .findActiveForUser(f.same, channel.spaceId, f.channelId, f.now, child)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(unknown).toBeInstanceOf(Error)
  })

  async function waitForBlocked(fragment: string) {
    for (let i = 0; i < 200; i++) {
      const rows = await connection.db.execute(
        sql`select 1 from pg_stat_activity where datname=current_database() and cardinality(pg_blocking_pids(pid))>0 and query ilike ${`%${fragment}%`}`,
      )
      if (rows.length) return
      await Bun.sleep(5)
    }
    throw Error('A espera real da trava não foi observada.')
  }
  for (const first of ['writer', 'ban'] as const)
    test(`restrição e participação serializam na mesma trava: ${first} primeiro`, async () => {
      const f = await fixture(),
        ids = hubGeneralIdentityFixture(f.same),
        child = ids.child(),
        staff = hubGeneralIdentityFixture().adult('admin'),
        repo = new DrizzleGeneralThreadRepository(connection.db),
        decisions = new DrizzleGeneralModerationDecisionRepository(connection.db),
        [channel] = await connection.db.select().from(channels).where(eq(channels.id, f.channelId))
      if (!channel) throw Error('Canal ausente')
      const input = {
          context: child,
          id: randomUUID(),
          channelId: f.channelId,
          authorId: f.same,
          authorAccountId: ids.creator,
          authorDisplayName: null,
          authorPublic: false,
          title: 'Participação',
          slug: randomUUID(),
          body: 'Meu projeto',
          status: 'visible' as const,
          attachmentIds: [],
          now: f.now,
        },
        target = {
          subject: hubSubjectSnapshot(child),
          active: true,
          checkedAt: child.checkedAt,
          validUntil: child.validUntil,
          assertCurrent: child.assertCurrent,
        },
        command = GeneralRestrictionCommandSchema.parse({
          operationId: randomUUID(),
          action: 'apply',
          restriction: 'ban',
          subject: { kind: 'learner_profile', profileId: f.same },
          spaceId: channel.spaceId,
          channelId: f.channelId,
          expiresAt: null,
          reason: 'Conferência',
        })
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        blocker = connection.db.transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('qa-general-restriction-order',0))`,
          )
          entered.resolve()
          await release.promise
        })
      await entered.promise
      await connection.db.execute(
        sql`create function hub.qa_general_restriction_gate() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('qa-general-restriction-order',0));return NEW;end $$`,
      )
      if (first === 'writer')
        await connection.db.execute(
          sql`create trigger qa_general_restriction_gate before insert on hub.threads for each row execute function hub.qa_general_restriction_gate()`,
        )
      else
        await connection.db.execute(
          sql`create trigger qa_general_restriction_gate before insert on hub.mutes_bans for each row execute function hub.qa_general_restriction_gate()`,
        )
      const write = () =>
          repo.createThread(input).then(
            (value) => ({ ok: true, value }),
            (error: unknown) => ({ ok: false, error }),
          ),
        ban = () => decisions.restrict(staff, target, command, f.now)
      let firstOperation: ReturnType<typeof write> | ReturnType<typeof ban> | undefined,
        secondOperation: ReturnType<typeof write> | ReturnType<typeof ban> | undefined
      try {
        firstOperation = first === 'writer' ? write() : ban()
        await waitForBlocked(
          first === 'writer' ? 'insert into "hub"."threads"' : 'insert into "hub"."mutes_bans"',
        )
        secondOperation = first === 'writer' ? ban() : write()
        await waitForBlocked('pg_advisory_xact_lock')
      } finally {
        release.resolve()
        await blocker
        await Promise.allSettled([firstOperation, secondOperation])
        await connection.db.execute(sql`drop function hub.qa_general_restriction_gate() cascade`)
      }
      expect(
        (await connection.db.select().from(mutesBans).where(eq(mutesBans.id, command.operationId)))
          .length,
      ).toBe(1)
      expect(
        (await connection.db.select().from(threads).where(eq(threads.id, input.id))).length,
      ).toBe(first === 'writer' ? 1 : 0)
      expect(
        await repo.createThread({ ...input, id: randomUUID() }).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'USER_BANNED' })
    })
  test('prazo financeiro menor estreita a TX já aberta para a operação, sem renovar os2s Auth', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      source = ids.child(),
      operation = beginHubOperationAccess(source),
      context = operation.context,
      request = HubAccessCheckRequestSchema.parse({
        purpose: 'hub_access_check_v1',
        actor: source.actor,
        courseRefs: [],
        communityRefs: [],
      }),
      scope = ResolvedHubAccessCheckSchema.parse({
        state: 'resolved',
        request,
        identity: source.identity,
        generationCreatedAt: source.generationCreatedAt,
        authorizerAccountId: source.authorizerAccountId,
        currentRole: source.currentRole,
        authorizationVersion: source.authorizationVersion,
        currentUserVersion: source.currentUserVersion,
        financialOrigin: source.financialOrigin,
        access: {
          liveMural: 'unavailable',
          granted: [],
          communities: [],
          hasMaster: false,
          hasMasterKids: false,
          clube: true,
          fullPlan: true,
          familyTier: null,
        },
        checkedAt: new Date(ids.started).toISOString(),
        validUntil: new Date(ids.started + 250).toISOString(),
      })
    operation.access.accept({
      scope,
      assertCurrent() {
        const at = ids.clock().getTime()
        if (at >= Date.parse(scope.validUntil)) throw Error('Recurso expirou')
        return at
      },
    })
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = connection.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:learner_profile:${f.same}`},0))`,
        )
        entered.resolve()
        await release.promise
      }),
      id = randomUUID()
    await entered.promise
    const pending = new DrizzleGeneralThreadRepository(connection.db)
      .createThread({
        context,
        id,
        channelId: f.channelId,
        authorId: f.same,
        authorAccountId: ids.creator,
        authorDisplayName: null,
        authorPublic: false,
        title: 'Expirado',
        slug: randomUUID(),
        body: 'Não gravar',
        status: 'pending',
        attachmentIds: [],
        now: f.now,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    try {
      await waitForBlocked('pg_advisory_xact_lock')
      ids.setTime(ids.started + 250)
    } finally {
      release.resolve()
      await blocker
    }
    expect(await pending).toBeInstanceOf(Error)
    expect(source.assertCurrent()).toBe(ids.started + 250)
    expect((await connection.db.select().from(threads).where(eq(threads.id, id))).length).toBe(0)
  })
  test('agregado qualificado não mistura UUID adulto/perfil nem adota legado sem binding', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      adult = ids.adult(),
      child = ids.child(),
      repo = new DrizzleGeneralThreadRepository(connection.db)
    for (const context of [adult, child])
      await repo.createThread({
        context,
        id: randomUUID(),
        channelId: f.channelId,
        authorId: f.same,
        authorAccountId: hubSubjectSnapshot(context).creatorAccountSnapshotId,
        authorDisplayName: null,
        authorPublic: false,
        title: 'Qualificado',
        slug: randomUUID(),
        body: 'Construção',
        status: 'visible',
        attachmentIds: [],
        now: f.now,
      })
    await connection.db.insert(threads).values({
      id: randomUUID(),
      channelId: f.channelId,
      authorId: f.same,
      title: 'Legado',
      slug: randomUUID(),
      body: 'Não classificar porUUID',
      status: 'visible',
      createdAt: f.now,
      lastActivityAt: f.now,
    })
    const subjects = [hubSubjectSnapshot(adult), hubSubjectSnapshot(child)],
      rows = await withGeneralHubOperation(connection.db, adult, f.same, (scope) =>
        readGeneralActivityForSubjects(scope, subjects),
      )
    expect(
      rows.map((row) => ({
        kind: row.subject.subjectKind,
        count: row.clubThreads,
        legacy: row.legacyState,
      })),
    ).toEqual([
      { kind: 'adult_account', count: 1, legacy: 'classification_pending' },
      { kind: 'learner_profile', count: 1, legacy: 'classification_pending' },
    ])
  })
  test('filaSZ filtra instituição antesLIMIT/count e a decisão não transforma adminSZ em equipeinstitucional', async () => {
    const local = await moderationFixture(),
      institutional = await moderationFixture(),
      [channel] = await connection.db
        .select()
        .from(channels)
        .where(eq(channels.id, institutional.thread.channelId))
    if (!channel) throw Error('Canal ausente')
    await connection.db
      .update(spaces)
      .set({
        wallKind: 'instituicao',
        institutionId: randomUUID(),
        institutionKind: 'escola',
        institutionName: 'Instituição privada',
        institutionStatus: 'em_uso',
        institutionSyncVersion: 1,
      })
      .where(eq(spaces.id, channel.spaceId))
    const reader = new DrizzleGeneralModerationRepository(connection.db),
      page = await reader.listPending({ limit: 100, offset: 0 }, local.staff)
    expect(page.items.some((row) => row.id === local.thread.id)).toBe(true)
    expect(page.items.some((row) => row.id === institutional.thread.id)).toBe(false)
    expect(
      await institutional.decisions
        .decide(institutional.staff, institutional.target, institutional.command, institutional.now)
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(HubInstitutionAuthorityUnavailableError)
    expect(
      (await connection.db.select().from(threads).where(eq(threads.id, institutional.thread.id)))[0]
        ?.status,
    ).toBe('pending')
  })

  test('hide confirmado após precheck impede reação/denúncia na releituraSQL; crosslink não abre mural institucional', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same),
      child = ids.child(),
      repo = new DrizzleGeneralThreadRepository(connection.db),
      reaction = new DrizzleReactionRepository(connection.db),
      moderation = new DrizzleGeneralModerationRepository(connection.db),
      [channel] = await connection.db.select().from(channels).where(eq(channels.id, f.channelId))
    if (!channel) throw Error('Canal ausente')
    expect((await repo.findThreadById(f.threadId, child))?.status).toBe('visible')
    await connection.db.update(threads).set({ status: 'hidden' }).where(eq(threads.id, f.threadId))
    expect(
      await reaction
        .add(
          'thread',
          f.threadId,
          f.same,
          '👍',
          f.now,
          { kind: 'channel', channelId: f.channelId },
          child,
        )
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toMatchObject({ code: 'THREAD_NOT_FOUND' })
    expect(
      await moderation
        .createReport({
          context: child,
          targetType: 'thread',
          targetId: f.threadId,
          spaceId: channel.spaceId,
          expectedChannelId: f.channelId,
          spaceAudience: 'kids',
          reporterId: f.same,
          reporterAccountId: ids.creator,
          reporterDisplayName: null,
          reason: 'Não tenho acesso ao alvo',
          now: f.now,
        })
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toMatchObject({ code: 'THREAD_NOT_FOUND' })
    expect(
      (await connection.db.select().from(reactions).where(eq(reactions.targetId, f.threadId)))
        .length,
    ).toBe(0)
    expect(
      (await connection.db.select().from(reports).where(eq(reports.targetId, f.threadId))).length,
    ).toBe(0)
    const playId = randomUUID()
    await connection.db
      .update(threads)
      .set({ status: 'visible', isShowcase: true, playId })
      .where(eq(threads.id, f.threadId))
    expect((await repo.hasVisibleShowcasePlayId(playId, false, 'kids', child)).visible).toBe(true)
    await connection.db
      .update(spaces)
      .set({
        wallKind: 'instituicao',
        institutionId: randomUUID(),
        institutionKind: 'escola',
        institutionName: 'Espaço privado',
        institutionStatus: 'em_uso',
        institutionSyncVersion: 1,
      })
      .where(eq(spaces.id, channel.spaceId))
    expect((await repo.hasVisibleShowcasePlayId(playId, false, 'kids', child)).visible).toBe(false)
  })
  test('perfil institucional resgatado conserva origem em reação, leitura e autoria; NULL de outra origem não passa', async () => {
    const f = await fixture(),
      ids = hubGeneralIdentityFixture(f.same, { allocated: true }),
      context = ids.child()
    const reactionsRepo = new DrizzleReactionRepository(connection.db),
      reads = new DrizzleReadStateRepository(connection.db),
      posts = new DrizzleGeneralThreadRepository(connection.db)
    await reactionsRepo.add(
      'thread',
      f.threadId,
      f.same,
      '👍',
      f.now,
      { kind: 'channel', channelId: f.channelId },
      context,
    )
    await reads.markSeen(f.same, f.channelId, f.now, context)
    expect(
      (await reads.lastSeen(f.same, [f.channelId], context)).get(f.channelId)?.toISOString(),
    ).toBe(f.now.toISOString())
    const post = await posts.createThread({
      context,
      id: randomUUID(),
      channelId: f.channelId,
      authorId: f.same,
      authorAccountId: null,
      authorDisplayName: null,
      authorPublic: false,
      title: 'Minha criação',
      slug: randomUUID(),
      body: 'Preservada',
      status: 'pending',
      attachmentIds: [],
      now: f.now,
    })
    expect((await posts.findThreadById(post.id, context))?.authorSubject).toMatchObject({
      creatorAccountSnapshotId: null,
      provenance: { kind: 'institution' },
    })
    const changed = hubGeneralIdentityFixture(f.same, { allocated: true }).child()
    await expect(reads.lastSeen(f.same, [f.channelId], changed)).rejects.toBeInstanceOf(Error)
    await expect(
      reactionsRepo.add(
        'thread',
        f.threadId,
        f.same,
        '👍',
        f.now,
        { kind: 'channel', channelId: f.channelId },
        changed,
      ),
    ).rejects.toBeInstanceOf(Error)
    expect(
      await reactionsRepo.remove(
        'thread',
        f.threadId,
        f.same,
        '👍',
        { kind: 'channel', channelId: f.channelId },
        context,
      ),
    ).toBe(true)
  })
})
