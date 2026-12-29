/** Auth e Members compostos com bancos reais; a fonte de geração é consumida por HTTP privado. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningShowcaseSourceSchema } from '@sistemazero/core/learning-identity'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
  schema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { createBlankProjectSnapshot } from '../../../studio/src/core/blankProject'
import {
  familyAccounts,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02 E8: geração factual na fonte de Showcase', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)

  test('Study B conserva origem A e geração UTC6 após remoção A/C, sem renovar a janela original', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guardian = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guardian.guestId, profileId),
      financialOwner = await s.user(),
      db = drizzle(s.membersSql, { schema }),
      now = new Date(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      project = createBlankProjectSnapshot(blockId, 'Trabalho sintético'),
      slug = `fonte-showcase-${courseId}`
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financialOwner, state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.execute(
      sql`update ${profiles} set created_at='2020-01-01T00:00:00.123456Z'::timestamptz where id=${profileId}`,
    )
    await s.db.delete(users).where(inArray(users.id, [home.principalId, financialOwner]))
    await db.insert(courses).values({
      id: courseId,
      slug,
      title: 'Curso sintético',
      status: 'published',
      audience: 'kids',
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Módulo', createdAt: now, updatedAt: now })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'criacao',
      title: 'Criação',
      isPublished: true,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'studio',
      content: {
        kind: 'studio',
        initialProject: project,
        showcase: { enabled: true, title: 'Projeto', summary: 'Trabalho' },
      },
    })
    const offerId = randomUUID(),
      productId = randomUUID(),
      snapshot = {
        offerId,
        offerSlug: 'curso-sintetico',
        productId,
        sku: 'curso-sintetico',
        name: 'Curso',
        kind: 'course',
        accessType: 'course' as const,
        courseRef: slug,
        fulfillment: null,
        resolvedAt: now.toISOString(),
        accessPolicy: { mode: 'lifetime' as const, durationValue: null, durationUnit: null },
      },
      entitlement = EntitlementAggregate.grant({
        id: randomUUID(),
        userId: financialOwner,
        productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: slug,
        snapshot,
        offerId,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: now,
        expiresAt: null,
        idempotencyKey: randomUUID(),
      })
    expect(await new DrizzleEntitlementRepository(db).save(entitlement)).toBe(true)
    const actor = {
        kind: 'learner_profile' as const,
        actor: {
          userId: guardian.guestId,
          profileId,
          sessionId: study.sessionId,
        },
        sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
      },
      request = { actor, lessonId, blockId },
      started = Date.now(),
      response = await s.membersRequest('/members/internal/showcase-eligibility', {
        method: 'POST',
        body: request,
      }),
      body: unknown = await response.json()
    expect({ status: response.status, body }).toMatchObject({ status: 200 })
    const accepted = LearningShowcaseSourceSchema.parse(body)
    expect(accepted).toMatchObject({
      request,
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: home.principalId },
      learnerProfileCreatedAt: '2020-01-01T00:00:00.123456Z',
      payload: { eligible: false, courseId, audience: 'kids' },
    })
    expect(Date.parse(accepted.checkedAt)).toBeGreaterThanOrEqual(started)
    expect(Date.parse(accepted.validUntil)).toBeLessThanOrEqual(
      Date.parse(accepted.checkedAt) + 2000,
    )
    expect(Date.now()).toBeLessThan(Date.parse(accepted.validUntil))
    // Uma nova leitura confirma uma nova geração; o evento antigo nunca ganha essa geração por inferência.
    await s.db.execute(
      sql`update ${profiles} set created_at='2020-01-01T00:00:00.123457Z'::timestamptz where id=${profileId}`,
    )
    const next = await s.membersRequest('/members/internal/showcase-eligibility', {
      method: 'POST',
      body: request,
    })
    expect(next.status).toBe(200)
    expect(LearningShowcaseSourceSchema.parse(await next.json()).learnerProfileCreatedAt).toBe(
      '2020-01-01T00:00:00.123457Z',
    )
    await s.db
      .update(profileGuardians)
      .set({ state: 'revoked', endsAt: new Date() })
      .where(
        and(
          eq(profileGuardians.profileId, profileId),
          eq(profileGuardians.userId, guardian.guestId),
        ),
      )
    expect(
      (
        await s.membersRequest('/members/internal/showcase-eligibility', {
          method: 'POST',
          body: request,
        })
      ).status,
    ).toBe(403)
  }, 60_000)
})
