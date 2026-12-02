import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultRemovalPurposeRequestSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { createAdultRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/adult-removal-purpose-http.gateway'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  adultProfiles,
  adultRemovalPeerReceipts,
  certificatesIssued,
  courseRatings,
  courses,
  learningLessonSubjects,
  learningPreferences,
  lessonCompletions,
  lessonEvidence,
  lessonSectionProgress,
  lessons,
  modules,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Prova SQL do par Members da remoção adulta V2 (P1-02/A6). O propósito passa pelo gateway HTTP
 * real (correlação, hash e janela); o conteúdo do Auth é uma resposta montada aqui. A autoridade
 * real Auth↔Members é provada no probe de aceite (A8), não neste arquivo.
 */
const at = Date.parse('2026-12-01T12:00:00.000Z')
let database: Awaited<ReturnType<typeof openAccessRightsDatabase>> | null = null
const db = () => {
  if (!database) throw new Error('Banco não preparado.')
  return database.connection.db
}

function purposeFor(
  operationId: string,
  accountId: string,
  options: { confirmed?: boolean; purposeHash?: string } = {},
) {
  const request = AdultRemovalPurposeRequestSchema.parse({
      purpose: 'adult_removal_purpose_v2',
      operationId,
      target: { kind: 'adult_account', accountId },
    }),
    confirmation =
      options.confirmed === false
        ? null
        : {
            operationId,
            caseId: randomUUID(),
            target: request.target,
            state: 'confirmed' as const,
            purposeHash: options.purposeHash ?? '1'.repeat(64),
            confirmedAt: new Date(at - 1000).toISOString(),
            counts: {
              profiles: 1,
              guardianships: 1,
              financialFamilies: 1,
              memberships: 1,
              adultInstitutionLinks: 0,
            },
            captureHash: '2'.repeat(64),
            scopeHash: '3'.repeat(64),
            fencedAccountVersion: 1,
          }
  return {
    source: 'auth-adult-removal-purpose-v2' as const,
    request,
    confirmation,
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
    snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
  }
}
function service(answer: (body: { operationId: string }) => Response) {
  const clock = () => new Date(at + 10)
  return new AdultRemovalPeerService(
    createAdultRemovalPurposeHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'token-de-teste-interno',
      clock,
      fetchImpl: async (_url, init) => answer(JSON.parse(String(init?.body))),
    }),
    new DrizzleAdultRemovalPeerRepository(db(), clock),
    clock,
  )
}
async function seed(kidsCreatorId?: string) {
  const accountId = randomUUID(),
    now = new Date(at - 60_000),
    kidsCourse = randomUUID(),
    adultCourse = randomUUID(),
    kidsLesson = randomUUID(),
    adultLesson = randomUUID()
  for (const [id, audience] of [
    [kidsCourse, 'kids'],
    [adultCourse, 'adult'],
  ] as const)
    await db()
      .insert(courses)
      .values({ id, slug: `c-${id}`, title: 'Curso', audience, createdAt: now, updatedAt: now })
  for (const [lesson, course] of [
    [kidsLesson, kidsCourse],
    [adultLesson, adultCourse],
  ] as const) {
    const moduleId = randomUUID()
    await db()
      .insert(modules)
      .values({ id: moduleId, courseId: course, title: 'M', createdAt: now, updatedAt: now })
    await db()
      .insert(lessons)
      .values({
        id: lesson,
        moduleId,
        courseId: course,
        slug: `l-${lesson}`,
        title: 'Aula',
        createdAt: now,
        updatedAt: now,
      })
  }
  // O perfil-padrão legado tem o MESMO UUID da conta: o que é Kids dele precisa ficar.
  await db()
    .insert(lessonCompletions)
    .values([
      {
        id: randomUUID(),
        userId: accountId,
        lessonId: kidsLesson,
        courseId: kidsCourse,
        completedAt: now,
      },
      {
        id: randomUUID(),
        userId: accountId,
        lessonId: adultLesson,
        courseId: adultCourse,
        completedAt: now,
      },
    ])
  await db()
    .insert(xpEvents)
    .values([
      {
        id: randomUUID(),
        userId: accountId,
        audience: 'kids',
        sourceType: 'lesson_complete',
        sourceId: kidsLesson,
        amount: 10,
        createdAt: now,
      },
      {
        id: randomUUID(),
        userId: accountId,
        audience: 'adult',
        sourceType: 'lesson_complete',
        sourceId: adultLesson,
        amount: 10,
        createdAt: now,
      },
    ])
  await db()
    .insert(adultProfiles)
    .values({ userId: accountId, displayName: 'Adulto', updatedAt: now })
  await db()
    .insert(learningPreferences)
    .values([
      { subjectKind: 'adult_account', subjectId: accountId, palette: 'blue', updatedAt: now },
      { subjectKind: 'learner_profile', subjectId: accountId, palette: 'pink', updatedAt: now },
    ])
  await db()
    .insert(learningLessonSubjects)
    .values([
      {
        subjectId: accountId,
        lessonId: kidsLesson,
        subjectKind: 'learner_profile',
        creatorAccountSnapshotId: kidsCreatorId ?? accountId,
        createdAt: now,
      },
      {
        subjectId: accountId,
        lessonId: adultLesson,
        subjectKind: 'adult_account',
        creatorAccountSnapshotId: accountId,
        createdAt: now,
      },
    ])
  return { accountId, kidsLesson, adultLesson, kidsCourse, adultCourse }
}
async function count(table: PgTable, where: SQL | undefined) {
  const rows = await db().select({ one: sql`1` }).from(table).where(where)
  return rows.length
}

describe.skipIf(!accessRightsDatabaseUrl)('par Members da remoção adulta V2', () => {
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  })
  afterAll(async () => {
    await database?.close()
  })

  test('apaga só o namespace adulto e preserva a criança de UUID igual; replay devolve o recibo', async () => {
    const s = await seed(),
      operationId = randomUUID(),
      peer = service(({ operationId: op }) => Response.json(purposeFor(op, s.accountId))),
      command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'members' as const,
        operationId,
        target: { kind: 'adult_account' as const, accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      },
      receipt = await peer.purge(command)
    expect(receipt.state).toBe('peer_purged')
    expect(receipt.policy).toBe('members-adult-namespace-v2')
    expect(receipt.deleted.adult_profiles).toBe(1)
    expect(receipt.deleted.xp_events).toBe(1)
    expect(receipt.deleted.lesson_completions).toBe(1)
    expect(receipt.deleted.learning_preferences).toBe(1)
    expect(receipt.retained.creations).toBe(0)
    // Kids do perfil de UUID igual continua intacto.
    expect(
      await count(xpEvents, and(eq(xpEvents.userId, s.accountId), eq(xpEvents.audience, 'kids'))),
    ).toBe(1)
    expect(
      await count(
        lessonCompletions,
        and(
          eq(lessonCompletions.userId, s.accountId),
          eq(lessonCompletions.lessonId, s.kidsLesson),
        ),
      ),
    ).toBe(1)
    expect(
      await count(
        learningPreferences,
        and(
          eq(learningPreferences.subjectKind, 'learner_profile'),
          eq(learningPreferences.subjectId, s.accountId),
        ),
      ),
    ).toBe(1)
    expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(0)
    // Replay: mesmo recibo, nenhum efeito novo.
    const again = await peer.purge(command)
    expect(again.receiptHash).toBe(receipt.receiptHash)
    expect(
      await count(adultRemovalPeerReceipts, eq(adultRemovalPeerReceipts.operationId, operationId)),
    ).toBe(1)
    // Mesmo operationId com outro propósito: conflito, sem tocar o recibo.
    const other = service(({ operationId: op }) =>
      Response.json(purposeFor(op, s.accountId, { purposeHash: '9'.repeat(64) })),
    )
    const failure = await other.purge({ ...command, expectedPurposeHash: '9'.repeat(64) }).then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(failure).toBe('ADULT_REMOVAL_PEER_CONFLICT')
  })

  test('catálogo reclassificado não muda namespace histórico; legado sem sujeito fica para revisão', async () => {
    const s = await seed(),
      now = new Date(at - 60000),
      moduleId = randomUUID(),
      legacyLesson = randomUUID()
    await db().insert(modules).values({
      id: moduleId,
      courseId: s.kidsCourse,
      title: 'Legado',
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    })
    await db().insert(lessons).values({
      id: legacyLesson,
      moduleId,
      courseId: s.kidsCourse,
      slug: legacyLesson,
      title: 'Sem classificação',
      createdAt: now,
      updatedAt: now,
    })
    await db().insert(lessonCompletions).values({
      id: randomUUID(),
      userId: s.accountId,
      lessonId: legacyLesson,
      courseId: s.kidsCourse,
      completedAt: now,
    })
    await db().insert(courseRatings).values({
      id: randomUUID(),
      userId: s.accountId,
      courseId: s.kidsCourse,
      ratingHalf: 10,
      createdAt: now,
      updatedAt: now,
    })
    const certificate = (courseId: string) => ({
      id: randomUUID(),
      userId: s.accountId,
      accountId: s.accountId,
      courseId,
      courseRef: courseId,
      serial: randomUUID(),
      studentName: 'Pessoa',
      courseTitle: 'Curso histórico',
      completedAt: now,
      issuedAt: now,
    })
    await db()
      .insert(certificatesIssued)
      .values([
        { ...certificate(s.kidsCourse), subjectKind: null },
        { ...certificate(s.adultCourse), subjectKind: 'adult_account' },
        { ...certificate(randomUUID()), subjectKind: 'learner_profile' },
      ])
    await db().update(courses).set({ audience: 'adult' }).where(eq(courses.id, s.kidsCourse))
    await db().update(courses).set({ audience: 'kids' }).where(eq(courses.id, s.adultCourse))
    const peer = service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId)))
    const command = {
      purpose: 'adult_removal_peer_v2' as const,
      namespace: 'members' as const,
      operationId: randomUUID(),
      target: { kind: 'adult_account' as const, accountId: s.accountId },
      expectedPurposeHash: '1'.repeat(64),
    }
    const receipt = await peer.purge(command)
    const completions = await db()
      .select({ lessonId: lessonCompletions.lessonId })
      .from(lessonCompletions)
      .where(eq(lessonCompletions.userId, s.accountId))
    expect(completions.map((row) => row.lessonId).sort()).toEqual(
      [s.kidsLesson, legacyLesson].sort(),
    )
    const certificates = await db()
      .select({ subjectKind: certificatesIssued.subjectKind })
      .from(certificatesIssued)
      .where(eq(certificatesIssued.userId, s.accountId))
    expect(certificates.map((row) => row.subjectKind ?? 'unclassified').sort()).toEqual([
      'learner_profile',
      'unclassified',
    ])
    expect(await count(courseRatings, eq(courseRatings.userId, s.accountId))).toBe(1)
    expect(receipt.deleted.lesson_completions).toBe(1)
    expect(receipt.retained.ambiguous_lesson_completions).toBe(1)
    expect(receipt.retained.ambiguous_certificates_issued).toBe(1)
    expect(receipt.retained.ambiguous_course_ratings).toBe(1)
    expect(await peer.purge(command)).toEqual(receipt)
  })

  test('binding adulto não repara proveniência divergente ou nula dos próprios fatos', async () => {
    const foreign = randomUUID(),
      s = await seed(foreign),
      now = new Date(at)
    await db()
      .insert(lessonEvidence)
      .values(
        [s.accountId, foreign, null].map((accountId) => ({
          id: randomUUID(),
          userId: s.accountId,
          accountId,
          lessonId: s.adultLesson,
          kind: 'platform_action' as const,
          revision: 'r1',
          payload: {},
          createdAt: now,
        })),
      )
    await db()
      .insert(lessonSectionProgress)
      .values(
        [s.accountId, foreign].map((accountId) => ({
          userId: s.accountId,
          accountId,
          lessonId: s.adultLesson,
          sectionId: randomUUID(),
          revision: 'r1',
        })),
      )
    await db().insert(lessonEvidence).values({
      id: randomUUID(),
      userId: s.accountId,
      accountId: foreign,
      lessonId: s.kidsLesson,
      kind: 'platform_action',
      revision: 'r1',
      payload: {},
      createdAt: now,
    })
    await db().insert(lessonSectionProgress).values({
      userId: s.accountId,
      accountId: foreign,
      lessonId: s.kidsLesson,
      sectionId: randomUUID(),
      revision: 'r1',
    })
    const receipt = await service(({ operationId }) =>
      Response.json(purposeFor(operationId, s.accountId)),
    ).purge({
      purpose: 'adult_removal_peer_v2',
      namespace: 'members',
      operationId: randomUUID(),
      target: { kind: 'adult_account', accountId: s.accountId },
      expectedPurposeHash: '1'.repeat(64),
    })
    expect(await count(lessonEvidence, eq(lessonEvidence.userId, s.accountId))).toBe(3)
    expect(await count(lessonSectionProgress, eq(lessonSectionProgress.userId, s.accountId))).toBe(
      2,
    )
    expect(receipt.deleted.lesson_evidence).toBe(1)
    expect(receipt.deleted.lesson_section_progress).toBe(1)
    expect(receipt.retained.ambiguous_lesson_evidence).toBe(2)
    expect(receipt.retained.ambiguous_lesson_section_progress).toBe(1)
  })

  test('sem confirmação, com hash diferente ou Auth fora do ar nada é apagado', async () => {
    const s = await seed(),
      command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'members' as const,
        operationId: randomUUID(),
        target: { kind: 'adult_account' as const, accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      },
      outcomes = [
        service(({ operationId }) =>
          Response.json(purposeFor(operationId, s.accountId, { confirmed: false })),
        ),
        service(({ operationId }) =>
          Response.json(purposeFor(operationId, s.accountId, { purposeHash: '8'.repeat(64) })),
        ),
        service(() => new Response('indisponível', { status: 503 })),
      ]
    const codes = []
    for (const peer of outcomes)
      codes.push(
        await peer.purge(command).then(
          () => null,
          (error: { code?: string }) => error.code,
        ),
      )
    expect(codes).toEqual([
      'ADULT_REMOVAL_PEER_NOT_CONFIRMED',
      'ADULT_REMOVAL_PEER_NOT_CONFIRMED',
      'ADULT_REMOVAL_PURPOSE_UNAVAILABLE',
    ])
    expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(1)
    expect(
      await count(xpEvents, and(eq(xpEvents.userId, s.accountId), eq(xpEvents.audience, 'adult'))),
    ).toBe(1)
    expect(
      await count(
        adultRemovalPeerReceipts,
        eq(adultRemovalPeerReceipts.operationId, command.operationId),
      ),
    ).toBe(0)
  })
})
