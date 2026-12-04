import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleJourneyHistoryConversionRepository } from '../../src/infrastructure/persistence/drizzle/journey-history-conversion.repository'
import {
  courseEquivalences,
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Jornada única (J5) no PostgreSQL real: a conversão do histórico dos adultos das cópias `-adulto`
 * para os cursos canônicos, pela prova de equivalência.
 * - O fato adulto na cópia vai para o canônico com as mesmas datas e o mesmo id.
 * - O fato da criança não muda; o fato sem mapa e o que já existe no canônico ficam pendentes.
 * - Repetir não duplica; desfazer devolve o que foi convertido e preserva o fato novo.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Conversão do histórico da Jornada (J5)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const now = new Date('2026-12-04T12:00:00.000Z')
  const studied = new Date('2026-10-01T09:30:00.000Z')

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)

  async function course(audience: 'kids' | 'adult') {
    const courseId = randomUUID()
    const moduleId = randomUUID()
    const lessonId = randomUUID()
    const blockId = randomUUID()
    const extraLesson = randomUUID()
    const db = database.connection.db
    await db.insert(courses).values({
      id: courseId,
      slug: `conversao-${courseId}`,
      title: 'Curso',
      audience,
      status: 'published',
      createdAt: now,
      updatedAt: now,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Módulo', createdAt: now, updatedAt: now })
    await db.insert(lessons).values(
      [lessonId, extraLesson].map((id, index) => ({
        id,
        moduleId,
        courseId,
        slug: `aula-${id}`,
        title: `Aula ${index + 1}`,
        sortOrder: index,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })),
    )
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'studio',
      content: { kind: 'studio', level: 'iniciante' } as never,
      contentRevision: 'rev-1',
    })
    return { courseId, lessonId, blockId, extraLesson }
  }

  test('converte o adulto, preserva a criança, deixa pendente o que não tem prova e desfaz', async () => {
    const { sql } = database.connection
    const canonical = await course('kids')
    const copy = await course('adult')
    const buyer = randomUUID()
    const other = randomUUID()
    const child = randomUUID()
    // A prova só mapeia a primeira aula e o bloco; a segunda aula da cópia não tem par.
    await database.connection.db.insert(courseEquivalences).values({
      legacyCourseId: copy.courseId,
      canonicalCourseId: canonical.courseId,
      source: 'content_mirror',
      proof: {
        version: 1,
        source: 'content_mirror',
        legacyCourseId: copy.courseId,
        canonicalCourseId: canonical.courseId,
        mirrorHash: 'f'.repeat(64),
        maps: {
          modules: {},
          lessons: { [copy.lessonId]: canonical.lessonId },
          blocks: { [copy.blockId]: canonical.blockId },
          sections: {},
          attachments: {},
        },
        ambiguousLegacyIds: { modules: [], lessons: [], blocks: [], sections: [], attachments: [] },
        staleEntries: { modules: 0, lessons: 0, blocks: 0, sections: 0, attachments: 0 },
        unmappedLegacyLessonIds: [copy.extraLesson],
      },
      proofHash: 'e'.repeat(64),
      recordedBy: 'prova J5',
    })
    const completion = async (user: string, kind: string, lesson: string, courseId: string) =>
      sql`insert into members.lesson_completions (id, user_id, subject_kind, lesson_id, course_id, completed_at)
        values (${randomUUID()}, ${user}, ${kind}, ${lesson}, ${courseId}, ${studied.toISOString()}::timestamptz)`
    await completion(buyer, 'adult_account', copy.lessonId, copy.courseId)
    await completion(buyer, 'adult_account', copy.extraLesson, copy.courseId)
    await completion(child, 'learner_profile', copy.lessonId, copy.courseId)
    // O outro comprador já estudou o canônico: o fato antigo dele fica pendente.
    await completion(other, 'adult_account', copy.lessonId, copy.courseId)
    await completion(other, 'adult_account', canonical.lessonId, canonical.courseId)
    await sql`insert into members.lesson_progress (id, user_id, subject_kind, lesson_id, course_id, position_seconds, updated_at)
      values (${randomUUID()}, ${buyer}, 'adult_account', ${copy.lessonId}, ${copy.courseId}, 73, ${studied.toISOString()}::timestamptz)`

    // XP já ganho na cópia: a origem vai para o canônico (sem recompensa dupla depois).
    const xp = async (type: string, source: string) =>
      sql`insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
        values (${randomUUID()}, ${buyer}, 'adult', ${type}, ${source}, 10, ${studied.toISOString()}::timestamptz)`
    await xp('lesson_complete', copy.lessonId)
    await xp('objective_extra', randomUUID())

    const repository = new DrizzleJourneyHistoryConversionRepository(database.connection.db)
    const preview = await repository.preview([canonical.courseId])
    expect(preview.runId).toBeNull()
    expect(preview.counts.lesson_completions).toMatchObject({
      converted: 1,
      pending_unmapped: 1,
      pending_target_exists: 1,
    })

    const applied = await repository.apply({
      actor: 'prova J5',
      at: now,
      canonicalCourseIds: [canonical.courseId],
    })
    expect(applied.runId).not.toBeNull()
    const buyerRows = await sql<{ lesson_id: string; course_id: string; completed_at: string }[]>`
      select lesson_id, course_id, completed_at from members.lesson_completions
      where user_id = ${buyer} order by completed_at, lesson_id`
    expect(buyerRows.map((row) => row.lesson_id).sort()).toEqual(
      [canonical.lessonId, copy.extraLesson].sort(),
    )
    expect(
      buyerRows.every((row) => new Date(row.completed_at).getTime() === studied.getTime()),
    ).toBe(true)
    const [position] = await sql<{ lesson_id: string; position_seconds: number }[]>`
      select lesson_id, position_seconds from members.lesson_progress where user_id = ${buyer}`
    expect(position).toEqual({ lesson_id: canonical.lessonId, position_seconds: 73 })
    const xpSources = await sql<{ source_type: string; source_id: string }[]>`
      select source_type, source_id from members.xp_events where user_id = ${buyer}
      order by source_type`
    expect(xpSources.find((row) => row.source_type === 'lesson_complete')?.source_id).toBe(
      canonical.lessonId,
    )
    // O objetivo extra tem origem derivada (aula, parte e objetivo): não é alcançado e fica como está.
    expect(applied.counts.xp_events).toMatchObject({ converted: 1 })
    const [childRow] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions where user_id = ${child}`
    expect(childRow?.lesson_id).toBe(copy.lessonId)
    expect(applied.pending.map((row) => `${row.subjectId}:${row.reason}`).sort()).toEqual(
      [`${buyer}:unmapped`, `${other}:target_exists`].sort(),
    )

    // Repetir não duplica: nada mais a converter.
    const again = await repository.apply({
      actor: 'prova J5',
      at: now,
      canonicalCourseIds: [canonical.courseId],
    })
    expect(again.counts.lesson_completions?.converted ?? 0).toBe(0)

    // Desfazer devolve o que foi convertido.
    const reverted = await repository.revert({ runId: applied.runId!, at: now })
    expect(reverted.lesson_completions).toMatchObject({ reverted: 1 })
    const [back] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions
      where user_id = ${buyer} and lesson_id <> ${copy.extraLesson}`
    expect(back?.lesson_id).toBe(copy.lessonId)
  })
})
