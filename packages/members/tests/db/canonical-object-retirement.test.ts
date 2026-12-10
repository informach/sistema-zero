/** Banco real; os metadados de intenção são sintéticos. Não afirma exclusão real no R2. */
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type CanonicalObjectRetirementJob,
  canonicalCreationObjectKey,
} from '@sistemazero/core/creations/canonical-object-retirement'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import {
  CanonicalRetirementConflictError,
  CanonicalRetirementUnavailableError,
} from '../../src/domain/creations/canonical-retirement.errors'
import { DrizzleCanonicalCreationRetirementRepository } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import { canonicalCreationRetirementReceipts as receipts } from '../../src/infrastructure/persistence/drizzle/canonical-creation-retirement.schema'
import {
  canonicalLearnerProfiles,
  learningCreations,
  pintaCausalObjects as legacyPinta,
  learningMoldaObjects as molda,
  learningPintaCausalObjects as pinta,
  learningStudioSealedObjects as studio,
  learningPintaCausalUnits as units,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-02-03T12:00:00.000Z')
describe.skipIf(!accessRightsDatabaseUrl)('P1-02 U2: limpeza canônica com recibo durável', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
    time = base
  const db = () => database.connection.db,
    clock = () => new Date(time),
    repo = () => new DrizzleCanonicalCreationRetirementRepository(db(), clock)
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  beforeEach(async () => {
    time = base
    await db().execute(sql`truncate members.canonical_creation_retirement_receipts,
      members.learning_pinta_causal_objects,members.learning_studio_sealed_objects,
      members.learning_molda_objects,
      members.learning_creations,members.learning_creation_inventory_floors,
      members.learning_studio_sealed_heads,members.learning_pinta_causal_units,
      members.pinta_causal_objects cascade`)
    // Perfis por DELETE, não TRUNCATE: desde a 0275, `creation_subject_generations` referencia
    // `canonical_learner_profiles`, e o TRUNCATE ... CASCADE alcançaria a geração imutável (o
    // gatilho da 0223 recusa). As gerações destes perfis familiares não prendem a linha.
    await db().execute(sql`delete from members.canonical_learner_profiles`)
  })
  function child(profileId = randomUUID()): LearningStorageIdentity {
    return { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() }
  }
  async function seed(
    subject: LearningStorageIdentity = child(),
    tool: 'pinta' | 'studio' | 'molda' = 'pinta',
    jobId = randomUUID(),
  ) {
    const id = subject.kind === 'adult_account' ? subject.accountId : subject.profileId,
      origin =
        subject.kind === 'adult_account' ? subject.accountId : subject.creatorAccountSnapshotId,
      itemId = 'obra',
      physical = `creations/${subject.kind === 'adult_account' ? 'adult/' : ''}${id}/${tool}/${itemId}/${tool === 'pinta' ? `units/${randomUUID()}/1.sealed.gz` : tool === 'studio' ? `seals/${randomUUID()}/sealed/project.gz` : '1.json.gz'}`,
      objectKey = canonicalCreationObjectKey(subject, physical),
      notBefore = new Date(base - 1000)
    await insertCreationSubjectGenerationFixture(db(), {
      identity: subject,
      authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
      acceptedAt: clock(),
    })
    if (subject.kind === 'learner_profile')
      await db()
        .insert(canonicalLearnerProfiles)
        .values({ profileId: id, creatorAccountSnapshotId: origin, createdAt: clock() })
        .onConflictDoNothing()
    const common = {
      id: jobId,
      subjectKind: subject.kind,
      userId: id,
      accountId: origin,
      audience: subject.kind === 'adult_account' ? ('adult' as const) : ('kids' as const),
      itemId,
      objectKey,
      notBefore,
      attempts: 0,
    }
    if (tool === 'pinta')
      await db()
        .insert(pinta)
        .values({ ...common, requiresFence: false })
    else if (tool === 'studio') await db().insert(studio).values(common)
    else await db().insert(molda).values(common)
    return { jobId, subject, objectKey, id, origin, tool }
  }
  const claim = () => repo().claim(clock(), new Date(time - 600_000))
  async function claimed() {
    const job = await claim()
    if (!job) throw new Error('Job ausente.')
    return job
  }
  test('claim exclusivo e ACK/repetição retiram só fila canônica, mesmoUUID em fila antiga permanece', async () => {
    const f = await seed()
    if (f.origin === null) throw new Error('A linha legada da fixture exige conta.')
    await db()
      .insert(legacyPinta)
      .values({
        id: f.jobId,
        userId: f.id,
        accountId: f.origin,
        audience: 'kids',
        itemId: 'obra',
        objectKey: `creations/${f.id}/pinta/obra/1.json.gz`,
        requiresFence: false,
        notBefore: clock(),
      })
    const claims = await Promise.all([claim(), claim()]),
      job = claims.find((value) => value !== null)
    if (!job) throw new Error('Claim ausente.')
    expect(claims.filter(Boolean)).toHaveLength(1)
    expect(job.subject).toEqual(f.subject)
    const accepted = await repo().confirm(job, clock())
    expect(await repo().confirm(job, clock())).toEqual(accepted)
    expect(await db().select().from(pinta)).toHaveLength(0)
    expect(await db().select().from(legacyPinta)).toHaveLength(1)
    const [receipt] = await db().select().from(receipts)
    if (!receipt) throw new Error('Recibo ausente.')
    expect(receipt.objectKeySha256).toBe(job.objectKeySha256)
    expect(JSON.stringify(receipt)).not.toContain(job.objectKey)
  })
  test('adulto e criança deUUIDigual recebem intenções distintas; ACK de um preserva o outro', async () => {
    const shared = randomUUID(),
      profile = child(shared),
      adult = { kind: 'adult_account' as const, accountId: shared }
    const a = await seed(adult),
      p = await seed(profile)
    const first = await claimed(),
      second = await claimed()
    expect(new Set([first.subject.kind, second.subject.kind]).size).toBe(2)
    await repo().confirm(first, clock())
    expect(await db().select().from(pinta)).toHaveLength(1)
    await repo().confirm(second, clock())
    const rows = await db().select().from(receipts)
    expect(new Set(rows.map((row) => row.subjectKind)).size).toBe(2)
    expect(new Set(rows.map((row) => row.jobId))).toEqual(new Set([a.jobId, p.jobId]))
  })
  test('Molda tem fila exata própria e recibo, sem utilizar as filas Pinta/Estúdio', async () => {
    const f = await seed(child(), 'molda'),
      job = await claimed()
    expect(job.tool).toBe('molda')
    expect(job.objectKey).toBe(f.objectKey)
    expect(await repo().confirm(job, clock())).toMatchObject({ tool: 'molda', state: 'confirmed' })
    expect(await db().select().from(molda)).toHaveLength(0)
    expect(await db().select().from(receipts)).toHaveLength(1)
  })
  test('exclusão do perfil operacional não impede cumprir a retirada já aceita pela geração imutável', async () => {
    const f = await seed()
    await db().delete(canonicalLearnerProfiles).where(eq(canonicalLearnerProfiles.profileId, f.id))
    const job = await claimed()
    expect(job.subject).toEqual(f.subject)
    expect(await repo().confirm(job, clock())).toMatchObject({ state: 'confirmed' })
    expect(await db().select().from(canonicalLearnerProfiles)).toHaveLength(0)
  })
  test('objeto referenciado não sai; lease expirada e ACK antigo não alteram tentativa nova', async () => {
    const f = await seed()
    // Referência sintética até em outra ferramenta: endereço vivo global não pode ser apagado.
    await db().insert(learningCreations).values({
      id: randomUUID(),
      subjectKind: f.subject.kind,
      userId: f.id,
      accountId: f.origin,
      audience: 'kids',
      tool: 'molda',
      itemId: 'referencia',
      name: 'Referência viva QA',
      kind: 'model',
      revision: 1,
      formatVersion: 1,
      bytes: 1,
      storageRef: f.objectKey,
      itemUpdatedAt: clock(),
      createdAt: clock(),
      syncedAt: clock(),
    })
    expect(await claim()).toBeNull()
    await db().delete(learningCreations).where(eq(learningCreations.userId, f.id))
    const old = await claimed()
    time += 600_001
    expect(
      await repo()
        .confirm(old, clock())
        .then(
          () => null,
          (e: unknown) => e,
        ),
    ).toBeInstanceOf(CanonicalRetirementConflictError)
    const next = await claimed()
    expect(next.lease.attempt).toBe(old.lease.attempt + 1)
    expect(
      await repo()
        .confirm(old, clock())
        .then(
          () => null,
          (e: unknown) => e,
        ),
    ).toBeInstanceOf(CanonicalRetirementConflictError)
    expect(await repo().confirm(next, clock())).toMatchObject({ state: 'confirmed' })
  })
  test('falha de recibo reverte retirada; erro privado não conserva SQL nem dados do objeto', async () => {
    await seed(child(), 'studio')
    const job = await claimed()
    await db().execute(
      sql`create function members.qa_deny_retirement_receipt() returns trigger language plpgsql as $$begin raise exception 'segredo SQL privado do arquivo';end$$`,
    )
    await db().execute(
      sql`create trigger qa_deny_retirement_receipt before insert on members.canonical_creation_retirement_receipts for each row execute function members.qa_deny_retirement_receipt()`,
    )
    try {
      const failure = await repo()
        .confirm(job, clock())
        .then(
          () => null,
          (e: unknown) => e,
        )
      expect(failure).toBeInstanceOf(CanonicalRetirementUnavailableError)
      expect(JSON.stringify(failure)).not.toMatch(/segredo|insert|SQL|params|cause/)
      expect(await db().select().from(studio)).toHaveLength(1)
      expect(await db().select().from(receipts)).toHaveLength(0)
    } finally {
      await db().execute(
        sql`drop trigger qa_deny_retirement_receipt on members.canonical_creation_retirement_receipts`,
      )
      await db().execute(sql`drop function members.qa_deny_retirement_receipt()`)
    }
    expect(await repo().confirm(job, clock())).toMatchObject({ state: 'confirmed' })
  })
  test('ACK alterado não atravessa ferramenta, endereço ou namespace; retry preserva intenção', async () => {
    await seed()
    const job = await claimed()
    const changed: CanonicalObjectRetirementJob = { ...job, tool: 'studio' }
    expect(
      await repo()
        .confirm(changed, clock())
        .then(
          () => null,
          (e: unknown) => e,
        ),
    ).toBeInstanceOf(CanonicalRetirementUnavailableError)
    expect(await repo().fail(job, new Date(time + 1000))).toBe(true)
    expect(await claim()).toBeNull()
    time += 1001
    const retry = await claimed()
    expect(retry.intentSha256).toBe(job.intentSha256)
    expect(await repo().fail(job, new Date(time + 1000))).toBe(false)
    expect(await repo().confirm(retry, clock())).toMatchObject({ state: 'confirmed' })
  })
  test('seleciona o objeto mais antigo entre ferramentas, sem prioridade permanente do Pinta', async () => {
    await seed(child(), 'pinta')
    const earlier = await seed(child(), 'studio')
    await db()
      .update(studio)
      .set({ notBefore: new Date(base - 2000) })
      .where(eq(studio.id, earlier.jobId))
    expect((await claimed()).jobId).toBe(earlier.jobId)
  })
  test('endereço inválido fica retido sem autorizar exclusão e não bloqueia outro objeto válido', async () => {
    const invalid = await seed(),
      valid = await seed(child(), 'studio')
    await db()
      .update(pinta)
      .set({ objectKey: 'creations/endereco-sem-sujeito', notBefore: new Date(base - 2000) })
      .where(eq(pinta.id, invalid.jobId))
    const failure = await claim().then(
      () => null,
      (error: unknown) => error,
    )
    expect(failure).toBeInstanceOf(CanonicalRetirementUnavailableError)
    const [retained] = await db().select().from(pinta).where(eq(pinta.id, invalid.jobId))
    expect(retained?.attempts).toBe(1)
    expect(retained?.lockedAt?.getTime()).toBe(base)
    expect((await claimed()).jobId).toBe(valid.jobId)
    expect(await db().select().from(receipts)).toHaveLength(0)
  })
  test('expira unidades aceitas e limita recibos antigos por sujeito, preservando adulto deUUIDigual', async () => {
    const profile = child(),
      f = await seed(profile),
      opId = randomUUID(),
      oldId = randomUUID()
    await insertCreationSubjectGenerationFixture(db(), {
      identity: { kind: 'adult_account', accountId: f.id },
      authCreatedAtUTC6: '2026-10-01T12:00:00.654321Z',
      acceptedAt: clock(),
    })
    await db()
      .insert(units)
      .values([
        {
          subjectKind: 'learner_profile',
          userId: f.id,
          accountId: f.origin,
          audience: 'kids',
          opId,
          intentHash: 'a'.repeat(64),
          state: 'collecting',
          pages: [],
          intent: null,
          result: null,
          expiresAt: new Date(base - 1),
        },
        {
          subjectKind: 'learner_profile',
          userId: f.id,
          accountId: f.origin,
          audience: 'kids',
          opId: oldId,
          intentHash: 'b'.repeat(64),
          state: 'committed',
          pages: null,
          intent: null,
          result: null,
          expiresAt: new Date(base - 91 * 24 * 3600_000),
        },
        {
          subjectKind: 'adult_account',
          userId: f.id,
          accountId: f.id,
          audience: 'adult',
          opId,
          intentHash: 'c'.repeat(64),
          state: 'collecting',
          pages: [],
          intent: null,
          result: null,
          expiresAt: new Date(base + 60_000),
        },
      ])
    await claim()
    const rows = await db().select().from(units)
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.subjectKind === 'learner_profile')).toMatchObject({
      state: 'expired',
      pages: null,
      intent: null,
    })
    expect(rows.find((row) => row.subjectKind === 'adult_account')).toMatchObject({
      state: 'collecting',
      opId,
    })
  })
})
