import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EMPTY_ADULT_JOURNEY_POLICY } from '@sistemazero/core/journey'
import { creatorCurriculumFixture } from '../../../core/tests/fixtures/creator-curriculum'
import {
  curriculumCourseIds,
  translateCreatorCurriculum,
} from '../../src/domain/journey-unification/curriculum-translation'
import { publishCreatorJourneyCurriculum } from '../../src/infrastructure/persistence/drizzle/creator-journey-curriculum-store'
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
 * - A Jornada adulta passa a citar o currículo canônico na mesma transação (J5c), a publicação
 *   seguinte também, e a reversão da última conversão a devolve ao currículo de antes.
 */
describe.skipIf(!accessRightsDatabaseUrl)('Conversão do histórico da Jornada (J5)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const now = new Date('2026-12-04T12:00:00.000Z')
  const later = new Date('2026-12-04T12:05:00.000Z')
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

    // O projeto do Estúdio do adulto na cópia: o vínculo e a base da aula vão juntos.
    const baselineId = randomUUID()
    await sql`insert into members.studio_lesson_baselines (id, block_id, lesson_id, course_id, configuration, created_at)
      values (${baselineId}, ${copy.blockId}, ${copy.lessonId}, ${copy.courseId}, '{}'::jsonb, ${studied.toISOString()}::timestamptz)`
    await sql`insert into members.studio_lesson_bindings (user_id, subject_kind, account_id, block_id, baseline_id, created_at)
      values (${buyer}, 'adult_account', ${buyer}, ${copy.blockId}, ${baselineId}, ${studied.toISOString()}::timestamptz)`

    // A fonte única já tem uma revisão (cursos canônicos) e a Jornada adulta cita as cópias.
    const fixture = creatorCurriculumFixture()
    const translate = (ids: string[]) => {
      const out = translateCreatorCurriculum(
        fixture,
        new Map(curriculumCourseIds(fixture).map((id, index) => [id, ids[index]!])),
      )
      if (!out.ok) throw new Error('Fixture sem tradução')
      return out.curriculum
    }
    const size = curriculumCourseIds(fixture).length
    const canonicalCurriculum = translate(
      Array.from({ length: size }, (_, index) => (index === 0 ? canonical.courseId : randomUUID())),
    )
    const copiesCurriculum = translate(
      Array.from({ length: size }, (_, index) => (index === 0 ? copy.courseId : randomUUID())),
    )
    await sql`insert into members.adult_journey_policy (id, version, policy, updated_at)
      values ('adult', 1, ${JSON.stringify({ ...EMPTY_ADULT_JOURNEY_POLICY, curriculum: copiesCurriculum })}::jsonb, now())`
    const publish = (curriculum: typeof canonicalCurriculum) =>
      database.connection.db.transaction((tx) =>
        publishCreatorJourneyCurriculum(tx, { curriculum, kidsPolicyVersion: 1, now }),
      )
    // Antes da conversão, sem tradução para todas as cópias, a Jornada adulta não muda.
    expect((await publish(canonicalCurriculum)).adult.outcome).toBe('pending_equivalence')
    const adultCurriculum = async () => {
      const [row] = await sql<{ policy: { curriculum: unknown } }[]>`
        select policy from members.adult_journey_policy where id = 'adult'`
      return row?.policy.curriculum
    }
    const plain = (value: unknown) => JSON.parse(JSON.stringify(value))

    const repository = new DrizzleJourneyHistoryConversionRepository(database.connection.db)
    const preview = await repository.preview([canonical.courseId])
    expect(preview.runId).toBeNull()
    expect(preview.counts.lesson_completions).toMatchObject({
      converted: 1,
      pending_unmapped: 1,
      pending_target_exists: 1,
    })
    expect(preview).toMatchObject({ blockingPending: 1, curriculum: 'would_switch' })

    // Fato sem mapa recusa a conversão inteira, sem escrever nada.
    const refused = await repository.apply({ actor: 'prova J5', at: now }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused instanceof Error && refused.message.includes('sem mapa')).toBe(true)
    expect(plain(await adultCurriculum())).toEqual(plain(copiesCurriculum))

    const applied = await repository.apply({ actor: 'prova J5', at: now, allowPending: true })
    expect(applied.runId).not.toBeNull()
    // A Jornada adulta cita o currículo canônico na mesma transação.
    expect(applied.curriculum).toBe('switched')
    expect(plain(await adultCurriculum())).toEqual(plain(canonicalCurriculum))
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
    const [baseline] = await sql<{ block_id: string; lesson_id: string; course_id: string }[]>`
      select block_id, lesson_id, course_id from members.studio_lesson_baselines where id = ${baselineId}`
    expect(baseline).toEqual({
      block_id: canonical.blockId,
      lesson_id: canonical.lessonId,
      course_id: canonical.courseId,
    })
    const [binding] = await sql<{ block_id: string }[]>`
      select block_id from members.studio_lesson_bindings where user_id = ${buyer}`
    expect(binding?.block_id).toBe(canonical.blockId)
    const [childRow] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions where user_id = ${child}`
    expect(childRow?.lesson_id).toBe(copy.lessonId)
    expect(applied.pending.map((row) => `${row.subjectId}:${row.reason}`).sort()).toEqual(
      [`${buyer}:unmapped`, `${other}:target_exists`].sort(),
    )

    // A publicação seguinte leva o currículo à Jornada adulta como está, sem tradução.
    const renamed = {
      ...canonicalCurriculum,
      stages: canonicalCurriculum.stages.map((stage, index) =>
        index === 0 ? { ...stage, title: 'Primeira fase' } : stage,
      ),
    }
    expect((await publish(renamed)).adult.outcome).toBe('synced')
    expect(plain(await adultCurriculum())).toEqual(plain(renamed))

    // Repetir não duplica: nada mais a converter. A execução no mesmo instante é recusada.
    const sameInstant = await repository
      .apply({ actor: 'prova J5', at: now, allowPending: true })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(sameInstant instanceof Error).toBe(true)
    const again = await repository.apply({ actor: 'prova J5', at: later, allowPending: true })
    expect(again.counts.lesson_completions?.converted ?? 0).toBe(0)
    expect(again.curriculum).toBe('unchanged')

    // Desfazer segue a ordem inversa: primeiro a mais recente (a Jornada segue canônica).
    const outOfOrder = await repository.revert({ runId: applied.runId!, at: later }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(outOfOrder instanceof Error && outOfOrder.message.includes(again.runId!)).toBe(true)
    expect((await repository.revert({ runId: again.runId!, at: later })).curriculum).toBe(
      'kept_canonical',
    )
    const reverted = await repository.revert({ runId: applied.runId!, at: later })
    expect(reverted.counts.lesson_completions).toMatchObject({ reverted: 1 })
    // Sem tradução possível para todas as cópias, a Jornada adulta volta ao currículo de antes.
    expect(reverted.curriculum).toBe('restored_before')
    expect(plain(await adultCurriculum())).toEqual(plain(copiesCurriculum))
    const [back] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions
      where user_id = ${buyer} and lesson_id <> ${copy.extraLesson}`
    expect(back?.lesson_id).toBe(copy.lessonId)
    const [baselineBack] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.studio_lesson_baselines where id = ${baselineId}`
    expect(baselineBack?.lesson_id).toBe(copy.lessonId)
  })
})
