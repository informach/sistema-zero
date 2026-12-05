import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LessonCurriculumRefsService } from '../../src/application/lesson-curriculum/lesson-curriculum-refs.service'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import {
  SchoolSeatAccess,
  SchoolStudentLessonService,
} from '../../src/application/school-access/school-student.service'
import {
  SCHOOL_JOURNEY_RESOURCE,
  schoolLibraryResource,
  schoolLibrarySource,
  schoolStaffSource,
} from '../../src/domain/school-access/school-license'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleActivityAttemptRepository } from '../../src/infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLessonCurriculumRefsRepository } from '../../src/infrastructure/persistence/drizzle/lesson-curriculum-refs.repository'
import { DrizzleLessonEvidenceRepository } from '../../src/infrastructure/persistence/drizzle/lesson-evidence.repository'
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle/progress.repository'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleSchoolStudentLessonFacts } from '../../src/infrastructure/persistence/drizzle/school-student-lessons.repository'
import { silentLogger } from '../fakes/in-memory'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Sistema Zero Escola, lote E6, no PostgreSQL real com as migrations oficiais (inclusive a 0261):
 * as vagas da escola (a fonte `institution_contract` com a capacidade igual às vagas e a concessão da
 * Jornada no público Kids), a Biblioteca Escolar só nas turmas cobertas, a troca do provisório pelo
 * perfil da família, a Jornada do professor (`institution_link`) que fecha e reabre, o contrato
 * encerrado que encerra as vagas, a aula no tablet pela vaga e as referências da BNCC.
 *
 * Rodar: `ACCESS_RIGHTS_TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:15491/sistemazero
 * bun test tests/db/school-access.test.ts` (cria e apaga um banco novo).
 */
describe.skipIf(!accessRightsDatabaseUrl)('as vagas e as licenças da escola no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let repository: DrizzleSchoolAccessRepository
  let service: SchoolAccessService
  let now = new Date('2027-03-10T12:00:00.000Z')
  const clock = () => now
  const ESCOLA = randomUUID()
  const OUTRA = randomUUID()
  const CONTRATO = randomUUID()
  const BIBLIOTECA = randomUUID()
  const [ana, bia, caio, provisorio, familia] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ]
  const professora = randomUUID()
  const CURSO = randomUUID()
  const MODULO = randomUUID()
  const [aulaLivre, aulaComQuiz] = [randomUUID(), randomUUID()]

  const contract = (patch: Record<string, unknown> = {}) => ({
    institutionId: ESCOLA,
    contractId: CONTRATO,
    state: 'in_force',
    seats: 20,
    startsOn: '2027-02-01',
    endsOn: '2027-12-31',
    library: true,
    ...patch,
  })

  async function allocations(sourceId: string) {
    const { sql } = database.connection
    return (
      await sql<{ profile_id: string }[]>`select profile_id from members.profile_allocations
        where source_kind = 'institution_contract' and source_id = ${sourceId} and state = 'active'
        order by profile_id`
    ).map((row) => row.profile_id)
  }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleSchoolAccessRepository(database.connection.db)
    service = new SchoolAccessService({ repository, clock, logger: silentLogger })
    const { sql } = database.connection
    const autor = randomUUID()
    await sql`insert into members.activity_libraries (id, slug, title, description, state, version, published_at, created_by, updated_by, created_at, updated_at)
      values (${BIBLIOTECA}, 'biblioteca-escolar', 'Biblioteca Escolar', 'Atividades para a escola.', 'published', 1, now(), ${autor}, ${autor}, now(), now())`
    await sql`insert into members.courses (id, slug, title, audience, learner, status, created_at, updated_at)
      values (${CURSO}, ${`escola-${CURSO}`}, 'Nave Contra Asteroides', 'kids', 'child', 'published', now(), now())`
    await sql`update members.courses set origin = 'shared_journey', destination = null where id = ${CURSO}`
    await sql`insert into members.modules (id, course_id, title, sort_order, created_at, updated_at)
      values (${MODULO}, ${CURSO}, 'Unidade', 0, now(), now())`
    for (const [id, order] of [
      [aulaLivre, 0],
      [aulaComQuiz, 1],
    ] as const)
      await sql`insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
        values (${id}, ${MODULO}, ${CURSO}, ${`aula-${id}`}, ${`Aula ${order + 1}`}, ${order}, true, now(), now())`
    await sql`insert into members.lesson_blocks (id, lesson_id, kind, sort_order, content)
      values (${randomUUID()}, ${aulaComQuiz}, 'quiz', 0, ${JSON.stringify({ kind: 'quiz', questions: [] })}::jsonb)`
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('o contrato em vigor abre as duas fontes, e repetir não abre revisão nova', async () => {
    expect(await service.contract(contract())).toEqual({
      journey: 'created',
      library: 'created',
      libraryMissing: false,
    })
    expect(await service.contract(contract())).toEqual({
      journey: 'unchanged',
      library: 'unchanged',
      libraryMissing: false,
    })
    const { sql } = database.connection
    const [journey] =
      await sql`select version, state, beneficiary_kind, beneficiary_id, profile_capacity
      from members.access_grant_sources where kind = 'institution_contract' and id = ${CONTRATO}`
    expect(journey).toMatchObject({
      version: 1,
      state: 'confirmed',
      beneficiary_kind: 'institution',
      beneficiary_id: ESCOLA,
      profile_capacity: 20,
    })
    const grants = await sql<{ resource: unknown; starts_at: string; ends_at: string }[]>`
      select resource, starts_at, ends_at from members.access_grants
      where source_kind = 'institution_contract' and source_id = ${CONTRATO} and status = 'active'`
    expect(grants).toHaveLength(1)
    expect(grants[0]?.resource).toEqual(SCHOOL_JOURNEY_RESOURCE)
    // Do começo do primeiro dia ao fim do último dia de São Paulo.
    expect(new Date(grants[0]?.starts_at ?? '').toISOString()).toBe('2027-02-01T03:00:00.000Z')
    expect(new Date(grants[0]?.ends_at ?? '').toISOString()).toBe('2028-01-01T03:00:00.000Z')
    const [library] = await sql<{ resource: unknown }[]>`select resource from members.access_grants
      where source_kind = 'institution_contract' and source_id = ${schoolLibrarySource(CONTRATO).id}
      and status = 'active'`
    expect(library?.resource).toEqual(schoolLibraryResource(BIBLIOTECA))
  }, 30_000)

  test('as vagas: a Jornada para todos e a Biblioteca só nas turmas cobertas; repetir não aloca de novo', async () => {
    const seats = {
      institutionId: ESCOLA,
      contractId: CONTRATO,
      seats: [
        { profileId: ana, library: true },
        { profileId: bia, library: false },
        { profileId: provisorio, library: true },
      ],
      releases: [],
    }
    expect(await service.seats(seats)).toEqual({ allocated: 3, released: 0, unchanged: 0 })
    expect(await service.seats(seats)).toEqual({ allocated: 0, released: 0, unchanged: 3 })
    expect(await allocations(CONTRATO)).toEqual([ana, bia, provisorio].sort())
    expect(await allocations(schoolLibrarySource(CONTRATO).id)).toEqual([ana, provisorio].sort())
    expect(await repository.seatInstitutions(ana, now)).toEqual([ESCOLA])
    expect(await repository.seatInstitutions(caio, now)).toEqual([])
    // A turma da Bia passou a ser coberta, e a da Ana deixou de ser.
    expect(
      await service.seats({
        ...seats,
        seats: [
          { profileId: ana, library: false },
          { profileId: bia, library: true },
        ],
      }),
    ).toEqual({ allocated: 2, released: 0, unchanged: 0 })
    expect(await allocations(schoolLibrarySource(CONTRATO).id)).toEqual([bia, provisorio].sort())
  }, 30_000)

  test('revisão da E6: a vaga só vale na vigência da revisão de agora do contrato', async () => {
    expect(await repository.seatInstitutions(ana, now)).toEqual([ESCOLA])
    // Antes do primeiro dia e a partir do fim do último dia de São Paulo, a regra da escola não vale.
    expect(await repository.seatInstitutions(ana, new Date('2027-01-31T12:00:00.000Z'))).toEqual([])
    expect(await repository.seatInstitutions(ana, new Date('2028-01-01T03:00:00.000Z'))).toEqual([])
  }, 30_000)

  test('a família liga o perfil que já tinha: o provisório solta e o da família ocupa, na mesma capacidade', async () => {
    // Capacidade justa: as 3 vagas ocupadas.
    await service.contract(contract({ seats: 3 }))
    const swap = {
      institutionId: ESCOLA,
      contractId: CONTRATO,
      seats: [{ profileId: familia, library: true }],
      releases: [provisorio],
    }
    expect(await service.seats(swap)).toEqual({ allocated: 1, released: 1, unchanged: 0 })
    expect(await allocations(CONTRATO)).toEqual([ana, bia, familia].sort())
    expect(await allocations(schoolLibrarySource(CONTRATO).id)).toEqual([bia, familia].sort())
    // Repetir o mesmo pedido: nada muda.
    expect(await service.seats(swap)).toEqual({ allocated: 0, released: 0, unchanged: 2 })
    // Sem vaga livre, o quarto aluno é recusado (409) e nada é gravado.
    const full = await service
      .seats({ ...swap, seats: [{ profileId: caio, library: false }], releases: [] })
      .then(
        () => null,
        (error: Error) => error.message,
      )
    expect(full).toContain('vagas')
    expect(await allocations(CONTRATO)).toEqual([ana, bia, familia].sort())
  }, 30_000)

  test('lote K: a tentativa da escola na biblioteca, sem conta nem família; repetir e correr devolvem a mesma', async () => {
    const seatsAccess = new SchoolSeatAccess({
      grants: new DrizzleAccessRightsRepository(database.connection.db),
      clock,
    })
    // A licença da tentativa é a concessão da Biblioteca Escolar da vaga da escola (a Bia é coberta).
    const library = await seatsAccess.covers({
      profileId: bia,
      institutionId: ESCOLA,
      resource: schoolLibraryResource(BIBLIOTECA),
      action: 'start',
    })
    expect(library?.grantIds.length).toBe(1)
    // A Ana não está numa turma coberta; outra escola não cobre ninguém.
    expect(
      await seatsAccess.covers({
        profileId: ana,
        institutionId: ESCOLA,
        resource: schoolLibraryResource(BIBLIOTECA),
        action: 'start',
      }),
    ).toBeNull()
    expect(
      await seatsAccess.covers({
        profileId: bia,
        institutionId: OUTRA,
        resource: schoolLibraryResource(BIBLIOTECA),
        action: 'start',
      }),
    ).toBeNull()
    const attempts = new DrizzleActivityAttemptRepository(database.connection.db)
    const atividade = randomUUID()
    const recipientId = randomUUID()
    const nova = (id: string) => ({
      id,
      profileId: bia,
      creatorAccountId: null,
      familyId: null,
      libraryId: BIBLIOTECA,
      activityId: atividade,
      revisionId: randomUUID(),
      variantId: randomUUID(),
      origin: {
        kind: 'institution_assignment' as const,
        institutionId: ESCOLA,
        enrollmentId: randomUUID(),
        assignmentId: randomUUID(),
        recipientId,
      },
      libraryLicenseId: library?.grantIds[0] ?? '',
      policy: { steps: [], requirements: [] } as never,
      state: 'created' as const,
      completedAt: null,
      completionMode: null,
      closedReason: null,
      predecessorAttemptId: null,
      sharedSessionId: null,
      startedAt: now,
    })
    const first = await attempts.startSchoolAttempt(nova(randomUUID()))
    expect([first.created, first.attempt.familyId, first.attempt.creatorAccountId]).toEqual([
      true,
      null,
      null,
    ])
    expect(await attempts.startSchoolAttempt(nova(randomUUID()))).toMatchObject({
      created: false,
      attempt: { id: first.attempt.id },
    })
    // Duas ao mesmo tempo em outra atividade: uma grava, a outra relê a mesma (o único parcial).
    const outra = randomUUID()
    const corrida = await Promise.all(
      [randomUUID(), randomUUID()].map((id) =>
        attempts.startSchoolAttempt({ ...nova(id), activityId: outra }),
      ),
    )
    expect(corrida.map((r) => r.created).sort()).toEqual([false, true])
    expect(new Set(corrida.map((r) => r.attempt.id)).size).toBe(1)
    const { sql } = database.connection
    const rows = await sql<{ n: number }[]>`select count(*)::int as n from members.activity_attempts
      where profile_id = ${bia} and origin_kind = 'institution_assignment' and family_id is null`
    expect(rows[0]?.n).toBe(2)
  }, 30_000)

  test('a aula no tablet: só pela vaga da escola da sessão, e a conclusão só na aula sem trava', async () => {
    const seatsAccess = new SchoolSeatAccess({
      grants: new DrizzleAccessRightsRepository(database.connection.db),
      clock,
    })
    expect(
      await seatsAccess.covers({
        profileId: ana,
        institutionId: ESCOLA,
        resource: SCHOOL_JOURNEY_RESOURCE,
        action: 'read',
      }),
    ).not.toBeNull()
    // Outra escola e quem não tem vaga não passam.
    for (const [profileId, institutionId] of [
      [ana, OUTRA],
      [caio, ESCOLA],
      [provisorio, ESCOLA],
    ] as const)
      expect(
        await seatsAccess.covers({
          profileId,
          institutionId,
          resource: SCHOOL_JOURNEY_RESOURCE,
          action: 'read',
        }),
      ).toBeNull()
    const lessons = new SchoolStudentLessonService({
      courses: new DrizzleCourseRepository(database.connection.db),
      content: new DrizzleLearningRepository(database.connection.db),
      seats: seatsAccess,
      facts: new DrizzleSchoolStudentLessonFacts(database.connection.db),
      clock,
    })
    const ana_ = { profileId: ana, institutionId: ESCOLA }
    const view = await lessons.read(ana_, aulaLivre)
    expect(view.school).toEqual({
      institutionId: ESCOLA,
      completedAt: null,
      completionAvailable: true,
    })
    await lessons.savePosition(ana_, aulaLivre, 42)
    const done = await lessons.complete(ana_, aulaLivre)
    expect(done.completedAt).toBe(now.toISOString())
    // Concluir de novo devolve a mesma data (sem fato novo).
    now = new Date(now.getTime() + 60_000)
    expect((await lessons.complete(ana_, aulaLivre)).completedAt).toBe(done.completedAt)
    const again = await lessons.read(ana_, aulaLivre)
    expect(again.school.completedAt).toBe(done.completedAt)
    // A aula com quiz abre para ler, mas não conclui no tablet.
    expect((await lessons.read(ana_, aulaComQuiz)).school.completionAvailable).toBe(false)
    const gated = await lessons.complete(ana_, aulaComQuiz).then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(gated).toBe('SCHOOL_LESSON_GATED')
    // Sem vaga: recusa clara.
    const refused = await lessons.read({ profileId: caio, institutionId: ESCOLA }, aulaLivre).then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(refused).toBe('SCHOOL_SEAT_REQUIRED')
    const { sql } = database.connection
    const facts =
      await sql`select subject_kind from members.lesson_completions where user_id = ${ana}`
    expect(facts.map((row) => row.subject_kind)).toEqual(['learner_profile'])
  }, 30_000)

  test('revisão da E6: concluir de novo grava a nova passada, sem mudar a primeira conclusão', async () => {
    const { sql } = database.connection
    const iso = (value: unknown) => new Date(String(value)).toISOString()
    // O tablet da escola: a Ana concluiu a aula livre no teste de cima e de novo 1 min depois.
    const [tablet] = await sql<{ completed_at: Date; last_completed_at: Date | null }[]>`
      select completed_at, last_completed_at from members.lesson_completions
      where user_id = ${ana} and lesson_id = ${aulaLivre}`
    expect(iso(tablet?.last_completed_at)).toBe(now.toISOString())
    expect(Date.parse(iso(tablet?.completed_at))).toBeLessThan(now.getTime())
    // Em casa (o gravador da aula e do certificado): a primeira devolve verdadeiro; a de novo, falso
    // (nenhum prêmio novo). Uma passada com o relógio atrasado não volta a data.
    const progress = new DrizzleProgressRepository(database.connection.db)
    const first = new Date('2027-03-01T10:00:00.000Z')
    const again = new Date('2027-03-12T10:00:00.000Z')
    expect(await progress.markComplete(bia, aulaLivre, CURSO, first, 'learner_profile')).toBe(true)
    expect(await progress.markComplete(bia, aulaLivre, CURSO, again, 'learner_profile')).toBe(false)
    expect(
      await progress.markComplete(
        bia,
        aulaLivre,
        CURSO,
        new Date('2027-03-05T10:00:00.000Z'),
        'learner_profile',
      ),
    ).toBe(false)
    const [casa] = await sql<{ completed_at: Date; last_completed_at: Date | null }[]>`
      select completed_at, last_completed_at from members.lesson_completions
      where user_id = ${bia} and lesson_id = ${aulaLivre}`
    expect(iso(casa?.completed_at)).toBe(first.toISOString())
    expect(iso(casa?.last_completed_at)).toBe(again.toISOString())
    // As evidências trazem a última passada até o corte; com o corte antes dela, nenhuma.
    const reader = new DrizzleLessonEvidenceRepository(database.connection.db)
    const read = (until: string) =>
      reader.facts({
        profileIds: [bia],
        lessonIds: [aulaLivre],
        quizBlockIds: [],
        until: new Date(until),
      })
    const facts = await read('2027-03-20T00:00:00.000Z')
    expect(facts.completions.map((row) => row.lastCompletedAt?.toISOString())).toEqual([
      again.toISOString(),
    ])
    expect(facts.completions.map((row) => row.completedAt.toISOString())).toEqual([
      first.toISOString(),
    ])
    const cut = await read('2027-03-10T00:00:00.000Z')
    expect(cut.completions.map((row) => row.lastCompletedAt ?? null)).toEqual([null])
  }, 30_000)

  test('revisão da E6: sem contrato em vigor no Members, a Jornada do professor não abre', async () => {
    expect(await service.staff({ institutionId: OUTRA, userId: professora, active: true })).toEqual(
      { change: 'unchanged' },
    )
    expect(await repository.staffJourneyLicensed(professora, [OUTRA], now)).toBe(false)
    const { sql } = database.connection
    const [row] = await sql`select count(*)::int as n from members.access_grant_sources
      where kind = 'institution_link' and id = ${schoolStaffSource(OUTRA, professora).id}`
    expect(row?.n).toBe(0)
  }, 30_000)

  test('a Jornada do professor abre, fecha quando a pessoa sai e reabre na volta', async () => {
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: true }),
    ).toEqual({
      change: 'created',
    })
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: true }),
    ).toEqual({
      change: 'unchanged',
    })
    expect(await repository.staffJourneyLicensed(professora, [ESCOLA], now)).toBe(true)
    expect(await repository.staffJourneyLicensed(professora, [OUTRA], now)).toBe(false)
    now = new Date(now.getTime() + 60_000)
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: false }),
    ).toEqual({
      change: 'ended',
    })
    expect(await repository.staffJourneyLicensed(professora, [ESCOLA], now)).toBe(false)
    now = new Date(now.getTime() + 60_000)
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: true }),
    ).toEqual({
      change: 'updated',
    })
    expect(await repository.staffJourneyLicensed(professora, [ESCOLA], now)).toBe(true)
    // A conta adulta nunca entra nas alocações de perfil.
    const { sql } = database.connection
    const [row] =
      await sql`select count(*)::int as n from members.profile_allocations where profile_id = ${professora}`
    expect(row?.n).toBe(0)
    const [source] =
      await sql`select beneficiary_kind, profile_capacity from members.access_grant_sources
      where kind = 'institution_link' and id = ${schoolStaffSource(ESCOLA, professora).id}`
    expect(source).toMatchObject({ beneficiary_kind: 'institution', profile_capacity: 1 })
  }, 30_000)

  test('revisão da E6: a Jornada do professor não vale fora da vigência do contrato', async () => {
    expect(await repository.staffJourneyLicensed(professora, [ESCOLA], now)).toBe(true)
    expect(
      await repository.staffJourneyLicensed(
        professora,
        [ESCOLA],
        new Date('2028-01-01T03:00:00.000Z'),
      ),
    ).toBe(false)
  }, 30_000)

  test('o contrato encerrado revoga as fontes e encerra as vagas na mesma transação', async () => {
    expect(await service.contract(contract({ seats: 3, state: 'ended' }))).toMatchObject({
      journey: 'ended',
      library: 'ended',
    })
    expect(await allocations(CONTRATO)).toEqual([])
    expect(await allocations(schoolLibrarySource(CONTRATO).id)).toEqual([])
    expect(await repository.seatInstitutions(ana, now)).toEqual([])
    // Encerrado não volta, e as vagas de um contrato encerrado são recusadas.
    const reopen = await service.contract(contract()).then(
      () => null,
      (error: Error) => error.message,
    )
    expect(reopen).toContain('encerrado')
    const seats = await service
      .seats({
        institutionId: ESCOLA,
        contractId: CONTRATO,
        seats: [{ profileId: ana, library: false }],
        releases: [],
      })
      .then(
        () => null,
        (error: Error) => error.message,
      )
    expect(seats).toContain('vigor')
    const { sql } = database.connection
    const [ending] = await sql`select cause from members.access_source_endings
      where source_kind = 'institution_contract' and source_id = ${CONTRATO}`
    expect(ending?.cause).toBe('commercial_end')
  }, 30_000)

  test('revisão da E6: com o contrato encerrado, a Jornada do professor fecha numa revisão nova', async () => {
    expect(await repository.staffJourneyLicensed(professora, [ESCOLA], now)).toBe(false)
    now = new Date(now.getTime() + 60_000)
    // A equipe mandada de novo sem contrato em vigor: o pedido de abrir fecha (sem revogar).
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: true }),
    ).toEqual({ change: 'ended' })
    expect(
      await service.staff({ institutionId: ESCOLA, userId: professora, active: false }),
    ).toEqual({ change: 'unchanged' })
    const { sql } = database.connection
    const [source] = await sql`select state from members.access_grant_sources
      where kind = 'institution_link' and id = ${schoolStaffSource(ESCOLA, professora).id}`
    expect(source?.state).toBe('confirmed')
  }, 30_000)

  test('a fonte da escola sem capacidade é recusada pelo banco', async () => {
    const { sql } = database.connection
    const refused = await sql`insert into members.access_grant_sources
        (kind, id, version, state, beneficiary_kind, beneficiary_id, profile_capacity, updated_at)
        values ('institution_contract', ${randomUUID()}, 1, 'confirmed', 'institution', ${ESCOLA}, null, now())`.then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(refused).toBe('23514')
  }, 30_000)

  test('as referências da BNCC: a lista inteira, a ordem e as réguas do banco', async () => {
    const refs = new LessonCurriculumRefsService({
      repository: new DrizzleLessonCurriculumRefsRepository(database.connection.db),
      clock,
    })
    expect(await refs.list(aulaLivre)).toEqual({ refs: [] })
    const saved = await refs.replace(
      aulaLivre,
      [
        { code: 'ef05ma01', text: '  Ler, escrever e ordenar números naturais.  ' },
        { code: 'EM13MAT101', text: 'Interpretar situações econômicas.' },
      ],
      professora,
    )
    expect(saved.refs).toEqual([
      { code: 'EF05MA01', text: 'Ler, escrever e ordenar números naturais.', position: 0 },
      { code: 'EM13MAT101', text: 'Interpretar situações econômicas.', position: 1 },
    ])
    expect((await refs.list(aulaLivre)).refs).toHaveLength(2)
    expect((await refs.replace(aulaLivre, [], professora)).refs).toEqual([])
    const missing = await refs.list(randomUUID()).then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(missing).toBe('LESSON_NOT_FOUND')
    const { sql } = database.connection
    const badCode = await sql`insert into members.lesson_curriculum_refs
        (id, lesson_id, code, text, position, updated_by, created_at, updated_at)
        values (${randomUUID()}, ${aulaLivre}, 'XX05MA01', 'Texto da habilidade', 0, ${professora}, now(), now())`.then(
      () => null,
      (error: { code?: string }) => error.code,
    )
    expect(badCode).toBe('23514')
  }, 30_000)

  test('"Feita antes": só quem a família deixou compartilha com a escola (o padrão é não)', async () => {
    const { sql } = database.connection
    await sql`insert into members.parent_controls (user_id, share_journey_completions_with_school, updated_by, updated_at)
      values (${ana}, true, ${randomUUID()}, now()), (${bia}, false, ${randomUUID()}, now())`
    const reader = new DrizzleLessonEvidenceRepository(database.connection.db)
    expect([...(await reader.sharingWithSchool([ana, bia, caio]))]).toEqual([ana])
    const [row] = await sql`select share_journey_completions_with_school as share
      from members.parent_controls where user_id = ${bia}`
    expect(row?.share).toBe(false)
  }, 30_000)
})
