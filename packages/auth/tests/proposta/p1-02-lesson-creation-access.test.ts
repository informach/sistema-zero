/** Fontes Auth HTTP/PG reais; sem escrita de criação, DI nova ou prova de licença curricular. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { LessonCreationAccessService } from '../../../members/src/application/creations/lesson-creation-access.service'
import { AccessDeniedError } from '../../../members/src/domain/entitlement/entitlement.errors'
import { createCurrentLearningActorHttpGateway } from '../../../members/src/infrastructure/gateways/current-learning-actor-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../../../members/src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createOwnParentSessionHttpGateway } from '../../../members/src/infrastructure/gateways/own-parent-session-http.gateway'
import {
  familyAccounts,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl(),
  unexpected = async (): Promise<never> => {
    throw new Error('Recuperação própria não consulta currículo nem licença FREE.')
  }
describe.skipIf(!configured)('origem contextual de rascunho de aula — Auth real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('Parent real conserva role null e Study de B conserva P/A/C após remover A; revogação recusa sem fallback', async () => {
    if (!stack) throw new Error('Stack ausente.')
    const s = stack,
      clock = () => new Date(),
      options = {
        baseUrl: s.authUrl,
        internalToken: 'p102-auth-internal-token-0123456789abcdef',
        clock,
      },
      access = new LessonCreationAccessService({
        actors: createCurrentLearningActorHttpGateway(options),
        parent: createOwnParentSessionHttpGateway(options),
        lifecycle: createLearningEventDeliveryLifecycleHttpGateway(options),
        courses: { findBlockLessonId: unexpected },
        lessons: { authorizeLesson: unexpected },
        sections: { assertBlockReadOnly: unexpected },
        clock,
      }),
      home = await s.household(),
      parentActor = {
        kind: 'own_parent' as const,
        accountId: home.principalId,
        sessionId: home.session.sessionId,
        sessionExpiresAt: new Date(Date.now() + 60000).toISOString(),
      },
      selection = {
        operation: 'read_own' as const,
        tool: 'lesson-pinta' as const,
        blockId: randomUUID(),
      },
      parent = await access.authorize({
        purpose: 'lesson_creation_access_v1',
        actor: parentActor,
        selection,
      })
    expect(parent.identity).toEqual({ kind: 'adult_account', accountId: home.principalId })
    expect(parent.currentRole).toBeNull()
    expect(parent.generationCreatedAt).toMatch(/\.\d{6}Z$/)
    expect(parent.sourceFrameSha256).toMatch(/^[a-f0-9]{64}$/)
    expect(parent.financialOrigin).toEqual({
      state: 'known',
      accountId: home.principalId,
      familyId: null,
    })
    expect(parent.curriculum).toBeNull()
    const admission = await s.familySource(
        home.familyId,
        [{ kind: 'journey', audience: 'kids' }],
        1,
      ),
      profileId = await s.prepareChild(home, admission)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      payer = await s.user(),
      actor = {
        kind: 'learner_profile' as const,
        actor: { userId: guest.guestId, profileId, sessionId: study.sessionId },
        sessionExpiresAt: new Date(Date.now() + 60000).toISOString(),
      }
    await s.db
      .update(familyAccounts)
      .set({
        legacyOwnerUserId: payer,
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(eq(users.id, home.principalId))
    const child = await access.authorize({ purpose: 'lesson_creation_access_v1', actor, selection })
    expect(child.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(child.financialOrigin).toEqual({
      state: 'known',
      accountId: payer,
      familyId: home.familyId,
    })
    expect(child.generationCreatedAt).toMatch(/\.\d{6}Z$/)
    expect(child.currentRole).toBe('aluno')
    expect(child.curriculum).toBeNull()
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, study.sessionId))
    expect(
      await access.authorize({ purpose: 'lesson_creation_access_v1', actor, selection }).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(AccessDeniedError)
  }, 60_000)
})
