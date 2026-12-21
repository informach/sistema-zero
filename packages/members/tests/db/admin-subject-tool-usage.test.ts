import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { DrizzleAdminSubjectToolUsageReader } from '../../src/infrastructure/persistence/drizzle/admin-subject-tool-usage.reader'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-plan.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { bindNewLearningCreation } from '../../src/infrastructure/persistence/drizzle/learning-creation-context'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  creations,
  learningCreations,
  pensaProjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** SQL real, fontes de autoridade sintéticas declaradas. O probe real separado não usa estes envelopes. */
describe.skipIf(!accessRightsDatabaseUrl)('uso administrativo por sujeito — fatos locais', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  async function fixture() {
    const f = adminLearningInspectionFixture(),
      subject = f.frame.request.subject
    if (subject.kind !== 'learner_profile') throw new Error('fixture')
    const profileId = subject.profileId,
      db = database.connection.db
    await db
      .insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: f.creator, createdAt: f.clock() })
    const identity = {
      kind: 'learner_profile' as const,
      profileId,
      creatorAccountSnapshotId: f.creator,
    }
    const reader = new DrizzleAdminSubjectToolUsageReader(db, f.clock)
    async function row(
      owner: LearningStorageIdentity,
      itemId: string,
      opts: { bound?: boolean; kind?: string; storageRef?: string | null; deleted?: boolean } = {},
    ) {
      const userId = owner.kind === 'adult_account' ? owner.accountId : owner.profileId,
        accountId =
          owner.kind === 'adult_account' ? owner.accountId : owner.creatorAccountSnapshotId
      if (accountId === null) throw new Error('Esta prova de histórico V1 exige criador real.')
      await db.transaction(async (tx) => {
        if (opts.bound !== false)
          await bindNewLearningCreation(tx, owner, { tool: 'pinta', itemId }, f.clock())
        await tx.insert(creations).values({
          id: randomUUID(),
          userId,
          accountId,
          audience: owner.kind === 'adult_account' ? 'adult' : 'kids',
          tool: 'pinta',
          itemId,
          kind: opts.kind ?? 'pixel-sprite',
          name: 'Obra privada',
          itemUpdatedAt: f.clock(),
          createdAt: f.clock(),
          syncedAt: f.clock(),
          storageRef:
            opts.storageRef === undefined ? 'r2ugc:confirmed-metadata-fixture' : opts.storageRef,
          deletedAt: opts.deleted ? f.clock() : null,
          bytes: 1,
        })
      })
    }
    return { ...f, identity, profileId, db, reader, row }
  }
  test('ausência comprovada é zero; Pensa não qualificado é pendência sem projetos inventados', async () => {
    const f = await fixture()
    const empty = await f.reader.read(f.frame)
    expect(empty.pinta).toMatchObject({ drawings: 0, deliveries: 0 })
    expect(empty.states.pinta).toBe('known')
    await f.db.insert(pensaProjects).values({
      id: randomUUID(),
      userId: f.profileId,
      accountId: f.creator,
      audience: 'kids',
      kind: 'game',
      name: 'Legado não atribuído',
      status: 'active',
      createdAt: f.clock(),
      updatedAt: f.clock(),
    })
    const pending = await f.reader.read(f.frame)
    expect(pending.pensa).toBeNull()
    expect(pending.states.pensa).toBe('classification_pending')
  })
  test('conta/perfil de UUID igual têm contagens próprias eA removido não remove fatos infantis', async () => {
    const f = await fixture()
    await f.row(f.identity, 'child')
    await f.row({ kind: 'adult_account', accountId: f.profileId }, 'adult-1')
    await f.row({ kind: 'adult_account', accountId: f.profileId }, 'adult-2')
    await f.db.insert(accountDeletionFences).values({ accountId: f.creator, createdAt: f.clock() })
    expect((await f.reader.read(f.frame)).pinta?.drawings).toBe(1)
    const adult = adminLearningInspectionFixture({ kind: 'adult_account', accountId: f.profileId })
    expect((await f.reader.read(adult.frame)).pinta?.drawings).toBe(2)
  })
  test('somente paleta exata e criações vivas confirmadas; item sem binding não vira zero conhecido', async () => {
    const f = await fixture()
    await f.row(f.identity, 'sz-pinta-palettes', { bound: false, kind: 'palette-library' })
    await f.row(f.identity, 'deleted', { bound: false, deleted: true })
    await f.row(f.identity, 'reservation', { bound: false, storageRef: null })
    await f.row(f.identity, 'normal')
    await f.row(f.identity, 'partial-kind', { kind: 'palette-library' })
    expect((await f.reader.read(f.frame)).pinta?.drawings).toBe(2)
    await f.row(f.identity, 'unclassified', { bound: false })
    const pending = await f.reader.read(f.frame)
    expect(pending.pinta).toBeNull()
    expect(pending.states.pinta).toBe('classification_pending')
  })
  test('store canônico preparado não ativa leitura nem se soma ao V1 por existência', async () => {
    const f = await fixture()
    await insertCreationSubjectGenerationFixture(f.db, {
      identity: f.identity,
      authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
      acceptedAt: f.clock(),
    })
    await f.db.insert(learningCreations).values({
      id: randomUUID(),
      subjectKind: 'learner_profile',
      userId: f.profileId,
      accountId: f.creator,
      audience: 'kids',
      tool: 'pinta',
      itemId: 'prepared',
      name: 'Preparado',
      kind: 'pixel-sprite',
      itemUpdatedAt: f.clock(),
      storageRef: 'r2ugc:prepared-fixture',
      bytes: 1,
      createdAt: f.clock(),
      syncedAt: f.clock(),
    })
    const view = await f.reader.read(f.frame)
    expect(view.pinta).toBeNull()
    expect(view.states.pinta).toBe('classification_pending')
  })
  test('janela original expira durante bloqueio SQL real e nenhum dado tardio é devolvido', async () => {
    const f = await fixture(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await f.row(f.identity, 'guarded')
    const blocker = f.db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.creations in access exclusive mode`)
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const reading = f.reader.read(f.frame).then(
      (value) => ({ ok: true, value }),
      (error: unknown) => ({ ok: false, error }),
    )
    try {
      let observed = false
      const end = Date.now() + 1500
      while (Date.now() < end) {
        const [state] = await f.db.execute<{ blocked: boolean }>(
          sql`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%"members"."creations"%') as blocked`,
        )
        if (state?.blocked) {
          observed = true
          break
        }
        await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(observed).toBe(true)
      f.setTime(f.at + 2000)
    } finally {
      release.resolve()
      await blocker
    }
    expect((await reading).ok).toBe(false)
  })
  test('revisão histórica real atribui adulto em Kids sem adotar perfil igual', async () => {
    const f = await fixture(),
      shared = f.profileId
    // Linha física Kids é apenas fixture de metadata histórica; nenhum upload/R2 é alegado.
    await f.db.insert(creations).values({
      id: randomUUID(),
      userId: shared,
      accountId: shared,
      audience: 'kids',
      tool: 'pinta',
      itemId: 'adult-history',
      name: 'Histórico',
      kind: 'pixel-sprite',
      itemUpdatedAt: f.clock(),
      storageRef: 'r2ugc:history-fixture',
      bytes: 1,
      createdAt: f.clock(),
      syncedAt: f.clock(),
    })
    const facts: HistoryIdentityRecord = {
      id: shared,
      account: {
        id: shared,
        createdAt: '2020-01-01T00:00:00.123456Z',
        status: 'active',
        version: 1,
        removalMarked: false,
      },
      profile: {
        id: shared,
        recordCreatorAccountId: f.creator,
        createdAt: '2020-01-01T00:00:00.123456Z',
        status: 'active',
        detailsVersion: 1,
      },
      creation: null,
    }
    const actor = {
        userId: f.frame.request.actor.userId,
        sessionId: f.frame.request.actor.sessionId,
      },
      request = { actor, ids: [shared] },
      now = f.clock()
    const proof = {
      startedAt: now.getTime(),
      expectedRequest: request,
      inspection: HistoryIdentityInspectionSchema.parse({
        request,
        operator: {
          state: 'resolved',
          request: { actor, action: 'manage' },
          role: 'admin',
          userVersion: 1,
          checkedAt: now.toISOString(),
          validUntil: new Date(now.getTime() + 2000).toISOString(),
        },
        records: [facts],
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
      }),
    }
    const plans = new DrizzleCreationHistoryPlanRepository(f.db, f.clock),
      classifier = new DrizzleCreationHistoryClassificationRepository(f.db, f.clock),
      source = new DrizzleCreationSourceRepository(f.db, f.clock)
    const plan = await plans.capture(proof, { id: randomUUID(), after: null, limit: 200 })
    const item = plan.plan.items.find(
      (item) => item.key.userId === shared && item.key.scopeRef === 'adult-history',
    )
    if (!item) throw new Error('Histórico precisa ser capturado')
    await source.freeze(proof, { id: randomUUID(), action: 'freeze', expectedVersion: 0 })
    await classifier.classify(proof, {
      id: randomUUID(),
      planId: plan.plan.id,
      key: item.key,
      expectedSourceHash: item.sourceHash,
      expectedIdentityHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
      expectedHeadId: null,
      decision: {
        kind: 'assign',
        subject: { kind: 'adult_account', accountId: shared },
        review: {
          kind: 'operator_attestation',
          reference: 'Fixture de decisão explícita por chave real',
          sha256: 'a'.repeat(64),
        },
      },
    })
    const adult = adminLearningInspectionFixture({ kind: 'adult_account', accountId: shared })
    const local = createDbConnection(database.url, { max: 1 })
    try {
      await local.sql`set time zone 'America/Sao_Paulo'`
      const reader = new DrizzleAdminSubjectToolUsageReader(local.db, f.clock)
      expect((await reader.read(adult.frame)).pinta?.drawings).toBe(1)
      expect((await reader.read(f.frame)).pinta?.drawings).toBe(0)
      const [session] = await local.sql`select current_setting('TimeZone') as zone`
      expect(session?.zone).toBe('America/Sao_Paulo')
    } finally {
      await local.close()
    }
  })
})
