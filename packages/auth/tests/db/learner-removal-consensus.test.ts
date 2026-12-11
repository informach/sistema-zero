import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { learnerRemovalPurposeHash } from '@sistemazero/core/account-removal/learner'
import { VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { eq } from 'drizzle-orm'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import {
  guardianAuthorities,
  profileGuardians,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')

describe.skipIf(!url)('concordância dos responsáveis afetados pela exclusão', () => {
  let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  beforeAll(async () => {
    if (!url) throw new Error('Banco descartável obrigatório.')
    const started = performance.now()
    fixture = await familyShowcaseAuthFixture(url)
    console.log(
      JSON.stringify({
        phase: 'fixture.learner_removal_consensus',
        milliseconds: performance.now() - started,
      }),
    )
  }, 60_000)
  afterAll(async () => {
    await fixture?.close()
  })

  async function guardian(profileId: string) {
    const session = await fixture.session(),
      proof = await fixture.guardian(profileId, session.userId, [
        'read_progress',
        'manage_consents',
      ])
    return { proof, actor: actor(session) }
  }

  function actor(session: { userId: string; sessionId: string }) {
    return VerifiedActorSchema.parse({
      actorId: session.userId,
      sessionId: session.sessionId,
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    })
  }

  async function setup() {
    const db = fixture.connection.db,
      parent = await fixture.session(),
      child = await fixture.guarded(parent.userId)
    await db.update(profiles).set({ birthDate: '2018-01-02' }).where(eq(profiles.id, child.id))
    await db
      .update(profileGuardians)
      .set({ permissions: ['read_progress', 'manage_consents'] })
      .where(eq(profileGuardians.profileId, child.id))
    return {
      db,
      child,
      first: actor(parent),
      second: await guardian(child.id),
      operationId: randomUUID(),
      repository: new DrizzleLearnerRemovalRepository(db),
    }
  }

  test('primeiro aceite conserva o perfil; o último inicia os sete dias', async () => {
    const s = await setup()
    const proposed = await s.repository.request(s.first, s.child.id, s.operationId)
    expect(proposed).toMatchObject({
      state: 'awaiting_consents',
      eraseAfter: null,
      consent: { required: 2, confirmed: 1, canConfirm: false },
    })
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe('active')
    const other = await s.repository.read(s.second.actor, s.child.id)
    expect(other).toMatchObject({ state: 'awaiting_consents', consent: { canConfirm: true } })
    expect(await s.repository.request(s.first, s.child.id, s.operationId)).toEqual(proposed)
    const confirmed = await s.repository.request(s.second.actor, s.child.id, s.operationId)
    expect(confirmed.state).toBe('scheduled')
    const [archived] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(archived?.status).toBe('archived')
    const eraseAfter = confirmed.eraseAfter
    if (!eraseAfter) throw new Error('Último aceite precisa iniciar o prazo real.')
    const worker = new DrizzleLearnerRemovalRepository(
      s.db,
      () => new Date(Date.parse(eraseAfter) + 1000),
    )
    const purpose = await worker.purpose({
      purpose: 'learner_removal_purpose_v1',
      operationId: s.operationId,
      target: { kind: 'learner_profile', profileId: s.child.id },
    })
    if (!purpose.confirmation)
      throw new Error('O propósito confirmado precisa existir após o prazo.')
    expect(Object.keys(purpose.confirmation.record).sort()).toEqual([
      'eraseAfter',
      'operationId',
      'requestedAt',
      'requestedBy',
      'target',
    ])
    expect(purpose.confirmation.purposeHash).toBe(
      learnerRemovalPurposeHash(purpose.confirmation.record),
    )
  })

  test('responsável companheiro pode propor, sem retirar a confirmação do outro', async () => {
    const s = await setup()
    expect(await s.repository.request(s.second.actor, s.child.id, s.operationId)).toMatchObject({
      state: 'awaiting_consents',
      consent: { required: 2, confirmed: 1 },
    })
    expect((await s.repository.request(s.first, s.child.id, s.operationId)).state).toBe('scheduled')
  })

  test('nova guarda entre os aceites exige nova conferência sem arquivar', async () => {
    const s = await setup()
    await s.repository.request(s.first, s.child.id, s.operationId)
    await guardian(s.child.id)
    await expect(s.repository.request(s.second.actor, s.child.id, s.operationId)).rejects.toThrow()
    const [profile] = await s.db.select().from(profiles).where(eq(profiles.id, s.child.id))
    expect(profile?.status).toBe('active')
  })

  test('trabalhador não apaga após retirada da prova de qualquer signatário', async () => {
    const s = await setup()
    await s.repository.request(s.first, s.child.id, s.operationId)
    const confirmed = await s.repository.request(s.second.actor, s.child.id, s.operationId)
    expect(confirmed.state).toBe('scheduled')
    await s.db
      .update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(eq(guardianAuthorities.id, s.second.proof))
    const eraseAfter = confirmed.eraseAfter
    if (!eraseAfter) throw new Error('Último aceite precisa iniciar o prazo real.')
    const worker = new DrizzleLearnerRemovalRepository(
      s.db,
      () => new Date(Date.parse(eraseAfter) + 1000),
    )
    expect(
      (
        await worker.purpose({
          purpose: 'learner_removal_purpose_v1',
          operationId: s.operationId,
          target: { kind: 'learner_profile', profileId: s.child.id },
        })
      ).confirmation,
    ).toBeNull()
    expect((await worker.claimDue(100)).some((row) => row.operationId === s.operationId)).toBe(
      false,
    )
  })
})
