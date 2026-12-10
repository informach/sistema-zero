import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolContentService } from '../../src/application/school-content/school-content.service'
import {
  coursePublicationRevisionIdFor,
  sha256Hex,
  stableJson,
} from '../../src/domain/activity-attempts/attempt'
import { SchoolContentUnavailableError } from '../../src/domain/school-content/school-content'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleSchoolContentRepository } from '../../src/infrastructure/persistence/drizzle/school-content.repository'
import { silentLogger } from '../fakes/in-memory'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Sistema Zero Escola, lote E4 (04/12/2026), no PostgreSQL real com as migrations oficiais: as
 * leituras do Members para a atividade da escola. A aula da Jornada (só o curso `shared_journey`)
 * com a revisão publicada do curso, a atividade da biblioteca com a revisão de agora e a retirada, e
 * a tentativa mais nova de cada perfil com a origem `institution_assignment` DAQUELA escola e
 * atividade (o filtro no jsonb).
 */
describe.skipIf(!accessRightsDatabaseUrl)('o conteúdo da atividade da escola no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const CURSO = randomUUID()
  const CURSO_APP = randomUUID()
  /** Revisão do E4: um curso da Jornada ao vivo (sem as evidências da aula). */
  const CURSO_AO_VIVO = randomUUID()
  const MODULO = randomUUID()
  const [aula1, aula2, rascunho, aulaApp] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()]
  const aulaAoVivo = randomUUID()
  const ESTRUTURA = randomUUID()
  const BIBLIOTECA = randomUUID()
  const ATIVIDADE = randomUUID()
  const REVISAO = randomUUID()
  const ESCOLA = randomUUID()
  const OUTRA_ESCOLA = randomUUID()
  const TAREFA = randomUUID()
  const [ana, bia, caio] = [randomUUID(), randomUUID(), randomUUID()]
  const sha = 'a'.repeat(64)

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const { sql } = database.connection
    // O curso da Jornada (criado como a versão anterior grava e promovido) e um curso de app.
    for (const [id, title] of [
      [CURSO, 'Nave Contra Asteroides'],
      [CURSO_APP, 'Curso do app'],
      [CURSO_AO_VIVO, 'Jornada ao vivo'],
    ] as const)
      await sql`insert into members.courses (id, slug, title, audience, learner, status, created_at, updated_at)
        values (${id}, ${`escola-${id}`}, ${title}, 'kids', 'child', 'published', now(), now())`
    await sql`update members.courses set origin = 'shared_journey', destination = null where id = ${CURSO}`
    // O CHECK da distribuição só deixa a Jornada ser Kids e das crianças; ao vivo ela pode ser.
    await sql`update members.courses set origin = 'shared_journey', destination = null, modality = 'live'
      where id = ${CURSO_AO_VIVO}`
    await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
      values (${MODULO}, ${CURSO}, 'Unidade', 0, now(), now())`
    const moduloApp = randomUUID()
    await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
      values (${moduloApp}, ${CURSO_APP}, 'Unidade', 0, now(), now())`
    const moduloAoVivo = randomUUID()
    await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
      values (${moduloAoVivo}, ${CURSO_AO_VIVO}, 'Unidade', 0, now(), now())`
    for (const [id, course, module, order, published] of [
      [aula1, CURSO, MODULO, 0, true],
      [aula2, CURSO, MODULO, 1, true],
      [rascunho, CURSO, MODULO, 2, false],
      [aulaApp, CURSO_APP, moduloApp, 0, true],
      [aulaAoVivo, CURSO_AO_VIVO, moduloAoVivo, 0, true],
    ] as const)
      await sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
        values (${id}, ${module}, ${course}, ${`aula-${id}`}, ${`Aula ${order + 1}`}, ${order}, ${published}, now(), now())`
    await sql`insert into members.lesson_structures (lesson_id, revision, sections)
      values (${aula1}, ${ESTRUTURA}, '[]'::jsonb)`
    // A biblioteca publicada, a atividade e a revisão (a cadeia da autoria: rascunho, prévia e revisão editorial).
    const [rascunhoAtividade, previa, revisao] = [randomUUID(), randomUUID(), randomUUID()]
    const autor = randomUUID()
    await sql`insert into members.activity_libraries (id, slug, title, description, state, version, published_at, created_by, updated_by, created_at, updated_at)
      values (${BIBLIOTECA}, 'biblioteca-escolar', 'Biblioteca Escolar', 'Atividades para a escola.', 'published', 1, now(), ${autor}, ${autor}, now(), now())`
    await sql`insert into members.activities (id, library_id, created_by, created_at, updated_at)
      values (${ATIVIDADE}, ${BIBLIOTECA}, ${autor}, now(), now())`
    await sql`insert into members.activity_drafts (id, activity_id, version, content, content_sha256, state, updated_by, created_at, updated_at)
      values (${rascunhoAtividade}, ${ATIVIDADE}, 1, '{}'::jsonb, ${sha}, 'active', ${autor}, now(), now())`
    await sql`insert into members.activity_previews (id, draft_id, draft_version, library_version, content, content_sha256, ready, issues, materials, created_by, created_at)
      values (${previa}, ${rascunhoAtividade}, 1, 1, '{}'::jsonb, ${sha}, true, '[]'::jsonb, '[]'::jsonb, ${autor}, now())`
    await sql`insert into members.activity_editorial_reviews (id, preview_id, content_sha256, reviewer_id, decision, summary, criteria, qualification, created_at)
      values (${revisao}, ${previa}, ${sha}, ${randomUUID()}, 'approved', 'Aprovada.', '{}'::jsonb, '[]'::jsonb, now())`
    await sql`insert into members.activity_revisions (id, activity_id, library_id, number, title, content, content_sha256, materials, preview_id, review_id, published_by, approved_by, published_at)
      values (${REVISAO}, ${ATIVIDADE}, ${BIBLIOTECA}, 1, 'Grupos que multiplicam', '{}'::jsonb, ${sha}, '[]'::jsonb, ${previa}, ${revisao}, ${autor}, ${autor}, now())`
    await sql`update members.activities set current_revision_id = ${REVISAO} where id = ${ATIVIDADE}`
    // As tentativas: a mais velha e a mais nova da Ana, a da Bia em outra escola, a do Caio na
    // biblioteca da família (outra origem).
    const tentativa = async (
      profileId: string,
      origin: Record<string, unknown>,
      state: string,
      startedAt: string,
    ) => {
      const id = randomUUID()
      const completed = state === 'completed'
      await sql`insert into members.activity_attempts (id, profile_id, creator_account_id, family_id,
          library_id, activity_id, revision_id, variant_id, origin_kind, origin, library_license_id,
          policy, state, version, completed_at, completion_mode, closed_reason, started_at, updated_at)
        values (${id}, ${profileId}, ${randomUUID()}, ${randomUUID()}, ${BIBLIOTECA}, ${ATIVIDADE},
          ${REVISAO}, ${randomUUID()}, ${origin.kind as string}, ${JSON.stringify(origin)}::jsonb,
          ${randomUUID()}, '{}'::jsonb, ${state}, 1, ${completed ? startedAt : null},
          ${completed ? 'with_support' : null}, ${state === 'abandoned' ? 'abandoned' : null},
          ${startedAt}, ${startedAt})`
      return id
    }
    const daEscola = (institutionId: string) => ({
      kind: 'institution_assignment',
      institutionId,
      enrollmentId: randomUUID(),
      assignmentId: TAREFA,
      recipientId: randomUUID(),
    })
    await tentativa(ana, daEscola(ESCOLA), 'abandoned', '2027-03-01T10:00:00.000Z')
    await tentativa(ana, daEscola(ESCOLA), 'completed', '2027-03-02T10:00:00.000Z')
    await tentativa(bia, daEscola(OUTRA_ESCOLA), 'in_progress', '2027-03-02T10:00:00.000Z')
    await tentativa(
      caio,
      { kind: 'family_library', familyId: randomUUID(), libraryLicenseId: randomUUID() },
      'in_progress',
      '2027-03-02T10:00:00.000Z',
    )
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('a aula da Jornada: o curso, o número, se está no ar e a revisão publicada do curso', async () => {
    const reader = new DrizzleSchoolContentRepository(database.connection.db)
    expect(await reader.lesson(aula2)).toEqual({
      id: aula2,
      title: 'Aula 2',
      courseId: CURSO,
      courseTitle: 'Nave Contra Asteroides',
      courseStatus: 'published',
      courseOrigin: 'shared_journey',
      courseAudience: 'kids',
      courseLearner: 'child',
      courseModality: 'recorded',
      lessonOnAir: true,
    })
    expect((await reader.lesson(aulaApp))?.courseOrigin).toBe('app_specific')
    expect(await reader.lesson(randomUUID())).toBeNull()
    // Revisão: as revisões das estruturas numa consulta só; a aula sem estrutura fica de fora.
    expect(await reader.structureRevisions([aula1, aula2, rascunho])).toEqual(
      new Map([[aula1, ESTRUTURA]]),
    )
    expect(await reader.structureRevisions([])).toEqual(new Map())
    const service = new SchoolContentService({
      reader,
      courses: new DrizzleCourseRepository(database.connection.db),
      logger: silentLogger,
    })
    const { content } = await service.resolve({ kind: 'jornada_aula', lessonId: aula2 })
    const manifest = [
      { lessonId: aula1, structureRevision: ESTRUTURA },
      { lessonId: aula2, structureRevision: null },
    ]
    expect(content).toMatchObject({
      number: 2,
      available: true,
      revisionId: coursePublicationRevisionIdFor(CURSO, sha256Hex(stableJson(manifest))),
    })
    const emRascunho = await service.resolve({ kind: 'jornada_aula', lessonId: rascunho })
    expect([emRascunho.content.available, emRascunho.content.number]).toEqual([false, null])
    // Revisão: a Jornada ao vivo não tem as evidências da aula; a escola não atribui (409).
    expect((await reader.lesson(aulaAoVivo))?.courseModality).toBe('live')
    let recusa: unknown = null
    try {
      await service.resolve({ kind: 'jornada_aula', lessonId: aulaAoVivo })
    } catch (error) {
      recusa = error
    }
    expect(recusa).toBeInstanceOf(SchoolContentUnavailableError)
  })

  test('a atividade da biblioteca: a revisão de agora, o slug e a retirada', async () => {
    const reader = new DrizzleSchoolContentRepository(database.connection.db)
    expect(await reader.libraryActivity(ATIVIDADE)).toEqual({
      activityId: ATIVIDADE,
      libraryId: BIBLIOTECA,
      librarySlug: 'biblioteca-escolar',
      libraryTitle: 'Biblioteca Escolar',
      libraryState: 'published',
      revisionId: REVISAO,
      revisionTitle: 'Grupos que multiplicam',
      revisionBlocked: false,
    })
    expect(await reader.libraryActivity(randomUUID())).toBeNull()
    // Revisão: só a retirada que bloqueia a execução (`blocks_execution`, a de segurança) tira do
    // ar. A correção não bloqueia: a atividade continua atribuível.
    const { sql } = database.connection
    const service = new SchoolContentService({
      reader,
      courses: new DrizzleCourseRepository(database.connection.db),
      logger: silentLogger,
    })
    const noAr = async () =>
      (await service.resolve({ kind: 'biblioteca_atividade', activityId: ATIVIDADE })).content
        .available
    await sql`insert into members.activity_revision_withdrawals (revision_id, reason, impact,
        blocks_execution, withdrawn_by, withdrawn_at)
      values (${REVISAO}, 'correction', 'Corrigimos um enunciado da atividade.', false,
        ${randomUUID()}, now())`
    expect((await reader.libraryActivity(ATIVIDADE))?.revisionBlocked).toBe(false)
    expect(await noAr()).toBe(true)
    await sql`update members.activity_revision_withdrawals
      set reason = 'safety', blocks_execution = true where revision_id = ${REVISAO}`
    expect((await reader.libraryActivity(ATIVIDADE))?.revisionBlocked).toBe(true)
    expect(await noAr()).toBe(false)
    await sql`delete from members.activity_revision_withdrawals where revision_id = ${REVISAO}`
  })

  test('as tentativas: a mais nova de cada perfil, só da origem daquela escola e atividade', async () => {
    const reader = new DrizzleSchoolContentRepository(database.connection.db)
    const rows = await reader.assignmentAttempts({
      institutionId: ESCOLA,
      assignmentId: TAREFA,
      profileIds: [ana, bia, caio],
    })
    expect(rows.map((r) => [r.profileId, r.state, r.completionMode])).toEqual([
      [ana, 'completed', 'with_support'],
    ])
    expect(
      await reader.assignmentAttempts({
        institutionId: ESCOLA,
        assignmentId: randomUUID(),
        profileIds: [ana],
      }),
    ).toEqual([])
    expect(
      (
        await reader.assignmentAttempts({
          institutionId: OUTRA_ESCOLA,
          assignmentId: TAREFA,
          profileIds: [ana, bia],
        })
      ).map((r) => r.profileId),
    ).toEqual([bia])
  })

  test('E5: a tentativa sem conta nem família só existe com a origem da escola (CHECK)', async () => {
    const { sql } = database.connection
    const insert = (originKind: string, origin: Record<string, unknown>) =>
      sql`insert into members.activity_attempts (id, profile_id, creator_account_id, family_id,
          library_id, activity_id, revision_id, variant_id, origin_kind, origin, library_license_id,
          policy, state, version, started_at, updated_at)
        values (${randomUUID()}, ${randomUUID()}, null, null, ${BIBLIOTECA}, ${ATIVIDADE},
          ${REVISAO}, ${randomUUID()}, ${originKind}, ${JSON.stringify(origin)}::jsonb,
          ${randomUUID()}, '{}'::jsonb, 'in_progress', 1, now(), now())`.then(
        () => 'ok',
        (error: { constraint_name?: string }) => error.constraint_name ?? 'erro',
      )
    expect(
      await insert('institution_assignment', {
        kind: 'institution_assignment',
        institutionId: ESCOLA,
        enrollmentId: randomUUID(),
        assignmentId: TAREFA,
        recipientId: randomUUID(),
      }),
    ).toBe('ok')
    expect(
      await insert('family_library', {
        kind: 'family_library',
        familyId: randomUUID(),
        libraryLicenseId: randomUUID(),
      }),
    ).toBe('activity_attempts_institution_origin_ck')
    expect(await insert('workshop', { kind: 'workshop' })).toBe(
      'activity_attempts_institution_origin_ck',
    )
  })
})
