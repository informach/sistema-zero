import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ProfileClassBandsService } from '../../src/application/profile-class-bands.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleStaffInstitutionRepository } from '../../src/infrastructure/persistence/drizzle/institution.repository'
import { DrizzleProfileClassBandsRepository } from '../../src/infrastructure/persistence/drizzle/profile-class-bands.repository'
import { withStaff } from '../../src/infrastructure/persistence/drizzle/tenant'

/**
 * Trilhas por faixa (T3): a leitura da turma vigente e do piso de cada perfil, em todas as escolas,
 * no papel `institutions_staff` de verdade (o `SET LOCAL ROLE` do `withStaff`). Opt-in: só com
 * `INSTITUTIONS_TEST_DATABASE_URL` num banco descartável `institutions_*`.
 */
const url = process.env.INSTITUTIONS_TEST_DATABASE_URL
if (process.env.INSTITUTIONS_TEST_DATABASE_REQUIRED === '1' && !url) {
  throw new Error('INSTITUTIONS_TEST_DATABASE_REQUIRED=1 sem INSTITUTIONS_TEST_DATABASE_URL')
}

const ACTOR = '11111111-1111-4111-8111-111111111111'
/** O dia da consulta: no meio do ano letivo de 2026. */
const TODAY = '2026-06-10'

describe.skipIf(!url)('a faixa da turma de cada perfil no Postgres', () => {
  let connection: DbConnection
  let staff: DrizzleStaffInstitutionRepository
  let reader: DrizzleProfileClassBandsRepository

  beforeAll(async () => {
    const dbName = new URL(url as string).pathname.replace(/^\//, '')
    if (!dbName.startsWith('institutions_'))
      throw new Error('INSTITUTIONS_TEST_DATABASE_URL precisa apontar para um banco institutions_*')
    connection = createDbConnection(url as string, { max: 2 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'institutions_migrations',
    })
    staff = new DrizzleStaffInstitutionRepository(connection.db)
    reader = new DrizzleProfileClassBandsRepository(connection.db)
  }, 30_000)

  afterAll(async () => {
    await connection?.close()
  })

  beforeEach(async () => {
    // A mesma lista da bateria de isolamento (sem `cascade`, que avisa tabela por tabela).
    await connection.sql`truncate institutions.assignment_pedagogical_observations, institutions.assignment_pedagogical_plans, institutions.profile_merge_receipts, institutions.workshop_schedules, institutions.workshop_offerings, institutions.educator_delegations, institutions.class_sessions, institutions.assignment_messages, institutions.assignment_threads, institutions.assignment_instructions, institutions.assignment_students, institutions.class_enrollments, institutions.learner_registrations, institutions.import_batches, institutions.implantation_steps, institutions.charges, institutions.contract_modules, institutions.contracts, institutions.class_teachers, institutions.classes, institutions.school_years, institutions.identity_intents, institutions.enrollment_authorization_decisions, institutions.assignment_results, institutions.assignment_recipients, institutions.assignments, institutions.enrollments, institutions.staff_entries, institutions.invitations, institutions.institutions`
  })

  async function school(slug: string): Promise<string> {
    const created = await staff.createInstitution({
      kind: 'escola',
      name: `Escola ${slug}`,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: ACTOR,
    })
    if (!created) throw new Error('seed')
    return created.id
  }

  async function year(
    institutionId: string,
    label: string,
    endsOn: string,
    status: 'planejado' | 'ativo' | 'encerrado',
  ): Promise<string> {
    const [row] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.school_years (institution_id, label, starts_on, ends_on, status)
        values (${institutionId}, ${label}, ${`${label}-02-01`}, ${endsOn}, ${status}) returning id`),
    )
    if (!row) throw new Error('seed')
    return row.id
  }

  async function klass(
    institutionId: string,
    yearId: string,
    name: string,
    ageBand: string,
    status: 'ativa' | 'encerrada' = 'ativa',
  ): Promise<string> {
    const [row] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.classes (institution_id, school_year_id, name, grade, shift,
          age_band, status, ended_at)
        values (${institutionId}, ${yearId}, ${name}, 'ef3', 'manha', ${ageBand}, ${status},
          ${status === 'encerrada' ? '2026-04-01T12:00:00Z' : null}) returning id`),
    )
    if (!row) throw new Error('seed')
    return row.id
  }

  /** Uma matrícula do perfil na turma, com o próprio cadastro (a planilha não importa aqui). */
  async function enroll(
    institutionId: string,
    classId: string,
    profileId: string,
    state:
      | { status: 'ativa'; activatedAt: string }
      | { status: 'solicitada' }
      | {
          status: 'encerrada'
          activatedAt: string
          endedAt: string
          reason?: 'fim_do_ano' | 'mudou_de_turma'
        },
  ): Promise<void> {
    await withStaff(connection.db, async (tx) => {
      const [registration] = await tx.execute<{ id: string }>(sql`
        insert into institutions.learner_registrations (institution_id, stable_key, name_key,
          full_name, birth_date, class_name, class_id, status)
        values (${institutionId}, ${`ra:${randomUUID()}`}, 'nome:aluno|2019-03-14', 'Aluno Teste',
          '2019-03-14', 'Turma', ${classId}, 'matriculada') returning id`)
      await tx.execute(sql`
        insert into institutions.class_enrollments (institution_id, class_id, registration_id,
          profile_id, status, activated_at, ended_at, ended_reason)
        values (${institutionId}, ${classId}, ${registration?.id}, ${profileId}, ${state.status},
          ${'activatedAt' in state ? state.activatedAt : null},
          ${'endedAt' in state ? state.endedAt : null},
          ${state.status === 'encerrada' ? (state.reason ?? 'fim_do_ano') : null})`)
    })
  }

  test('vigente, piso, a mais nova entre escolas, a solicitada e o ano que passou do prazo', async () => {
    const A = await school('escola-a')
    const B = await school('escola-b')
    const C = await school('escola-c')
    const ano2025 = await year(A, '2025', '2025-12-15', 'encerrado')
    const ano2026 = await year(A, '2026', '2026-12-15', 'ativo')
    const anoB = await year(B, '2026', '2026-12-15', 'ativo')
    const anoCurtoC = await year(C, '2026', '2026-05-31', 'ativo')
    const faisca2025 = await klass(A, ano2025, '1º A', 'faisca')
    const explorador2026 = await klass(A, ano2026, '2º A', 'explorador')
    const encerradaA = await klass(A, ano2026, '2º B', 'inventor', 'encerrada')
    const construtorB = await klass(B, anoB, '3º A', 'construtor')
    const arquitetoC = await klass(C, anoCurtoC, '3º C', 'arquiteto')

    const vigente = randomUUID()
    const soPiso = randomUUID()
    const duasEscolas = randomUUID()
    const solicitada = randomUUID()
    const prazoPassou = randomUUID()
    const turmaEncerrou = randomUUID()
    const fora = randomUUID()
    await enroll(A, faisca2025, vigente, {
      status: 'encerrada',
      activatedAt: '2025-02-10T12:00:00Z',
      endedAt: '2025-12-15T12:00:00Z',
    })
    await enroll(A, explorador2026, vigente, {
      status: 'ativa',
      activatedAt: '2026-02-10T12:00:00Z',
    })
    await enroll(A, faisca2025, soPiso, {
      status: 'encerrada',
      activatedAt: '2025-02-10T12:00:00Z',
      endedAt: '2025-12-15T12:00:00Z',
    })
    await enroll(A, explorador2026, duasEscolas, {
      status: 'ativa',
      activatedAt: '2026-02-10T12:00:00Z',
    })
    await enroll(B, construtorB, duasEscolas, {
      status: 'ativa',
      activatedAt: '2026-03-01T12:00:00Z',
    })
    await enroll(A, explorador2026, solicitada, { status: 'solicitada' })
    await enroll(C, arquitetoC, prazoPassou, {
      status: 'ativa',
      activatedAt: '2026-02-10T12:00:00Z',
    })
    // A turma encerrou em abril (2º B, inventor) depois da de 2025 (faisca): o piso é o mais novo.
    await enroll(A, faisca2025, turmaEncerrou, {
      status: 'encerrada',
      activatedAt: '2025-02-10T12:00:00Z',
      endedAt: '2025-12-15T12:00:00Z',
    })
    await enroll(A, encerradaA, turmaEncerrou, {
      status: 'ativa',
      activatedAt: '2026-02-10T12:00:00Z',
    })

    const service = new ProfileClassBandsService(reader, () => new Date(`${TODAY}T15:00:00Z`))
    const ids = [vigente, soPiso, duasEscolas, solicitada, prazoPassou, turmaEncerrou, fora]
    const { bands } = await service.execute({ profileIds: ids })
    expect(bands).toEqual([
      {
        profileId: vigente,
        activeClass: {
          institutionId: A,
          classId: explorador2026,
          ageBand: 'explorador',
          endsOn: '2026-12-15',
        },
        lastEndedClassBand: 'faisca',
      },
      { profileId: soPiso, activeClass: null, lastEndedClassBand: 'faisca' },
      {
        profileId: duasEscolas,
        activeClass: {
          institutionId: B,
          classId: construtorB,
          ageBand: 'construtor',
          endsOn: '2026-12-15',
        },
        lastEndedClassBand: null,
      },
      { profileId: solicitada, activeClass: null, lastEndedClassBand: null },
      { profileId: prazoPassou, activeClass: null, lastEndedClassBand: 'arquiteto' },
      { profileId: turmaEncerrou, activeClass: null, lastEndedClassBand: 'inventor' },
      { profileId: fora, activeClass: null, lastEndedClassBand: null },
    ])
    // A escola encerrada deixa de ser vigente e vira piso.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.institutions set status = 'encerrada' where id = ${B}`),
    )
    expect(await reader.activeClasses([duasEscolas], TODAY)).toMatchObject([
      { institutionId: A, ageBand: 'explorador' },
    ])
    expect(await reader.lastEndedClassBands([duasEscolas], TODAY)).toEqual([
      { profileId: duasEscolas, ageBand: 'construtor' },
    ])
  })

  test('a turma do ano seguinte, ainda planejado, não é piso nem vigente', async () => {
    const A = await school('escola-a')
    const ano2026 = await year(A, '2026', '2026-12-15', 'ativo')
    const ano2027 = await year(A, '2027', '2027-12-15', 'planejado')
    const explorador = await klass(A, ano2026, '2º A', 'explorador')
    const construtor = await klass(A, ano2027, '3º A', 'construtor')
    const mudou = randomUUID()
    // Em dezembro, a escola muda o aluno para a turma de 2027 (a matrícula nova já nasce ativa).
    await enroll(A, explorador, mudou, {
      status: 'encerrada',
      activatedAt: '2026-02-10T12:00:00Z',
      endedAt: '2026-12-01T12:00:00Z',
      reason: 'mudou_de_turma',
    })
    await enroll(A, construtor, mudou, { status: 'ativa', activatedAt: '2026-12-01T12:00:01Z' })
    const day = '2026-12-02'
    expect(await reader.activeClasses([mudou], day)).toEqual([])
    expect(await reader.lastEndedClassBands([mudou], day)).toEqual([
      { profileId: mudou, ageBand: 'explorador' },
    ])
  })

  test('a escola encerrada termina na data em que encerrou, não no fim do ano', async () => {
    const A = await school('escola-a')
    const B = await school('escola-b')
    const anoA = await year(A, '2026', '2026-12-15', 'ativo')
    const anoB = await year(B, '2026', '2026-12-15', 'ativo')
    const inventorA = await klass(A, anoA, '6º A', 'inventor')
    const construtorB = await klass(B, anoB, '4º B', 'construtor')
    const aluno = randomUUID()
    await enroll(B, construtorB, aluno, { status: 'ativa', activatedAt: '2026-02-10T12:00:00Z' })
    await enroll(A, inventorA, aluno, {
      status: 'encerrada',
      activatedAt: '2026-03-10T12:00:00Z',
      endedAt: '2026-05-01T12:00:00Z',
    })
    // A escola B encerrou em março: a turma de A, que terminou em maio, é o piso.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.institutions
        set status = 'encerrada', updated_at = '2026-03-01T12:00:00Z' where id = ${B}`),
    )
    expect(await reader.activeClasses([aluno], TODAY)).toEqual([])
    expect(await reader.lastEndedClassBands([aluno], TODAY)).toEqual([
      { profileId: aluno, ageBand: 'inventor' },
    ])
  })
})
