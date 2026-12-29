/** Auth/OwnRegular e Members reais por HTTP; o transporte do Gateway é explícito nesta prova. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import {
  certificatesIssued,
  courseRatings,
  courses,
  learningCourseRatings,
  schema as membersSchema,
} from '../../../members/src/infrastructure/persistence/drizzle/schema'
import { refreshTokenFamilies, users } from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02: histórico administrativo com autoridade Auth real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  test('separa os namespaces, preserva certificado após retirada do curso e recusa papel/sessão revogados', async () => {
    if (!stack) throw new Error('Stack ausente')
    const s = stack,
      operator = await s.superadmin(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 2),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const now = new Date(),
      db = drizzle(s.membersSql, { schema: membersSchema }),
      courseId = randomUUID()
    // UUID coincidente é dado válido; o namespace, e não a coincidência, decide a leitura.
    await s.db.insert(users).values({
      id: profileId,
      email: `${profileId}@example.test`,
      passwordHash: 'synthetic',
      firstName: 'Adulto',
      lastName: 'Sintético',
      role: 'customer',
      status: 'active',
      passwordSetAt: now,
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(courses).values({
      id: courseId,
      slug: `history-${courseId}`,
      title: 'Curso Kids',
      audience: 'kids',
      learner: 'child',
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    await db.insert(learningCourseRatings).values([
      {
        id: randomUUID(),
        subjectKind: 'learner_profile',
        subjectId: profileId,
        creatorAccountSnapshotId: home.principalId,
        courseId,
        ratingHalf: 10,
        comment: 'Criança',
        feedbackAnswers: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        subjectKind: 'adult_account',
        subjectId: profileId,
        creatorAccountSnapshotId: profileId,
        courseId,
        ratingHalf: 6,
        comment: 'Adulto',
        feedbackAnswers: null,
        createdAt: now,
        updatedAt: now,
      },
    ])
    await db.insert(courseRatings).values({
      subjectKind: 'learner_profile',
      id: randomUUID(),
      userId: profileId,
      courseId,
      ratingHalf: 2,
      comment: 'Sem classificação',
      feedbackAnswers: null,
      createdAt: now,
      updatedAt: now,
    })
    const certificateId = randomUUID()
    await db.insert(certificatesIssued).values({
      id: certificateId,
      userId: profileId,
      accountId: home.principalId,
      subjectKind: 'learner_profile',
      courseId,
      courseRef: 'curso-historico',
      courseTitle: 'Título emitido',
      studentName: 'Criança',
      serial: randomUUID(),
      issuedAt: now,
      completedAt: now,
      revokedAt: null,
      workloadHours: 12,
    })
    const headers = {
      'x-auth-user-id': operator.userId,
      'x-auth-user-role': 'superadmin',
      'x-auth-user-status': 'active',
      [REGULAR_SESSION_HEADER]: operator.sessionId,
      [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
    }
    const read = (kind: 'learner_profile' | 'adult_account', resource = 'ratings', extra = {}) =>
      s.membersRequest(`/members/admin/learners/${kind}/${profileId}/${resource}`, {
        headers: { ...headers, ...extra },
      })
    const child = await read('learner_profile')
    expect(child.status).toBe(200)
    expect(child.headers.get('cache-control')).toContain('no-store')
    expect(await child.json()).toMatchObject({
      subject: { kind: 'learner_profile', profileId },
      ratings: [{ rating: 5, comment: 'Criança' }],
      legacyState: 'classification_pending',
    })
    const adult = await read('adult_account')
    expect(adult.status).toBe(200)
    expect(await adult.json()).toMatchObject({ ratings: [{ rating: 3, comment: 'Adulto' }] })
    await db.delete(courses).where(eq(courses.id, courseId))
    const certificates = await read('learner_profile', 'certificates')
    expect(certificates.status).toBe(200)
    expect(await certificates.json()).toMatchObject({
      certificates: [{ id: certificateId, courseTitle: 'Título emitido', workloadHours: 12 }],
    })
    expect(
      (await read('learner_profile', 'ratings', { 'x-auth-account-id': home.principalId })).status,
    ).toBe(403)
    await s.db.update(users).set({ role: 'staff' }).where(eq(users.id, operator.userId))
    expect((await read('learner_profile')).status).toBe(403)
    await s.db.update(users).set({ role: 'superadmin' }).where(eq(users.id, operator.userId))
    await s.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, operator.sessionId))
    expect((await read('learner_profile')).status).toBe(403)
    expect(
      (await s.membersRequest(`/members/admin/members/${profileId}/ratings`, { headers })).status,
    ).toBe(404)
  })
})
