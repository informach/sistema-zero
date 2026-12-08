/** SQL real; simula somente o resultado incerto do DELETE, sem acessar R2. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { assertCanonicalCreationObjectsPromotable } from '../../src/infrastructure/persistence/drizzle/canonical-creation-object-state'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { DrizzleCanonicalLearningCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-creations.repository'
import {
  learningCreations,
  learningMoldaObjects,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { simulateCanonicalCreationSource } from '../support/creation-source-mode-fixture'
import { insertFreeToolLicenseFixture } from '../support/free-tool-license-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import {
  numberedAcceptanceFixture,
  numberedProofFixture,
} from '../support/numbered-creation-intent-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('objeto reclamado nunca volta a ser promovível', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Virada, lote V5: o gravador canônico da família e do adulto só grava com a fonte virada.
    await simulateCanonicalCreationSource(database.connection)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('ACK perdido e fail reabrem retry, mas não a promoção da reserva numerada antiga', async () => {
    const db = database.connection.db,
      profileId = randomUUID(),
      creatorAccountSnapshotId = randomUUID(),
      authorizerAccountId = randomUUID(),
      familyId = randomUUID(),
      payer = randomUUID(),
      itemId = randomUUID(),
      start = Date.parse('2027-05-01T12:00:00.000Z')
    let now = start
    const clock = () => new Date(now),
      context = () =>
        learningCreationContextFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId,
          authorizerAccountId,
          familyId,
          financialOriginAccountId: payer,
          clock,
          authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        }),
      creations = new DrizzleCanonicalLearningCreationsRepository(db, clock),
      retirement = new DrizzleCanonicalCreationRetirementRepository(db, clock),
      limits = { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 }
    await insertFreeToolLicenseFixture(db, { payer, ref: 'molda', at: clock() })
    const reservation = await creations.reserve(context(), {
      tool: 'molda',
      itemId,
      name: 'Modelo preservado',
      kind: 'model',
      itemUpdatedAt: clock(),
      bytes: 20,
      thumb: null,
      baseRevision: 0,
      formatVersion: 1,
      limits,
      numberedIntent: numberedAcceptanceFixture(),
    })
    if (!reservation.ok) throw new Error('A reserva válida foi recusada.')
    // Avança além do PUT e da graça; a intenção pendente não é referência publicada.
    now += 3_600_000
    const job = await retirement.claim(clock(), new Date(now - 600_000))
    if (!job) throw new Error('Limpeza vencida ausente.')
    expect(job.tool).toBe('molda')
    expect(job.subject).toEqual({ kind: 'learner_profile', profileId, creatorAccountSnapshotId })
    expect(await retirement.fail(job, clock())).toBe(true)
    const [released] = await db.select().from(learningMoldaObjects)
    expect(released?.lockedAt).toBeNull()
    expect(released?.attempts).toBe(1)
    // DELETE pode ter ocorrido; uma nova sessão não pode ressuscitar a referência apagada.
    const denied = await db
      .transaction((tx) =>
        assertCanonicalCreationObjectsPromotable(tx, {
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId },
          tool: 'molda',
          objectKeys: [job.objectKey],
          beforeSql: async () => {},
        }),
      )
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(denied).toMatchObject({ code: 'CREATION_OBJECT_NOT_PROMOTABLE' })
    const rejected = await creations
      .commit(context(), {
        tool: 'molda',
        itemId,
        revision: reservation.revision,
        limits,
        numberedProof: numberedProofFixture(reservation),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(rejected).toMatchObject({ code: 'LEARNING_IDENTITY_UNAVAILABLE' })
    const [unpublished] = await db
      .select()
      .from(learningCreations)
      .where(eq(learningCreations.itemId, itemId))
    expect(unpublished?.revision).toBe(0)
    expect(unpublished?.storageRef).toBeNull()
    // A cerca monotônica não impede a próxima tentativa da própria limpeza.
    const retry = await retirement.claim(clock(), new Date(now - 600_000))
    if (!retry) throw new Error('Retry da limpeza foi perdido.')
    expect(retry.jobId).toBe(job.jobId)
    expect(retry.lease.attempt).toBe(2)
    await retirement.confirm(retry, clock())
    expect(await db.select().from(learningMoldaObjects)).toHaveLength(0)
  })
})
