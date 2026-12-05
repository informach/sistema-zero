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
    const deletedLesson = randomUUID()
    // Outra cópia citada pela Jornada adulta, sem prova de equivalência.
    const unproven = await course('adult')
    // A prova só mapeia a primeira aula e o bloco; a segunda aula da cópia não tem par. Uma aula
    // da cópia já apagada do catálogo continua no mapa.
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
          lessons: { [copy.lessonId]: canonical.lessonId, [deletedLesson]: canonical.extraLesson },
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
    // XP de uma aula da cópia que já saiu do catálogo (a tabela não tem chave estrangeira).
    await xp('lesson_complete', deletedLesson)
    // Certificado antigo, sem o tipo do sujeito, e "Minha lista" na cópia.
    await sql`insert into members.certificates_issued (id, user_id, account_id, course_id, course_ref, serial, student_name, course_title, completed_at, issued_at)
      values (${randomUUID()}, ${buyer}, ${buyer}, ${copy.courseId}, ${copy.courseId}, ${`SZ-${randomUUID()}`}, 'Comprador', 'Curso', ${studied.toISOString()}::timestamptz, ${studied.toISOString()}::timestamptz)`
    await sql`insert into members.learning_saved_courses (subject_kind, subject_id, creator_account_snapshot_id, course_id, saved_at)
      values ('adult_account', ${buyer}, ${buyer}, ${copy.courseId}, ${studied.toISOString()}::timestamptz)`

    // O projeto do Estúdio do adulto na cópia: o vínculo e a base da aula vão juntos.
    const baselineId = randomUUID()
    await sql`insert into members.studio_lesson_baselines (id, block_id, lesson_id, course_id, configuration, created_at)
      values (${baselineId}, ${copy.blockId}, ${copy.lessonId}, ${copy.courseId}, '{}'::jsonb, ${studied.toISOString()}::timestamptz)`
    const bind = (user: string) =>
      sql`insert into members.studio_lesson_bindings (user_id, subject_kind, account_id, block_id, baseline_id, created_at)
        values (${user}, 'adult_account', ${user}, ${copy.blockId}, ${baselineId}, ${studied.toISOString()}::timestamptz)`
    await bind(buyer)
    await bind(other)
    // O outro adulto já tem projeto no bloco canônico: o da cópia fica pendente e na base original.
    await sql`insert into members.studio_lesson_baselines (id, block_id, lesson_id, course_id, configuration, created_at)
      values (${'c'.repeat(64)}, ${canonical.blockId}, ${canonical.lessonId}, ${canonical.courseId}, '{}'::jsonb, ${studied.toISOString()}::timestamptz)`
    await sql`insert into members.studio_lesson_bindings (user_id, subject_kind, account_id, block_id, baseline_id, created_at)
      values (${other}, 'adult_account', ${other}, ${canonical.blockId}, ${'c'.repeat(64)}, ${studied.toISOString()}::timestamptz)`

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
      Array.from({ length: size }, (_, index) =>
        index === 0 ? copy.courseId : index === 1 ? unproven.courseId : randomUUID(),
      ),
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
    // A prévia completa mostra também a cópia citada pela Jornada adulta sem prova.
    const full = await repository.preview()
    expect(full.blockingPending).toBe(2)
    expect(full.pending.find((row) => row.reason === 'no_equivalence')?.key).toEqual({
      course_id: unproven.courseId,
    })

    // Fato sem mapa recusa a conversão inteira, sem escrever nada.
    const refused = await repository.apply({ actor: 'prova J5', at: now }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused instanceof Error && refused.message.includes('cópia sem prova')).toBe(true)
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
    expect(
      xpSources
        .filter((row) => row.source_type === 'lesson_complete')
        .map((row) => row.source_id)
        .sort(),
    ).toEqual([canonical.lessonId, canonical.extraLesson].sort())
    // A aula apagada da cópia também é alcançada pela prova. O objetivo extra tem origem
    // derivada (aula, parte e objetivo): não é alcançado e fica como está.
    expect(applied.counts.xp_events).toMatchObject({ converted: 2 })
    // A base original da aula não muda (o outro adulto ainda a usa); o comprador aponta para a base
    // canônica, com os ids canônicos e o projeto inicial do bloco novo.
    const [original] = await sql<{ block_id: string }[]>`
      select block_id from members.studio_lesson_baselines where id = ${baselineId}`
    expect(original?.block_id).toBe(copy.blockId)
    const [binding] = await sql<
      {
        block_id: string
        baseline_id: string
        b_block: string
        b_lesson: string
        b_course: string
      }[]
    >`select s.block_id, s.baseline_id, b.block_id as b_block, b.lesson_id as b_lesson, b.course_id as b_course
      from members.studio_lesson_bindings s join members.studio_lesson_baselines b on b.id = s.baseline_id
      where s.user_id = ${buyer}`
    expect(binding).toMatchObject({
      block_id: canonical.blockId,
      b_block: canonical.blockId,
      b_lesson: canonical.lessonId,
      b_course: canonical.courseId,
    })
    expect(binding?.baseline_id).not.toBe(baselineId)
    const otherCopy = await sql<{ baseline_id: string }[]>`
      select baseline_id from members.studio_lesson_bindings
      where user_id = ${other} and block_id = ${copy.blockId}`
    expect(otherCopy.map((row) => row.baseline_id)).toEqual([baselineId])
    // O certificado antigo vai para o canônico com o tipo do adulto; "Minha lista" também.
    const [certificate] = await sql<{ course_id: string; subject_kind: string | null }[]>`
      select course_id, subject_kind from members.certificates_issued where user_id = ${buyer}`
    expect(certificate).toEqual({ course_id: canonical.courseId, subject_kind: 'adult_account' })
    const [saved] = await sql<{ course_id: string }[]>`
      select course_id from members.learning_saved_courses where subject_id = ${buyer}`
    expect(saved?.course_id).toBe(canonical.courseId)
    const [childRow] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions where user_id = ${child}`
    expect(childRow?.lesson_id).toBe(copy.lessonId)
    expect(applied.pending.map((row) => `${row.table}:${row.reason}`).sort()).toEqual(
      [
        'adult_journey_policy:no_equivalence',
        'lesson_completions:target_exists',
        'lesson_completions:unmapped',
        'studio_lesson_bindings:target_exists',
      ].sort(),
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

    // Desfazer segue a ordem inversa: primeiro a mais recente.
    const outOfOrder = await repository.revert({ runId: applied.runId!, at: later }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(outOfOrder instanceof Error && outOfOrder.message.includes(again.runId!)).toBe(true)
    // A execução que não trocou o currículo não mexe nele (a primeira continua aplicada).
    expect((await repository.revert({ runId: again.runId!, at: later })).curriculum).toBe(
      'unchanged',
    )
    expect(plain(await adultCurriculum())).toEqual(plain(renamed))
    const reverted = await repository.revert({ runId: applied.runId!, at: later })
    expect(reverted.counts.lesson_completions).toMatchObject({ reverted: 1 })
    // Sem tradução possível para todas as cópias, a Jornada adulta volta ao currículo de antes.
    expect(reverted.curriculum).toBe('restored_before')
    expect(plain(await adultCurriculum())).toEqual(plain(copiesCurriculum))
    const [back] = await sql<{ lesson_id: string }[]>`
      select lesson_id from members.lesson_completions
      where user_id = ${buyer} and lesson_id <> ${copy.extraLesson}`
    expect(back?.lesson_id).toBe(copy.lessonId)
    const [bindingBack] = await sql<{ block_id: string; baseline_id: string }[]>`
      select block_id, baseline_id from members.studio_lesson_bindings where user_id = ${buyer}`
    expect(bindingBack).toEqual({ block_id: copy.blockId, baseline_id: baselineId })
    const [certificateBack] = await sql<{ course_id: string; subject_kind: string | null }[]>`
      select course_id, subject_kind from members.certificates_issued where user_id = ${buyer}`
    expect(certificateBack).toEqual({ course_id: copy.courseId, subject_kind: null })
  })
})
