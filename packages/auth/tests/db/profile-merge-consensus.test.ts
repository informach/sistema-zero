import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PROFILE_MERGE_PEERS } from '@sistemazero/core/profile-merge'
import { eq } from 'drizzle-orm'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleProfileMergeRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import {
  institutionLearnerProfiles,
  profileGuardians,
  profiles,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')

describe.skipIf(!url)('junção com concordância dos responsáveis afetados', () => {
  let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  beforeAll(async () => {
    if (!url) throw new Error('Banco descartável obrigatório.')
    fixture = await familyShowcaseAuthFixture(url)
  }, 60_000)
  afterAll(async () => {
    await fixture?.close()
  })

  async function setup(withSecond = true) {
    const db = fixture.connection.db,
      parent = await fixture.session(),
      child = await fixture.guarded(parent.userId),
      institutionId = randomUUID(),
      registrationId = randomUUID()
    await db.update(profiles).set({ birthDate: '2018-01-02' }).where(eq(profiles.id, child.id))
    await db
      .update(profileGuardians)
      .set({ permissions: ['read_progress', 'organize_activities', 'manage_consents'] })
      .where(eq(profileGuardians.profileId, child.id))
    const school = await new DrizzleSchoolAccessRepository(db).ensureLearnerProfile({
      institutionId,
      registrationId,
      fullName: 'Aluno Sintético',
      birthDate: '2018-01-02',
      requestHash: 'a'.repeat(64),
      now: new Date(),
    })
    const sourceId = school.link.profileId
    await db
      .update(institutionLearnerProfiles)
      .set({
        profileId: child.id,
        linkMode: 'link_existing',
        linkedBy: parent.userId,
        linkedAt: new Date(),
      })
      .where(eq(institutionLearnerProfiles.provisionalProfileId, sourceId))
    await db.update(profiles).set({ status: 'archived' }).where(eq(profiles.id, sourceId))
    const actor = { actorId: parent.userId, sessionId: parent.sessionId },
      runId = randomUUID(),
      pair = { sourceProfileId: sourceId, targetProfileId: child.id },
      repository = new DrizzleProfileMergeRepository(db)
    const second = await fixture.session()
    if (withSecond) await fixture.guardian(child.id, second.userId, ['read_progress'])
    async function authorized() {
      const now = new Date()
      const proof = await new DrizzleGuardianAuthorizationRepository(db).authorize(
        {
          actor: { userId: actor.actorId, sessionId: actor.sessionId },
          profileId: child.id,
          permission: 'organize_activities',
        },
        now,
      )
      if (!proof.allowed) throw new Error('Guarda nominal real ausente no fixture.')
      return { target: new Date(proof.validUntil), source: null }
    }
    await repository.startFromProfiles(actor, runId, pair, await authorized())
    await repository.storePreview(runId, {
      peers: PROFILE_MERGE_PEERS.map((peer) => ({
        peer,
        runId,
        pair,
        moves: {},
        kept: {},
        items: [],
        inventoryHash: 'a'.repeat(64),
        previewedAt: new Date().toISOString(),
      })),
    })
    const view = await repository.read(actor, runId)
    if (!view.preview) throw new Error('Prévia real não foi preparada.')
    const command = {
      previewHash: view.preview.previewHash,
      choices: {},
      acknowledged: true as const,
    }
    return { db, actor, child, sourceId, second, runId, repository, command, authorized }
  }

  test('primeiro aceite conserva a prévia e não entra na fila de movimentação', async () => {
    const s = await setup()
    const pending = await s.repository.consent(s.actor, s.runId, s.command, await s.authorized())
    expect(pending).toMatchObject({
      state: 'preview',
      consent: { required: 2, confirmed: 1, canConfirm: false },
    })
    expect(await s.repository.claim(10, s.runId)).toHaveLength(0)
  })

  test('outro responsável afetado consegue conferir a mesma prévia na própria sessão', async () => {
    const s = await setup()
    await s.repository.consent(s.actor, s.runId, s.command, await s.authorized())
    expect(
      await s.repository.read({ actorId: s.second.userId, sessionId: s.second.sessionId }, s.runId),
    ).toMatchObject({ state: 'preview', consent: { required: 2, confirmed: 1, canConfirm: true } })
    const stranger = await fixture.session()
    await expect(
      s.repository.read({ actorId: stranger.userId, sessionId: stranger.sessionId }, s.runId),
    ).rejects.toThrow()
  })

  test('nova guarda depois da confirmação impede a cerca e a autorização dos pares', async () => {
    const s = await setup(false)
    expect(
      (await s.repository.consent(s.actor, s.runId, s.command, await s.authorized())).state,
    ).toBe('consented')
    await fixture.guardian(s.child.id, s.second.userId, ['read_progress'])
    const [work] = await s.repository.claim(10, s.runId)
    if (!work) return // A recusa já na seleção é igualmente válida.
    await expect(
      s.repository.applyFence({ runId: s.runId, token: work.leaseToken }),
    ).rejects.toThrow()
    expect(
      (
        await s.repository.purpose({
          purpose: 'profile_merge_purpose_v1',
          runId: s.runId,
          peer: 'members',
        })
      ).run?.allows,
    ).not.toBe('apply')
  })
})
