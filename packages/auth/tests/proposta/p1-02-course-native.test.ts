/** Auth HTTP e Members/Hub compostos com bancos reais; só o transporte do Gateway é explícito no teste. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { z } from 'zod'
import { PURCHASE_FULFILLMENT_POLICY } from '../../../members/src/domain/commerce/purchase-delivery'
import { EntitlementAggregate } from '../../../members/src/domain/entitlement/entitlement.aggregate'
import type { EntitlementSnapshot } from '../../../members/src/domain/entitlement/entitlement-snapshot'
import { DrizzleEntitlementRepository } from '../../../members/src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleKidsJourneyRepository } from '../../../members/src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  certificatesIssued,
  courses,
  entitlements,
  learningLessonSubjects,
  lessonBlocks,
  lessonCompletions,
  lessonNavigation,
  lessons,
  schema as membersSchema,
  modules,
  xpEvents,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import {
  familyAccounts,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl(),
  Certificate = z.object({
    certificate: z.object({ id: z.uuid(), studentName: z.string(), serial: z.string() }),
  })
describe.skipIf(!configured)('P1-02 E6/E7: curso e conquista pela identidade atual', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente.')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  async function parentCatalogActor() {
    if (!stack) throw new Error('Stack real ausente.')
    const userId = await stack.user(),
      sessionId = randomUUID(),
      now = new Date(),
      courseId = randomUUID()
    await stack.db.insert(refreshTokenFamilies).values({
      id: sessionId,
      userId,
      expiresAt: new Date(now.getTime() + 60000),
      createdAt: now,
      updatedAt: now,
    })
    await stack.db.insert(refreshTokens).values({
      id: randomUUID(),
      familyId: sessionId,
      userId,
      tokenHash: randomUUID(),
      expiresAt: new Date(now.getTime() + 60000),
      createdAt: now,
    })
    await drizzle(stack.membersSql, { schema: membersSchema })
      .insert(courses)
      .values({
        id: courseId,
        slug: `pais-${courseId}`,
        title: 'Curso parental sintético',
        audience: 'kids',
        learner: 'parents',
        status: 'published',
        createdAt: now,
        updatedAt: now,
      })
    return {
      userId,
      sessionId,
      courseId,
      headers: {
        'x-auth-user-id': userId,
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(now.getTime() + 60000).toISOString(),
      },
    }
  }
  const Catalog = z.object({
    courses: z.array(z.object({ courseId: z.uuid(), hasAccess: z.boolean() })),
  })
  test('catálogo parental usa papel atual do Auth, não privilégio antigo do JWT', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor()
    const response = await stack.membersRequest('/members/catalog?audience=kids&learner=parents', {
      headers: actor.headers,
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      Catalog.parse(await response.json()).courses.find(
        (course) => course.courseId === actor.courseId,
      )?.hasAccess,
    ).toBe(false)
  })
  test('catálogo parental recusa SID revogado mesmo com JWT antigo ainda válido', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor()
    await stack.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, actor.sessionId))
    const response = await stack.membersRequest('/members/catalog?audience=kids&learner=parents', {
      headers: actor.headers,
    })
    expect(response.status).toBe(403)
  })
  test('catálogo parental relê matrícula V1 real e sua revogação, sem chave virtual de claim antigo', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor(),
      at = new Date(),
      slug = `pais-${actor.courseId}`
    const snapshot: EntitlementSnapshot = {
      offerId: randomUUID(),
      offerSlug: slug,
      productId: randomUUID(),
      sku: slug,
      name: 'Curso parental sintético V1',
      kind: 'course',
      accessType: 'course',
      courseRef: slug,
      fulfillment: null,
      resolvedAt: at.toISOString(),
      accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    }
    const entitlement = EntitlementAggregate.grant({
      id: randomUUID(),
      userId: actor.userId,
      productId: snapshot.productId,
      productKind: 'course',
      accessType: 'course',
      courseRef: slug,
      snapshot,
      offerId: snapshot.offerId,
      sourceKind: 'manual',
      sourceId: randomUUID(),
      grantedAt: at,
      expiresAt: null,
      idempotencyKey: randomUUID(),
    })
    const repo = new DrizzleEntitlementRepository(
      drizzle(stack.membersSql, { schema: membersSchema }),
    )
    expect(await repo.save(entitlement)).toBe(true)
    const before = await stack.membersRequest('/members/catalog?audience=kids&learner=parents', {
      headers: actor.headers,
    })
    expect(before.status).toBe(200)
    expect(
      Catalog.parse(await before.json()).courses.find(
        (course) => course.courseId === actor.courseId,
      )?.hasAccess,
    ).toBe(true)
    entitlement.revoke(new Date())
    expect(await repo.update(entitlement)).toBe(true)
    const after = await stack.membersRequest('/members/catalog?audience=kids&learner=parents', {
      headers: actor.headers,
    })
    expect(after.status).toBe(200)
    expect(
      Catalog.parse(await after.json()).courses.find((course) => course.courseId === actor.courseId)
        ?.hasAccess,
    ).toBe(false)
  })
  test('catálogo parental usa papel atual permitido mesmo com claim customer antigo', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor()
    await stack.db.update(users).set({ role: 'staff' }).where(eq(users.id, actor.userId))
    const response = await stack.membersRequest('/members/catalog?audience=kids&learner=parents', {
      headers: { ...actor.headers, 'x-auth-user-role': 'customer' },
    })
    expect(response.status).toBe(200)
    expect(
      Catalog.parse(await response.json()).courses.find(
        (course) => course.courseId === actor.courseId,
      )?.hasAccess,
    ).toBe(true)
  })
  test('catálogo parental mantém expiry original até a última consulta SQL, sem devolver DTO vencido', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor(),
      s = stack
    let unlock = () => {},
      locked = () => {}
    const released = new Promise<void>((resolve) => {
        unlock = resolve
      }),
      ready = new Promise<void>((resolve) => {
        locked = resolve
      })
    const lock = s.membersSql.begin(async (tx) => {
      await tx`lock table members.modules in access exclusive mode`
      locked()
      await released
    })
    const settled = lock.then(
      () => null,
      (cause: unknown) => cause,
    )
    await ready
    const timer = setTimeout(unlock, 900)
    try {
      const response = await s.membersRequest('/members/catalog?audience=kids&learner=parents', {
        headers: {
          ...actor.headers,
          [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 500).toISOString(),
        },
      })
      expect(response.status).toBe(503)
      expect(await response.json()).toMatchObject({
        error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' },
      })
    } finally {
      clearTimeout(timer)
      unlock()
      await settled
    }
    expect(await settled).toBeNull()
  }, 10000)
  test('catálogo parental indisponível no Auth falha fechado, sem lista vazia ou dados privados', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const actor = await parentCatalogActor(),
      s = stack
    let unlock = () => {},
      locked = () => {}
    const released = new Promise<void>((resolve) => {
        unlock = resolve
      }),
      ready = new Promise<void>((resolve) => {
        locked = resolve
      })
    const lock = s.sql.begin(async (tx) => {
      await tx`lock table auth.refresh_tokens in access exclusive mode`
      locked()
      await released
    })
    const settled = lock.then(
      () => null,
      (cause: unknown) => cause,
    )
    await ready
    const timer = setTimeout(unlock, 2600)
    try {
      const response = await s.membersRequest('/members/catalog?audience=kids&learner=parents', {
        headers: actor.headers,
      })
      expect(response.status).toBe(503)
      expect(await response.json()).toMatchObject({
        error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' },
      })
    } finally {
      clearTimeout(timer)
      unlock()
      await settled
    }
    expect(await settled).toBeNull()
  }, 10000)
  test('jornada contratada, perfil de cinco anos, curso e primeira aula', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      home = await s.household(),
      purchased = await s.familySource(
        home.familyId,
        [{ kind: 'journey', audience: 'kids' }],
        2,
        'purchase',
        PURCHASE_FULFILLMENT_POLICY,
      ),
      profileId = await s.prepareChild(home, purchased, 'Sol', 5)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      firstId = randomUUID(),
      now = new Date(),
      headers = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    await s.db
      .update(profiles)
      .set({ identityConfirmedAt: now, publicNickname: 'Criador' })
      .where(eq(profiles.id, profileId))
    await db.insert(courses).values({
      id: courseId,
      slug: 'jornada-faisca-teste',
      title: 'Curso real E6/E7',
      audience: 'kids',
      origin: 'shared_journey',
      destination: null,
      status: 'published',
      workloadHours: 20,
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: now, updatedAt: now })
    await db.insert(lessons).values([
      {
        id: firstId,
        moduleId,
        courseId,
        slug: 'primeira',
        title: 'Primeira',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ])
    await db.insert(lessonBlocks).values({
      id: randomUUID(),
      lessonId: firstId,
      kind: 'rich_text',
      content: { kind: 'rich_text', markdown: 'Atividade sintética' },
    })
    const path = '/members/courses/jornada-faisca-teste'
    const list = await s.membersRequest('/members/courses?audience=kids', { headers })
    expect(list.status).toBe(200)
    expect(JSON.stringify(await list.json())).toContain(courseId)
    expect((await s.membersRequest(path, { headers })).status).toBe(200)
    expect((await s.membersRequest(`${path}/lessons/${firstId}`, { headers })).status).toBe(200)
  }, 20000)
  test('Study B mantém curso V1 de C, fatos de A e certificado permanente; positivo em sombra não fabrica matrícula', async () => {
    if (!stack) throw new Error('Stack real ausente.')
    const s = stack,
      home = await s.household(),
      purchased = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, purchased),
      financialOwner = await s.user()
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, [
        'read_progress',
        'organize_activities',
        'manage_consents',
      ]),
      study = await s.studySession(guest.guestId, profileId),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      firstId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      now = new Date(),
      expiresAt = new Date(now.getTime() + 86400000),
      headers = {
        'x-auth-user-id': profileId,
        'x-auth-account-id': guest.guestId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        'x-auth-kids-context': 'student',
        [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financialOwner })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db
      .update(profiles)
      .set({ identityConfirmedAt: now, publicNickname: 'Criador' })
      .where(eq(profiles.id, profileId))
    await db.insert(courses).values({
      id: courseId,
      slug: 'desafio-primeiro-jogo',
      title: 'Curso real E6/E7',
      audience: 'kids',
      status: 'published',
      workloadHours: 20,
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: now, updatedAt: now })
    await db.insert(lessons).values([
      {
        id: firstId,
        moduleId,
        courseId,
        slug: 'primeira',
        title: 'Primeira',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: lessonId,
        moduleId,
        courseId,
        slug: 'certificado',
        title: 'Certificado',
        sortOrder: 1,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      },
    ])
    await db.insert(lessonBlocks).values([
      {
        id: randomUUID(),
        lessonId: firstId,
        kind: 'rich_text',
        content: { kind: 'rich_text', markdown: 'Atividade sintética' },
      },
      { id: blockId, lessonId, kind: 'certificate', content: { kind: 'certificate' } },
    ])
    const coursePath = '/members/courses/desafio-primeiro-jogo',
      certificatePath = `/members/lessons/${lessonId}/blocks/${blockId}/certificate`
    // Uma fonte positiva de Jornada foi necessária à admissão; não troca a guarda V1 durante a sombra.
    expect((await s.membersRequest(coursePath, { headers })).status).toBe(403)
    const snapshot: EntitlementSnapshot = {
        offerId: randomUUID(),
        offerSlug: 'curso-v1',
        productId: randomUUID(),
        sku: 'curso-v1',
        name: 'Curso',
        kind: 'course',
        accessType: 'course' as const,
        courseRef: 'desafio-primeiro-jogo',
        fulfillment: null,
        resolvedAt: now.toISOString(),
        accessPolicy: { mode: 'fixed' as const, durationValue: 1, durationUnit: 'days' as const },
      },
      entitlement = EntitlementAggregate.grant({
        id: randomUUID(),
        userId: financialOwner,
        productId: snapshot.productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: snapshot.courseRef,
        snapshot,
        offerId: snapshot.offerId,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: now,
        expiresAt,
        idempotencyKey: randomUUID(),
      }),
      enrollment = new DrizzleEntitlementRepository(db)
    expect(await enrollment.save(entitlement)).toBe(true)
    // Perda do principal não transfere cobrança para B nem apaga a origem financeira C ou o perfil de A.
    await s.db
      .update(familyAccounts)
      .set({
        state: 'recovery_pending',
        principalUserId: null,
        version: sql`${familyAccounts.version}+1`,
        updatedAt: new Date(),
      })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(inArray(users.id, [home.principalId, financialOwner]))
    const detail = await s.membersRequest(coursePath, { headers })
    expect({ status: detail.status, body: await detail.json() }).toMatchObject({
      status: 200,
      body: {
        id: courseId,
        viewMode: 'study',
        access: { accessType: 'course', expiresAt: expiresAt.toISOString() },
      },
    })
    const collection = await s.membersRequest('/members/courses?audience=kids', { headers })
    expect({ status: collection.status, body: await collection.json() }).toMatchObject({
      status: 200,
      body: {
        viewMode: 'study',
        courses: [
          { courseId, access: { accessType: 'course', expiresAt: expiresAt.toISOString() } },
        ],
      },
    })
    const completed = await s.membersRequest(`/members/lessons/${firstId}/complete`, {
      method: 'POST',
      headers,
      body: {},
    })
    expect({ status: completed.status, body: await completed.json() }).toMatchObject({
      status: 200,
    })
    expect(
      await db
        .select()
        .from(lessonCompletions)
        .where(
          and(eq(lessonCompletions.userId, profileId), eq(lessonCompletions.lessonId, firstId)),
        ),
    ).toHaveLength(1)
    // A navegação de origem A é fato interno explícito desta fixture, com binding declarado.
    await db
      .insert(learningLessonSubjects)
      .values({
        subjectId: profileId,
        lessonId,
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: home.principalId,
        createdAt: new Date(),
      })
      .onConflictDoNothing()
    await db.insert(lessonNavigation).values({
      subjectKind: 'learner_profile',
      userId: profileId,
      accountId: home.principalId,
      lessonId,
      sectionId: randomUUID(),
      updatedAt: new Date(),
    })
    const resumed = await s.membersRequest('/members/courses?audience=kids', { headers })
    expect({ status: resumed.status, body: await resumed.json() }).toMatchObject({
      status: 200,
      body: {
        viewMode: 'study',
        courses: [
          {
            courseId,
            progress: { completedLessons: 1, totalLessons: 2, percent: 50 },
            continueLessonId: lessonId,
          },
        ],
      },
    })
    // UUID igual não faz o registro adulto se tornar um fato do perfil infantil.
    await s.db.insert(users).values({
      id: profileId,
      email: `coincident-${profileId}@example.test`,
      passwordHash: 'synthetic',
      firstName: 'Adulto',
      lastName: 'Sintético',
      role: 'customer',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await db
      .update(learningLessonSubjects)
      .set({ subjectKind: 'adult_account', creatorAccountSnapshotId: profileId })
      .where(
        and(
          eq(learningLessonSubjects.subjectId, profileId),
          eq(learningLessonSubjects.lessonId, firstId),
        ),
      )
    try {
      const collision = await s.membersRequest('/members/courses?audience=kids', { headers })
      expect({ status: collision.status, body: await collision.json() }).toMatchObject({
        status: 409,
        body: { error: { code: 'LEARNING_CONFLICT' } },
      })
    } finally {
      await db
        .update(learningLessonSubjects)
        .set({ subjectKind: 'learner_profile', creatorAccountSnapshotId: home.principalId })
        .where(
          and(
            eq(learningLessonSubjects.subjectId, profileId),
            eq(learningLessonSubjects.lessonId, firstId),
          ),
        )
    }
    const issued = await s.membersRequest(certificatePath, { method: 'POST', headers, body: {} }),
      issuedBody: unknown = await issued.json()
    expect({ status: issued.status, body: issuedBody }).toMatchObject({ status: 200 })
    const certificate = Certificate.parse(issuedBody).certificate
    expect(certificate.studentName).toBe('Criança Sintética')
    const reward = await db
      .select()
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, profileId),
          eq(xpEvents.sourceType, 'lesson_complete'),
          eq(xpEvents.sourceId, lessonId),
        ),
      )
    expect(reward).toHaveLength(1)
    const stored = await db
      .select()
      .from(certificatesIssued)
      .where(eq(certificatesIssued.id, certificate.id))
    expect(stored[0]?.accountId).toBe(home.principalId)
    expect(stored[0]?.subjectKind).toBe('learner_profile')
    const rated = await s.membersRequest(`${coursePath}/rating`, {
      method: 'PUT',
      headers,
      body: { rating: 4, comment: 'Opinião própria de ensaio' },
    })
    expect({ status: rated.status, body: await rated.json() }).toMatchObject({
      status: 200,
      body: { rating: 4, comment: 'Opinião própria de ensaio' },
    })
    const rating = await s.membersRequest(`${coursePath}/rating`, { headers })
    expect({ status: rating.status, body: await rating.json() }).toMatchObject({
      status: 200,
      body: { rating: { rating: 4 }, legacyState: 'known', classificationReasons: [] },
    })
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, profileId),
            eq(xpEvents.sourceType, 'course_rated'),
            eq(xpEvents.sourceId, courseId),
          ),
        ),
    ).toHaveLength(1)
    entitlement.revoke(new Date())
    expect(await enrollment.update(entitlement)).toBe(true)
    expect((await s.membersRequest(coursePath, { headers })).status).toBe(403)
    const exported = await s.membersRequest(`/members/certificates/${certificate.id}/export`, {
      headers,
    })
    expect({ status: exported.status, body: await exported.json() }).toMatchObject({
      status: 200,
      body: { certificate: { id: certificate.id, serial: certificate.serial } },
    })
    const replay = await s.membersRequest(certificatePath, { method: 'POST', headers, body: {} })
    expect({ status: replay.status, body: await replay.json() }).toMatchObject({
      status: 200,
      body: { certificate: { id: certificate.id } },
    })
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, profileId),
            eq(xpEvents.sourceType, 'lesson_complete'),
            eq(xpEvents.sourceId, lessonId),
          ),
        ),
    ).toHaveLength(1)
    const listed = await s.membersRequest('/members/certificates', { headers })
    expect({ status: listed.status, body: await listed.json() }).toMatchObject({
      status: 200,
      body: { certificates: [{ id: certificate.id }], legacyState: 'known' },
    })
    await db.delete(courses).where(eq(courses.id, courseId))
    const permanent = await s.membersRequest(`/members/certificates/${certificate.id}/export`, {
      headers,
    })
    expect({ status: permanent.status, body: await permanent.json() }).toMatchObject({
      status: 200,
      body: { certificate: { id: certificate.id }, config: null },
    })
    const revokedAt = new Date()
    await db
      .update(certificatesIssued)
      .set({ revokedAt })
      .where(eq(certificatesIssued.id, certificate.id))
    expect(
      (await s.membersRequest(`/members/certificates/${certificate.id}/export`, { headers }))
        .status,
    ).toBe(410)
  }, 60_000)
  test('equipe estuda no Família com fatos reais; só o Admin pede prévia editorial, sem matrícula virtual', async () => {
    if (!stack) throw Error('Stack real ausente.')
    const s = stack,
      staff = await s.superadmin('staff'),
      headers = {
        'x-auth-user-id': staff.userId,
        'x-auth-user-role': 'staff',
        'x-auth-user-status': 'active',
        'x-consumer-id': 'member-shell',
        'x-auth-regular-session-id': staff.sessionId,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      },
      db = drizzle(s.membersSql, { schema: membersSchema }),
      at = new Date(),
      courseId = randomUUID(),
      adultCourseId = randomUUID()
    await db.insert(courses).values([
      {
        id: courseId,
        slug: `preview-${courseId}`,
        title: 'Metadados publicados',
        audience: 'kids',
        status: 'published',
        createdAt: at,
        updatedAt: at,
      },
      {
        id: adultCourseId,
        slug: `estudo-${adultCourseId}`,
        title: 'Estudo real do adulto',
        audience: 'adult',
        status: 'published',
        createdAt: at,
        updatedAt: at,
      },
    ])
    const study = await s.membersRequest('/members/courses?audience=adult', { headers }),
      studyBody = z
        .object({
          viewMode: z.literal('study'),
          courses: z.array(z.record(z.string(), z.unknown())),
        })
        .parse(await study.json())
    expect(study.status).toBe(200)
    expect(studyBody.courses.find((item) => item.courseId === adultCourseId)).toMatchObject({
      courseId: adultCourseId,
      milestones: { completed: false, showcased: false },
      progress: { completedLessons: 0 },
    })
    expect(studyBody.courses.some((item) => item.courseId === courseId)).toBe(false)
    expect((await s.membersRequest('/members/courses?audience=kids', { headers })).status).toBe(403)
    expect(
      await db.select().from(entitlements).where(eq(entitlements.userId, staff.userId)),
    ).toHaveLength(0)
    const previewHeaders = { ...headers, 'x-consumer-id': 'admin-bff' },
      response = await s.membersRequest('/members/courses?audience=kids', {
        headers: previewHeaders,
      }),
      raw: unknown = await response.json(),
      view = z
        .object({
          viewMode: z.literal('content_preview'),
          courses: z.array(z.record(z.string(), z.unknown())),
        })
        .parse(raw),
      entry = view.courses.find((item) => item.courseId === courseId)
    expect(response.status).toBe(200)
    expect(entry).toBeDefined()
    for (const field of ['access', 'hasAccess', 'progress', 'milestones', 'continueLessonId'])
      expect(Object.keys(entry ?? {})).not.toContain(field)
    await s.db
      .update(users)
      .set({ role: 'customer', version: sql`${users.version}+1` })
      .where(eq(users.id, staff.userId))
    expect(
      (await s.membersRequest('/members/courses?audience=kids', { headers: previewHeaders }))
        .status,
    ).toBe(403)
  }, 30000)
  test('responsável sem família ou criança lista o curso parental comprado por sua sessão OwnParent atual', async () => {
    if (!stack) throw Error('Stack real ausente.')
    const s = stack,
      userId = await s.user(),
      parent = await s.parentSession(userId),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      at = new Date(),
      courseId = randomUUID(),
      slug = `pais-${courseId}`,
      headers = {
        ...parent.headers,
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
      }
    await db.insert(courses).values({
      id: courseId,
      slug,
      title: 'Curso parental',
      audience: 'kids',
      learner: 'parents',
      status: 'published',
      createdAt: at,
      updatedAt: at,
    })
    const snapshot: EntitlementSnapshot = {
      offerId: randomUUID(),
      offerSlug: slug,
      productId: randomUUID(),
      sku: slug,
      name: 'Curso parental',
      kind: 'course',
      accessType: 'course' as const,
      courseRef: slug,
      fulfillment: null,
      resolvedAt: at.toISOString(),
      accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    }
    await new DrizzleEntitlementRepository(db).save(
      EntitlementAggregate.grant({
        id: randomUUID(),
        userId,
        productId: snapshot.productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: slug,
        snapshot,
        offerId: snapshot.offerId,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: at,
        expiresAt: null,
        idempotencyKey: randomUUID(),
      }),
    )
    const response = await s.membersRequest('/members/courses?audience=kids&learner=parents', {
      headers,
    })
    expect({ status: response.status, body: await response.json() }).toMatchObject({
      status: 200,
      body: {
        viewMode: 'study',
        courses: [
          {
            courseId,
            access: { accessType: 'course', expiresAt: null },
            accessReason: 'direct-purchase',
          },
        ],
      },
    })

    const moduleId = randomUUID(),
      lessonId = randomUUID()
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Aula dos pais', createdAt: at, updatedAt: at })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'aula-dos-pais',
      title: 'Aula dos pais',
      isPublished: true,
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(lessonBlocks).values({
      id: randomUUID(),
      lessonId,
      kind: 'rich_text',
      content: { kind: 'rich_text', markdown: 'Orientação aos responsáveis' },
    })
    const lessonBefore = await s.membersRequest(`/members/courses/${slug}/lessons/${lessonId}`, {
      headers,
    })
    expect({ status: lessonBefore.status, body: await lessonBefore.json() }).toMatchObject({
      status: 200,
    })
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, parent.sessionId))
    const lessonAfter = await s.membersRequest(`/members/courses/${slug}/lessons/${lessonId}`, {
      headers,
    })
    expect({ status: lessonAfter.status, body: await lessonAfter.json() }).toMatchObject({
      status: 403,
    })
  }, 30000)

  test('perfil privado anterior conserva a compra V1 de A através do fato financeiro explícito V2', async () => {
    if (!stack) throw new Error('Stack real ausente')
    const s = stack,
      creator = await s.user(),
      profileId = randomUUID(),
      now = new Date(),
      birth = new Date(),
      courseId = randomUUID(),
      slug = `privado-${courseId}`
    birth.setUTCFullYear(birth.getUTCFullYear() - 9)
    await s.db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      name: 'Criador privado QA',
      birthDate: birth.toISOString().slice(0, 10),
      status: 'active',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    const study = await s.studySession(creator, profileId),
      db = drizzle(s.membersSql, { schema: membersSchema })
    await db.insert(courses).values({
      id: courseId,
      slug,
      title: 'Curso comprado anteriormente',
      audience: 'kids',
      learner: 'child',
      status: 'published',
      modality: 'recorded',
      createdAt: now,
      updatedAt: now,
    })
    const snapshot: EntitlementSnapshot = {
      offerId: randomUUID(),
      offerSlug: slug,
      productId: randomUUID(),
      sku: slug,
      name: 'Compra anterior',
      kind: 'course',
      accessType: 'course',
      courseRef: slug,
      fulfillment: null,
      resolvedAt: now.toISOString(),
      accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    }
    await new DrizzleEntitlementRepository(db).save(
      EntitlementAggregate.grant({
        id: randomUUID(),
        userId: creator,
        productId: snapshot.productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: slug,
        offerId: snapshot.offerId,
        snapshot,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: now,
        expiresAt: null,
        idempotencyKey: randomUUID(),
      }),
    )
    const headers = {
      'x-auth-user-id': profileId,
      'x-auth-account-id': creator,
      'x-auth-user-role': 'customer',
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'student',
      [KIDS_IDENTITY_HEADERS.sessionId]: study.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
    }
    // Registro histórico sintético criado pela rotina legada real; não é matrícula, prêmio ou Study.
    expect(
      await new DrizzleKidsJourneyRepository(db).initializeProfile({
        userId: profileId,
        accountId: creator,
      }),
    ).not.toBeNull()
    const detail = await s.membersRequest(`/members/courses/${slug}`, { headers })
    expect({ status: detail.status, body: await detail.json() }).toMatchObject({
      status: 200,
      body: { id: courseId, viewMode: 'study', access: { accessType: 'course' } },
    })
    const response = await s.membersRequest('/members/courses?audience=kids', { headers })
    expect(response.status).toBe(200)
    const collection = z
      .object({
        courses: z.array(
          z.object({ courseId: z.uuid(), access: z.object({ accessType: z.string() }).nullable() }),
        ),
      })
      .parse(await response.json())
    expect(
      collection.courses.find((course) => course.courseId === courseId)?.access?.accessType,
    ).toBe('course')
  }, 30_000)
})
