import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRecord,
  ConversationDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleRequest,
  LearningEventProfileLifecycle,
} from '@sistemazero/core/learning-identity'
import {
  canonicalConversationDeliveryLifecycle,
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
  StaffRecipientDirectoryRecord,
} from '@sistemazero/core/staff'
import { canonicalStaffRecipientDirectorySnapshot } from '@sistemazero/core/staff'
import { eq, inArray } from 'drizzle-orm'
import postgres from 'postgres'
import { KidsJourneyQueryService } from '../../src/application/kids-journey/kids-journey-query.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { ConversationDeliveryLifecycleUnavailableError } from '../../src/domain/conversations/conversation-delivery-lifecycle'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import type {
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastProfile,
} from '../../src/domain/conversations/system-team-broadcast'
import { SystemTeamBroadcastConflictError } from '../../src/domain/conversations/system-team-broadcast'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../src/domain/learning/learning-event-lifecycle'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../../src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleBroadcastEligibilityReader } from '../../src/infrastructure/persistence/drizzle/broadcast-eligibility.reader'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleLearningLiveLessonReader } from '../../src/infrastructure/persistence/drizzle/learning-live-lesson.reader'
import {
  accountDeletionFences,
  systemTeamBroadcasts as broadcasts,
  canonicalLearnerProfiles,
  learningConversationMessages,
  learningConversations,
  systemTeamBroadcastRecipients as recipients,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSystemTeamBroadcastRepository } from '../../src/infrastructure/persistence/drizzle/system-team-broadcast.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import {
  openKidsJourneyTestDatabase,
  waitForKidsJourneyTestDatabaseDisconnect,
} from './kids-journey-database'

const source = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !source)
  throw new Error('URL SQL familiar obrigatória.')
if (source) {
  const url = new URL(source)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(url.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const name = `kids_journey_broadcast_${randomUUID().replaceAll('-', '')}`,
  base = Date.parse('2026-12-01T00:00:00Z'),
  owned = new Set<string>()
let connection: DbConnection | undefined, databaseUrl: string | undefined
function db() {
  if (!connection) throw new Error('Banco ausente.')
  return connection
}
async function rejected(work: () => Promise<unknown>) {
  try {
    await work()
  } catch (cause) {
    return cause
  }
  throw new Error('Deveria recusar.')
}
describe.skipIf(!source)('envios duráveis por perfil no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!source) throw new Error('URL ausente.')
    const url = new URL(source)
    url.pathname = `/${name}`
    databaseUrl = url.toString()
    connection = await openKidsJourneyTestDatabase(databaseUrl)
    await activateEmptyConversationSourceFixture(connection.db, () => new Date(base))
  }, 60_000)
  afterEach(async () => {
    if (owned.size)
      await db()
        .db.delete(broadcasts)
        .where(inArray(broadcasts.id, [...owned]))
    owned.clear()
  })
  afterAll(async () => {
    await connection?.close()
    if (!databaseUrl || !source) return
    await waitForKidsJourneyTestDatabaseDisconnect(databaseUrl)
    const url = new URL(source)
    url.pathname = '/postgres'
    const admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    try {
      if (!/^kids_journey_broadcast_[0-9a-f]{32}$/.test(name)) throw new Error('Nome inválido.')
      await admin.unsafe(`drop database "${name}"`)
    } finally {
      await admin.end()
    }
  })
  async function fixture(count = 1, clockInput?: () => Date, sealedCount?: number) {
    let time = base
    const clock = clockInput ?? (() => new Date(time)),
      actor = { userId: randomUUID(), sessionId: randomUUID() },
      profiles: (SystemTeamBroadcastProfile & { creatorAccountSnapshotId: string })[] = Array.from(
        { length: count },
        () =>
          ({
            profileId: randomUUID(),
            creatorAccountSnapshotId: randomUUID(),
            status: 'active',
            admissionState: 'ready',
            detailsVersion: 1,
            createdAt: '2026-11-29T00:00:00.123456Z',
            custody: { kind: 'family_account', familyId: randomUUID() },
          }) satisfies SystemTeamBroadcastProfile,
      ),
      command: PrepareSystemTeamBroadcast = {
        id: randomUUID(),
        title: 'Encontro de criadores',
        body: 'Vamos construir uma ideia?',
        authorName: 'Equipe Sistema Zero',
        audience: { kind: 'kids' },
      },
      repo = new DrizzleSystemTeamBroadcastRepository(db().db, clock)
    profiles.sort((a, b) => a.profileId.localeCompare(b.profileId))
    if (sealedCount !== undefined)
      command.selection = {
        profileIds: profiles.slice(0, sealedCount).map((profile) => profile.profileId),
      }
    owned.add(command.id)
    await db()
      .db.insert(canonicalLearnerProfiles)
      .values(
        profiles.map((profile) => ({
          profileId: profile.profileId,
          creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
          createdAt: new Date(base),
        })),
      )
    const registrations = new Map<string, LearningEventProfileLifecycle['registrationKind']>(),
      eventRequests: LearningEventDeliveryLifecycleRequest[] = []
    let eventLifetime = 2000,
      eventIdentityDrift = false,
      eventOperationDrift = false
    const eventLifecycle = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: 'http://auth.fixture.test',
      internalToken: 'labelled-protocol-fixture',
      clock,
      async fetchImpl(_url, init) {
        const request = LearningEventDeliveryLifecycleRequestSchema.parse(
          typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        )
        eventRequests.push(request)
        const records = request.subjects.map((subject) => {
            if (subject.kind !== 'learner_profile')
              throw new Error('Broadcast não pede sujeito adulto')
            const profile = profiles.find((profile) => profile.profileId === subject.profileId)
            return {
              kind: 'learner_profile' as const,
              profileId: subject.profileId,
              profile: profile
                ? {
                    ...structuredClone(profile),
                    creatorAccountSnapshotId: eventIdentityDrift
                      ? randomUUID()
                      : profile.creatorAccountSnapshotId,
                    registrationKind: profile.custody
                      ? 'custody'
                      : (registrations.get(profile.profileId) ?? 'unproven'),
                  }
                : null,
            }
          }),
          replyRequest = eventOperationDrift ? { ...request, operationId: randomUUID() } : request
        return Response.json(
          LearningEventDeliveryLifecycleSchema.parse({
            source: 'auth-learning-event-delivery-lifecycle-v1',
            request: replyRequest,
            records,
            checkedAt: clock().toISOString(),
            validUntil: new Date(clock().getTime() + eventLifetime).toISOString(),
            snapshotHash: sha256Hex(
              canonicalLearningEventDeliveryLifecycle({ request: replyRequest, records }),
            ),
          }),
        )
      },
    })
    const rights = new DrizzleAccessRightsRepository(db().db),
      eligibilityDependencies = {
        db: db().db,
        rights,
        courses: new DrizzleCourseRepository(db().db),
        journey: new KidsJourneyQueryService(new DrizzleKidsJourneyRepository(db().db)),
        live: new DrizzleLearningLiveLessonReader(db().db),
        clock,
        eventLifecycle,
      },
      eligibility = new DrizzleBroadcastEligibilityReader(eligibilityDependencies)
    const issuedSources: AccessSourceCommand[] = []
    for (const profile of profiles) {
      const source = { kind: 'manual' as const, id: randomUUID(), version: 1 },
        beneficiary = { kind: 'profile' as const, profileId: profile.profileId }
      const issued: AccessSourceCommand = {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'journey', audience: 'kids' },
            actions: ['read'],
            startsAt: new Date(base - 1000).toISOString(),
            endsAt: null,
            policyVersion: 'broadcast-sql-fixture-v1',
            status: 'active',
          },
        ],
      }
      issuedSources.push(issued)
      await rights.applySource(issued, clock())
    }
    const deliver = async (
      facts: ConversationDeliveryLifecycle,
      request: ConversationDeliveryLifecycleRequest,
    ) =>
      repo.deliver(
        facts,
        request,
        await eligibility.read(
          { broadcastId: command.id, audience: command.audience, profileIds: request.profileIds },
          { kind: 'delivery', lifecycle: facts },
        ),
      )
    const proof = (
      action: ResolvedStaffConversationAuthorization['request']['action'] = 'manage',
    ): ResolvedStaffConversationAuthorization => ({
      state: 'resolved',
      request: { actor, action },
      role: 'staff',
      userVersion: 0,
      checkedAt: clock().toISOString(),
      validUntil: new Date(clock().getTime() + 2000).toISOString(),
    })
    const directory = (selected = profiles): StaffRecipientDirectory => {
      const records: StaffRecipientDirectoryRecord[] = selected.map((profile) => ({
          profileId: profile.profileId,
          profile: {
            ...structuredClone(profile),
            displayName: `Criador ${profile.profileId}`,
            familyState: profile.custody?.kind === 'family_account' ? 'active' : null,
          },
        })),
        page = { total: records.length, nextCursor: null }
      return {
        source: 'staff-recipient-directory-v1',
        request: { actor, query: { kind: 'select', profileIds: selected.map((p) => p.profileId) } },
        operator: proof('read'),
        records,
        page,
        snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
      }
    }
    const append = async (selected = profiles) => {
      const source = directory(selected),
        commandInput = {
          broadcastId: command.id,
          profileIds: selected.map((profile) => profile.profileId),
        }
      return repo.append(
        source,
        commandInput,
        command.selection
          ? await eligibility.read(
              {
                broadcastId: command.id,
                audience: command.audience,
                profileIds: commandInput.profileIds,
              },
              { kind: 'selection', actor, directory: source },
            )
          : undefined,
        command.selection ? proof() : undefined,
      )
    }
    const request: ConversationDeliveryLifecycleRequest = {
      purpose: 'conversation_delivery',
      operationId: command.id,
      profileIds: profiles.map((p) => p.profileId),
    }
    const facts = (
      selected: ConversationDeliveryLifecycleRecord[] = profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      req = request,
      lifetime = 2000,
    ) => ({
      source: 'auth-conversation-delivery-lifecycle-v1' as const,
      request: structuredClone(req),
      records: selected,
      checkedAt: clock().toISOString(),
      validUntil: new Date(clock().getTime() + lifetime).toISOString(),
      snapshotHash: sha256Hex(
        canonicalConversationDeliveryLifecycle({ request: req, records: selected }),
      ),
    })
    const confirm = async () => {
      const preview = await repo.preview(proof('read'), command.id),
        confirmation = {
          broadcastId: command.id,
          expectedManifestHash: preview.manifestHash,
          expectedRecipients: preview.recipients,
        }
      await repo.confirm(proof(), confirmation)
      return confirmation
    }
    await repo.prepare(proof(), command)
    return {
      actor,
      profiles,
      command,
      repo,
      deliver,
      rights,
      issuedSources,
      eligibility,
      registrations,
      eventRequests,
      setEventLifetime: (value: number) => {
        eventLifetime = value
      },
      driftEventIdentity: () => {
        eventIdentityDrift = true
      },
      driftEventOperation: () => {
        eventOperationDrift = true
      },
      proof,
      directory,
      append,
      request,
      facts,
      confirm,
      clock,
      setTime: (next: number) => {
        time = next
      },
    }
  }
  const first = <T>(items: T[]) => {
    const item = items[0]
    if (!item) throw new Error('Fixture ausente.')
    return item
  }
  const targets = (id: string) =>
    db()
      .db.select()
      .from(recipients)
      .where(eq(recipients.broadcastId, id))
      .orderBy(recipients.profileId)

  test('privado legado confirmado: seleção e envio usam fato Auth próprio sem inventar custódia', async () => {
    const f = await fixture(1, undefined, 1),
      profile = first(f.profiles)
    profile.custody = null
    f.registrations.set(profile.profileId, 'legacy_private')
    await f.append()
    expect(f.eventRequests).toHaveLength(1)
    const snapshot = first(await targets(f.command.id)).profileSnapshot
    expect(snapshot.custody).toBeNull()
    await f.confirm()
    expect(await f.deliver(f.facts(), f.request)).toEqual([
      { profileId: profile.profileId, status: 'delivered', reason: null },
    ])
    expect(f.eventRequests).toHaveLength(2)
    expect(
      first(
        await db()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.broadcastId, f.command.id)),
      ),
    ).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: profile.profileId,
      creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
    })
  })
  test('privado sem prova de registro não entra na seleção; licença forjada não substitui a fonte', async () => {
    const f = await fixture(1, undefined, 1),
      profile = first(f.profiles)
    profile.custody = null
    const directory = f.directory(),
      requestLicense = {
        broadcastId: f.command.id,
        audience: f.command.audience,
        profileIds: [profile.profileId],
      },
      license = await f.eligibility.read(requestLicense, {
        kind: 'selection',
        actor: f.actor,
        directory,
      })
    expect(first(license.records).state).toBe('not_applicable')
    expect(
      await rejected(() =>
        f.repo.append(
          directory,
          { broadcastId: f.command.id, profileIds: [profile.profileId] },
          { ...license, records: [{ profileId: profile.profileId, state: 'eligible' }] },
          f.proof(),
        ),
      ),
    ).toBeDefined()
    expect(await targets(f.command.id)).toHaveLength(0)
  })
  test('guarda passada ou criador indisponível não autorizam nova entrega privada; recibo já aceito permanece histórico', async () => {
    const f = await fixture(1, undefined, 1),
      profile = first(f.profiles)
    profile.custody = null
    f.registrations.set(profile.profileId, 'legacy_private')
    await f.append()
    await f.confirm()
    // O novo produtor Auth informa unproven nos dois casos; não inferimos a causa por UUID/role.
    f.registrations.set(profile.profileId, 'unproven')
    expect(await rejected(() => f.deliver(f.facts(), f.request))).toBeDefined()
    expect(first(await targets(f.command.id)).status).toBe('pending')
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.broadcastId, f.command.id)),
    ).toHaveLength(0)
    f.registrations.set(profile.profileId, 'legacy_private')
    const accepted = await f.deliver(f.facts(), f.request)
    f.registrations.set(profile.profileId, 'unproven')
    expect(await f.deliver(f.facts(), f.request)).toEqual(accepted)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, first(await targets(f.command.id)).messageId)),
    ).toHaveLength(1)
  })
  test('fatos privados de outra operação ou de outra origem não são adotados', async () => {
    for (const drift of ['identity', 'operation'] as const) {
      const f = await fixture(1, undefined, 1),
        profile = first(f.profiles)
      profile.custody = null
      f.registrations.set(profile.profileId, 'legacy_private')
      if (drift === 'identity') f.driftEventIdentity()
      else f.driftEventOperation()
      expect(await rejected(() => f.append())).toBeDefined()
      expect(await targets(f.command.id)).toHaveLength(0)
    }
  })
  test('custódia adquirida depois da confirmação não é adotada como a origem privada antiga', async () => {
    const f = await fixture(1, undefined, 1),
      profile = first(f.profiles)
    profile.custody = null
    f.registrations.set(profile.profileId, 'legacy_private')
    await f.append()
    await f.confirm()
    profile.custody = { kind: 'family_account', familyId: randomUUID() }
    expect(await f.deliver(f.facts(), f.request)).toEqual([
      { profileId: profile.profileId, status: 'cancelled', reason: 'custody_changed' },
    ])
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.broadcastId, f.command.id)),
    ).toHaveLength(0)
  })
  test('janela factual privada vence sob lock real: seleção e entrega revertem sem renovar', async () => {
    for (const stage of ['selection', 'delivery'] as const) {
      const f = await fixture(1, undefined, 1),
        profile = first(f.profiles)
      profile.custody = null
      f.registrations.set(profile.profileId, 'legacy_private')
      if (stage === 'delivery') {
        await f.append()
        await f.confirm()
      }
      f.setEventLifetime(100)
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      const blocker = db().sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${f.actor.userId}`},0))`
        entered.resolve()
        await release.promise
      })
      await entered.promise
      const operation = rejected(() =>
        stage === 'selection' ? f.append() : f.deliver(f.facts(), f.request),
      )
      let blocked = false
      try {
        for (let round = 0; round < 100; round++) {
          const [observed] = await db().sql<
            { present: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and cardinality(pg_blocking_pids(pid))>0) as present`
          if (observed?.present) {
            blocked = true
            break
          }
        }
        expect(blocked).toBe(true)
        f.setTime(base + 101)
      } finally {
        release.resolve()
        await blocker
      }
      expect(await operation).toBeDefined()
      const rows = await targets(f.command.id)
      expect(rows).toHaveLength(stage === 'selection' ? 0 : 1)
      if (stage === 'delivery') expect(first(rows).status).toBe('pending')
      expect(
        await db()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.broadcastId, f.command.id)),
      ).toHaveLength(0)
    }
  })
  test('rascunho e prévia não enviam; propósito confirmado corresponde ao manifesto observado', async () => {
    const f = await fixture(),
      empty = await f.repo.preview(f.proof('read'), f.command.id)
    expect(empty).toMatchObject({
      state: 'draft',
      recipients: 0,
      pending: 0,
      delivered: 0,
      read: 0,
    })
    expect(await f.repo.pending()).toBeNull()
    await f.append()
    expect(await rejected(() => f.deliver(f.facts(), f.request))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    const c = await f.confirm()
    expect((await f.repo.preview(f.proof('read'), f.command.id)).manifestHash).toBe(
      c.expectedManifestHash,
    )
    const [result] = await f.deliver(f.facts(), f.request)
    expect(result).toMatchObject({
      profileId: first(f.profiles).profileId,
      status: 'delivered',
      reason: null,
    })
    const row = first(await targets(f.command.id)),
      message = first(
        await db()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.id, row.messageId)),
      )
    expect(message).toMatchObject({
      sequence: 1,
      authorRole: 'teacher',
      authorId: f.actor.userId,
      body: f.command.body,
      request: {
        purpose: 'system_team_broadcast_delivery_v1',
        broadcastId: f.command.id,
        profileId: row.profileId,
        messageId: row.messageId,
      },
    })
    expect((await f.repo.preview(f.proof('read'), f.command.id)).delivered).toBe(1)
  })
  test('seleção selada exige todos os destinatários e nunca permite ampliar a coorte', async () => {
    const f = await fixture(3, undefined, 2),
      allowed = f.profiles.slice(0, 2)
    await f.append(allowed.slice(0, 1))
    expect(await rejected(() => f.confirm())).toBeInstanceOf(SystemTeamBroadcastConflictError)
    expect(await rejected(() => f.append(f.profiles.slice(2)))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(await targets(f.command.id)).toHaveLength(1)
    await f.append(allowed.slice(1))
    await f.confirm()
    const request = { ...f.request, profileIds: allowed.map((profile) => profile.profileId) },
      records = allowed.map((profile) => ({ profileId: profile.profileId, profile }))
    expect((await f.deliver(f.facts(records, request), request)).map((row) => row.status)).toEqual([
      'delivered',
      'delivered',
    ])
    expect(await targets(f.command.id)).toHaveLength(2)
  })

  test('fim positivo da licença após confirmar cancela apenas esse destinatário e não envia mensagem', async () => {
    const f = await fixture(2, undefined, 2)
    await f.append()
    await f.confirm()
    const source = f.issuedSources[0]
    if (!source) throw new Error('Fonte esperada')
    await f.rights.applySource(
      {
        ...source,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...source.source, version: 2 },
        state: 'revoked',
        endCause: 'commercial_end',
        grants: [],
      },
      f.clock(),
    )
    const result = await f.deliver(f.facts(), f.request)
    expect(result).toEqual([
      { profileId: first(f.profiles).profileId, status: 'cancelled', reason: 'license_ended' },
      { profileId: first(f.profiles.slice(1)).profileId, status: 'delivered', reason: null },
    ])
    const selected = await targets(f.command.id),
      canceled = first(selected)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, canceled.messageId)),
    ).toHaveLength(0)
    expect((await targets(f.command.id)).filter((row) => row.status === 'delivered')).toHaveLength(
      1,
    )
  })

  test('nonce captura comando completo e ator; ação, confirmação desatualizada e contagem incorreta são recusadas', async () => {
    const f = await fixture()
    await f.append()
    await f.repo.prepare(f.proof(), structuredClone(f.command))
    for (const command of [
      { ...f.command, body: 'Outro' },
      { ...f.command, authorName: 'Outra' },
      {
        ...f.command,
        audience: { kind: 'student' as const, profileId: first(f.profiles).profileId },
      },
    ])
      expect(await rejected(() => f.repo.prepare(f.proof(), command))).toBeInstanceOf(
        SystemTeamBroadcastConflictError,
      )
    expect(
      await rejected(() =>
        f.repo.prepare(
          {
            ...f.proof(),
            request: { actor: { userId: randomUUID(), sessionId: randomUUID() }, action: 'manage' },
          },
          f.command,
        ),
      ),
    ).toBeInstanceOf(SystemTeamBroadcastConflictError)
    const p = await f.repo.preview(f.proof('read'), f.command.id)
    for (const cmd of [
      { broadcastId: f.command.id, expectedManifestHash: 'a'.repeat(64), expectedRecipients: 1 },
      { broadcastId: f.command.id, expectedManifestHash: p.manifestHash, expectedRecipients: 2 },
    ])
      expect(await rejected(() => f.repo.confirm(f.proof(), cmd))).toBeInstanceOf(
        SystemTeamBroadcastConflictError,
      )
    expect(
      await rejected(() =>
        f.repo.confirm(f.proof('read'), {
          broadcastId: f.command.id,
          expectedManifestHash: p.manifestHash,
          expectedRecipients: 1,
        }),
      ),
    ).toBeDefined()
    expect((await f.repo.preview(f.proof('read'), f.command.id)).state).toBe('draft')
  })
  test('seleção aditiva não limita público a50 e processa dois lotes sem duplicar', async () => {
    const f = await fixture(55)
    await f.append(f.profiles.slice(0, 50))
    await f.append(f.profiles.slice(50))
    await f.append(f.profiles.slice(0, 50))
    await f.confirm()
    const a = await f.repo.pending()
    if (!a) throw new Error('Lote ausente.')
    expect(a.profileIds).toHaveLength(50)
    const records = f.profiles
      .filter((p) => a.profileIds.includes(p.profileId))
      .map((profile) => ({ profileId: profile.profileId, profile }))
    expect(await f.deliver(f.facts(records, a), a)).toHaveLength(50)
    const b = await f.repo.pending()
    if (!b) throw new Error('Segundo lote ausente.')
    expect(b.profileIds).toHaveLength(5)
    await f.deliver(
      f.facts(
        f.profiles
          .filter((p) => b.profileIds.includes(p.profileId))
          .map((profile) => ({ profileId: profile.profileId, profile })),
        b,
      ),
      b,
    )
    expect(await f.repo.preview(f.proof('read'), f.command.id)).toMatchObject({
      recipients: 55,
      delivered: 55,
      pending: 0,
    })
    expect(await f.repo.pending()).toBeNull()
  }, 10_000)
  test('criador cercado e conta adulta com UUID do perfil não eliminam a criança independente', async () => {
    const f = await fixture(),
      p = first(f.profiles)
    await db()
      .db.insert(accountDeletionFences)
      .values([
        { accountId: p.creatorAccountSnapshotId, createdAt: new Date(base) },
        { accountId: p.profileId, createdAt: new Date(base) },
      ])
    await f.append()
    await f.confirm()
    expect(await f.deliver(f.facts(), f.request)).toEqual([
      { profileId: p.profileId, status: 'delivered', reason: null },
    ])
    expect(
      first(
        await db()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, first(await targets(f.command.id)).conversationId)),
      ),
    ).toMatchObject({
      subjectKind: 'learner_profile',
      subjectId: p.profileId,
      creatorAccountSnapshotId: p.creatorAccountSnapshotId,
    })
  })
  test('worker usa finalidade confirmada depois de expirar SID; fatos atuais não contêm credencial da equipe', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    f.setTime(base + 60_000)
    expect(JSON.stringify(f.facts())).not.toContain(f.actor.sessionId)
    expect(first(await f.deliver(f.facts(), f.request)).status).toBe('delivered')
  })
  test('dois workers concorrentes e repetição preservam uma só conversa/mensagem', async () => {
    const f = await fixture(3)
    await f.append()
    await f.confirm()
    const originalFacts = f.facts(),
      eligibility = await f.eligibility.read(
        {
          broadcastId: f.command.id,
          audience: f.command.audience,
          profileIds: f.request.profileIds,
        },
        { kind: 'delivery', lifecycle: originalFacts },
      )
    const results = await Promise.all([
      f.deliver(originalFacts, f.request),
      f.repo
        .deliver(
          originalFacts,
          { ...f.request, profileIds: [...f.request.profileIds].reverse() },
          eligibility,
        )
        .catch((cause) => cause),
    ])
    // A response for a different order is not accepted even when all UUIDs match.
    expect(results[1]).toBeInstanceOf(ConversationDeliveryLifecycleUnavailableError)
    const again = await Promise.all([
      f.deliver(f.facts(), f.request),
      f.deliver(f.facts(), f.request),
    ])
    expect(again[0]).toEqual(again[1])
    const selected = await targets(f.command.id)
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(
          inArray(
            learningConversations.id,
            selected.map((t) => t.conversationId),
          ),
        ),
    ).toHaveLength(3)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(
          inArray(
            learningConversationMessages.id,
            selected.map((t) => t.messageId),
          ),
        ),
    ).toHaveLength(3)
  })
  test('lotes inversos com fatos correspondentes serializam locks sem deadlock', async () => {
    const f = await fixture(3)
    await f.append()
    await f.confirm()
    const reverse = { ...f.request, profileIds: [...f.request.profileIds].reverse() },
      records = [...f.profiles]
        .reverse()
        .map((profile) => ({ profileId: profile.profileId, profile }))
    const results = await Promise.all([
      f.deliver(f.facts(), f.request),
      f.deliver(f.facts(records, reverse), reverse),
    ])
    expect(results[0]).toEqual(results[1])
    expect((await targets(f.command.id)).filter((t) => t.status === 'delivered')).toHaveLength(3)
  })
  test('ausência, arquivo, admissão, custódia, origem e tombstone cancelam sem materializar ou enviar', async () => {
    const f = await fixture(7)
    await f.append()
    await f.confirm()
    const records: ConversationDeliveryLifecycleRecord[] = f.profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      [a, b, c, d, e, g, h] = records
    if (!a || !b?.profile || !c?.profile || !d?.profile || !e?.profile || !g || !h)
      throw new Error('Fixtures ausentes.')
    a.profile = null
    b.profile.status = 'archived'
    c.profile.admissionState = 'pending'
    d.profile.custody = { kind: 'family_account', familyId: randomUUID() }
    e.profile.creatorAccountSnapshotId = randomUUID()
    await db()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: new Date(base) })
      .where(eq(canonicalLearnerProfiles.profileId, g.profileId))
    await db()
      .db.delete(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, h.profileId))
    expect((await f.deliver(f.facts(records), f.request)).map((r) => r.reason)).toEqual([
      'profile_missing',
      'profile_archived',
      'admission_pending',
      'custody_changed',
      'identity_changed',
      'profile_erased',
      'profile_erased',
    ])
    const selected = await targets(f.command.id)
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(
          inArray(
            learningConversations.id,
            selected.map((t) => t.conversationId),
          ),
        ),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, h.profileId)),
    ).toHaveLength(0)
  })
  test('manifesto alterado depois da confirmação não vira aprovação de novo destinatário', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await db()
      .db.update(recipients)
      .set({ displayName: 'Destino alterado' })
      .where(eq(recipients.broadcastId, f.command.id))
    expect(await rejected(() => f.deliver(f.facts(), f.request))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(first(await targets(f.command.id)).status).toBe('pending')
  })
  test('colisão em segundo destino reverte a primeira entrega e não adota conversa adulta', async () => {
    const f = await fixture(2)
    await f.append()
    await f.confirm()
    const selected = await targets(f.command.id),
      occupied = selected[1]
    if (!occupied) throw new Error('Segundo destino ausente.')
    const accountId = randomUUID()
    await db()
      .db.insert(learningConversations)
      .values({
        id: occupied.conversationId,
        subjectKind: 'adult_account',
        subjectId: accountId,
        creatorAccountSnapshotId: accountId,
        audience: 'adult',
        scopeKey: 'profile',
        contextType: 'general',
        workflowStatus: 'resolved',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        title: 'Conversa já existente',
        createdAt: new Date(base),
        lastMessageAt: new Date(base),
      })
    expect(await rejected(() => f.deliver(f.facts(), f.request))).toBeDefined()
    expect((await targets(f.command.id)).map((t) => t.status)).toEqual(['pending', 'pending'])
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, first(selected).conversationId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(
          inArray(
            learningConversationMessages.id,
            selected.map((t) => t.messageId),
          ),
        ),
    ).toHaveLength(0)
  })
  test('ACK de confirmação e entrega não recria destino apagado nem perfil terminal', async () => {
    const f = await fixture()
    await f.append()
    const command = await f.confirm()
    await f.deliver(f.facts(), f.request)
    const target = first(await targets(f.command.id))
    await db()
      .db.delete(learningConversations)
      .where(eq(learningConversations.id, target.conversationId))
    await db()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: new Date(base) })
      .where(eq(canonicalLearnerProfiles.profileId, target.profileId))
    await f.repo.confirm(f.proof(), command)
    expect(
      first(await f.deliver(f.facts([{ profileId: target.profileId, profile: null }]), f.request))
        .status,
    ).toBe('delivered')
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, target.conversationId)),
    ).toHaveLength(0)
  })
  test('cancelamento é monotônico e não reabre confirmação nem altera entregas concluídas', async () => {
    const f = await fixture()
    await f.append()
    const command = await f.confirm()
    await f.repo.cancel(f.proof(), f.command.id)
    await f.repo.cancel(f.proof(), f.command.id)
    await f.repo.confirm(f.proof(), command)
    expect(first(await f.deliver(f.facts(), f.request))).toMatchObject({
      status: 'cancelled',
      reason: 'cancelled_by_author',
    })
    expect((await f.repo.preview(f.proof('read'), f.command.id)).state).toBe('cancelled')
    expect(await f.repo.pending()).toBeNull()
  })
  test('leitura é watermark de sequência; timestamps não fabricam leitura', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await f.deliver(f.facts(), f.request)
    const target = first(await targets(f.command.id))
    await db()
      .db.update(learningConversations)
      .set({ studentLastReadAt: new Date(base + 86400_000) })
      .where(eq(learningConversations.id, target.conversationId))
    expect((await f.repo.preview(f.proof('read'), f.command.id)).read).toBe(0)
    await db()
      .db.update(learningConversations)
      .set({ studentReadSequence: 1, studentLastReadAt: new Date(0) })
      .where(eq(learningConversations.id, target.conversationId))
    expect((await f.repo.preview(f.proof('read'), f.command.id)).read).toBe(1)
  })
  test('prévia vencida e conta da equipe removida não confirmam novo propósito', async () => {
    const f = await fixture()
    await f.append()
    f.setTime(base + 30 * 60_000)
    expect(await rejected(() => f.confirm())).toBeInstanceOf(SystemTeamBroadcastConflictError)
    f.setTime(base)
    await db()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.actor.userId, createdAt: new Date(base) })
    expect(await rejected(() => f.confirm())).toBeDefined()
    expect(
      first(await db().db.select().from(broadcasts).where(eq(broadcasts.id, f.command.id))).state,
    ).toBe('draft')
  })
  test('fatos indisponíveis/expirados/trocados deixam pendência sem entrega', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    const facts = f.facts()
    for (const input of [
      { ...facts, snapshotHash: '0'.repeat(64) },
      { ...facts, validUntil: facts.checkedAt },
      { ...facts, request: { ...facts.request, operationId: randomUUID() } },
    ])
      expect(await rejected(() => f.deliver(input, f.request))).toBeInstanceOf(
        ConversationDeliveryLifecycleUnavailableError,
      )
    expect(first(await targets(f.command.id)).status).toBe('pending')
  })
  test('expiração durante UPDATE real do recibo reverte conversa e mensagem já inseridas', async () => {
    const f = await fixture(1, () => new Date())
    await f.append()
    await f.confirm()
    await db().sql.unsafe(`create sequence broadcast_delivery_entered;
      create function members.broadcast_delivery_delay() returns trigger language plpgsql as $$
      begin
        if new.status='delivered' then perform nextval('broadcast_delivery_entered'); perform pg_sleep(0.6); end if;
        return new;
      end $$;
      create trigger broadcast_delivery_delay before update on members.system_team_broadcast_recipients
      for each row execute function members.broadcast_delivery_delay()`)
    let failure: unknown
    try {
      failure = await rejected(() => f.deliver(f.facts(undefined, f.request, 250), f.request))
    } finally {
      await db().sql.unsafe(
        'drop trigger broadcast_delivery_delay on members.system_team_broadcast_recipients; drop function members.broadcast_delivery_delay()',
      )
    }
    expect(failure).toBeInstanceOf(ConversationDeliveryLifecycleUnavailableError)
    const [entered] = await db().sql<
      { is_called: boolean }[]
    >`select is_called from broadcast_delivery_entered`
    expect(entered?.is_called).toBe(true)
    const target = first(await targets(f.command.id))
    expect(target.status).toBe('pending')
    expect(
      await db()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, target.conversationId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, target.messageId)),
    ).toHaveLength(0)
  })
  test('append concorrente repete os mesmos IDs e não altera seleção depois de confirmar', async () => {
    const f = await fixture(2),
      selected = [first(f.profiles)]
    await Promise.all([f.append(selected), f.append(selected)])
    expect(await targets(f.command.id)).toHaveLength(1)
    await f.confirm()
    await f.append(selected)
    expect(await rejected(() => f.append(f.profiles))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(await targets(f.command.id)).toHaveLength(1)
  })
  test('remoção do autor cancela pendência sem usar sua sessão histórica como autorização atual', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await db()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.actor.userId, createdAt: new Date(base) })
    expect(first(await f.deliver(f.facts(), f.request))).toMatchObject({
      status: 'cancelled',
      reason: 'author_removed',
    })
  })
  test('mudança de dados públicos preserva entrega; mudança de microssegundo da origem não reutiliza identidade', async () => {
    const f = await fixture(2)
    await f.append()
    await f.confirm()
    const records = f.profiles.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      a = records[0],
      b = records[1]
    if (!a || !b) throw new Error('Destinos ausentes.')
    a.profile.detailsVersion++
    b.profile.createdAt = '2026-11-29T00:00:00.123457Z'
    expect((await f.deliver(f.facts(records), f.request)).map((row) => row.reason)).toEqual([
      null,
      'identity_changed',
    ])
  })
  test('lista usa cursor UTC6/UUID em empates e não repete ou pula envios', async () => {
    const fixtures = [await fixture(), await fixture(), await fixture()]
    for (const [index, f] of fixtures.entries()) {
      await f.append()
      const at = index === 0 ? '2026-12-01T00:00:00.000001Z' : '2026-12-01T00:00:00.000002Z'
      await db()
        .sql`update members.system_team_broadcasts set created_at=${at}::timestamptz where id=${f.command.id}::uuid`
      f.setTime(base + 1)
      await f.confirm()
    }
    const f = first(fixtures),
      p1 = await f.repo.list(f.proof('read'), { limit: 1 })
    expect(p1.items).toHaveLength(1)
    expect(p1.nextCursor?.createdAt).toBe('2026-12-01T00:00:00.000002Z')
    if (!p1.nextCursor) throw new Error('Cursor ausente.')
    const p2 = await f.repo.list(f.proof('read'), { limit: 1, before: p1.nextCursor })
    if (!p2.nextCursor) throw new Error('Segundo cursor ausente.')
    const p3 = await f.repo.list(f.proof('read'), { limit: 1, before: p2.nextCursor }),
      ties = fixtures
        .slice(1)
        .map((item) => item.command.id)
        .sort()
        .reverse()
    expect([first(p1.items).id, first(p2.items).id, first(p3.items).id]).toEqual([
      ...ties,
      f.command.id,
    ])
    expect(p3.nextCursor).toBeNull()
    expect(first(p3.items).createdAt).toBe('2026-12-01T00:00:00.000001Z')
  })
  test('outra pessoa da equipe lê só envios confirmados; leitura global não autoriza confirmar', async () => {
    const f = await fixture(),
      g = await fixture()
    await f.append()
    await g.append()
    expect(
      (await f.repo.list(f.proof('read'), { state: 'draft' })).items.map((item) => item.id),
    ).toEqual([f.command.id])
    expect(await rejected(() => f.repo.detail(f.proof('read'), g.command.id, {}))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    const confirmation = await g.confirm(),
      detail = await f.repo.detail(f.proof('read'), g.command.id, {})
    expect(detail).toMatchObject({
      isAuthor: false,
      authorId: g.actor.userId,
      body: g.command.body,
      manifestHash: confirmation.expectedManifestHash,
    })
    expect((await f.repo.list(f.proof('read'), {})).items.map((item) => item.id)).toEqual([
      g.command.id,
    ])
    expect(await rejected(() => f.repo.confirm(f.proof(), confirmation))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
  })
  test('detalhe pagina perfis e filtra status sem reduzir resumo/total; DTO não revela custódia/origem/SID', async () => {
    const f = await fixture(5)
    await f.append()
    await f.confirm()
    const selected = f.profiles.slice(0, 4),
      request = { ...f.request, profileIds: selected.map((profile) => profile.profileId) },
      records = selected.map((profile) => ({
        profileId: profile.profileId,
        profile: structuredClone(profile),
      })),
      last = records.at(-1)
    if (!last) throw new Error('Destino ausente.')
    last.profile.status = 'archived'
    await f.deliver(f.facts(records, request), request)
    const all = await targets(f.command.id)
    await db()
      .db.update(learningConversations)
      .set({ studentReadSequence: 1 })
      .where(eq(learningConversations.id, first(all).conversationId))
    const p1 = await f.repo.detail(f.proof('read'), f.command.id, { status: 'delivered', limit: 1 })
    expect(p1).toMatchObject({
      recipients: 5,
      delivered: 3,
      pending: 1,
      cancelled: 1,
      read: 1,
      matchingRecipients: 3,
    })
    expect(first(p1.items)).toMatchObject({
      subject: { kind: 'learner_profile', profileId: first(f.profiles).profileId },
      read: true,
    })
    if (!p1.nextCursor) throw new Error('Cursor ausente.')
    const p2 = await f.repo.detail(f.proof('read'), f.command.id, {
      status: 'delivered',
      after: p1.nextCursor,
      limit: 1,
    })
    expect(p2).toMatchObject({ recipients: 5, delivered: 3, matchingRecipients: 3 })
    expect(first(p2.items).subject.profileId).not.toBe(first(p1.items).subject.profileId)
    const empty = await f.repo.detail(f.proof('read'), f.command.id, {
      status: 'delivered',
      after: 'ffffffff-ffff-4fff-bfff-ffffffffffff',
    })
    expect(empty).toMatchObject({ items: [], matchingRecipients: 3, nextCursor: null })
    const serialized = JSON.stringify(p1)
    for (const forbidden of [
      f.actor.sessionId,
      ...f.profiles.map((profile) => profile.creatorAccountSnapshotId),
      'preparedAuthority',
      'confirmedAuthority',
      'profileSnapshot',
      'custody',
    ])
      expect(serialized).not.toContain(forbidden)
  })
  test('lista/detalhe/prévia compartilham leitura real e GET não materializa identidade apagada', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    await f.deliver(f.facts(), f.request)
    const target = first(await targets(f.command.id))
    await db()
      .db.update(learningConversations)
      .set({ studentReadSequence: 1 })
      .where(eq(learningConversations.id, target.conversationId))
    expect(first((await f.repo.list(f.proof('read'), {})).items).read).toBe(1)
    await db()
      .db.delete(learningConversationMessages)
      .where(eq(learningConversationMessages.id, target.messageId))
    await db()
      .db.delete(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, target.profileId))
    expect((await f.repo.preview(f.proof('read'), f.command.id)).read).toBe(0)
    expect(first((await f.repo.list(f.proof('read'), {})).items).read).toBe(0)
    const detail = await f.repo.detail(f.proof('read'), f.command.id, {})
    expect(detail.read).toBe(0)
    expect(first(detail.items).read).toBe(false)
    expect(
      await db()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, target.profileId)),
    ).toHaveLength(0)
  })
  test('snapshot readonly mantém contagem anterior à mutação concorrente após selecionar cabeçalho', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      blocker = db().sql.begin(async (tx) => {
        await tx`lock table members.system_team_broadcast_recipients in access exclusive mode`
        locked.resolve()
        await release.promise
        await tx`update members.system_team_broadcast_recipients set status='cancelled',cancellation_reason='cancelled_by_author' where broadcast_id=${f.command.id}::uuid`
      })
    await locked.promise
    const read = f.repo.list(f.proof('read'), {})
    let observed = false
    try {
      for (let attempt = 0; attempt < 100; attempt++) {
        const [waiting] = await db().sql<
          { present: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and wait_event_type='Lock' and wait_event='relation' and query like '%broadcast_id%' and query like '%group by%') as present`
        if (waiting?.present) {
          observed = true
          break
        }
        await new Promise((resolve) => setTimeout(resolve, 5))
      }
    } finally {
      release.resolve()
    }
    await blocker
    const result = await read
    expect(observed).toBe(true)
    expect(first(result.items)).toMatchObject({ pending: 1, cancelled: 0 })
    expect(first((await f.repo.list(f.proof('read'), {})).items)).toMatchObject({
      pending: 0,
      cancelled: 1,
    })
  })
  test('consulta recusa prova expirada/cercada e corrupção de ledger sem devolver lista vazia falsa', async () => {
    const f = await fixture()
    await f.append()
    await f.confirm()
    const proof = f.proof('read')
    f.setTime(base + 2000)
    expect(await rejected(() => f.repo.list(proof, {}))).toBeInstanceOf(
      StaffConversationAuthorityUnavailableError,
    )
    f.setTime(base)
    await db()
      .db.update(broadcasts)
      .set({ command: { ...f.command, title: 'Hash inconsistente' } })
      .where(eq(broadcasts.id, f.command.id))
    expect(await rejected(() => f.repo.list(f.proof('read'), {}))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    expect(await rejected(() => f.repo.detail(f.proof('read'), f.command.id, {}))).toBeInstanceOf(
      SystemTeamBroadcastConflictError,
    )
    await db()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.actor.userId, createdAt: new Date(base) })
    expect(await rejected(() => f.repo.list(f.proof('read'), {}))).toBeInstanceOf(ForbiddenError)
    expect(await rejected(() => f.repo.detail(f.proof('read'), f.command.id, {}))).toBeInstanceOf(
      ForbiddenError,
    )
  })
  test('seleção sem prova de registro privado ou canônico real não cria destinatário/perfil', async () => {
    const f = await fixture(),
      p = first(f.profiles)
    p.custody = null
    expect(await rejected(() => f.append())).toBeInstanceOf(
      LearningEventDeliveryLifecycleUnavailableError,
    )
    p.custody = { kind: 'family_account', familyId: randomUUID() }
    await db()
      .db.delete(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, p.profileId))
    expect(await rejected(() => f.append())).toBeDefined()
    expect(await targets(f.command.id)).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, p.profileId)),
    ).toHaveLength(0)
  })
})
