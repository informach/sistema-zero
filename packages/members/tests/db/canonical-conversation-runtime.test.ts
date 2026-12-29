import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type ResolvedStaffConversationAuthorization,
  type StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import { eq } from 'drizzle-orm'
import { ConversationSourceUnavailableError } from '../../src/domain/conversations/conversation-source-control'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { DrizzleLearningConversationRepository } from '../../src/infrastructure/persistence/drizzle/learning-conversation.repository'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  learningConversationMessages,
  learningConversations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffConversationRepository } from '../../src/infrastructure/persistence/drizzle/staff-conversation.repository'
import { DrizzleSystemTeamConversationInboxReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-inbox.reader'
import { DrizzleSystemTeamConversationTargetReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-target.reader'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** External Auth facts are protocol fixtures. Cutover, locks, messages and rollback use real PostgreSQL. */
describe.skipIf(!accessRightsDatabaseUrl)('P1-02: runtime canônico de conversas', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>, legacyRejection: unknown
  const base = Date.parse('2027-01-10T15:00:00Z'),
    clock = () => new Date(base),
    scope = { audience: 'kids' as const, scopeKey: 'profile' }
  const staff = { userId: randomUUID(), sessionId: randomUUID() }
  const proof = (
    action: ResolvedStaffConversationAuthorization['request']['action'] = 'read',
  ): ResolvedStaffConversationAuthorization => ({
    state: 'resolved',
    request: { actor: staff, action },
    role: 'staff',
    userVersion: 1,
    checkedAt: clock().toISOString(),
    validUntil: new Date(base + 2000).toISOString(),
  })
  function child(shared = false) {
    const creator = randomUUID(),
      profileId = shared ? creator : randomUUID(),
      authorizer = randomUUID(),
      sessionId = randomUUID(),
      familyId = randomUUID()
    const context: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor: { userId: authorizer, profileId, sessionId },
        verifiedActor: {
          kind: 'learner',
          actorId: authorizer,
          sessionId,
          effectiveProfileId: profileId,
          familyId,
          supportCaseId: null,
          authorizationVersion: 1,
        },
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
        authorizationVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      },
    }
    return { creator, profileId, context, familyId }
  }
  function directory(c: ReturnType<typeof child>): StaffRecipientDirectory {
    const records = [
        {
          profileId: c.profileId,
          profile: {
            profileId: c.profileId,
            creatorAccountSnapshotId: c.creator,
            displayName: 'Criadora',
            status: 'active' as const,
            admissionState: 'ready' as const,
            detailsVersion: 1,
            createdAt: '2026-11-29T00:00:00.123456Z',
            custody: { kind: 'family_account' as const, familyId: c.familyId },
            familyState: 'active' as const,
          },
        },
      ],
      page = { total: 1, nextCursor: null }
    return {
      source: 'staff-recipient-directory-v1',
      request: { actor: staff, query: { kind: 'select', profileIds: [c.profileId] } },
      operator: proof(),
      records,
      page,
      snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
    }
  }
  const start = (profileId: string) => ({
    id: randomUUID(),
    profileId,
    contextType: 'general' as const,
    contextRef: null,
    metadata: { courseId: null, lessonId: null, title: 'Uma ideia' },
    body: 'Vamos construir?',
    authorName: 'Professora',
  })
  async function failure(work: Promise<unknown>) {
    return work.then(
      () => null,
      (error: unknown) => error,
    )
  }
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const c = child(),
      repo = new DrizzleLearningConversationRepository(database.connection.db, clock)
    legacyRejection = await failure(
      repo.post(
        c.context,
        scope,
        {
          id: randomUUID(),
          target: { kind: 'context', contextType: 'pinta_recovery', contextRef: 'pinta-recovery' },
          body: 'Ajuda',
          spoken: false,
          authorName: null,
          helpContext: null,
        },
        { courseId: null, lessonId: null, title: null },
      ),
    )
    expect(await database.connection.db.select().from(canonicalLearnerProfiles)).toEqual([])
    await activateEmptyConversationSourceFixture(database.connection.db, clock)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('fonte anterior ao corte recusa runtime e desfaz a materialização provisória', () => {
    expect(legacyRejection).toBeInstanceOf(ConversationSourceUnavailableError)
  })
  test('diretório atual inicia uma conversa e nonce concorrente/ACK perdido não duplica mensagem', async () => {
    const c = child(),
      { db } = database.connection,
      repo = new DrizzleStaffConversationRepository(db, clock),
      command = start(c.profileId),
      facts = directory(c)
    const [a, b] = await Promise.all([
      repo.start(proof('reply'), facts, command),
      repo.start(proof('reply'), facts, command),
    ])
    expect([a.state, b.state].sort()).toEqual(['recorded', 'replayed'])
    expect(a.conversationId).toBe(b.conversationId)
    expect(
      await db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, a.conversationId)),
    ).toHaveLength(1)
    expect(
      await failure(repo.start(proof('reply'), facts, { ...command, body: 'Alterado' })),
    ).toBeInstanceOf(LearningConflictError)
    const learner = new DrizzleLearningConversationRepository(db, clock)
    expect(await learner.unreadCount(c.context, scope)).toBe(1)
    await learner.markRead(c.context, scope, a.conversationId)
    expect(await learner.unreadCount(c.context, scope)).toBe(0)
  })
  test('adulto encerrado de UUID igual não apaga nem bloqueia leitura e novas mensagens infantis', async () => {
    const c = child(true),
      { db } = database.connection,
      repo = new DrizzleStaffConversationRepository(db, clock),
      command = start(c.profileId)
    const initial = await repo.start(proof('reply'), directory(c), command)
    await db.insert(accountDeletionFences).values({ accountId: c.creator, createdAt: clock() })
    const learner = new DrizzleLearningConversationRepository(db, clock)
    const reply = await learner.post(
      c.context,
      scope,
      {
        id: randomUUID(),
        target: { kind: 'conversation', conversationId: initial.conversationId },
        body: 'Criei minha versão',
        spoken: false,
        authorName: null,
        helpContext: null,
      },
      { courseId: null, lessonId: null, title: null },
    )
    const targets = new DrizzleSystemTeamConversationTargetReader(db, clock)
    expect(await targets.byId(proof(), reply.conversationId)).toEqual({
      subject: { kind: 'learner_profile', profileId: c.profileId },
      scope,
    })
    const inbox = await new DrizzleSystemTeamConversationInboxReader(db, clock).read(proof(), {
      audience: 'kids',
      subject: { kind: 'learner_profile', profileId: c.profileId },
    })
    expect(inbox).toMatchObject({ total: 1, unreadCount: 1 })
    expect((await learner.read(c.context, scope, reply.conversationId)).messages).toHaveLength(2)
  })
  test('alvo arbitrário e origem infantil divergente recusam sem adotar ou criar cabeçalho', async () => {
    const { db } = database.connection,
      c = child(),
      repo = new DrizzleStaffConversationRepository(db, clock),
      targets = new DrizzleSystemTeamConversationTargetReader(db, clock)
    expect(await failure(targets.byId(proof(), randomUUID()))).toBeInstanceOf(ContentNotFoundError)
    const facts = directory(c)
    const profile = facts.records[0]?.profile
    if (!profile) throw new Error('Fato de perfil ausente na fixture.')
    profile.creatorAccountSnapshotId = randomUUID()
    expect(await failure(repo.start(proof('reply'), facts, start(c.profileId)))).toBeInstanceOf(
      StaffConversationAuthorityUnavailableError,
    )
    expect(
      await db
        .select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toEqual([])
  })
  test('prazo original expira sob lock e desfaz cabeçalho, mensagem e identidade materializada', async () => {
    const c = child(),
      { db, sql } = database.connection,
      held = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    let time = base
    const holder = sql.begin(async (tx) => {
        const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
        if (!session) throw new Error('Barreira sem sessão.')
        await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${c.creator}`},0))`
        held.resolve(session.pid)
        await release.promise
      }),
      blocker = await held.promise
    const writing = new DrizzleStaffConversationRepository(db, () => new Date(time)).start(
        proof('reply'),
        directory(c),
        start(c.profileId),
      ),
      observed = failure(writing)
    try {
      const deadline = performance.now() + 1500
      let blocked = false
      while (performance.now() < deadline) {
        const [state] = await sql<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))) as blocked`
        if (state?.blocked) {
          blocked = true
          break
        }
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(blocked).toBe(true)
      time = base + 2001
      release.resolve()
      await holder
      expect(await observed).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      expect(
        await db
          .select()
          .from(learningConversations)
          .where(eq(learningConversations.subjectId, c.profileId)),
      ).toEqual([])
      expect(
        await db
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
      ).toEqual([])
    } finally {
      release.resolve()
      await Promise.allSettled([holder, observed])
    }
  }, 10_000)
})
