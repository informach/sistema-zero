import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { learnerRemovalPeerReceiptHash } from '@sistemazero/core/account-removal/learner'
import { VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { eq } from 'drizzle-orm'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import {
  guardianAuthorities,
  learnerRemovalOperations,
  profileGuardians,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')

describe.skipIf(!url)('exclusão parental com prova nominal atual no PostgreSQL real', () => {
  let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  beforeAll(async () => {
    if (!url) throw new Error('Banco descartável obrigatório.')
    const started = performance.now()
    fixture = await familyShowcaseAuthFixture(url)
    console.log(
      JSON.stringify({
        phase: 'fixture.learner_removal_authority',
        milliseconds: performance.now() - started,
      }),
    )
  }, 60_000)
  afterAll(async () => {
    await fixture?.close()
  })
  async function prepare() {
    const db = fixture.connection.db,
      parent = await fixture.session(),
      child = await fixture.guarded(parent.userId)
    await db.update(profiles).set({ birthDate: '2018-01-02' }).where(eq(profiles.id, child.id))
    await db
      .update(profileGuardians)
      .set({ permissions: ['read_progress', 'manage_consents'] })
      .where(eq(profileGuardians.profileId, child.id))
    const actor = VerifiedActorSchema.parse({
      actorId: parent.userId,
      sessionId: parent.sessionId,
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    })
    return { db, child, actor, repository: new DrizzleLearnerRemovalRepository(db) }
  }
  async function rejectionOf(work: () => Promise<unknown>) {
    try {
      await work()
      return null
    } catch (error) {
      return error
    }
  }
  async function setup() {
    const { db, child, actor, repository } = await prepare(),
      operationId = randomUUID()
    await repository.request(actor, child.id, operationId)
    const [operation] = await db
      .select()
      .from(learnerRemovalOperations)
      .where(eq(learnerRemovalOperations.id, operationId))
    if (!operation) throw new Error('Pedido sintético não foi registrado.')
    const due = new Date(operation.eraseAfter.getTime() + 1000)
    const worker = new DrizzleLearnerRemovalRepository(db, () => due)
    const selection = {
      purpose: 'learner_removal_purpose_v1' as const,
      operationId,
      target: { kind: 'learner_profile' as const, profileId: child.id },
    }
    return { db, child, actor, repository, operationId, operation, due, worker, selection }
  }

  test.each([
    'scheduled',
    'erasing',
  ] as const)('retirada da prova interrompe o pedido em %s', async (state) => {
    const s = await setup()
    if (state === 'erasing')
      await s.db
        .update(learnerRemovalOperations)
        .set({ state })
        .where(eq(learnerRemovalOperations.id, s.operationId))
    expect((await s.worker.purpose(s.selection)).confirmation?.record.operationId).toBe(
      s.operationId,
    )
    await s.db
      .update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, s.child.proof))
    expect((await s.worker.purpose(s.selection)).confirmation).toBeNull()
    expect(await rejectionOf(() => s.repository.read(s.actor, s.child.id))).toMatchObject({
      code: 'PROFILE_NOT_FOUND',
    })
    expect(
      (await s.repository.listMine(s.actor)).some(
        (row) => row.removal.operationId === s.operationId,
      ),
    ).toBe(false)
    expect(
      await rejectionOf(() => s.repository.cancel(s.actor, s.child.id, s.operationId)),
    ).toMatchObject({ code: 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED' })
    expect(
      await rejectionOf(() => s.repository.request(s.actor, s.child.id, s.operationId)),
    ).toMatchObject({ code: 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED' })
    const claimant = state === 'scheduled' ? s.repository : s.worker
    expect((await claimant.claimDue(100)).some((row) => row.operationId === s.operationId)).toBe(
      false,
    )
    const [stopped] = await s.db
      .select()
      .from(learnerRemovalOperations)
      .where(eq(learnerRemovalOperations.id, s.operationId))
    expect(stopped?.state).toBe(state === 'scheduled' ? 'cancelled' : 'review')
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe(state === 'scheduled' ? 'active' : 'archived')
  })

  test('prova nova posterior ao pedido não ratifica o consentimento antigo', async () => {
    const s = await setup(),
      proof = randomUUID(),
      assessedAt = new Date(s.due.getTime() - 1000)
    await s.db.insert(guardianAuthorities).values({
      id: proof,
      profileId: s.child.id,
      userId: s.actor.actorId,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'synthetic-removal-replacement-v1',
      evidenceRef: randomUUID(),
      verifiedBy: s.actor.actorId,
      assessedAt,
    })
    await s.db
      .update(profileGuardians)
      .set({ authorityDecisionRef: proof, authorizationVersion: 2, startsAt: assessedAt })
      .where(eq(profileGuardians.profileId, s.child.id))
    expect((await s.worker.purpose(s.selection)).confirmation).toBeNull()
    expect((await s.worker.claimDue(100)).some((row) => row.operationId === s.operationId)).toBe(
      false,
    )
  })

  test('pedido novo recusa prova que acaba antes dos sete dias, sem arquivar o perfil', async () => {
    const s = await prepare(),
      operationId = randomUUID()
    await s.db
      .update(guardianAuthorities)
      .set({ expiresAt: new Date(Date.now() + 6 * 86_400_000) })
      .where(eq(guardianAuthorities.id, s.child.proof))
    expect(
      await rejectionOf(() => s.repository.request(s.actor, s.child.id, operationId)),
    ).toMatchObject({ code: 'LEARNER_REMOVAL_CONFLICT' })
    expect(
      await s.db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId)),
    ).toHaveLength(0)
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe('active')
  })

  test('recibo persistido de outro perfil não permite finalizar a exclusão', async () => {
    const s = await setup()
    await s.worker.claimDue(100)
    const receipt = {
      namespace: 'members' as const,
      operationId: s.operationId,
      target: { kind: 'learner_profile' as const, profileId: randomUUID() },
      state: 'peer_purged' as const,
      purposeHash: s.operation.purposeHash,
      policy: 'synthetic-foreign-profile-v1',
      completedAt: s.due.toISOString(),
      deleted: {},
      queued: {},
      retained: {},
    }
    await s.worker.recordReceipt(s.operationId, {
      ...receipt,
      receiptHash: learnerRemovalPeerReceiptHash(receipt),
    })
    expect(await s.worker.finalize(s.operationId, ['members'])).toBe('review')
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe('archived')
  })

  test('a conferência do propósito termina junto da prova, antes da janela geral de dois segundos', async () => {
    const s = await setup(),
      until = new Date(s.due.getTime() + 500)
    await s.db
      .update(guardianAuthorities)
      .set({ expiresAt: until })
      .where(eq(guardianAuthorities.id, s.child.proof))
    expect((await s.worker.purpose(s.selection)).validUntil).toBe(until.toISOString())
  })

  test('finalizador reconfere a prova depois dos recibos e não apaga perfil sob autoridade retirada', async () => {
    const s = await setup()
    expect((await s.worker.claimDue(100)).some((row) => row.operationId === s.operationId)).toBe(
      true,
    )
    // Recibo sintético: esta prova cobre só a transação do Auth, sem chamar ou apagar nos pares.
    const receipt = {
      namespace: 'members' as const,
      operationId: s.operationId,
      target: s.selection.target,
      state: 'peer_purged' as const,
      purposeHash: s.operation.purposeHash,
      policy: 'synthetic-auth-fixture-v1',
      completedAt: s.due.toISOString(),
      deleted: {},
      queued: {},
      retained: {},
    }
    await s.worker.recordReceipt(s.operationId, {
      ...receipt,
      receiptHash: learnerRemovalPeerReceiptHash(receipt),
    })
    await s.db
      .update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, s.child.proof))
    expect(await s.worker.finalize(s.operationId, ['members'])).toBe('review')
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe('archived')
  })
})
