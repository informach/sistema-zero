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
    fixture = await familyShowcaseAuthFixture(url)
  })
  afterAll(async () => {
    await fixture?.close()
  })
  async function setup() {
    const db = fixture.connection.db,
      parent = await fixture.session(),
      child = await fixture.guarded(parent.userId)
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
    const repository = new DrizzleLearnerRemovalRepository(db),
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
    expect(
      await s.repository.read(s.actor, s.child.id).then(
        () => false,
        () => true,
      ),
    ).toBe(true)
    expect(
      (await s.repository.listMine(s.actor)).some(
        (row) => row.removal.operationId === s.operationId,
      ),
    ).toBe(false)
    expect(
      await s.repository.cancel(s.actor, s.child.id, s.operationId).then(
        () => false,
        () => true,
      ),
    ).toBe(true)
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
