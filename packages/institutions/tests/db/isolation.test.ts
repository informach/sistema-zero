import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  ENROLLMENT_AUTHORIZATION_VERSION,
  SCHOOL_WALL_AUTHORS_MAX,
  type SchoolStaffRole,
  type SchoolStudentLessonAssignmentView,
  schoolWallSegmentGrades,
} from '@sistemazero/core/institutions'
import { PedagogicalIndicatorFiltersSchema } from '@sistemazero/core/pedagogical-indicators'
import { SCHOOL_PRICE_BANDS } from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { observationFixture } from '../../../core/tests/fixtures/pedagogical-observation'
import { InstitutionAssignmentService } from '../../src/application/institution-assignment.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionIdentityService } from '../../src/application/institution-identity.service'
import { InstitutionMuralService } from '../../src/application/institution-mural.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionSchoolService } from '../../src/application/institution-school.service'
import { InstitutionSchoolActivitiesService } from '../../src/application/institution-school-activities.service'
import { InstitutionSchoolAdminService } from '../../src/application/institution-school-admin.service'
import { InstitutionSchoolStudentsService } from '../../src/application/institution-school-students.service'
import { InstitutionSchoolWallService } from '../../src/application/institution-school-wall.service'
import type { AssignmentActor } from '../../src/domain/assignment'
import { EnrollmentInvalidError } from '../../src/domain/enrollment'
import { InvitationConflictError, StaffActorLeftError } from '../../src/domain/institution'
import { ProfileMergeError } from '../../src/domain/profile-merge'
import {
  SchoolConflictError,
  SchoolInvalidError,
  type SchoolMemberRef,
  SchoolNotFoundError,
  TeacherLimitError,
} from '../../src/domain/school'
import {
  type SchoolActivitiesTx,
  SchoolContentUnavailableError,
} from '../../src/domain/school-activities'
import type { SchoolCapacityError, SchoolStudentsFilter } from '../../src/domain/school-students'
import {
  assignmentTenantFactory,
  DrizzleAssignmentSystemRepository,
  DrizzleAssignmentTenantRepository,
} from '../../src/infrastructure/persistence/drizzle/assignment.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleEnrollmentRepository,
  DrizzleEnrollmentTenantRepository,
  enrollmentTenantFactory,
} from '../../src/infrastructure/persistence/drizzle/enrollment.repository'
import { DrizzleIdentityIntentRepository } from '../../src/infrastructure/persistence/drizzle/identity-intent.repository'
import {
  DrizzleInvitationLookupRepository,
  DrizzleMuralRepository,
  DrizzleMuralTenantRepository,
  DrizzleStaffInstitutionRepository,
  DrizzleTenantInstitutionRepository,
  markMuralSync,
  muralTenantFactory,
  tenantRepositoryFactory,
} from '../../src/infrastructure/persistence/drizzle/institution.repository'
import {
  readSchoolPedagogicalContents,
  readSchoolPedagogicalIndicators,
} from '../../src/infrastructure/persistence/drizzle/pedagogical-indicators'
import { pgErrorCode } from '../../src/infrastructure/persistence/drizzle/pg-errors'
import { DrizzleProfileMergeInstitutionsRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import {
  DrizzleSchoolStaffRepository,
  DrizzleSchoolTenantRepository,
  schoolTenantFactory,
} from '../../src/infrastructure/persistence/drizzle/school.repository'
import {
  DrizzleSchoolActivitiesSystemRepository,
  DrizzleSchoolActivitiesTenantRepository,
  schoolActivitiesTenantFactory,
} from '../../src/infrastructure/persistence/drizzle/school-activities.repository'
import { DrizzleSchoolLicenseReader } from '../../src/infrastructure/persistence/drizzle/school-licenses.repository'
import { DrizzleSchoolProfileLinksRepository } from '../../src/infrastructure/persistence/drizzle/school-profile-links.repository'
import {
  DrizzleSchoolWallTenantRepository,
  schoolWallTenantFactory,
} from '../../src/infrastructure/persistence/drizzle/school-wall.repository'
import {
  ASSIGNMENT_CYCLE_LOCK_KEY,
  MURAL_SYNC_LOCK_KEY,
  withSessionAdvisoryLock,
} from '../../src/infrastructure/persistence/drizzle/session-advisory-lock'
import {
  InvalidInstitutionIdError,
  STAFF_ROLE,
  TENANT_ROLE,
  withInstitution,
  withStaff,
} from '../../src/infrastructure/persistence/drizzle/tenant'
import { FakeInstitutionsGateway, silentLogger } from '../fakes/in-memory'
import { FakeActivitiesGateway } from '../fakes/in-memory-activities'
import {
  FakeAssignmentsGateway,
  FakeEvidenceWorld,
  lessonSetOption,
} from '../fakes/in-memory-assignments'
import { FakeSchoolWallGateway } from '../fakes/in-memory-school-wall'

/**
 * Bateria de isolamento (Famílias e Escolas, lote 9): o espaço da instituição B tenta ler e
 * gravar as linhas da A, tabela por tabela, no papel `institutions_tenant` de verdade.
 *
 * ⚠️ No local e no CI o usuário do banco é superusuário, que ignora as políticas. Por isso tudo
 * aqui roda dentro de `withInstitution`/`withStaff` (o `SET LOCAL ROLE`); fora deles o teste não
 * provaria nada.
 *
 * Exige `INSTITUTIONS_TEST_DATABASE_URL` apontando para um banco DESCARTÁVEL cujo nome começa com
 * `institutions_` (nunca o de desenvolvimento por engano). Sem a variável, os testes se pulam.
 */
const url = process.env.INSTITUTIONS_TEST_DATABASE_URL
// No passo do CI que existe para rodar a bateria, pular calado seria uma prova verde sem teste.
if (process.env.INSTITUTIONS_TEST_DATABASE_REQUIRED === '1' && !url) {
  throw new Error('INSTITUTIONS_TEST_DATABASE_REQUIRED=1 sem INSTITUTIONS_TEST_DATABASE_URL')
}

/**
 * Todas as tabelas do schema; tabela nova sem política faz o primeiro teste reprovar. E1
 * (04/12/2026, migrations 0014 e 0015): saíram `institution_codes`, `enrollment_plans`,
 * `courtesy_counts`, `courtesies` e `courtesy_grants` (as políticas e as permissões foram junto).
 * E2 (migrations 0017 e 0018): entraram as sete tabelas da escola. E3 (0019 e 0020): a planilha
 * enviada, o cadastro do aluno e a matrícula na turma. E4 (0021 a 0023): quem recebe a atividade,
 * as versões da instrução, a conversa, os recados e a aula em sala.
 */
const TABLES = [
  'institutions',
  'invitations',
  'staff_entries',
  'enrollments',
  'assignments',
  'assignment_recipients',
  'assignment_results',
  'identity_intents',
  'enrollment_authorization_decisions',
  'school_years',
  'classes',
  'class_teachers',
  'contracts',
  'contract_modules',
  'charges',
  'implantation_steps',
  'import_batches',
  'learner_registrations',
  'class_enrollments',
  'assignment_students',
  'assignment_instructions',
  'assignment_pedagogical_plans',
  'assignment_pedagogical_observations',
  'assignment_threads',
  'assignment_messages',
  'class_sessions',
  'educator_delegations',
  'workshop_offerings',
  'workshop_schedules',
  'profile_merge_receipts',
] as const
/**
 * Tabelas que o espaço da instituição NÃO lê: sem permissão, ler dá 42501 também na própria
 * instituição. E1: as duas que havia (`enrollment_plans` e `courtesy_grants`) saíram; a lista fica
 * para a próxima.
 */
const STAFF_ONLY_TABLES: readonly string[] = [
  // Lote M (0038 e 0039): o livro da junção do perfil da escola no da família.
  'profile_merge_receipts',
]
const TENANT_TABLES = TABLES.filter((t) => !STAFF_ONLY_TABLES.includes(t))
const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }
/** As contas das famílias de A e de B (lote 14). */
const FAMILIA_A = '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a'
const FAMILIA_B = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'
const LEAD = '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c'
/** Lote 18: o conjunto, a aula e os perfis das sementes das tarefas de A e de B. */
const CONJUNTO = '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0d'
const CURSO = '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e'
const AULA = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f'
const PERFIL_SEMENTE_A = '1c1c1c1c-1c1c-4c1c-8c1c-1c1c1c1c1c1c'
const PERFIL_SEMENTE_B = '1d1d1d1d-1d1d-4d1d-8d1d-1d1d1d1d1d1d'
/** E4: a revisão presa da aula da Jornada nas atividades semeadas. */
const REVISAO = '2a2a2a2a-2a2a-4a2a-8a2a-2a2a2a2a2a2a'
/** E2: quem dá aula na turma semeada de A e de B. */
const PROF_SEMENTE_A = '1e1e1e1e-1e1e-4e1e-8e1e-1e1e1e1e1e1e'
const PROF_SEMENTE_B = '1f1f1f1f-1f1f-4f1f-8f1f-1f1f1f1f1f1f'

function hash(): string {
  return randomBytes(32).toString('hex')
}

/** `novo:<sha256 hex de lower(NFC(nome))|nascimento>`: a criança nova, ainda sem perfil. */
function novoRef(name: string, birthDate: string): string {
  const key = `${name.normalize('NFC').toLowerCase()}|${birthDate}`
  return `novo:${createHash('sha256').update(key).digest('hex')}`
}

/** O erro que a chamada lança (ou `null`). */
async function erroDe(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn()
    return null
  } catch (error) {
    return error
  }
}

async function sqlState(fn: () => Promise<unknown>): Promise<string | null> {
  try {
    await fn()
    return null
  } catch (error) {
    return pgErrorCode(error) ?? (error instanceof Error ? error.name : 'erro')
  }
}

describe.skipIf(!url)('isolamento por instituição no Postgres', () => {
  let connection: DbConnection
  let staff: DrizzleStaffInstitutionRepository
  let A: string
  let B: string
  /** As inscrições semeadas de A e de B (lote 14). */
  let inscricaoA: string
  let inscricaoB: string
  /** As tarefas semeadas de A e de B (lote 18). */
  let tarefaA: string
  let tarefaB: string
  /**
   * E2: o ano, a turma, o contrato, a cobrança e o passo semeados de A e de B. E3: a planilha, o
   * cadastro e a matrícula (ativa) também.
   */
  type Seed = Record<
    | 'ano'
    | 'atividade'
    | 'aula'
    | 'cadastro'
    | 'cobranca'
    | 'contrato'
    | 'conversa'
    | 'delegacao'
    | 'oferta'
    | 'agenda'
    | 'matricula'
    | 'passo'
    | 'planilha'
    | 'recado'
    | 'recebido'
    | 'turma',
    string
  >
  let semente: { A: Seed; B: Seed }

  beforeAll(async () => {
    const dbName = new URL(url!).pathname.replace(/^\//, '')
    if (!dbName.startsWith('institutions_')) {
      throw new Error('INSTITUTIONS_TEST_DATABASE_URL precisa apontar para um banco institutions_*')
    }
    connection = createDbConnection(url!, { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'institutions_migrations',
    })
    staff = new DrizzleStaffInstitutionRepository(connection.db)
  }, 30_000) // Fresh official migrations need their own setup budget, separate from test cases.

  afterAll(async () => {
    await connection?.close()
  })

  async function resetSeed(beforeCommit: () => void = () => {}) {
    const prepared = await connection.db.transaction(async (seedTx) => {
      const seedStaff = new DrizzleStaffInstitutionRepository(seedTx)
      let A: string,
        B: string,
        inscricaoA: string,
        inscricaoB: string,
        tarefaA: string,
        tarefaB: string
      let semente: { A: Seed; B: Seed }
      await seedTx.execute(
        sql`truncate institutions.assignment_pedagogical_observations, institutions.assignment_pedagogical_plans, institutions.profile_merge_receipts, institutions.workshop_schedules, institutions.workshop_offerings, institutions.educator_delegations, institutions.class_sessions, institutions.assignment_messages, institutions.assignment_threads, institutions.assignment_instructions, institutions.assignment_students, institutions.class_enrollments, institutions.learner_registrations, institutions.import_batches, institutions.implantation_steps, institutions.charges, institutions.contract_modules, institutions.contracts, institutions.class_teachers, institutions.classes, institutions.school_years, institutions.identity_intents, institutions.enrollment_authorization_decisions, institutions.assignment_results, institutions.assignment_recipients, institutions.assignments, institutions.enrollments, institutions.staff_entries, institutions.invitations, institutions.institutions`,
      )
      // E1: as duas são escolas (a clínica e a parceira saíram); só a grade.
      const a = await seedStaff.createInstitution({
        kind: 'escola',
        name: 'Escola A',
        slug: 'escola-a',
        contractModes: ['grade'],
        document: null,
        createdBy: ACTOR.id,
      })
      const b = await seedStaff.createInstitution({
        kind: 'escola',
        name: 'Escola B',
        slug: 'escola-b',
        contractModes: ['grade'],
        document: null,
        createdBy: ACTOR.id,
      })
      if (!a || !b) throw new Error('seed')
      A = a.id
      B = b.id
      await seedStaff.recordStaffEntry(A, ACTOR, 'Entrada da equipe na escola A')
      await seedStaff.recordStaffEntry(B, ACTOR, 'Entrada da equipe na escola B')
      const expiresAt = new Date(Date.now() + 14 * 86_400_000)
      await new DrizzleTenantInstitutionRepository(seedTx, A).createInvitation({
        email: 'prof@escola-a.com',
        role: 'professor',
        tokenHash: hash(),
        invitedBy: ACTOR.id,
        expiresAt,
      })
      await new DrizzleTenantInstitutionRepository(seedTx, B).createInvitation({
        email: 'pro@clinica-b.com',
        role: 'professor',
        tokenHash: hash(),
        invitedBy: ACTOR.id,
        expiresAt,
      })
      // Lote 14: uma inscrição esperando o pagamento em cada uma, gravada pelo espaço dela, com a
      // decisão da família (E1: sem o código; `code_id` fica nulo, como histórico).
      const semear = async (institutionId: string, accountId: string, grade: 'ef4' | null) => {
        const rows = await withInstitution(seedTx, institutionId, async (tx) => {
          const inserted = await tx.execute<{ id: string }>(sql`
            insert into institutions.enrollments (institution_id, account_id, child_name, child_birth_date,
              child_ref, grade, authorization_version, authorization_text, authorized_at)
            values (${institutionId}, ${accountId}, 'Criança Semente', '2017-04-10',
              ${novoRef('Criança Semente', '2017-04-10')}, ${grade}, ${ENROLLMENT_AUTHORIZATION_VERSION},
              'Texto da autorização.', now())
            returning id`)
          const id = inserted[0]?.id ?? ''
          await tx.execute(sql`
            insert into institutions.enrollment_authorization_decisions (institution_id, enrollment_id,
              profile_id, actor_id, version, text, decided_at)
            values (${institutionId}, ${id}, null, ${accountId}, ${ENROLLMENT_AUTHORIZATION_VERSION},
              'Texto da autorização.', now())`)
          return id
        })
        return rows
      }
      inscricaoA = await semear(A, FAMILIA_A, 'ef4')
      inscricaoB = await semear(B, FAMILIA_B, 'ef4')
      await withStaff(seedTx, (tx) =>
        tx.execute(sql`
        insert into institutions.identity_intents (source_ref,institution_id,entity_kind,entity_id,subject_id,subject_kind,institution_kind,role,grade,version,state,payload)
        values (${`enrollment:${inscricaoA}:${PERFIL_SEMENTE_A}`}, ${A}, 'enrollment', ${inscricaoA}, ${PERFIL_SEMENTE_A}, 'profile', 'escola', 'aluno', 'ef4', 1, 'ended', '{}'::jsonb),
               (${`enrollment:${inscricaoB}:${PERFIL_SEMENTE_B}`}, ${B}, 'enrollment', ${inscricaoB}, ${PERFIL_SEMENTE_B}, 'profile', 'escola', 'aluno', 'ef4', 1, 'ended', '{}'::jsonb)`),
      )
      // Lote 18: uma tarefa passada em cada uma, com um destinatário (a inscrição semeada da própria
      // instituição) e um resultado, gravados pela equipe.
      const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
      const tarefas = await withStaff(seedTx, (tx) =>
        tx.execute<{ id: string; institution_id: string }>(sql`
          insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
            lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons,
            plan_profile_id, starts_at, passed_at, accept_late, objective)
          values (${A}, 'tarefa', 'ativa', ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Semente A', ${CURSO}, 'Curso',
                  array[${AULA}]::uuid[], ${lessons}::jsonb, null, now() - interval '1 day', now() - interval '1 day', true, null),
                 (${B}, 'tarefa', 'ativa', ${ACTOR.id}, 'professor', ${CONJUNTO}, 'Semente B', ${CURSO}, 'Curso',
                  array[${AULA}]::uuid[], ${lessons}::jsonb, null, now() - interval '1 day', now() - interval '1 day', true, null)
          returning id, institution_id`),
      )
      tarefaA = tarefas.find((r) => r.institution_id === A)?.id ?? ''
      tarefaB = tarefas.find((r) => r.institution_id === B)?.id ?? ''
      await withStaff(seedTx, async (tx) => {
        await tx.execute(sql`
          insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
          values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_A}, ${inscricaoA}),
                 (${tarefaB}, ${B}, ${PERFIL_SEMENTE_B}, ${inscricaoB})`)
        await tx.execute(sql`
          insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at,
            lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed,
            verifications, lessons_done_at, did_lessons, done_before_start)
          values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_A}, now(), 1, 1, 0, 0, 0, 0, 0, now(), true, false),
                 (${tarefaB}, ${B}, ${PERFIL_SEMENTE_B}, now(), 1, 1, 0, 0, 0, 0, 0, now(), true, false)`)
      })
      // E2: em cada escola, um ano letivo, uma turma, quem dá aula, um contrato em vigor, a Biblioteca
      // Escolar, uma cobrança e um passo da implantação, gravados pela equipe.
      const escolaE2 = await withStaff(seedTx, async (tx) => {
        const ids: Record<string, Seed> = {}
        for (const [institutionId, user] of [
          [A, PROF_SEMENTE_A],
          [B, PROF_SEMENTE_B],
        ] as const) {
          const [ano] = await tx.execute<{ id: string }>(sql`
            insert into institutions.school_years (institution_id, label, starts_on, ends_on, status)
            values (${institutionId}, '2027', '2027-02-01', '2027-12-15', 'ativo') returning id`)
          const [turma] = await tx.execute<{ id: string }>(sql`
            insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
            values (${institutionId}, ${ano?.id}, '5º A', 'ef5', 'manha', 'construtor') returning id`)
          await tx.execute(sql`
            insert into institutions.class_teachers (class_id, institution_id, user_id)
            values (${turma?.id}, ${institutionId}, ${user})`)
          const [contrato] = await tx.execute<{ id: string }>(sql`
            insert into institutions.contracts (institution_id, status, seats, max_teachers, price_bands,
              implantation_cents, starts_on, created_by)
            values (${institutionId}, 'ativo', 20, 4, ${JSON.stringify(SCHOOL_PRICE_BANDS)}::jsonb, 149000,
              '2027-02-01', ${ACTOR.id}) returning id`)
          await tx.execute(sql`
            insert into institutions.contract_modules (contract_id, institution_id, module, all_classes)
            values (${contrato?.id}, ${institutionId}, 'biblioteca_escolar', true)`)
          const [cobranca] = await tx.execute<{ id: string }>(sql`
            insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents,
              due_on, pix_text, created_by)
            values (${institutionId}, ${contrato?.id}, 'mensal', '2027-03', 20, 298000, '2027-03-10',
              'PIX-SEMENTE', ${ACTOR.id}) returning id`)
          const [passo] = await tx.execute<{ id: string }>(sql`
            insert into institutions.implantation_steps (institution_id, contract_id, kind, title)
            values (${institutionId}, ${contrato?.id}, 'passo', 'Criar as turmas') returning id`)
          // E3: a planilha salva, o cadastro do aluno e a matrícula ativa na turma.
          const [planilha] = await tx.execute<{ id: string }>(sql`
            insert into institutions.import_batches (institution_id, school_year_id, status, file_name,
              row_count, created_by, applied_at)
            values (${institutionId}, ${ano?.id}, 'aplicada', 'alunos.csv', 1, ${ACTOR.id}, now())
            returning id`)
          const [cadastro] = await tx.execute<{ id: string }>(sql`
            insert into institutions.learner_registrations (institution_id, stable_key, name_key,
              full_name, birth_date, class_name, class_id, source_batch_id, status)
            values (${institutionId}, 'nome:aluno semente|2016-03-14', 'nome:aluno semente|2016-03-14',
              'Aluno Semente', '2016-03-14', '5º A', ${turma?.id}, ${planilha?.id}, 'matriculada')
            returning id`)
          const [matricula] = await tx.execute<{ id: string }>(sql`
            insert into institutions.class_enrollments (institution_id, class_id, registration_id,
              status, activated_at)
            values (${institutionId}, ${turma?.id}, ${cadastro?.id}, 'ativa', now()) returning id`)
          // E4: a atividade aberta da turma (a aula da Jornada presa à revisão), quem recebeu, a
          // instrução, a conversa com um recado e a aula em sala aberta.
          const [atividade] = await tx.execute<{ id: string }>(sql`
            insert into institutions.assignments (institution_id, kind, status, created_by,
              created_by_role, class_id, content_kind, content_ref_id, content_revision_id,
              content_title, content_parent_id, content_parent_title, content_number, audience,
              instruction_version, starts_at, passed_at)
            values (${institutionId}, 'tarefa', 'ativa', ${user}, 'professor', ${turma?.id},
              'jornada_aula', ${AULA}, ${REVISAO}, 'A luz do farol', ${CURSO}, 'A Chave do Farol', 3,
              'turma', 1, now(), now()) returning id`)
          await tx.execute(sql`
            insert into institutions.assignment_instructions (assignment_id, institution_id, version,
              body, created_by)
            values (${atividade?.id}, ${institutionId}, 1, 'Teste o farol com e sem a chave.', ${user})`)
          await tx.execute(
            sql`insert into institutions.assignment_pedagogical_plans (assignment_id,institution_id,revision,plan,instruction_version,created_by) values (${atividade?.id},${institutionId},1,'{}'::jsonb,1,${user})`,
          )
          const [recebido] = await tx.execute<{ id: string }>(sql`
            insert into institutions.assignment_students (assignment_id, institution_id,
              class_enrollment_id, content_revision_id, instruction_version, added_by)
            values (${atividade?.id}, ${institutionId}, ${matricula?.id}, ${REVISAO}, 1, ${user})
            returning id`)
          await tx.execute(
            sql`insert into institutions.assignment_pedagogical_observations (id,revision,institution_id,assignment_id,class_enrollment_id,record) values (gen_random_uuid(),1,${institutionId},${atividade?.id},${matricula?.id},'{}'::jsonb)`,
          )
          const [conversa] = await tx.execute<{ id: string }>(sql`
            insert into institutions.assignment_threads (institution_id, assignment_id,
              class_enrollment_id)
            values (${institutionId}, ${atividade?.id}, ${matricula?.id}) returning id`)
          const [recado] = await tx.execute<{ id: string }>(sql`
            insert into institutions.assignment_messages (institution_id, thread_id, author_kind,
              author_user_id, body)
            values (${institutionId}, ${conversa?.id}, 'professor', ${user}, 'Boa pergunta!')
            returning id`)
          const [aula] = await tx.execute<{ id: string }>(sql`
            insert into institutions.class_sessions (institution_id, class_id, opened_by, closes_at)
            values (${institutionId}, ${turma?.id}, ${user}, now() + interval '50 minutes')
            returning id`)
          // Oficinas da escola E-2: a delegação de quem dá aula na turma.
          const [delegacao] = await tx.execute<{ id: string }>(sql`
            insert into institutions.educator_delegations (institution_id, user_id, label, actions,
              all_classes, formats, starts_on, ends_on, created_by)
            values (${institutionId}, ${user}, 'professor', '["conduct"]'::jsonb, true,
              '["onsite"]'::jsonb, '2027-02-01', '2027-06-30', ${ACTOR.id})
            returning id`)
          // E-3: a oferta da escola (um curso publicado, o recorte das aulas).
          const [oferta] = await tx.execute<{ id: string }>(sql`
            insert into institutions.workshop_offerings (institution_id, course_id, course_title, format,
              title, lessons, created_by, updated_by)
            values (${institutionId}, ${CURSO}, 'Curso', 'onsite', 'Oficina semente',
              ${JSON.stringify([{ id: AULA, title: 'Aula' }])}::jsonb, ${user}, ${user})
            returning id`)
          // E-4: a agenda da oferta na turma, com quem dá aula conduzindo.
          const [agenda] = await tx.execute<{ id: string }>(sql`
            insert into institutions.workshop_schedules (institution_id, offering_id, offering_version,
              offering_title, format, class_id, conductor_user_ids, encounters, starts_at, ends_at,
              created_by)
            values (${institutionId}, ${oferta?.id}, 1, 'Oficina semente', 'onsite', ${turma?.id},
              ${JSON.stringify([user])}::jsonb,
              ${JSON.stringify([{ lessonId: AULA, startsAt: '2027-03-10T16:00:00.000Z', endsAt: '2027-03-10T17:00:00.000Z' }])}::jsonb,
              '2027-03-10T16:00:00.000Z', '2027-03-10T17:00:00.000Z', ${user})
            returning id`)
          if (
            !ano ||
            !atividade ||
            !aula ||
            !cadastro ||
            !cobranca ||
            !contrato ||
            !conversa ||
            !delegacao ||
            !oferta ||
            !agenda ||
            !matricula ||
            !passo ||
            !planilha ||
            !recado ||
            !recebido ||
            !turma
          )
            throw new Error('A semente escolar precisa estar completa.')
          ids[institutionId] = {
            ano: ano.id,
            turma: turma.id,
            contrato: contrato.id,
            cobranca: cobranca.id,
            passo: passo.id,
            planilha: planilha.id,
            cadastro: cadastro.id,
            matricula: matricula.id,
            atividade: atividade.id,
            recebido: recebido.id,
            conversa: conversa.id,
            delegacao: delegacao.id,
            oferta: oferta.id,
            agenda: agenda.id,
            recado: recado.id,
            aula: aula.id,
          }
        }
        return ids
      })
      const seedA = escolaE2[A],
        seedB = escolaE2[B]
      if (!seedA || !seedB) throw new Error('As duas escolas precisam de sementes completas.')
      semente = { A: seedA, B: seedB }
      beforeCommit()
      return { A, B, inscricaoA, inscricaoB, tarefaA, tarefaB, semente }
    })
    ;({ A, B, inscricaoA, inscricaoB, tarefaA, tarefaB, semente } = prepared)
  }

  // A preparação de dois espaços completos tem orçamento próprio; casos conservam seus prazos.
  beforeEach(() => resetSeed(), 30_000)

  test('semente abortada conserva os dados e referências da preparação anterior', async () => {
    const previous = { A, B }
    const cause = new Error('preparação sintética interrompida')
    expect(
      await erroDe(() =>
        resetSeed(() => {
          throw cause
        }),
      ),
    ).toBe(cause)
    const rows = await connection.sql<{ id: string }[]>`
      select id from institutions.institutions where id in (${previous.A}, ${previous.B})`
    expect(rows.map((row) => row.id).sort()).toEqual([previous.A, previous.B].sort())
    expect({ A, B }).toEqual(previous)
  })

  test('toda tabela do schema tem FORCE ROW LEVEL SECURITY e as duas políticas', async () => {
    const tables = await connection.sql<
      { relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }[]
    >`
      select c.relname, c.relrowsecurity, c.relforcerowsecurity
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'institutions' and c.relkind in ('r', 'p')
      order by c.relname`
    expect(tables.map((t) => t.relname).sort()).toEqual([...TABLES].sort())
    for (const table of tables) {
      expect({
        table: table.relname,
        rls: table.relrowsecurity,
        force: table.relforcerowsecurity,
      }).toEqual({
        table: table.relname,
        rls: true,
        force: true,
      })
    }
    const policies = await connection.sql<{ tablename: string; roles: string[] }[]>`
      select tablename, roles from pg_policies where schemaname = 'institutions'`
    for (const table of TABLES) {
      const roles = policies.filter((p) => p.tablename === table).flatMap((p) => p.roles)
      expect({ table, roles: roles.sort() }).toEqual({
        table,
        roles: [STAFF_ROLE, TENANT_ROLE].sort(),
      })
    }
  })

  test('os papéis não entram sozinhos nem passam por cima das políticas', async () => {
    const roles = await connection.sql<
      { rolname: string; rolcanlogin: boolean; rolsuper: boolean; rolbypassrls: boolean }[]
    >`
      select rolname, rolcanlogin, rolsuper, rolbypassrls from pg_roles
      where rolname in (${TENANT_ROLE}, ${STAFF_ROLE}) order by rolname`
    expect([...roles]).toEqual([
      { rolname: STAFF_ROLE, rolcanlogin: false, rolsuper: false, rolbypassrls: false },
      { rolname: TENANT_ROLE, rolcanlogin: false, rolsuper: false, rolbypassrls: false },
    ])
  })

  test('o repositório do espaço de B só devolve o que é de B', async () => {
    const repo = new DrizzleTenantInstitutionRepository(connection.db, B)
    expect((await repo.institution())?.id).toBe(B)
    expect((await repo.invitations()).map((i) => i.institutionId)).toEqual([B])
    expect((await repo.staffEntries()).map((e) => e.reason)).toEqual([
      'Entrada da equipe na escola B',
    ])
  })

  test('no papel de B, nenhuma linha de A aparece em nenhuma tabela', async () => {
    await withInstitution(connection.db, B, async (tx) => {
      const [own] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.institutions where id = ${A}`,
      )
      expect(own?.n).toBe(0)
      for (const table of TENANT_TABLES.filter((t) => t !== 'institutions')) {
        const [row] = await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${sql.identifier('institutions')}.${sql.identifier(table)} where institution_id = ${A}`,
        )
        expect({ table, n: row?.n }).toEqual({ table, n: 0 })
        const [all] = await tx.execute<{ n: number }>(
          sql`select count(*)::int as n from ${sql.identifier('institutions')}.${sql.identifier(table)}`,
        )
        // E4: em `assignments` moram a tarefa antiga e a atividade da turma semeadas.
        expect({ table, n: all?.n }).toEqual({ table, n: table === 'assignments' ? 2 : 1 })
      }
    })
    // As tabelas só da equipe: no papel do espaço, ler dá "permission denied", também a própria.
    for (const table of STAFF_ONLY_TABLES) {
      expect(
        await sqlState(() =>
          withInstitution(connection.db, B, (tx) =>
            tx.execute(
              sql`select count(*)::int as n from ${sql.identifier('institutions')}.${sql.identifier(table)} where institution_id = ${B}`,
            ),
          ),
        ),
      ).toBe('42501')
    }
  })

  test('no papel de B, gravar em A é recusado ou não alcança nada', async () => {
    // Inserir com o institution_id de A: a política (WITH CHECK) recusa.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.invitations (institution_id, email, role, token_hash, invited_by, expires_at)
            values (${A}, 'intruso@b.com', 'professor', ${hash()}, ${ACTOR.id}, now() + interval '1 day')`),
        ),
      ),
    ).toBe('42501')

    // Mudar um convite de B para A também é recusado.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`update institutions.invitations set institution_id = ${A}`),
        ),
      ),
    ).toBe('42501')

    // Atualizar as linhas de A não alcança nenhuma.
    const updated = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.invitations set status = 'revoked' where institution_id = ${A} returning id`,
      ),
    )
    expect(updated.length).toBe(0)

    // O espaço não apaga convites, não mexe na instituição nem grava entrada (sem permissão).
    for (const statement of [
      sql`delete from institutions.invitations where institution_id = ${A}`,
      sql`update institutions.institutions set name = 'Invadida' where id = ${A}`,
      sql`insert into institutions.staff_entries (institution_id, actor_id, reason) values (${B}, ${ACTOR.id}, 'Motivo inventado aqui')`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }

    // Na visão da equipe, A continua igual.
    const detail = await staff.findInstitution(A)
    expect(detail?.name).toBe('Escola A')
    expect(detail?.pendingInvitations).toBe(1)
    expect(detail && 'codes' in detail).toBe(false)
  })

  test('revogar pelo repositório de B não alcança o convite de A', async () => {
    const [invitationOfA] = await new DrizzleTenantInstitutionRepository(
      connection.db,
      A,
    ).invitations()
    if (!invitationOfA) throw new Error('seed')
    const repoB = new DrizzleTenantInstitutionRepository(connection.db, B)
    expect(await repoB.revokeInvitation(invitationOfA.id)).toBeNull()
    expect((await staff.findInstitution(A))?.pendingInvitations).toBe(1)
  })

  test('no papel do espaço sem instituição marcada, nada aparece (mesma conexão de antes)', async () => {
    const single = createDbConnection(url!, { max: 1 })
    try {
      // Marca A numa transação; a próxima, na MESMA conexão, entra no papel sem marcar nada.
      await withInstitution(single.db, A, (tx) => tx.execute(sql`select 1`))
      const counts = await single.db.transaction(async (tx) => {
        await tx.execute(sql.raw(`set local role ${TENANT_ROLE}`))
        const out: Record<string, number> = {}
        for (const table of TENANT_TABLES) {
          const [row] = await tx.execute<{ n: number }>(
            sql`select count(*)::int as n from ${sql.identifier('institutions')}.${sql.identifier(table)}`,
          )
          out[table] = row?.n ?? -1
        }
        return out
      })
      expect(counts).toEqual({
        institutions: 0,
        invitations: 0,
        staff_entries: 0,
        enrollments: 0,
        assignments: 0,
        assignment_recipients: 0,
        assignment_results: 0,
        identity_intents: 0,
        enrollment_authorization_decisions: 0,
        school_years: 0,
        classes: 0,
        class_teachers: 0,
        contracts: 0,
        contract_modules: 0,
        charges: 0,
        implantation_steps: 0,
        import_batches: 0,
        learner_registrations: 0,
        class_enrollments: 0,
        assignment_students: 0,
        assignment_pedagogical_plans: 0,
        assignment_pedagogical_observations: 0,
        assignment_instructions: 0,
        assignment_threads: 0,
        assignment_messages: 0,
        class_sessions: 0,
        educator_delegations: 0,
        workshop_offerings: 0,
        workshop_schedules: 0,
      })
    } finally {
      await single.close()
    }
  })

  test('um papel qualquer, sem política, não vê nada mesmo com permissão de leitura', async () => {
    const probe = `institutions_probe_${randomBytes(4).toString('hex')}`
    await connection.sql.unsafe(`create role ${probe} nologin`)
    try {
      await connection.sql.unsafe(
        `grant usage on schema institutions to ${probe}; grant select on all tables in schema institutions to ${probe}`,
      )
      const counts = await connection.db.transaction(async (tx) => {
        await tx.execute(sql.raw(`set local role ${probe}`))
        const out: number[] = []
        for (const table of TABLES) {
          const [row] = await tx.execute<{ n: number }>(
            sql`select count(*)::int as n from ${sql.identifier('institutions')}.${sql.identifier(table)}`,
          )
          out.push(row?.n ?? -1)
        }
        return out
      })
      expect(counts).toEqual(TABLES.map(() => 0))
    } finally {
      await connection.sql.unsafe(`drop owned by ${probe}; drop role ${probe}`)
    }
  })

  test('a equipe vê as duas instituições', async () => {
    const all = await staff.listInstitutions({})
    expect(all.map((i) => i.name)).toEqual(['Escola A', 'Escola B'])
    const counted = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(sql`select count(*)::int as n from institutions.invitations`),
    )
    expect(counted[0]?.n).toBe(2)
  })

  test('id que não é uuid nem chega ao banco', async () => {
    expect(
      await sqlState(() => withInstitution(connection.db, `${B}' or true --`, async () => 1)),
    ).toBe(new InvalidInstitutionIdError().name)
  })

  test('as regras do banco: slug único, grade só na escola (o CHECK continua largo, de histórico)', async () => {
    expect(
      await staff.createInstitution({
        kind: 'parceira',
        name: 'Outra',
        slug: 'escola-a',
        contractModes: ['vagas'],
        document: null,
        createdBy: ACTOR.id,
      }),
    ).toBeNull()

    // O CNPJ alfanumérico (Receita, desde julho de 2026) cabe na coluna e no CHECK.
    const alfanumerico = await staff.createInstitution({
      kind: 'parceira',
      name: 'Projeto com CNPJ novo',
      slug: 'projeto-cnpj-novo',
      contractModes: ['vagas'],
      document: '12ABC34501DE35',
      createdBy: ACTOR.id,
    })
    expect(alfanumerico?.document).toBe('12ABC34501DE35')

    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.institutions (kind, name, slug, contract_modes, created_by)
            values ('clinica', 'Clínica com grade', 'clinica-grade', array['grade']::text[], ${ACTOR.id})`),
        ),
      ),
    ).toBe('23514')
  })

  // ── Lote 11: pessoas, convites e aceite ───────────────────────────────────────────────────

  test('convite aceito e retirado no espaço de A; o espaço de B não alcança nenhum passo', async () => {
    const repoA = new DrizzleTenantInstitutionRepository(connection.db, A)
    const repoB = new DrizzleTenantInstitutionRepository(connection.db, B)
    const [convite] = await repoA.invitations()
    if (!convite) throw new Error('seed')
    const tokenHash = hash()
    const LINK = '44444444-4444-4444-8444-444444444444'
    const USER = '55555555-5555-4555-8555-555555555555'
    const aceite = { userId: USER, name: 'Professora A', authLinkId: LINK, acceptedAt: new Date() }

    // B não acha, não renova, não aceita, não retira e não vê o e-mail de A.
    expect(await repoB.findInvitation(convite.id)).toBeNull()
    expect(await repoB.openInvitationFor('prof@escola-a.com')).toBeNull()
    expect(
      await repoB.renewInvitation(convite.id, tokenHash, new Date(Date.now() + 86_400_000)),
    ).toBeNull()

    // Renovado em A (token novo), o aceite com o token velho não grava; com o novo, grava.
    expect(
      (await repoA.renewInvitation(convite.id, tokenHash, new Date(Date.now() + 86_400_000)))
        ?.status,
    ).toBe('pending')
    expect(await repoB.markAccepted(convite.id, tokenHash, aceite)).toBeNull()
    expect(await repoA.markAccepted(convite.id, hash(), aceite)).toBeNull()
    const aceito = await repoA.markAccepted(convite.id, tokenHash, aceite)
    expect(aceito).toMatchObject({
      status: 'accepted',
      acceptedUserId: USER,
      acceptedName: 'Professora A',
      authLinkId: LINK,
      endedAt: null,
    })
    // O segundo aceite não grava de novo.
    expect(await repoA.markAccepted(convite.id, tokenHash, aceite)).toBeNull()
    // Revisão da E6: a equipe de agora (a Jornada do professor) pela porta do espaço de cada escola.
    const licencas = new DrizzleSchoolLicenseReader(connection.db)
    expect(await licencas.activeStaff(A)).toEqual([USER])
    expect(await licencas.activeStaff(B)).toEqual([])

    // Pessoa ativa: outro convite aberto para o mesmo e-mail é recusado pelo banco.
    let conflito: unknown = null
    try {
      await repoA.createInvitation({
        email: 'prof@escola-a.com',
        role: 'gestao',
        tokenHash: hash(),
        invitedBy: ACTOR.id,
        expiresAt: new Date(Date.now() + 86_400_000),
      })
    } catch (error) {
      conflito = error
    }
    expect(conflito).toBeInstanceOf(InvitationConflictError)

    // O vínculo do auth: B não enxerga quem o usa em A; em A, só o próprio convite o usa.
    expect(await repoB.otherAcceptedWithLink(LINK, '00000000-0000-4000-8000-000000000000')).toBe(
      false,
    )
    expect(await repoA.otherAcceptedWithLink(LINK, '00000000-0000-4000-8000-000000000000')).toBe(
      true,
    )
    expect(await repoA.otherAcceptedWithLink(LINK, convite.id)).toBe(false)

    expect(await repoB.markEnded(convite.id, new Date())).toBeNull()
    const retirado = await repoA.markEnded(convite.id, new Date())
    expect(retirado?.status).toBe('ended')
    expect(retirado?.endedAt).not.toBeNull()
    expect(await licencas.activeStaff(A)).toEqual([])
    expect(await repoA.markEnded(convite.id, new Date())).toBeNull()
    // Retirada, a pessoa pode ser convidada de novo.
    const novo = await repoA.createInvitation({
      email: 'prof@escola-a.com',
      role: 'gestao',
      tokenHash: hash(),
      invitedBy: ACTOR.id,
      expiresAt: new Date(Date.now() + 86_400_000),
    })
    expect(novo.status).toBe('pending')
    expect((await repoA.openInvitationFor('prof@escola-a.com'))?.id).toBe(novo.id)

    // Na visão do espaço de B, só o convite de B; nenhuma coluna nova de A aparece.
    expect((await repoB.invitations()).map((i) => i.institutionId)).toEqual([B])
    expect((await repoB.invitations())[0]?.authLinkId).toBeNull()
  })

  /**
   * `expect(promise).rejects` trava contra o postgres.js no `bun test` (a mesma armadilha do E5):
   * a recusa é lida com try/catch.
   */
  const actorLeft = async (work: Promise<unknown>) => {
    try {
      await work
      return false
    } catch (error) {
      return error instanceof StaffActorLeftError
    }
  }

  test('revisão da A2: agindo pela gestão, cada transação confere o convite aceito de gestão', async () => {
    const repoA = new DrizzleTenantInstitutionRepository(connection.db, A)
    const GESTAO = '77777777-7777-4777-8777-777777777777'
    const prazo = () => new Date(Date.now() + 86_400_000)
    const tokenHash = hash()
    const convite = await repoA.createInvitation({
      email: 'gestao@escola-a.com',
      role: 'gestao',
      tokenHash,
      invitedBy: ACTOR.id,
      expiresAt: prazo(),
    })
    const aceito = await repoA.markAccepted(convite.id, tokenHash, {
      userId: GESTAO,
      name: 'Gestão A',
      authLinkId: '88888888-8888-4888-8888-888888888888',
      acceptedAt: new Date(),
    })
    expect(aceito?.status).toBe('accepted')
    const comoGestao = new DrizzleTenantInstitutionRepository(connection.db, A, {
      userId: GESTAO,
      roles: ['gestao'],
    })
    const novo = await comoGestao.createInvitation({
      email: 'coordenacao@escola-a.com',
      role: 'coordenacao',
      tokenHash: hash(),
      invitedBy: GESTAO,
      expiresAt: prazo(),
    })
    expect(novo.status).toBe('pending')
    // O convite aceito de A não vale em B, e o de gestão não vale como outro papel.
    expect(
      await actorLeft(
        new DrizzleTenantInstitutionRepository(connection.db, B, {
          userId: GESTAO,
          roles: ['gestao'],
        }).invitations(),
      ),
    ).toBe(true)
    expect(
      await actorLeft(
        new DrizzleTenantInstitutionRepository(connection.db, A, {
          userId: GESTAO,
          roles: ['professor'],
        }).invitations(),
      ),
    ).toBe(true)

    // Tirada da gestão, nenhuma escrita grava (nem convidar, nem reenviar, nem cancelar).
    expect((await repoA.markEnded(convite.id, new Date()))?.status).toBe('ended')
    const antes = (await repoA.invitations()).length
    expect(
      await actorLeft(
        comoGestao.createInvitation({
          email: 'outra@escola-a.com',
          role: 'coordenacao',
          tokenHash: hash(),
          invitedBy: GESTAO,
          expiresAt: prazo(),
        }),
      ),
    ).toBe(true)
    expect(await actorLeft(comoGestao.renewInvitation(novo.id, hash(), prazo()))).toBe(true)
    expect(await actorLeft(comoGestao.revokeInvitation(novo.id))).toBe(true)
    expect((await repoA.invitations()).length).toBe(antes)
    expect((await repoA.findInvitation(novo.id))?.status).toBe('pending')
  })

  test('as regras novas do banco: aceito exige conta e vínculo, data de retirada só no retirado', async () => {
    const [convite] = await new DrizzleTenantInstitutionRepository(connection.db, A).invitations()
    if (!convite) throw new Error('seed')
    for (const statement of [
      sql`update institutions.invitations set status = 'accepted', accepted_at = now(), accepted_user_id = ${ACTOR.id} where id = ${convite.id}`,
      sql`update institutions.invitations set status = 'ended', accepted_at = now(), accepted_user_id = ${ACTOR.id}, auth_link_id = ${ACTOR.id} where id = ${convite.id}`,
      sql`update institutions.invitations set ended_at = now() where id = ${convite.id}`,
      sql`update institutions.invitations set status = 'sumido' where id = ${convite.id}`,
    ]) {
      expect(await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))).toBe(
        '23514',
      )
    }
  })

  test('o fluxo inteiro no banco: convidar, achar pelo token, aceitar e retirar', async () => {
    const gateway = new FakeInstitutionsGateway()
    const people = new InstitutionPeopleService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      tenant: tenantRepositoryFactory(connection.db),
      lookup: new DrizzleInvitationLookupRepository(connection.db),
      gateway,
      communityUrl: 'https://comunidade.exemplo.com.br',
      logger: silentLogger,
    })
    const { person } = await people.invite(
      B,
      { email: 'Pro2@Clinica-B.com', role: 'coordenacao' },
      ACTOR,
    )
    const token =
      new URL(gateway.emails.at(-1)?.input.variables.link ?? 'http://x').searchParams.get(
        'token',
      ) ?? ''
    expect(await people.publicView(token)).toEqual({
      institutionName: 'Escola B',
      institutionKind: 'escola',
      role: 'coordenacao',
      emailHint: 'pr***@clinica-b.com',
      state: 'valid',
      unitName: null,
      expiresAt: expect.any(String),
    })
    const USER = '66666666-6666-4666-8666-666666666666'
    expect(
      await people.accept(token, { userId: USER, email: 'pro2@clinica-b.com', name: 'Pro' }),
    ).toEqual({
      institutionId: B,
      institutionName: 'Escola B',
      institutionKind: 'escola',
      role: 'coordenacao',
    })
    // A lista de B mostra a pessoa ativa; a de A, nada dela.
    const pessoasB = await people.people(B)
    expect(pessoasB.find((p) => p.invitationId === person.invitationId)).toMatchObject({
      status: 'active',
      userId: USER,
      name: 'Pro',
    })
    expect((await people.people(A)).some((p) => p.invitationId === person.invitationId)).toBe(false)
    // Pelo endereço de A, o convite de B não existe.
    let perdido: unknown = null
    try {
      await people.revoke(A, person.invitationId, ACTOR)
    } catch (error) {
      perdido = error
    }
    expect((perdido as Error | null)?.name).toBe('InvitationNotFoundError')
    expect((await people.revoke(B, person.invitationId, ACTOR)).person.status).toBe('ended')
    expect(gateway.ends).toHaveLength(1)
    expect((await people.publicView(token)).state).toBe('ended')
  })

  test('instituição encerrada: a consulta diz unavailable e o aceite é recusado', async () => {
    const gateway = new FakeInstitutionsGateway()
    const people = new InstitutionPeopleService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      tenant: tenantRepositoryFactory(connection.db),
      lookup: new DrizzleInvitationLookupRepository(connection.db),
      gateway,
      communityUrl: 'https://comunidade.exemplo.com.br',
      logger: silentLogger,
    })
    await people.invite(A, { email: 'nova@escola-a.com', role: 'gestao' }, ACTOR)
    const link = gateway.emails.at(-1)?.input.variables.link ?? 'http://x'
    const token = new URL(link).searchParams.get('token') ?? ''
    await staff.updateInstitution(A, { status: 'encerrada' })
    expect((await people.publicView(token)).state).toBe('unavailable')
    let recusa: unknown = null
    try {
      await people.accept(token, {
        userId: '77777777-7777-4777-8777-777777777777',
        email: 'nova@escola-a.com',
        name: null,
      })
    } catch (error) {
      recusa = error
    }
    expect((recusa as Error | null)?.name).toBe('InstitutionUnavailableError')
    expect(gateway.saves).toHaveLength(0)
  })

  // ── Lote 14: inscrições (E1: sem o código) ────────────────────────────────────────────────

  test('B não lê, não grava e não muda a inscrição de A; o repositório de B não a alcança', async () => {
    const repoB = new DrizzleEnrollmentTenantRepository(connection.db, B)
    // Inserir com o institution_id de A: a política (WITH CHECK) recusa.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.enrollments (institution_id, code_id, account_id, child_name, child_ref, authorization_version, authorization_text, authorized_at)
            select ${A}, code_id, account_id, 'Intrusa', 'novo:' || repeat('a', 64), 'v', 't', now()
            from institutions.enrollments limit 1`),
        ),
      ),
    ).toBe('42501')
    // Mudar a inscrição de B para A também é recusado.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`update institutions.enrollments set institution_id = ${A}`),
        ),
      ),
    ).toBe('42501')
    // Atualizar a de A não alcança nenhuma linha; apagar não é permitido.
    const updated = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.enrollments set child_name = 'Invadida' where id = ${inscricaoA} returning id`,
      ),
    )
    expect(updated.length).toBe(0)
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`delete from institutions.enrollments where id = ${inscricaoB}`),
        ),
      ),
    ).toBe('42501')
    // Pelo repositório do espaço de B, nenhuma escrita da família alcança a inscrição de A.
    expect(await repoB.cancel(inscricaoA, FAMILIA_A, new Date())).toBeNull()
    expect(await repoB.end(inscricaoA, FAMILIA_A, new Date())).toBeNull()
    expect(await repoB.findInSpace(inscricaoA)).toBeNull()
    // A conta também é conferida: no espaço de A, a família de B não cancela a inscrição de A.
    const repoA = new DrizzleEnrollmentTenantRepository(connection.db, A)
    expect(await repoA.cancel(inscricaoA, FAMILIA_B, new Date())).toBeNull()
    // Na visão da equipe, a inscrição de A continua igual.
    const intacta = await new DrizzleEnrollmentRepository(connection.db).findForAccount(
      inscricaoA,
      FAMILIA_A,
    )
    expect(intacta?.enrollment).toMatchObject({
      childName: 'Criança Semente',
      status: 'aguardando_pagamento',
      authorizationText: 'Texto da autorização.',
    })
  })

  test('as regras do banco da inscrição: os CHECKs e o único parcial', async () => {
    for (const statement of [
      // Confirmada sem perfil, vínculo ou data.
      sql`update institutions.enrollments set status = 'confirmada', child_birth_date = null, confirmed_at = now() where id = ${inscricaoA}`,
      // O nascimento fora da pendente da criança nova.
      sql`update institutions.enrollments set status = 'aguardando_crianca', confirmed_at = now() where id = ${inscricaoA}`,
      // Esperando a criança sem a data da confirmação.
      sql`update institutions.enrollments set status = 'aguardando_crianca', child_birth_date = null where id = ${inscricaoA}`,
      // A data de fim só nas finais (e a final sempre com ela).
      sql`update institutions.enrollments set ended_at = now() where id = ${inscricaoA}`,
      sql`update institutions.enrollments set status = 'cancelada', child_birth_date = null where id = ${inscricaoA}`,
      // Vocabulário e formatos.
      sql`update institutions.enrollments set status = 'sumida' where id = ${inscricaoA}`,
      sql`update institutions.enrollments set grade = 'ef10' where id = ${inscricaoA}`,
      sql`update institutions.enrollments set child_ref = 'qualquer' where id = ${inscricaoA}`,
      sql`update institutions.enrollments set authorization_text = repeat('a', 2001) where id = ${inscricaoA}`,
    ]) {
      expect(await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))).toBe(
        '23514',
      )
    }
    // A mesma criança outra vez, aberta, na mesma instituição e conta: o único parcial recusa. E1:
    // o `code_id` é opcional e sem chave estrangeira (fica como histórico).
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.enrollments (institution_id, account_id, child_name, child_birth_date,
              child_ref, authorization_version, authorization_text, authorized_at)
            values (${B}, ${FAMILIA_B}, 'Criança Semente', '2017-04-10',
              ${novoRef('Criança Semente', '2017-04-10')}, ${ENROLLMENT_AUTHORIZATION_VERSION}, 'Texto.', now())`),
        ),
      ),
    ).toBe('23505')
    // O `code_id` antigo (de uma tabela que já não existe) não é conferido por chave estrangeira.
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(
            sql`update institutions.enrollments set code_id = ${randomUUID()} where id = ${inscricaoA}`,
          ),
        ),
      ),
    ).toBeNull()
  })

  // ── Lote 17: o interruptor do mural e a autorização da família ─────────────────────────────

  /** O 0008 em uma transação só (o `SET ROLE` e o `RESET ROLE` na mesma conexão). */
  async function rodar0008(): Promise<string> {
    const file = path.join(
      import.meta.dir,
      '../../src/infrastructure/persistence/drizzle/migrations/0008_mural_rls.sql',
    )
    const statements = readFileSync(file, 'utf8')
      .split('--> statement-breakpoint')
      .map((statement) => statement.trim())
      .filter((statement) => statement.length > 0)
    return connection.sql.begin(async (tx) => {
      for (const statement of statements) await tx.unsafe(statement)
      const [row] = await tx<{ who: string }[]>`select current_user as who`
      return row?.who ?? ''
    })
  }

  /** Confirma a inscrição semeada (pelo papel da equipe), com o perfil e o vínculo. */
  async function confirmarSemente(enrollmentId: string, profileId: string): Promise<void> {
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments
        set status = 'confirmada', profile_id = ${profileId}, auth_link_id = ${profileId},
            child_ref = ${`profile:${profileId}`}, child_birth_date = null, confirmed_at = now()
        where id = ${enrollmentId}`),
    )
  }

  /**
   * E1: as sementes são duas escolas. O mural da clínica (o interruptor e a autorização da família)
   * continua para a clínica antiga, de histórico: este passo põe B como a clínica de antes (o tipo,
   * o modo e o mural desligado), pelo papel da equipe, como as linhas antigas da staging.
   */
  async function clinicaHistorica(institutionId: string): Promise<void> {
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.institutions
        set kind = 'clinica', name = 'Clínica B', contract_modes = array['codigo']::text[], mural_on = false
        where id = ${institutionId}`),
    )
  }

  test('lote 17: o espaço B não muda o mural de A; o espaço A muda o próprio e não muda nome, situação nem tipo', async () => {
    // As sementes: a escola A nasce ligada e a clínica B (de histórico) desligada.
    await clinicaHistorica(B)
    const staffMural = new DrizzleMuralRepository(connection.db)
    expect((await staffMural.muralState(A))?.muralOn).toBe(true)
    expect((await staffMural.muralState(B))?.muralOn).toBe(false)
    // B tenta desligar o mural de A: a política não deixa ver a linha (nada atualizado).
    const tocadas = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.institutions set mural_on = false, mural_sync_requested_at = now() where id = ${A} returning id`,
      ),
    )
    expect(tocadas.length).toBe(0)
    expect((await staffMural.muralState(A))?.muralOn).toBe(true)
    // Pelo repositório do espaço de B, só B muda (e marca a sincronização dele).
    const antes = await staffMural.muralSnapshot(B)
    const repoB = new DrizzleMuralTenantRepository(connection.db, B)
    expect((await repoB.muralState())?.institutionId).toBe(B)
    const ligou = await repoB.setMuralOn(true)
    expect(ligou).toMatchObject({ changed: true, record: { institutionId: B, muralOn: true } })
    expect(((await staffMural.muralSnapshot(B))?.version ?? 0) > (antes?.version ?? 0)).toBe(true)
    expect((await repoB.setMuralOn(true))?.changed).toBe(false)
    expect((await staffMural.muralState(A))?.muralOn).toBe(true)
    // O espaço de A (escola) não liga nem desliga pelo repositório: só a clínica.
    expect(
      (await new DrizzleMuralTenantRepository(connection.db, A).setMuralOn(false))?.changed,
    ).toBe(false)
    // No papel do espaço de A, as colunas do interruptor mudam; nome, situação, tipo e a marca do
    // hub não (permissão por coluna: 42501).
    const proprias = await withInstitution(connection.db, A, (tx) =>
      tx.execute(
        sql`update institutions.institutions set mural_on = false, mural_sync_requested_at = now(), updated_at = now() returning id`,
      ),
    )
    expect(proprias.length).toBe(1)
    for (const statement of [
      sql`update institutions.institutions set name = 'Escola Invadida'`,
      sql`update institutions.institutions set status = 'encerrada'`,
      sql`update institutions.institutions set kind = 'clinica'`,
      sql`update institutions.institutions set mural_synced_at = now()`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, A, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }
    const escola = await staff.findInstitution(A)
    expect({ name: escola?.name, status: escola?.status, kind: escola?.kind }).toEqual({
      name: 'Escola A',
      status: 'preparando',
      kind: 'escola',
    })
  })

  test('lote 17: prova por mutação: abrir a permissão de coluna derruba o caso do nome', async () => {
    const mudarNome = () =>
      withInstitution(connection.db, A, (tx) =>
        tx.execute(sql`update institutions.institutions set name = 'Mudado' returning id`),
      )
    expect(await sqlState(mudarNome)).toBe('42501')
    // Com o UPDATE do nome dado ao espaço (numa transação que volta atrás), o mesmo comando passa:
    // é a permissão por coluna que segura o caso acima.
    let mudou = -1
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe('grant update (name) on institutions.institutions to institutions_tenant')
        await tx`select set_config('app.institution_id', ${A}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows = await tx`update institutions.institutions set name = 'Mudado' returning id`
        mudou = rows.length
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(mudou).toBe(1)
    // A permissão voltou atrás com a transação.
    expect(await sqlState(mudarNome)).toBe('42501')
    expect((await staff.findInstitution(A))?.name).toBe('Escola A')
  })

  test('lote 17: o espaço B não lê nem muda a autorização de A; o CHECK recusa fora de confirmada', async () => {
    const perfilA = '1a1a1a1a-1a1a-4a1a-8a1a-1a1a1a1a1a1a'
    await confirmarSemente(inscricaoA, perfilA)
    const repoA = new DrizzleEnrollmentTenantRepository(connection.db, A)
    const autorizou = await repoA.setMuralConsent(inscricaoA, FAMILIA_A, true)
    expect(autorizou?.changed).toBe(true)
    expect(autorizou?.record.muralConsentAt).not.toBeNull()
    // No papel de B, a autorização de A não aparece nem muda.
    const lidas = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`select mural_consent_at from institutions.enrollments where id = ${inscricaoA}`,
      ),
    )
    expect(lidas.length).toBe(0)
    const mudadas = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.enrollments set mural_consent_at = null where id = ${inscricaoA} returning id`,
      ),
    )
    expect(mudadas.length).toBe(0)
    const repoB = new DrizzleEnrollmentTenantRepository(connection.db, B)
    expect(await repoB.setMuralConsent(inscricaoA, FAMILIA_A, false)).toBeNull()
    // No espaço de A, a família de B não mexe na autorização de A (a conta é conferida).
    expect(await repoA.setMuralConsent(inscricaoA, FAMILIA_B, false)).toBeNull()
    const intacta = await new DrizzleEnrollmentRepository(connection.db).findForAccount(
      inscricaoA,
      FAMILIA_A,
    )
    expect(intacta?.enrollment.muralConsentAt).toBe(autorizou?.record.muralConsentAt ?? 'x')
    // O CHECK: a autorização só na confirmada. A pendente de B recusa.
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(
            sql`update institutions.enrollments set mural_consent_at = now() where id = ${inscricaoB}`,
          ),
        ),
      ),
    ).toBe('23514')
    // Sair de `confirmada` sem zerar a autorização também recusa (todo caminho zera no mesmo UPDATE).
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            update institutions.enrollments
            set status = 'encerrada', ended_at = now(), ended_by = 'familia'
            where id = ${inscricaoA}`),
        ),
      ),
    ).toBe('23514')
    // O encerrar do repositório zera e encerra.
    const encerrada = await repoA.end(inscricaoA, FAMILIA_A, new Date())
    expect(encerrada).toMatchObject({ status: 'encerrada', muralConsentAt: null })
  })

  test('lote 17: a migration 0008 liga escola e parceira e deixa a clínica desligada', async () => {
    await clinicaHistorica(B)
    const parceira = await staff.createInstitution({
      kind: 'parceira',
      name: 'Projeto C',
      slug: 'projeto-c',
      contractModes: ['vagas'],
      document: null,
      createdBy: ACTOR.id,
      muralOn: false,
    })
    if (!parceira) throw new Error('seed')
    // As linhas de antes da migration: todas desligadas (o padrão da coluna na 0007).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.institutions set mural_on = false`),
    )
    const quem = await connection.sql<{ who: string }[]>`select current_user as who`
    expect(await rodar0008()).toBe(quem[0]?.who ?? '')
    const estado = async () =>
      withStaff(connection.db, (tx) =>
        tx.execute<{ id: string; mural_on: boolean }>(
          sql`select id, mural_on from institutions.institutions`,
        ),
      )
    const depois = Object.fromEntries((await estado()).map((r) => [r.id, r.mural_on]))
    expect([depois[A], depois[parceira.id], depois[B]]).toEqual([true, true, false])
    // Rodar de novo não muda nada nem quebra (o GRANT é idempotente).
    await rodar0008()
    const outraVez = Object.fromEntries((await estado()).map((r) => [r.id, r.mural_on]))
    expect(outraVez).toEqual(depois)
    // A permissão por coluna do espaço está lá.
    const [grant] = await connection.sql<{ n: number }[]>`
      select count(*)::int as n from information_schema.column_privileges
      where table_schema = 'institutions' and table_name = 'institutions'
        and grantee = ${TENANT_ROLE} and privilege_type = 'UPDATE'`
    expect(grant?.n).toBe(3)
  })

  test('lote 17: o fluxo do mural no banco: autorizar, o retrato, a versão que só sobe, o greatest e o ciclo', async () => {
    const perfilB = '1b1b1b1b-1b1b-4b1b-8b1b-1b1b1b1b1b1b'
    await clinicaHistorica(B)
    await confirmarSemente(inscricaoB, perfilB)
    await staff.updateInstitution(B, { status: 'em_uso' })
    const repo = new DrizzleMuralRepository(connection.db)
    // Só quem está fora de `preparando` entra na lista do ciclo (A continua em preparação).
    expect(await repo.listPendingMuralSync(10)).toEqual([B])
    const primeiro = await repo.muralSnapshot(B)
    expect(primeiro).toMatchObject({
      kind: 'clinica',
      name: 'Clínica B',
      status: 'em_uso',
      muralOn: false,
      participants: [],
      pending: true,
    })
    expect(Number.isSafeInteger(primeiro?.version)).toBe(true)
    expect(primeiro?.requestedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/)
    // A família autoriza (pelo espaço de B, filtrando pela conta): o participante entra no retrato.
    const tenantB = new DrizzleEnrollmentTenantRepository(connection.db, B)
    expect((await tenantB.setMuralConsent(inscricaoB, FAMILIA_B, true))?.changed).toBe(true)
    expect((await tenantB.setMuralConsent(inscricaoB, FAMILIA_B, true))?.changed).toBe(false)
    const segundo = await repo.muralSnapshot(B)
    expect(segundo?.participants).toEqual([perfilB])
    expect((segundo?.version ?? 0) > (primeiro?.version ?? 0)).toBe(true)
    expect((await repo.muralState(B))?.consents).toBe(1)
    // Marcar com o pedido antigo não esconde o novo; com o novo, fica em dia.
    await repo.markMuralSynced(B, primeiro?.requestedAt ?? '')
    expect((await repo.muralState(B))?.pendingSync).toBe(true)
    await repo.markMuralSynced(B, segundo?.requestedAt ?? '')
    const emDia = await repo.muralState(B)
    expect(emDia?.pendingSync).toBe(false)
    expect(await repo.listPendingMuralSync(10)).toEqual([])
    // O pedido antigo de novo não volta a marca para trás (greatest).
    await repo.markMuralSynced(B, primeiro?.requestedAt ?? '')
    expect((await repo.muralState(B))?.syncedAt).toBe(emDia?.syncedAt ?? 'x')
    // Dois pedidos na MESMA transação: a versão sobe nos dois (pelo menos 1 ms cada).
    const versoes = await withStaff(connection.db, async (tx) => {
      const lidas: number[] = []
      for (let i = 0; i < 2; i++) {
        await markMuralSync(tx, B)
        const [row] = await tx.execute<{ v: string }>(
          sql`select floor(extract(epoch from mural_sync_requested_at) * 1000)::bigint as v from institutions.institutions where id = ${B}`,
        )
        lidas.push(Number(row?.v))
      }
      return lidas
    })
    expect((versoes[1] ?? 0) > (versoes[0] ?? 0)).toBe(true)
    expect((versoes[0] ?? 0) > (segundo?.version ?? 0)).toBe(true)
    // Encerrar a inscrição autorizada zera a autorização e pede sincronização de novo.
    await repo.markMuralSynced(B, (await repo.muralSnapshot(B))?.requestedAt ?? '')
    expect((await tenantB.end(inscricaoB, FAMILIA_B, new Date()))?.muralConsentAt).toBeNull()
    expect((await repo.muralState(B))?.pendingSync).toBe(true)
    // O serviço com a borda de mentira: o empurrão leva o estado de agora e marca em dia.
    const gateway = new FakeInstitutionsGateway()
    const murals = new InstitutionMuralService({
      repo,
      tenant: muralTenantFactory(connection.db),
      enrollmentRepo: new DrizzleEnrollmentRepository(connection.db),
      enrollmentTenant: enrollmentTenantFactory(connection.db),
      staff,
      gateway,
      lock: (work) => withSessionAdvisoryLock(connection.sql, MURAL_SYNC_LOCK_KEY, work),
      logger: silentLogger,
    })
    expect(await murals.runCycle()).toBe('ran')
    expect(gateway.wallSyncs.map((s) => [s.institutionId, s.input.participants])).toEqual([[B, []]])
    expect((await repo.muralState(B))?.pendingSync).toBe(false)
    // A equipe liga a clínica com o motivo (a entrada fica gravada) e o hub recebe na hora.
    const ligado = await murals.staffSet(
      B,
      { on: true, reason: 'A clínica pediu para ligar o mural.' },
      ACTOR,
    )
    expect(ligado).toMatchObject({ on: true, pendingSync: false, toggleable: true })
    expect(gateway.wallSyncs.at(-1)?.input.muralOn).toBe(true)
    const entradas = await new DrizzleTenantInstitutionRepository(connection.db, B).staffEntries()
    expect(entradas.map((e) => e.reason)).toContain('A clínica pediu para ligar o mural.')
    // A escola em preparação nunca foi empurrada.
    expect(gateway.wallSyncs.some((s) => s.institutionId === A)).toBe(false)
  })

  // ── Lote 18: a tarefa (E1: o plano combinado saiu; o banco ainda aceita, de histórico) ──────

  /** Uma inscrição confirmada gravada pela equipe (a criança que a instituição atende). */
  async function confirmada(
    institutionId: string,
    accountId: string,
    profileId: string,
    childName: string,
  ): Promise<string> {
    const rows = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.enrollments (institution_id, account_id, profile_id, child_name,
          child_ref, status, authorization_version, authorization_text, authorized_at, auth_link_id, confirmed_at)
        values (${institutionId}, ${accountId}, ${profileId}, ${childName}, ${`profile:${profileId}`},
          'confirmada', ${ENROLLMENT_AUTHORIZATION_VERSION}, 'Texto da autorização.', now(), ${profileId}, now())
        returning id`),
    )
    return rows[0]?.id ?? ''
  }

  test('lote 18: no papel de B, a tarefa de A não é lida, gravada nem mudada', async () => {
    const repoB = new DrizzleAssignmentTenantRepository(connection.db, B)
    expect(await repoB.find(tarefaA)).toBeNull()
    const list = await repoB.list({ scope: 'todas' }, 'abertas', 100)
    expect(list.map((x) => x.assignment.id)).toEqual([tarefaB])
    // B não grava tarefa com o institution_id de A (WITH CHECK).
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.assignments (institution_id, kind, created_by, created_by_role,
              lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons)
            values (${A}, 'tarefa', ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Intrusa', ${CURSO}, 'Curso',
              array[${AULA}]::uuid[], '[]'::jsonb)`),
        ),
      ),
    ).toBe('42501')
    // B não grava destinatário na tarefa de A: pela política (o institution_id de A) e pela FK
    // composta (com o institution_id de B, a tarefa de A não existe).
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
            values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_B}, ${inscricaoA})`),
        ),
      ),
    ).toBe('42501')
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
            values (${tarefaA}, ${B}, ${PERFIL_SEMENTE_B}, ${inscricaoB})`),
        ),
      ),
    ).toBe('23503')
    // Atualizar a tarefa de A no papel de B não alcança nada; o repositório de B também não.
    const tocadas = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.assignments set accept_late = false where id = ${tarefaA} returning id`,
      ),
    )
    expect(tocadas.length).toBe(0)
    expect(await repoB.end(tarefaA, ACTOR.id, new Date())).toBeNull()
    expect(await repoB.updateActive(tarefaA, { acceptLate: false })).toBeNull()
    const a = await new DrizzleAssignmentSystemRepository(connection.db).findById(tarefaA)
    expect([a?.status, a?.acceptLate]).toEqual(['ativa', true])
  })

  test('lote 18: o espaço não grava nem muda resultado (também o próprio) e não apaga nada', async () => {
    for (const statement of [
      sql`insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at,
            lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed,
            verifications, did_lessons, done_before_start)
          values (${tarefaB}, ${B}, ${PERFIL_SEMENTE_B}, now(), 0, 0, 0, 0, 0, 0, 0, false, false)`,
      sql`update institutions.assignment_results set lessons_done = 0 where institution_id = ${B}`,
      sql`update institutions.assignment_recipients set profile_id = ${PERFIL_SEMENTE_A} where institution_id = ${B}`,
      sql`delete from institutions.assignment_results where institution_id = ${B}`,
      sql`delete from institutions.assignment_recipients where institution_id = ${B}`,
      sql`delete from institutions.assignments where institution_id = ${B}`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }
    // O próprio resultado continua lido pelo espaço (SELECT).
    const lidos = await withInstitution(connection.db, B, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.assignment_results`,
      ),
    )
    expect(lidos[0]?.n).toBe(1)
  })

  test('lote 18: as regras do banco: a FK da inscrição também na equipe, os únicos e os CHECKs', async () => {
    // O destinatário de A com a inscrição de B: a FK composta recusa também no papel da equipe.
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
            values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_B}, ${inscricaoB})`),
        ),
      ),
    ).toBe('23503')
    const novo = (input: {
      kind: 'tarefa' | 'plano'
      planProfile?: string | null
      requestId?: string | null
      due?: boolean
      objective?: string | null
    }) =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute(sql`
          insert into institutions.assignments (institution_id, kind, request_id, created_by, created_by_role,
            lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons, plan_profile_id,
            due_at, objective, accept_late)
          values (${B}, ${input.kind}, ${input.requestId ?? null}, ${ACTOR.id}, 'professor', ${CONJUNTO},
            'Nova', ${CURSO}, 'Curso', array[${AULA}]::uuid[], '[]'::jsonb, ${input.planProfile ?? null},
            ${input.due ? sql`now() + interval '2 days'` : null}, ${input.objective ?? null},
            ${input.kind === 'tarefa'})`),
      )
    // Um plano aberto por criança (E1: o serviço não grava mais plano; o banco ainda segura, de
    // histórico).
    expect(
      await sqlState(() =>
        novo({ kind: 'plano', planProfile: PERFIL_SEMENTE_B, objective: 'Treinar passos' }),
      ),
    ).toBeNull()
    expect(
      await sqlState(() =>
        novo({ kind: 'plano', planProfile: PERFIL_SEMENTE_B, objective: 'Treinar passos' }),
      ),
    ).toBe('23505')
    // O mesmo requestId duas vezes.
    const pedido = '2c2c2c2c-2c2c-4c2c-8c2c-2c2c2c2c2c2c'
    expect(await sqlState(() => novo({ kind: 'tarefa', requestId: pedido }))).toBeNull()
    expect(await sqlState(() => novo({ kind: 'tarefa', requestId: pedido }))).toBe('23505')
    // Plano com prazo e tarefa com objetivo.
    const outra = '2d2d2d2d-2d2d-4d2d-8d2d-2d2d2d2d2d2d'
    expect(
      await sqlState(() =>
        novo({ kind: 'plano', planProfile: outra, due: true, objective: 'Treinar' }),
      ),
    ).toBe('23514')
    expect(await sqlState(() => novo({ kind: 'tarefa', objective: 'Treinar passos' }))).toBe(
      '23514',
    )
    expect(await sqlState(() => novo({ kind: 'tarefa', planProfile: outra }))).toBe('23514')
    // As faixas e os fatos coerentes do resultado (pela equipe, que é quem grava).
    const resultado = (
      lessonsTotal: number,
      lessonsDone: number,
      did: boolean,
      met: boolean | null,
    ) =>
      withStaff(connection.db, (tx) =>
        tx.execute(sql`
          insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at,
            lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed,
            verifications, did_lessons, met_objectives, done_before_start)
          values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_A}, now(), ${lessonsTotal}, ${lessonsDone}, 0, 0, 0, 0, 0,
            ${did}, ${met}, false)`),
      )
    expect(await sqlState(() => resultado(1, 2, false, null))).toBe('23514')
    expect(await sqlState(() => resultado(1, 1, false, null))).toBe('23514')
    expect(await sqlState(() => resultado(1, 0, false, true))).toBe('23514')
    // Coerente, mas a PK do destinatário já tem o resultado: o primeiro fica.
    expect(await sqlState(() => resultado(1, 0, false, null))).toBe('23505')
  })

  test('lote 18: o fluxo inteiro no SQL de verdade, o ciclo com o lock de verdade em duas chamadas, o atraso e o fechamento', async () => {
    await staff.updateInstitution(A, { status: 'em_uso' })
    const ana = '2a2a2a2a-2a2a-4a2a-8a2a-2a2a2a2a2a2a'
    const bia = '2b2b2b2b-2b2b-4b2b-8b2b-2b2b2b2b2b2b'
    await confirmada(A, FAMILIA_A, ana, 'Ana')
    await confirmada(A, LEAD, bia, 'Bia')
    const world = new FakeEvidenceWorld()
    world.lesson(AULA)
    const gateway = new FakeAssignmentsGateway(world)
    gateway.sets.set(CONJUNTO, { set: lessonSetOption(CONJUNTO, [AULA]), usable: true })
    let offset = 0
    const system = new DrizzleAssignmentSystemRepository(connection.db)
    const service = new InstitutionAssignmentService({
      tenant: assignmentTenantFactory(connection.db),
      system,
      gateway,
      lock: (work) => withSessionAdvisoryLock(connection.sql, ASSIGNMENT_CYCLE_LOCK_KEY, work),
      logger: silentLogger,
      clock: () => new Date(Date.now() + offset),
    })
    const gestao: AssignmentActor = { userId: ACTOR.id, name: 'Gestora', role: 'gestao' }
    const today = saoPauloDayKey(new Date())

    // Criar o rascunho (as crianças em draft_profile_ids) e passar (os destinatários gravados).
    const draft = await service.create(
      A,
      { lessonSetId: CONJUNTO, profileIds: [ana, bia], pass: false, dueOn: today },
      gestao,
    )
    expect(draft.created).toBe(true)
    const id = draft.assignment.id
    const passed = await service.pass(A, id, gestao)
    expect(passed.assignment.status).toBe('ativa')
    const destinatarios = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.assignment_recipients where assignment_id = ${id}`,
      ),
    )
    expect(destinatarios[0]?.n).toBe(2)
    // O espaço de B não alcança a tarefa nova.
    expect(await new DrizzleAssignmentTenantRepository(connection.db, B).find(id)).toBeNull()

    // Ana fez a aula antes do prazo; Bia ainda não.
    world.complete(ana, AULA, new Date(Date.now() - 60_000).toISOString())
    const detail = await service.get(A, id, gestao)
    expect(detail.recipients.map((r) => [r.childName, r.facts?.didLessons])).toEqual([
      ['Ana', true],
      ['Bia', false],
    ])

    // O prazo vence. Duas voltas do ciclo ao mesmo tempo: só uma pega a trava de sessão.
    offset = 2 * 86_400_000
    let release: () => void = () => {}
    let entered: () => void = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    const inside = new Promise<void>((resolve) => {
      entered = resolve
    })
    gateway.beforeEvidence = async () => {
      entered()
      await held
    }
    const first = service.runCycle()
    await inside
    const second = await service.runCycle()
    expect(second.ran).toBe(false)
    release()
    const firstRun = await first
    gateway.beforeEvidence = null
    expect(firstRun).toMatchObject({ ran: true, recorded: 1 })
    const gravada = await system.findById(id)
    // O resultado foi lido com o corte no prazo (o passo do atraso, na mesma volta, relê com agora).
    expect(gateway.evidenceCalls.some((c) => c.until === gravada?.dueAt)).toBe(true)
    expect(gravada?.resultsRecordedAt).not.toBeNull()
    expect(gravada?.closedAt).toBeNull() // o atraso nasce ligado
    const lerResultados = () =>
      withStaff(connection.db, (tx) =>
        tx.execute<{ profile_id: string; did_lessons: boolean; on_time: boolean | null }>(sql`
          select profile_id, did_lessons, on_time from institutions.assignment_results
          where assignment_id = ${id} order by profile_id`),
      )
    expect([...(await lerResultados())]).toEqual([
      { profile_id: ana, did_lessons: true, on_time: true },
      { profile_id: bia, did_lessons: false, on_time: false },
    ])

    // Gravar de novo não muda nada (ON CONFLICT DO NOTHING) e a marca só vale se ainda nula.
    const [pendente] = await system.lateTargets(id)
    if (!pendente) throw new Error('resultado')
    expect(
      await system.recordResults({ id, institutionId: A }, [
        { ...pendente, didLessons: true, lessonsDone: 1 },
      ]),
    ).toBe(0)
    expect(await system.markRecorded(id, true, new Date())).toBe(false)
    expect((await system.findById(id))?.closedAt).toBeNull()

    // O atraso: Bia termina depois do prazo; "fez as aulas" muda e "no prazo" fica.
    world.complete(bia, AULA, new Date(Date.now() + 25 * 3_600_000).toISOString())
    expect((await service.runCycle()).late).toBe(1)
    expect([...(await lerResultados())]).toEqual([
      { profile_id: ana, did_lessons: true, on_time: true },
      { profile_id: bia, did_lessons: true, on_time: false },
    ])
    // Passados os 30 dias, fecha.
    offset = 40 * 86_400_000
    expect((await service.runCycle()).closed).toBe(1)
    expect((await system.findById(id))?.closedAt).not.toBeNull()
    // O Admin vê a lista sem nomes.
    const admin = await service.adminView(A)
    expect(admin.counts.prazo_encerrado).toBe(1)
    expect(JSON.stringify(admin)).not.toContain('Ana')
  })

  test('lote 18: prova por mutação: abrir a política dos resultados ou dar INSERT ao espaço derruba os casos', async () => {
    const lerDeA = () =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute<{ n: number }>(
          sql`select count(*)::int as n from institutions.assignment_results where institution_id = ${A}`,
        ),
      )
    expect((await lerDeA())[0]?.n).toBe(0)
    let visto = -1
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe(
          'alter policy assignment_results_tenant_isolation on institutions.assignment_results using (true)',
        )
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows =
          await tx`select count(*)::int as n from institutions.assignment_results where institution_id = ${A}`
        visto = Number(rows[0]?.n ?? -1)
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(visto).toBe(1)
    expect((await lerDeA())[0]?.n).toBe(0)

    const novoPerfil = '2e2e2e2e-2e2e-4e2e-8e2e-2e2e2e2e2e2e'
    const gravarProprio = async (tx: { unsafe: (q: string) => Promise<unknown> }) => {
      await tx.unsafe(
        `insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id) values ('${tarefaB}', '${B}', '${novoPerfil}', '${inscricaoB}')`,
      )
      await tx.unsafe(
        `insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at, lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed, verifications, did_lessons, done_before_start) values ('${tarefaB}', '${B}', '${novoPerfil}', now(), 1, 1, 0, 0, 0, 0, 0, true, false)`,
      )
    }
    let gravou = false
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe('grant insert on institutions.assignment_results to institutions_tenant')
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        await gravarProprio(tx)
        gravou = true
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(gravou).toBe(true)
    // A permissão voltou atrás com a transação: o mesmo caminho dá 42501.
    let estado: string | null = null
    try {
      await connection.sql.begin(async (tx) => {
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        await gravarProprio(tx)
      })
    } catch (error) {
      estado = pgErrorCode(error)
    }
    expect(estado).toBe('42501')
  })
  test('lote 18 (revisão): a guarda do prazo na gravação, a espera, quem sai e volta, o rascunho e a contagem do Admin', async () => {
    const system = new DrizzleAssignmentSystemRepository(connection.db)
    const tenantA = new DrizzleAssignmentTenantRepository(connection.db, A)
    const caio = '3a3a3a3a-3a3a-4a3a-8a3a-3a3a3a3a3a3a'
    const primeira = await confirmada(A, FAMILIA_A, caio, 'Caio')
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
    const novaTarefa = async (
      status: 'ativa' | 'rascunho',
      extra: { due?: string; starts?: string; draft?: string[] } = {},
    ) => {
      const rows = await withStaff(connection.db, (tx) =>
        tx.execute<{ id: string }>(sql`
          insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
            lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons, draft_profile_ids,
            starts_at, passed_at, due_at)
          values (${A}, 'tarefa', ${status}, ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Revisão', ${CURSO}, 'Curso',
            array[${AULA}]::uuid[], ${lessons}::jsonb, ${`{${(extra.draft ?? []).join(',')}}`}::uuid[],
            ${status === 'ativa' ? sql`${extra.starts ?? new Date(Date.now() - 2 * 86_400_000).toISOString()}::timestamptz` : null},
            ${status === 'ativa' ? sql`now() - interval '2 days'` : null},
            ${extra.due ? sql`${extra.due}::timestamptz` : null})
          returning id`),
      )
      return rows[0]?.id ?? ''
    }
    const vencida = await novaTarefa('ativa', {
      due: new Date(Date.now() - 3_600_000).toISOString(),
    })
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
        values (${vencida}, ${A}, ${caio}, ${primeira})`),
    )
    const tarefa = await system.findById(vencida)
    if (!tarefa) throw new Error('tarefa')
    const resultado = {
      profileId: caio,
      recordedAt: new Date().toISOString(),
      cutoffAt: tarefa.dueAt ?? '',
      updatedAt: new Date().toISOString(),
      lessonsTotal: 1,
      lessonsDone: 0,
      lessonsDoneAt: null,
      objectivesTotal: 0,
      objectivesPassed: 0,
      objectivesMetAt: null,
      quizzesTotal: 0,
      quizzesPassed: 0,
      quizBestScore: null,
      verifications: 0,
      didLessons: false,
      metObjectives: null,
      onTime: false,
      doneBeforeStart: false,
      grade: null,
    }
    const contar = async () =>
      (
        await withStaff(connection.db, (tx) =>
          tx.execute<{ n: number }>(
            sql`select count(*)::int as n from institutions.assignment_results where assignment_id = ${vencida}`,
          ),
        )
      )[0]?.n

    // Item 1: o prazo mudou enquanto o ciclo esperava o members (outro `due_at`): nada é gravado.
    const outroPrazo = '2000-01-01T00:00:00.000Z'
    expect(
      await system.recordResultsOnce(tarefa, [resultado], {
        close: false,
        at: new Date(),
        expectedDueAt: outroPrazo,
      }),
    ).toBe('stale')
    expect(await contar()).toBe(0)
    expect((await system.findById(vencida))?.resultsRecordedAt).toBeNull()

    // Item 2: a espera depois de uma falha tira a tarefa da fila até vencer.
    const ids = async (at: Date) => (await system.pendingDue(at, 50)).map((x) => x.id)
    expect(await ids(new Date())).toContain(vencida)
    expect(await system.addResultAttempt(vencida, new Date(Date.now() + 3_600_000))).toBe(1)
    expect(await ids(new Date())).not.toContain(vencida)
    expect(await ids(new Date(Date.now() + 2 * 3_600_000))).toContain(vencida)

    // Item 4: Caio sai e volta (inscrição nova confirmada): continua ativo na tarefa.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments set status = 'encerrada', ended_at = ${new Date(Date.now() - 60_000).toISOString()}::timestamptz, ended_by = 'familia'
        where id = ${primeira}`),
    )
    expect(await system.recipientsAt(vencida, new Date())).toEqual([])
    await confirmada(A, FAMILIA_A, caio, 'Caio Novo')
    expect(await system.recipientsAt(vencida, new Date(Date.now() + 60_000))).toEqual([caio])
    const visto = await tenantA.find(vencida)
    expect(visto?.recipients.map((r) => [r.childName, r.active])).toEqual([['Caio Novo', true]])

    // Item 1 (o caminho certo): com o prazo da leitura grava uma vez; a segunda é `already`.
    const certo = { close: false, at: new Date(), expectedDueAt: tarefa.dueAt }
    expect(await system.recordResultsOnce(tarefa, [resultado], certo)).toBe('recorded')
    expect(await system.recordResultsOnce(tarefa, [resultado], certo)).toBe('already')
    expect(await contar()).toBe(1)
    const gravada = await system.findById(vencida)
    expect([gravada?.resultNextAttemptAt, gravada?.closedAt]).toEqual([null, null])
    expect((await system.lateTargets(vencida)).map((r) => r.profileId)).toEqual([caio])

    // Item 5: o rascunho nunca mostra a inscrição pendente (nem a cancelada) do perfil.
    const dora = '3b3b3b3b-3b3b-4b3b-8b3b-3b3b3b3b3b3b'
    const doraConfirmada = await confirmada(A, LEAD, dora, 'Dora')
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments set status = 'encerrada', ended_at = ${new Date(Date.now() - 60_000).toISOString()}::timestamptz, ended_by = 'familia'
        where id = ${doraConfirmada}`),
    )
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.enrollments (institution_id, account_id, profile_id, child_name,
          child_ref, grade, status, authorization_version, authorization_text, authorized_at)
        values (${A}, ${LEAD}, ${dora}, 'Nome Pendente', ${`profile:${dora}`}, 'ef9',
          'aguardando_pagamento', ${ENROLLMENT_AUTHORIZATION_VERSION}, 'Texto da autorização.', now())`),
    )
    const rascunho = await novaTarefa('rascunho', { draft: [dora] })
    const doRascunho = await tenantA.find(rascunho)
    expect(doRascunho?.recipients.map((r) => [r.childName, r.grade, r.active])).toEqual([
      ['Dora', null, false],
    ])

    // Item 6: a contagem por fase no SQL e o limite na consulta dos itens.
    const agendada = await novaTarefa('ativa', {
      starts: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    })
    const view = await system.adminList(A, new Date(), 2)
    expect(view?.counts).toEqual({
      rascunho: 1,
      agendada: 1,
      em_andamento: 1, // a tarefa semeada de A, sem prazo
      prazo_encerrado: 1, // a vencida
      encerrada: 0,
    })
    expect(view?.items.map((i) => i.id)).toEqual([agendada, rascunho])
    expect(view?.items.map((i) => i.phase)).toEqual(['agendada', 'rascunho'])
  })

  // ── Lote 19: tirar do espaço (E1: a área de clínica e parceira saiu) ─────────────────────────

  test('lote 19: endByInstitution no papel de B não alcança a inscrição de A', async () => {
    const kidA = { enrollmentId: await confirmada(A, FAMILIA_A, randomUUID(), 'Ana Semente') }
    const profB = { userId: randomUUID() }
    const ended = await new DrizzleEnrollmentTenantRepository(connection.db, B).endByInstitution(
      kidA.enrollmentId,
      new Date(),
    )
    expect(ended).toBeNull()
    expect(
      await new DrizzleEnrollmentTenantRepository(connection.db, B).findInSpace(kidA.enrollmentId),
    ).toBeNull()
    // O UPDATE cru no papel de B: 0 linhas.
    const tocadas = await withInstitution(connection.db, B, (tx) =>
      tx.execute(sql`
        update institutions.enrollments set professional_user_id = ${profB.userId}, ended_by = 'instituicao'
        where id = ${kidA.enrollmentId} returning id`),
    )
    expect(tocadas.length).toBe(0)
    const [row] = await withStaff(connection.db, (tx) =>
      tx.execute<{
        status: string
        professional_user_id: string | null
        ended_by: string | null
      }>(sql`
        select status, professional_user_id, ended_by from institutions.enrollments where id = ${kidA.enrollmentId}`),
    )
    expect(row).toEqual({ status: 'confirmada', professional_user_id: null, ended_by: null })
  })

  test('review-001: preparo sem recibo e retirada persistem tombstone retomável após reinício', async () => {
    await staff.updateInstitution(B, { status: 'em_uso' })
    const gateway = new FakeInstitutionsGateway()
    const repo = new DrizzleIdentityIntentRepository(connection.db)
    const identity = new InstitutionIdentityService({ repo, gateway, logger: silentLogger })
    const people = new InstitutionPeopleService({
      tenant: tenantRepositoryFactory(connection.db),
      lookup: new DrizzleInvitationLookupRepository(connection.db),
      gateway,
      identity,
      communityUrl: 'https://comunidade.exemplo.com.br',
      logger: silentLogger,
    })
    const { person } = await people.invite(
      B,
      { email: 'duravel@exemplo.com', role: 'coordenacao' },
      ACTOR,
    )
    const token = new URL(gateway.emails.at(-1)!.input.variables.link!).searchParams.get('token')!
    let lost = 0
    const original = gateway.applyIdentitySource.bind(gateway)
    gateway.applyIdentitySource = async (command) => {
      const committed = await original(command)
      if (command.state === 'prepared') {
        lost++
        return { status: 504, body: null }
      }
      return committed
    }
    const acceptanceFailure = await people
      .accept(token, { userId: ACTOR.id, email: 'duravel@exemplo.com', name: 'Equipe' })
      .then(
        () => null,
        (error) => error,
      )
    expect(acceptanceFailure?.name).toBe('UpstreamUnavailableError')
    expect(lost).toBe(1)
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    gateway.down = true
    expect(await sqlState(() => people.revoke(B, person.invitationId, ACTOR))).toBe(
      'UpstreamUnavailableError',
    )
    const stored = await withStaff(connection.db, (tx) =>
      tx.execute<{
        source_ref: string
        state: string
        version: number
        acknowledged_version: number
        attempts: number
      }>(sql`
      select source_ref,state,version,acknowledged_version,attempts from institutions.identity_intents where entity_id=${person.invitationId}`),
    )
    expect(stored[0]?.state).toBe('ended')
    expect(stored[0]!.acknowledged_version).toBeLessThan(stored[0]!.version)
    expect(stored[0]!.attempts).toBeGreaterThan(0)
    gateway.down = false
    gateway.applyIdentitySource = original
    // Nova instância: nenhum ID remoto ou retry fica guardado somente no processo antigo.
    const resumedAt = new Date()
    const resumedRepo = new DrizzleIdentityIntentRepository(connection.db)
    // PG preserva microssegundos; Date tem milissegundos. Prazo futuro, mesmo submilissegundo,
    // não é elegível. A retomada usa o mesmo instante explícito no banco e no relógio da aplicação.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.identity_intents set next_attempt_at=${resumedAt.toISOString()}::timestamptz + interval '500 microseconds' where entity_id=${person.invitationId}`,
      ),
    )
    const resumed = new InstitutionIdentityService({
      repo: resumedRepo,
      gateway,
      logger: silentLogger,
      clock: () => resumedAt,
    })
    expect(await resumedRepo.pending(resumedAt, 100)).not.toContain(stored[0]!.source_ref)
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.identity_intents set next_attempt_at=${resumedAt.toISOString()}::timestamptz where entity_id=${person.invitationId}`,
      ),
    )
    expect(await resumedRepo.pending(resumedAt, 100)).toContain(stored[0]!.source_ref)
    await resumed.runCycle()
    const [settled] = await withStaff(connection.db, (tx) =>
      tx.execute<{ version: number; acknowledged_version: number }>(sql`
      select version,acknowledged_version from institutions.identity_intents where entity_id=${person.invitationId}`),
    )
    expect(settled!.version).toBe(settled!.acknowledged_version)
    expect([...gateway.links.values()].some((row) => row.active)).toBe(false)
    expect(
      gateway.identityCommands.some(
        (row) =>
          row.sourceRef === stored[0]!.source_ref &&
          row.version === settled!.version &&
          row.state === 'ended',
      ),
    ).toBe(true)
  })

  test('review-008: decisão nominal nova preserva a anterior e rejeita alteração no histórico', async () => {
    const gateway = new FakeInstitutionsGateway()
    const identity = new InstitutionIdentityService({
      repo: new DrizzleIdentityIntentRepository(connection.db),
      gateway,
      logger: silentLogger,
    })
    const service = new InstitutionEnrollmentService({
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      identity,
      logger: silentLogger,
    })
    const bia = gateway.addProfile(FAMILIA_B, 'Bia Lima')
    // A inscrição esperando a criança (E1: a confirmação pelo funil saiu; o estado vem do banco).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments
        set status = 'aguardando_crianca', child_birth_date = null, confirmed_at = now()
        where id = ${inscricaoB}`),
    )
    const account = { userId: FAMILIA_B }
    const preview = await service.childAuthorization(inscricaoB, bia, account)
    expect(preview.authorization.text).toContain('Bia Lima')
    expect(
      await sqlState(() =>
        service.chooseChild(
          inscricaoB,
          {
            profileId: bia,
            responsible: true,
            authorizationVersion: preview.authorization.version,
            authorizationContext: '0'.repeat(64),
          },
          account,
        ),
      ),
    ).toBe('AuthorizationChangedError')
    const chosen = await service.chooseChild(
      inscricaoB,
      {
        profileId: bia,
        responsible: true,
        authorizationVersion: preview.authorization.version,
        authorizationContext: preview.authorization.context,
      },
      account,
    )
    expect(chosen.authorization.text).toContain('Bia Lima')
    const decisions = await withInstitution(connection.db, B, (tx) =>
      tx.execute<{ text: string; actor_id: string }>(sql`
      select text,actor_id from institutions.enrollment_authorization_decisions where enrollment_id=${inscricaoB} order by decided_at`),
    )
    expect(decisions).toHaveLength(2)
    expect(decisions[0]!.text).toBe('Texto da autorização.')
    expect(decisions[1]!.text).toContain('Bia Lima')
    expect(decisions[1]!.actor_id).toBe(FAMILIA_B)
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
      update institutions.enrollment_authorization_decisions set text='adulterado' where enrollment_id=${inscricaoB}`),
        ),
      ),
    ).toBe('42501')
  })

  test('review-001: perfil arquivado entre confirmação local e ativação permite nova escolha', async () => {
    const gateway = new FakeInstitutionsGateway()
    const repo = new DrizzleIdentityIntentRepository(connection.db)
    const identity = new InstitutionIdentityService({ repo, gateway, logger: silentLogger })
    const service = new InstitutionEnrollmentService({
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      identity,
      logger: silentLogger,
    })
    // A inscrição esperando a criança (E1: a confirmação pelo funil saiu; o estado vem do banco).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments
        set status = 'aguardando_crianca', child_birth_date = null, confirmed_at = now()
        where id = ${inscricaoA}`),
    )
    const account = { userId: FAMILIA_A }
    let archived = 0
    gateway.beforeIdentityApply = async (command) => {
      if (command.state === 'active' && archived === 0) {
        archived++
        gateway.profiles.get(command.scope.subjectId)!.archived = true
      }
    }
    // A escolha confirma no banco, mas o perfil é arquivado antes da ativação: volta a esperar.
    const ana = gateway.addProfile(FAMILIA_A, 'Ana Lima')
    const primeira = await service.childAuthorization(inscricaoA, ana, account)
    const recusa = await sqlState(() =>
      service.chooseChild(
        inscricaoA,
        {
          profileId: ana,
          responsible: true,
          authorizationVersion: primeira.authorization.version,
          authorizationContext: primeira.authorization.context,
        },
        account,
      ),
    )
    expect(archived).toBe(1)
    expect(recusa).toBe(new EnrollmentInvalidError('').name)
    const queue = await withStaff(connection.db, (tx) =>
      tx.execute<{ state: string; version: number; acknowledged_version: number }>(sql`
      select state,version,acknowledged_version from institutions.identity_intents where entity_id=${inscricaoA} and role='aluno' and state='ended'`),
    )
    expect(queue.some((row) => row.version === row.acknowledged_version && row.version > 1)).toBe(
      true,
    )
    expect(gateway.identityCommands.some((command) => command.state === 'ended')).toBe(true)
    expect((await service.get(inscricaoA, account)).status).toBe('aguardando_crianca')
    const bia = gateway.addProfile(FAMILIA_A, 'Bia Lima')
    const preview = await service.childAuthorization(inscricaoA, bia, account)
    const chosen = await service.chooseChild(
      inscricaoA,
      {
        profileId: bia,
        responsible: true,
        authorizationVersion: preview.authorization.version,
        authorizationContext: preview.authorization.context,
      },
      account,
    )
    expect(chosen.status).toBe('confirmada')
    expect(chosen.authorization.text).toContain('Bia Lima')
  })

  test('review-008: cutover não atribui autorização de Ana a Bia e mantém matrícula válida', async () => {
    const schemaSql = readFileSync(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0012_bent_lake.sql',
      ),
      'utf8',
    )
    const cutoverSql = readFileSync(
      path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations/0013_identity_intents_rls_backfill.sql',
      ),
      'utf8',
    )
    const childA = 'Bia Lima'
    const validName = 'Criança Semente'
    const { enrollmentAuthorization } = await import('@sistemazero/core/institutions')
    const oldText = enrollmentAuthorization({
      institutionKind: 'escola',
      institutionName: 'Escola A',
      childName: 'Ana Lima',
      professionalName: null,
    }).text
    const validText = enrollmentAuthorization({
      institutionKind: 'escola',
      institutionName: 'Escola B',
      childName: validName,
      professionalName: null,
    }).text
    let checked = false
    try {
      await connection.db.transaction(async (tx) => {
        await tx.execute(sql`update institutions.enrollments set status='confirmada', child_birth_date=null,
          profile_id=${PERFIL_SEMENTE_A}, child_name=${childA}, child_ref=${`profile:${PERFIL_SEMENTE_A}`},
          auth_link_id=${randomUUID()}, confirmed_at=now(), authorization_text=${oldText} where id=${inscricaoA}`)
        await tx.execute(sql`update institutions.enrollments set status='confirmada', child_birth_date=null,
          profile_id=${PERFIL_SEMENTE_B}, child_ref=${`profile:${PERFIL_SEMENTE_B}`}, auth_link_id=${randomUUID()},
          confirmed_at=now(), authorization_text=${validText} where id=${inscricaoB}`)
        // Executa os arquivos reais sobre o retrato legado. O rollback restaura o schema/fixtures.
        await tx.execute(
          sql.raw(
            'drop table institutions.identity_intents, institutions.enrollment_authorization_decisions',
          ),
        )
        for (const statement of `${schemaSql}\n--> statement-breakpoint\n${cutoverSql}`.split(
          '--> statement-breakpoint',
        )) {
          if (statement.trim()) await tx.execute(sql.raw(statement))
        }
        await tx.execute(sql.raw('set local role institutions_staff'))
        const states = await tx.execute<{
          id: string
          status: string
          profile_id: string | null
        }>(sql`
          select id,status,profile_id from institutions.enrollments where id in (${inscricaoA},${inscricaoB})`)
        expect(states.find((row) => row.id === inscricaoA)).toMatchObject({
          status: 'aguardando_crianca',
          profile_id: null,
        })
        expect(states.find((row) => row.id === inscricaoB)).toMatchObject({
          status: 'confirmada',
          profile_id: PERFIL_SEMENTE_B,
        })
        const authority = await tx.execute<{ entity_id: string; state: string }>(
          sql`select entity_id,state from institutions.identity_intents`,
        )
        expect(authority.find((row) => row.entity_id === inscricaoA)?.state).toBe('ended')
        expect(authority.find((row) => row.entity_id === inscricaoB)?.state).toBe('active')
        const history = await tx.execute<{
          enrollment_id: string
          profile_id: string | null
          text: string
        }>(sql`
          select enrollment_id,profile_id,text from institutions.enrollment_authorization_decisions`)
        expect(history.find((row) => row.enrollment_id === inscricaoA)).toMatchObject({
          profile_id: null,
          text: oldText,
        })
        expect(history.find((row) => row.enrollment_id === inscricaoB)).toMatchObject({
          profile_id: PERFIL_SEMENTE_B,
          text: validText,
        })
        checked = true
        throw new Error('ROLLBACK_REVIEW_008')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'ROLLBACK_REVIEW_008') throw error
    }
    expect(checked).toBe(true)
  })

  // ── E2: unidade, ano letivo, turmas, contrato, cobranças e implantação ────────────────────────

  /** Uma pessoa da equipe com o convite aceito, gravada pela equipe (o aceite pede o auth). */
  async function aceita(
    institutionId: string,
    userId: string,
    role: 'gestao' | 'coordenacao' | 'professor',
    name: string,
  ): Promise<void> {
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.invitations (institution_id, email, role, token_hash, status,
          invited_by, expires_at, accepted_at, accepted_user_id, accepted_name, auth_link_id)
        values (${institutionId}, ${`${userId.slice(0, 8)}-${role}@escola.edu.br`}, ${role}, ${hash()},
          'accepted', ${ACTOR.id}, now() + interval '14 days', now(), ${userId}, ${name}, ${randomUUID()})`),
    )
  }

  function escolaE2Services() {
    const gateway = new FakeInstitutionsGateway()
    const schools = new InstitutionSchoolService({
      tenant: schoolTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    const admin = new InstitutionSchoolAdminService({
      repo: new DrizzleSchoolStaffRepository(connection.db),
      logger: silentLogger,
    })
    return { gateway, schools, admin }
  }

  test('E2: no papel de B, ano, turma, quem dá aula, contrato e cobranças de A não são lidos, gravados nem mudados', async () => {
    const repoB = new DrizzleSchoolTenantRepository(connection.db, B)
    const lido = await repoB.run(null, async (tx) => ({
      years: (await tx.years()).map((y) => y.id),
      classes: (await tx.classes({})).map((c) => c.id),
      contract: (await tx.contractInForce())?.id,
      charges: (await tx.charges()).map((c) => c.id),
      steps: (await tx.steps()).map((s) => s.id),
      yearA: await tx.findYear(semente.A.ano ?? ''),
      classA: await tx.findClass(semente.A.turma ?? ''),
      classesOfA: await tx.classes({ schoolYearId: semente.A.ano }),
      taughtByA: await tx.classesTaughtBy(PROF_SEMENTE_A),
    }))
    expect(lido).toEqual({
      ok: true,
      value: {
        years: [semente.B.ano],
        classes: [semente.B.turma],
        contract: semente.B.contrato,
        charges: [semente.B.cobranca],
        steps: [semente.B.passo],
        yearA: null,
        classA: null,
        classesOfA: [],
        taughtByA: [],
      },
    })
    // Gravar com o institution_id de A: a política (WITH CHECK) recusa.
    for (const statement of [
      sql`insert into institutions.school_years (institution_id, label, starts_on, ends_on)
          values (${A}, 'Intruso', '2028-02-01', '2028-12-15')`,
      sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
          values (${A}, ${semente.A.ano}, 'Intrusa', 'ef5', 'manha', 'construtor')`,
      sql`insert into institutions.class_teachers (class_id, institution_id, user_id)
          values (${semente.A.turma}, ${A}, ${PROF_SEMENTE_B})`,
      sql`update institutions.classes set institution_id = ${A} where id = ${semente.B.turma}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // Com o institution_id de B, o ano e a turma de A não existem para a FK composta.
    for (const statement of [
      sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
          values (${B}, ${semente.A.ano}, 'Intrusa', 'ef5', 'manha', 'construtor')`,
      sql`insert into institutions.class_teachers (class_id, institution_id, user_id)
          values (${semente.A.turma}, ${B}, ${PROF_SEMENTE_B})`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('23503')
    // Mudar ou tirar as linhas de A no papel de B não alcança nenhuma.
    for (const statement of [
      sql`update institutions.school_years set label = 'Invadido' where id = ${semente.A.ano} returning id`,
      sql`update institutions.classes set name = 'Invadida' where id = ${semente.A.turma} returning id`,
      sql`delete from institutions.class_teachers where class_id = ${semente.A.turma} returning class_id`,
    ]) {
      const rows = await withInstitution(connection.db, B, (tx) => tx.execute(statement))
      expect(rows.length).toBe(0)
    }
    // O repositório de B também não alcança a turma de A.
    const mudou = await repoB.run(null, async (tx) => ({
      update: await tx.updateClass(semente.A.turma ?? '', { name: 'Invadida' }),
      close: await tx.closeClass(semente.A.turma ?? '', new Date()),
      remove: await tx.removeTeacher(semente.A.turma ?? '', PROF_SEMENTE_A),
      closeYear: await tx.closeClassesOfYear(semente.A.ano ?? '', new Date()),
    }))
    expect(mudou).toEqual({
      ok: true,
      value: { update: null, close: null, remove: false, closeYear: 0 },
    })
    const [turmaA] = await withStaff(connection.db, (tx) =>
      tx.execute<{ name: string; status: string; teachers: number }>(sql`
        select c.name, c.status, (select count(*)::int from institutions.class_teachers t where t.class_id = c.id) as teachers
        from institutions.classes c where c.id = ${semente.A.turma}`),
    )
    expect(turmaA).toEqual({ name: '5º A', status: 'ativa', teachers: 1 })
  })

  test('E2: o espaço só lê contrato, bibliotecas, cobranças e implantação (também os próprios) e não apaga ano nem turma', async () => {
    for (const statement of [
      sql`insert into institutions.contracts (institution_id, seats, price_bands, implantation_cents, starts_on, created_by)
          values (${B}, 20, ${JSON.stringify(SCHOOL_PRICE_BANDS)}::jsonb, 0, '2027-02-01', ${ACTOR.id})`,
      sql`update institutions.contracts set seats = 5000 where institution_id = ${B}`,
      sql`delete from institutions.contracts where institution_id = ${B}`,
      sql`insert into institutions.contract_modules (contract_id, institution_id, module)
          values (${semente.B.contrato}, ${B}, 'biblioteca_escolar')`,
      sql`update institutions.contract_modules set all_classes = false where institution_id = ${B}`,
      sql`delete from institutions.contract_modules where institution_id = ${B}`,
      sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
          values (${B}, ${semente.B.contrato}, 'mensal', '2027-04', 20, 1, '2027-04-10', ${ACTOR.id})`,
      sql`update institutions.charges set status = 'paga', paid_at = now() where institution_id = ${B}`,
      sql`update institutions.charges set amount_cents = 1 where institution_id = ${B}`,
      sql`delete from institutions.charges where institution_id = ${B}`,
      sql`insert into institutions.implantation_steps (institution_id, contract_id, kind, title)
          values (${B}, ${semente.B.contrato}, 'passo', 'Passo inventado')`,
      sql`update institutions.implantation_steps set done_at = now() where institution_id = ${B}`,
      sql`delete from institutions.implantation_steps where institution_id = ${B}`,
      sql`delete from institutions.school_years where institution_id = ${B}`,
      sql`delete from institutions.classes where institution_id = ${B}`,
      sql`update institutions.class_teachers set user_id = ${PROF_SEMENTE_A} where institution_id = ${B}`,
      sql`update institutions.institutions set unit_name = 'Unidade Inventada'`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }
    // O próprio contrato e a própria cobrança continuam lidos pelo espaço.
    const [lidos] = await withInstitution(connection.db, B, (tx) =>
      tx.execute<{ contratos: number; cobrancas: number; pix: string }>(sql`
        select (select count(*)::int from institutions.contracts) as contratos,
               (select count(*)::int from institutions.charges) as cobrancas,
               (select pix_text from institutions.charges limit 1) as pix`),
    )
    expect(lidos).toEqual({ contratos: 1, cobrancas: 1, pix: 'PIX-SEMENTE' })
  })

  test('E2: as regras do banco: um ano em andamento, turma até 40, Zappy só no médio, um contrato em vigor e a cobrança do mês', async () => {
    const bands = JSON.stringify(SCHOOL_PRICE_BANDS)
    const naEquipe = (statement: ReturnType<typeof sql>) =>
      sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))
    // Um rascunho de B sem biblioteca (o único da biblioteca por contrato viria antes da FK).
    const [rascunho] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.contracts (institution_id, seats, price_bands, implantation_cents, starts_on, created_by)
        values (${B}, 20, ${bands}::jsonb, 0, '2027-02-01', ${ACTOR.id}) returning id`),
    )
    const rascunhoB = rascunho?.id ?? ''
    const casos: [string, ReturnType<typeof sql>, string][] = [
      [
        'dois anos em andamento',
        sql`insert into institutions.school_years (institution_id, label, starts_on, ends_on, status)
            values (${A}, '2028', '2028-02-01', '2028-12-15', 'ativo')`,
        '23505',
      ],
      [
        'o mesmo nome de ano',
        sql`insert into institutions.school_years (institution_id, label, starts_on, ends_on)
            values (${A}, '2027', '2027-03-01', '2027-12-15')`,
        '23505',
      ],
      [
        'o fim antes do começo',
        sql`insert into institutions.school_years (institution_id, label, starts_on, ends_on)
            values (${A}, '2029', '2029-12-15', '2029-02-01')`,
        '23514',
      ],
      [
        '41 alunos',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band, capacity)
            values (${A}, ${semente.A.ano}, '6º A', 'ef6', 'tarde', 'inventor', 41)`,
        '23514',
      ],
      [
        'o Zappy escolhido fora da faixa Visionário',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band, zappy_rule)
            values (${A}, ${semente.A.ano}, '6º A', 'ef6', 'tarde', 'inventor', 'livre')`,
        '23514',
      ],
      [
        'o Zappy escolhido no médio com a faixa Arquiteto (a faixa decide, não o ano)',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band, zappy_rule)
            values (${A}, ${semente.A.ano}, '1ª série B', 'em1', 'tarde', 'arquiteto', 'livre')`,
        '23514',
      ],
      [
        'a faixa de adulto numa turma',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
            values (${A}, ${semente.A.ano}, '6º A', 'ef6', 'tarde', 'realizador')`,
        '23514',
      ],
      [
        'turno fora da lista',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
            values (${A}, ${semente.A.ano}, '6º A', 'ef6', 'madrugada', 'inventor')`,
        '23514',
      ],
      [
        'encerrada sem a data',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band, status)
            values (${A}, ${semente.A.ano}, '6º A', 'ef6', 'tarde', 'inventor', 'encerrada')`,
        '23514',
      ],
      [
        'o mesmo nome de turma no ano',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
            values (${A}, ${semente.A.ano}, '5º A', 'ef5', 'tarde', 'construtor')`,
        '23505',
      ],
      [
        'a turma no ano de B (também na equipe)',
        sql`insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band)
            values (${A}, ${semente.B.ano}, '7º A', 'ef7', 'manha', 'inventor')`,
        '23503',
      ],
      [
        'quem dá aula na turma de B pela escola A (também na equipe)',
        sql`insert into institutions.class_teachers (class_id, institution_id, user_id)
            values (${semente.B.turma}, ${A}, ${PROF_SEMENTE_A})`,
        '23503',
      ],
      [
        '19 vagas',
        sql`insert into institutions.contracts (institution_id, seats, price_bands, implantation_cents, starts_on, created_by)
            values (${A}, 19, ${bands}::jsonb, 0, '2027-02-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        '5 professores',
        sql`insert into institutions.contracts (institution_id, seats, max_teachers, price_bands, implantation_cents, starts_on, created_by)
            values (${A}, 20, 5, ${bands}::jsonb, 0, '2027-02-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'em aviso sem o aviso nem o fim',
        sql`insert into institutions.contracts (institution_id, status, seats, price_bands, implantation_cents, starts_on, created_by)
            values (${A}, 'em_aviso', 20, ${bands}::jsonb, 0, '2027-02-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o aviso no rascunho',
        sql`insert into institutions.contracts (institution_id, status, seats, price_bands, implantation_cents, starts_on, notice_on, created_by)
            values (${A}, 'rascunho', 20, ${bands}::jsonb, 0, '2027-02-01', '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'faixas que não são lista',
        sql`insert into institutions.contracts (institution_id, seats, price_bands, implantation_cents, starts_on, created_by)
            values (${A}, 20, '{}'::jsonb, 0, '2027-02-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o fim do contrato antes do começo',
        sql`insert into institutions.contracts (institution_id, seats, price_bands, implantation_cents, starts_on, ends_on, created_by)
            values (${A}, 20, ${bands}::jsonb, 0, '2027-02-01', '2027-01-31', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o mês 13',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
            values (${A}, ${semente.A.contrato}, 'mensal', '2027-13', 20, 1, '2027-03-10', ${ACTOR.id})`,
        '23514',
      ],
      [
        'a mensalidade sem vagas',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, amount_cents, due_on, created_by)
            values (${A}, ${semente.A.contrato}, 'mensal', '2027-04', 1, '2027-04-10', ${ACTOR.id})`,
        '23514',
      ],
      [
        'a implantação com vagas',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
            values (${A}, ${semente.A.contrato}, 'implantacao', '2026-12', 20, 1, '2026-12-10', ${ACTOR.id})`,
        '23514',
      ],
      [
        'paga sem a data',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, status, created_by)
            values (${A}, ${semente.A.contrato}, 'mensal', '2027-04', 20, 1, '2027-04-10', 'paga', ${ACTOR.id})`,
        '23514',
      ],
      [
        'valor zero',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
            values (${A}, ${semente.A.contrato}, 'mensal', '2027-04', 20, 0, '2027-04-10', ${ACTOR.id})`,
        '23514',
      ],
      [
        'a cobrança do mesmo mês',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
            values (${A}, ${semente.A.contrato}, 'mensal', '2027-03', 20, 1, '2027-03-10', ${ACTOR.id})`,
        '23505',
      ],
      [
        'a cobrança de A apontando o contrato de B (também na equipe)',
        sql`insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
            values (${A}, ${semente.B.contrato}, 'mensal', '2027-05', 20, 1, '2027-05-10', ${ACTOR.id})`,
        '23503',
      ],
      [
        'todas as turmas com a lista',
        sql`update institutions.contract_modules set class_ids = ${JSON.stringify([semente.A.turma])}::jsonb
            where institution_id = ${A}`,
        '23514',
      ],
      [
        'outra biblioteca',
        sql`insert into institutions.contract_modules (contract_id, institution_id, module)
            values (${semente.A.contrato}, ${A}, 'outra')`,
        '23514',
      ],
      [
        'as oficinas sem os limites',
        sql`insert into institutions.contract_modules (contract_id, institution_id, module)
            values (${semente.A.contrato}, ${A}, 'oficinas')`,
        '23514',
      ],
      [
        'as oficinas com limites que não são um objeto',
        sql`insert into institutions.contract_modules (contract_id, institution_id, module, workshop_limits)
            values (${semente.A.contrato}, ${A}, 'oficinas', '[]'::jsonb)`,
        '23514',
      ],
      [
        'a biblioteca com limites de oficina',
        sql`update institutions.contract_modules set workshop_limits = '{}'::jsonb
            where institution_id = ${A}`,
        '23514',
      ],
      [
        'a mesma biblioteca duas vezes',
        sql`insert into institutions.contract_modules (contract_id, institution_id, module)
            values (${semente.A.contrato}, ${A}, 'biblioteca_escolar')`,
        '23505',
      ],
      [
        'a biblioteca de A no contrato de B',
        sql`insert into institutions.contract_modules (contract_id, institution_id, module)
            values (${rascunhoB}, ${A}, 'biblioteca_escolar')`,
        '23503',
      ],
      [
        'o passo de outro tipo',
        sql`insert into institutions.implantation_steps (institution_id, contract_id, kind, title)
            values (${A}, ${semente.A.contrato}, 'tarefa', 'Outro passo')`,
        '23514',
      ],
      [
        'o passo de A no contrato de B',
        sql`insert into institutions.implantation_steps (institution_id, contract_id, kind, title)
            values (${A}, ${semente.B.contrato}, 'passo', 'Outro passo')`,
        '23503',
      ],
      [
        'o nome da unidade com espaço sobrando',
        sql`update institutions.institutions set unit_name = ' Unidade Centro' where id = ${A}`,
        '23514',
      ],
    ]
    for (const [caso, statement, esperado] of casos)
      expect({ caso, estado: await naEquipe(statement) }).toEqual({ caso, estado: esperado })
    // O em aviso sem o fim é o CHECK; com o fim e o aviso, é o único dos em vigor.
    expect(
      await naEquipe(sql`
        insert into institutions.contracts (institution_id, status, seats, price_bands, implantation_cents, starts_on, ends_on, notice_on, created_by)
        values (${A}, 'em_aviso', 20, ${bands}::jsonb, 0, '2027-02-01', '2027-05-30', '2027-03-01', ${ACTOR.id})`),
    ).toBe('23505')
    // O médio escolhe a regra; a cobrança cancelada libera o mês; a implantação é uma só.
    expect(
      await naEquipe(sql`
        insert into institutions.classes (institution_id, school_year_id, name, grade, shift, age_band, zappy_rule)
        values (${A}, ${semente.A.ano}, '1ª série A', 'em1', 'noite', 'visionario', 'livre')`),
    ).toBeNull()
    expect(
      await naEquipe(
        sql`update institutions.charges set status = 'cancelada' where id = ${semente.A.cobranca}`,
      ),
    ).toBeNull()
    expect(
      await naEquipe(sql`
        insert into institutions.charges (institution_id, contract_id, kind, month, seats, amount_cents, due_on, created_by)
        values (${A}, ${semente.A.contrato}, 'mensal', '2027-03', 20, 298000, '2027-03-10', ${ACTOR.id})`),
    ).toBeNull()
    const implantacao = sql`
      insert into institutions.charges (institution_id, contract_id, kind, month, amount_cents, due_on, created_by)
      values (${A}, ${semente.A.contrato}, 'implantacao', '2026-12', 149000, '2026-12-10', ${ACTOR.id})`
    expect(await naEquipe(implantacao)).toBeNull()
    expect(await naEquipe(implantacao)).toBe('23505')
  })

  test('E2: o limite de professores no Postgres: dois convites ao mesmo tempo não passam do contrato', async () => {
    const repoA = new DrizzleTenantInstitutionRepository(connection.db, A)
    const repoB = new DrizzleTenantInstitutionRepository(connection.db, B)
    const convite = (email: string) => ({
      email,
      role: 'professor' as const,
      tokenHash: hash(),
      invitedBy: ACTOR.id,
      expiresAt: new Date(Date.now() + 14 * 86_400_000),
    })
    // A tem 1 convite de professor e o contrato com 4: mais 3 cabem, o quinto não.
    for (const n of [2, 3, 4]) await repoA.createInvitation(convite(`prof${n}@escola-a.com`))
    const recusa = await sqlState(() => repoA.createInvitation(convite('prof5@escola-a.com')))
    expect(recusa).toBe('TeacherLimitError')
    // A coordenação não conta; o cancelado libera o lugar.
    await repoA.createInvitation({ ...convite('coord@escola-a.com'), role: 'coordenacao' })
    const [primeiro] = (await repoA.invitations()).filter((i) => i.email === 'prof4@escola-a.com')
    if (!primeiro) throw new Error('seed')
    await repoA.revokeInvitation(primeiro.id)
    expect((await repoA.createInvitation(convite('prof5@escola-a.com'))).role).toBe('professor')
    // B com 2 professores no contrato e 1 convite: dois convites AO MESMO TEMPO, só um passa.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.contracts set max_teachers = 2 where institution_id = ${B}`,
      ),
    )
    const corrida = await Promise.allSettled([
      repoB.createInvitation(convite('x@escola-b.com')),
      repoB.createInvitation(convite('y@escola-b.com')),
    ])
    expect(corrida.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const negado = corrida.find((r) => r.status === 'rejected') as PromiseRejectedResult
    expect((negado.reason as Error).name).toBe('TeacherLimitError')
    // Sem contrato em vigor, o teto do plano (4).
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.contracts set status = 'encerrado', ends_on = '2027-02-01' where institution_id = ${B}`,
      ),
    )
    await repoB.createInvitation(convite('z@escola-b.com'))
    await repoB.createInvitation(convite('w@escola-b.com'))
    expect(await sqlState(() => repoB.createInvitation(convite('v@escola-b.com')))).toBe(
      'TeacherLimitError',
    )
  })

  test('E2: o fluxo no SQL de verdade: o Admin contrata e cobra, a escola monta o ano, a turma e quem dá aula', async () => {
    const { gateway, schools, admin } = escolaE2Services()
    const c = await staff.createInstitution({
      kind: 'escola',
      name: 'Escola Ipê Amarelo',
      slug: 'escola-ipe-amarelo',
      contractModes: ['grade'],
      document: null,
      createdBy: ACTOR.id,
    })
    if (!c) throw new Error('seed')
    const C = c.id
    await staff.updateInstitution(C, { status: 'em_uso', unitName: 'Unidade Centro' })
    const RENATA = randomUUID()
    const PAULA = randomUUID()
    const JULIA = randomUUID()
    await aceita(C, RENATA, 'gestao', 'Renata Souza')
    await aceita(C, PAULA, 'professor', 'Paula Ribeiro')
    await aceita(C, JULIA, 'professor', 'Júlia Martins')
    const gestao = { userId: RENATA, name: 'Renata', roles: ['gestao' as const] }
    const paula = { userId: PAULA, name: 'Paula', roles: ['professor' as const] }
    // O Admin: o contrato com as faixas do dia, ativado, e as cobranças.
    const contrato = await admin.createContract(
      C,
      { seats: 88, startsOn: '2027-02-01', endsOn: '2027-12-31', maxTeachers: 2 },
      ACTOR,
    )
    expect((await admin.activate(C, contrato.id, ACTOR)).status).toBe('ativo')
    const outro = await admin.createContract(C, { seats: 20, startsOn: '2027-02-01' }, ACTOR)
    expect(((await erroDe(() => admin.activate(C, outro.id, ACTOR))) as Error).message).toContain(
      'contrato em vigor',
    )
    const marco = await admin.createCharge(
      C,
      contrato.id,
      { kind: 'mensal', month: '2027-03', pixText: 'PIX-MARCO' },
      ACTOR,
    )
    expect([marco.amountCents, marco.seats, marco.dueOn]).toEqual([
      20 * 14_900 + 30 * 12_900 + 38 * 10_900,
      88,
      '2027-03-10',
    ])
    expect(
      (
        (await erroDe(() =>
          admin.createCharge(C, contrato.id, { kind: 'mensal', month: '2027-03' }, ACTOR),
        )) as Error
      ).message,
    ).toContain('para este mês')
    const implantacao = await admin.createCharge(C, contrato.id, { kind: 'implantacao' }, ACTOR)
    await admin.updateCharge(C, implantacao.id, { invoiceStorageKey: 'notas/ipe/impl.pdf' }, ACTOR)
    expect((await admin.markPaid(C, implantacao.id, {}, ACTOR)).status).toBe('paga')
    const passo = await admin.createStep(
      C,
      contrato.id,
      { kind: 'passo', title: 'Contrato aceito' },
      ACTOR,
    )
    await admin.updateStep(C, passo.id, { done: true }, ACTOR)
    // A escola: o ano, a turma e quem dá aula.
    const ano = await schools.createYear(
      C,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
      gestao,
    )
    expect(
      (
        (await erroDe(() =>
          schools.createYear(
            C,
            { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15', status: 'ativo' },
            gestao,
          ),
        )) as Error
      ).message,
    ).toContain('em andamento')
    const quinto = await schools.createClass(
      C,
      { schoolYearId: ano.id, name: '5º A', grade: 'ef5', shift: 'manha' },
      gestao,
    )
    const medio = await schools.createClass(
      C,
      {
        schoolYearId: ano.id,
        name: '1ª série A',
        grade: 'em1',
        shift: 'noite',
        zappyRule: 'livre',
      },
      gestao,
    )
    // O 5º ano é da faixa Construtor: o Zappy só na aula (decisão de 07/12/2026).
    expect([quinto.zappy, medio.zappy]).toEqual(['em_aula', 'livre'])
    expect(
      (
        (await erroDe(() =>
          schools.createClass(
            C,
            { schoolYearId: ano.id, name: '5º A', grade: 'ef5', shift: 'tarde' },
            gestao,
          ),
        )) as Error
      ).message,
    ).toContain('Já existe uma turma')
    expect(
      await erroDe(() =>
        schools.createClass(
          C,
          { schoolYearId: semente.A.ano, name: '9º A', grade: 'ef9', shift: 'manha' },
          gestao,
        ),
      ),
    ).toBeInstanceOf(SchoolNotFoundError)
    await schools.addTeacher(C, quinto.id, PAULA, gestao)
    await schools.addTeacher(C, medio.id, JULIA, gestao)
    // O contrato com 2 professores: o terceiro não entra.
    const MARCOS = randomUUID()
    await aceita(C, MARCOS, 'professor', 'Marcos Lima')
    expect(await erroDe(() => schools.addTeacher(C, quinto.id, MARCOS, gestao))).toBeInstanceOf(
      TeacherLimitError,
    )
    await admin.setModules(
      C,
      contrato.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [quinto.id] }] },
      ACTOR,
    )
    // G: a equipe lê as turmas desta escola (nenhuma de A ou B), com o ano e os alunos.
    expect(
      (await admin.view(C)).classes.map((c) => [c.id, c.name, c.schoolYearLabel, c.students]),
    ).toEqual([
      [medio.id, '1ª série A', '2027', 0],
      [quinto.id, '5º A', '2027', 0],
    ])
    // G (revisão): o resumo da lista do Admin, em leituras de conjunto pela porta da equipe. Cada
    // escola com os números dela (o contrato, a matrícula e a cobrança de A não entram em C, e o
    // rascunho de C não passa na frente do em vigor) e só as escolas pedidas (B fica de fora).
    const naLista = new InstitutionSchoolAdminService({
      repo: new DrizzleSchoolStaffRepository(connection.db),
      logger: silentLogger,
      clock: () => new Date('2027-03-11T15:00:00Z'),
    })
    const resumo = await naLista.summaries([C, A])
    expect([...resumo.keys()]).toEqual([C, A])
    expect(resumo.get(C)).toEqual({
      contractStatus: 'ativo',
      seats: 88,
      seatsUsed: 0,
      openCharges: 1,
      openChargesCents: marco.amountCents,
      overdueCharges: 1,
    })
    expect(resumo.get(A)).toEqual({
      contractStatus: 'ativo',
      seats: 20,
      seatsUsed: 1,
      openCharges: 1,
      openChargesCents: 298_000,
      overdueCharges: 1,
    })
    const turmas = (await schools.classes(C, gestao)).classes
    expect(turmas.map((t) => [t.name, t.libraryCovered, t.teachers.map((p) => p.name)])).toEqual([
      ['1ª série A', false, ['Júlia Martins']],
      ['5º A', true, ['Paula Ribeiro']],
    ])
    // A3: a vista inteira da turma, com a Biblioteca Escolar do contrato de C e quem dá aula.
    expect((await schools.myClasses(C, paula)).classes).toMatchObject([
      {
        id: quinto.id,
        schoolYearId: ano.id,
        schoolYearLabel: '2027',
        name: '5º A',
        grade: 'ef5',
        shift: 'manha',
        students: 0,
        zappy: 'em_aula',
        libraryCovered: true,
        teachers: [{ userId: PAULA, name: 'Paula Ribeiro' }],
      },
    ])
    // A gestão lê as contas do G5, as cobranças (o Pix só em aberto, a nota sem a chave) e a
    // implantação; a unidade com o nome.
    const { contract } = await schools.contract(C, gestao)
    expect(contract).toMatchObject({
      seats: 88,
      seatsUsed: 0,
      seatsFree: 88,
      maxTeachers: 2,
      teachersActive: 3,
      teachersInvited: 0,
      teachersFree: 0,
      monthly: { totalCents: marco.amountCents },
      modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [quinto.id] }],
    })
    const { charges } = await schools.charges(C, gestao)
    // A implantação é do mês de hoje (relógio de verdade): a ordem por mês muda com a data.
    expect(
      charges
        .map((x) => [x.kind, x.status, x.pixText, x.invoiceAvailable])
        .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    ).toEqual([
      ['implantacao', 'paga', null, true],
      ['mensal', 'aberta', 'PIX-MARCO', false],
    ])
    expect(JSON.stringify(charges)).not.toContain('notas/ipe')
    expect(await schools.implantation(C, gestao)).toMatchObject({ done: 1, total: 1 })
    expect((await schools.unit(C, gestao)).institution.unitName).toBe('Unidade Centro')
    expect(gateway.linkChecks.every((check) => check.institutionId === C)).toBe(true)
    // O nome da unidade também chega à página pública do convite (G1).
    const tokenHash = hash()
    await new DrizzleTenantInstitutionRepository(connection.db, C).createInvitation({
      email: 'nova@ipe.edu.br',
      role: 'gestao',
      tokenHash,
      invitedBy: ACTOR.id,
      expiresAt: new Date(Date.now() + 86_400_000),
    })
    const achado = await new DrizzleInvitationLookupRepository(connection.db).findByTokenHash(
      tokenHash,
    )
    expect(achado?.institution.unitName).toBe('Unidade Centro')
    // Tirar da equipe vale na hora: sem o convite aceito, a leitura é recusada.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.invitations set status = 'ended', ended_at = now()
        where institution_id = ${C} and accepted_user_id = ${PAULA}`),
    )
    expect(await erroDe(() => schools.myClasses(C, paula))).toBeInstanceOf(Error)
    const depois = (await schools.classes(C, gestao)).classes.find((t) => t.id === quinto.id)
    expect(depois?.teachers).toEqual([{ userId: PAULA, name: null, role: null, active: false }])
  })

  test('E2: prova por mutação: abrir a política das cobranças deixa B ler a cobrança de A', async () => {
    const lerDeA = () =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute<{ n: number }>(
          sql`select count(*)::int as n from institutions.charges where institution_id = ${A}`,
        ),
      )
    expect((await lerDeA())[0]?.n).toBe(0)
    let visto = -1
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe(
          'alter policy charges_tenant_isolation on institutions.charges using (true)',
        )
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows =
          await tx`select count(*)::int as n from institutions.charges where institution_id = ${A}`
        visto = Number(rows[0]?.n ?? -1)
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(visto).toBe(1)
    expect((await lerDeA())[0]?.n).toBe(0)
  })

  // ── E2 (revisão): as correções da revisão da E2 ─────────────────────────────────────────────

  /** Volta quando algum pedido está esperando uma trava (até 5 s): a corrida com a trava de verdade. */
  async function esperandoTrava(): Promise<void> {
    for (let i = 0; i < 100; i++) {
      const [row] = await connection.sql<{ n: number }[]>`
        select count(*)::int as n from pg_locks where not granted`
      if ((row?.n ?? 0) > 0) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    throw new Error('Nenhum pedido esperou a trava')
  }

  /** Uma escola nova em uso, sem contrato, com a gestão aceita. */
  async function escolaE2Nova(slug: string, gestora: string): Promise<string> {
    const c = await staff.createInstitution({
      kind: 'escola',
      name: `Escola ${slug}`,
      slug,
      contractModes: ['grade'],
      document: null,
      createdBy: ACTOR.id,
    })
    if (!c) throw new Error('seed')
    await staff.updateInstitution(c.id, { status: 'em_uso' })
    await aceita(c.id, gestora, 'gestao', 'Renata Souza')
    return c.id
  }

  test('E2 (revisão): ativar espera a mudança do contrato no meio e confere o limite que ela gravou', async () => {
    const { admin } = escolaE2Services()
    const C = await escolaE2Nova('escola-corrida-contrato', randomUUID())
    for (const nome of ['Paula', 'Júlia', 'Marcos'])
      await aceita(C, randomUUID(), 'professor', nome)
    const rascunho = await admin.createContract(
      C,
      { seats: 40, startsOn: '2027-02-01', maxTeachers: 4 },
      ACTOR,
    )
    // Outra transação baixa o limite para 2 professores e segura a linha sem confirmar.
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const outra = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`update institutions.contracts set max_teachers = 2 where id = ${rascunho.id}`
      pronta()
      await solto
    })
    await Promise.race([travada, outra])
    // Ativar lê o limite 4 (o confirmado), trava a linha e espera; a outra confirma o 2. Antes, a
    // conta usava o 4 da leitura e o contrato entrava em vigor com 3 professores e limite 2.
    const ativando = erroDe(() => admin.activate(C, rascunho.id, ACTOR))
    await esperandoTrava()
    soltar()
    await outra
    const erro = await ativando
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toContain('professores')
    const [linha] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; max_teachers: number }>(
        sql`select status, max_teachers from institutions.contracts where id = ${rascunho.id}`,
      ),
    )
    expect(linha).toEqual({ status: 'rascunho', max_teachers: 2 })
  })

  test('E2 (revisão): a turma criada enquanto o ano é encerrado espera e é recusada', async () => {
    const { schools } = escolaE2Services()
    const RENATA = randomUUID()
    const C = await escolaE2Nova('escola-corrida-ano', RENATA)
    const gestao = { userId: RENATA, name: 'Renata', roles: ['gestao' as const] }
    const ano = await schools.createYear(
      C,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
      gestao,
    )
    // Outra transação encerra o ano e segura a linha sem confirmar.
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const outra = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`update institutions.school_years set status = 'encerrado' where id = ${ano.id}`
      pronta()
      await solto
    })
    await Promise.race([travada, outra])
    // Criar a turma trava o ano (`for share`) e espera; depois vê o ano encerrado. Antes, a turma
    // entrava ativa num ano encerrado (a FK não espera a mudança da situação).
    const criando = erroDe(() =>
      schools.createClass(
        C,
        { schoolYearId: ano.id, name: '5º A', grade: 'ef5', shift: 'manha' },
        gestao,
      ),
    )
    await esperandoTrava()
    soltar()
    await outra
    const erro = await criando
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toContain('encerrado')
    const turmas = () =>
      withStaff(connection.db, (tx) =>
        tx.execute<{ status: string }>(
          sql`select status from institutions.classes where institution_id = ${C} order by created_at`,
        ),
      )
    expect(Array.from(await turmas())).toEqual([])
    // A ordem contrária: a turma criada antes é encerrada junto com o ano (que travou a linha).
    const ano2 = await schools.createYear(
      C,
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15', status: 'ativo' },
      gestao,
    )
    await schools.createClass(
      C,
      { schoolYearId: ano2.id, name: '6º A', grade: 'ef6', shift: 'tarde' },
      gestao,
    )
    await schools.updateYear(C, ano2.id, { status: 'encerrado' }, gestao)
    expect(Array.from(await turmas())).toEqual([{ status: 'encerrada' }])
  })

  test('E2 (revisão): descartar o rascunho, cobrar o encerrado, o teto da cobrança e os dois vínculos', async () => {
    const { schools, admin } = escolaE2Services()
    const RENATA = randomUUID()
    const C = await escolaE2Nova('escola-revisao-e2', RENATA)
    const hoje = saoPauloDayKey(new Date())
    const mes = hoje.slice(0, 7)
    // O rascunho se descarta: some com a biblioteca e os passos (a FK em cascata, no SQL).
    const rascunho = await admin.createContract(C, { seats: 20, startsOn: `${mes}-01` }, ACTOR)
    await admin.setModules(
      C,
      rascunho.id,
      { modules: [{ module: 'biblioteca_escolar', allClasses: true }] },
      ACTOR,
    )
    await admin.createStep(C, rascunho.id, { kind: 'passo', title: 'Conversa inicial' }, ACTOR)
    expect(await erroDe(() => admin.end(C, rascunho.id, ACTOR))).toBeInstanceOf(SchoolConflictError)
    await admin.discard(C, rascunho.id, ACTOR)
    const [restos] = await withStaff(connection.db, (tx) =>
      tx.execute<{ contratos: number; modulos: number; passos: number }>(sql`
        select (select count(*)::int from institutions.contracts where institution_id = ${C}) as contratos,
          (select count(*)::int from institutions.contract_modules where institution_id = ${C}) as modulos,
          (select count(*)::int from institutions.implantation_steps where institution_id = ${C}) as passos`),
    )
    expect(restos).toEqual({ contratos: 0, modulos: 0, passos: 0 })
    // O encerrado esteve em vigor: o mês da vigência e a implantação ainda se cobram, e o
    // vencimento padrão nunca fica antes de hoje.
    const contrato = await admin.createContract(C, { seats: 20, startsOn: `${mes}-01` }, ACTOR)
    await admin.activate(C, contrato.id, ACTOR)
    expect(await erroDe(() => admin.discard(C, contrato.id, ACTOR))).toBeInstanceOf(
      SchoolConflictError,
    )
    const fim = await admin.end(C, contrato.id, ACTOR)
    expect([fim.status, fim.endsOn]).toEqual(['encerrado', hoje])
    const doMes = await admin.createCharge(C, contrato.id, { kind: 'mensal', month: mes }, ACTOR)
    const dia10 = `${mes}-10`
    expect([doMes.amountCents, doMes.dueOn]).toEqual([20 * 14_900, hoje > dia10 ? hoje : dia10])
    const implantacao = await admin.createCharge(C, contrato.id, { kind: 'implantacao' }, ACTOR)
    expect(implantacao.dueOn >= hoje).toBe(true)
    const depois = new Date(Date.parse(`${mes}-28T12:00:00Z`) + 7 * 86_400_000)
      .toISOString()
      .slice(0, 7)
    expect(
      await erroDe(() =>
        admin.createCharge(C, contrato.id, { kind: 'mensal', month: depois }, ACTOR),
      ),
    ).toBeInstanceOf(SchoolInvalidError)
    // Um contrato gravado antes dos tetos (direto no banco) daria mais que o integer da cobrança:
    // 409 com a frase, e nada é gravado (antes, o INSERT estourava em 500).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.contracts set seats = 2200,
          price_bands = ${JSON.stringify([{ from: 1, to: null, unitCents: 1_000_000 }])}::jsonb
        where id = ${contrato.id}`),
    )
    await admin.cancelCharge(C, doMes.id, ACTOR)
    const teto = await erroDe(() =>
      admin.createCharge(C, contrato.id, { kind: 'mensal', month: mes }, ACTOR),
    )
    expect(teto).toBeInstanceOf(SchoolConflictError)
    expect((teto as Error).message).toContain('máximo que uma cobrança guarda')
    const [cobrancas] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.charges where contract_id = ${contrato.id}`,
      ),
    )
    expect(cobrancas?.n).toBe(2)
    // Dois vínculos: Renata também coordena e a gestão dela acabou no banco. Vale a coordenação
    // (antes, só a gestão ia à conferência e ela recebia o 403 de quem saiu).
    await aceita(C, RENATA, 'coordenacao', 'Renata Souza')
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.invitations set status = 'ended', ended_at = now()
        where institution_id = ${C} and accepted_user_id = ${RENATA} and role = 'gestao'`),
    )
    const renata = {
      userId: RENATA,
      name: 'Renata',
      roles: ['gestao' as const, 'coordenacao' as const],
    }
    expect((await schools.unit(C, renata)).role).toBe('coordenacao')
    expect(((await erroDe(() => schools.contract(C, renata))) as Error).message).toBe(
      'Esta parte é da gestão da escola.',
    )
    const ano = await schools.createYear(
      C,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15' },
      renata,
    )
    expect((await schools.updateYear(C, ano.id, { label: '2027 A' }, renata)).label).toBe('2027 A')
    // Sem nenhum dos dois convites aceitos: 403 de quem saiu.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.invitations set status = 'ended', ended_at = now()
        where institution_id = ${C} and accepted_user_id = ${RENATA}`),
    )
    expect(((await erroDe(() => schools.unit(C, renata))) as Error).message).toBe(
      'Você não faz mais parte da equipe desta escola.',
    )
  })

  // ── E3: a matrícula na turma e a planilha da secretaria ────────────────────────────────────

  function escolaE3Services() {
    const gateway = new FakeInstitutionsGateway()
    const deps = { tenant: schoolTenantFactory(connection.db), gateway, logger: silentLogger }
    return {
      gateway,
      schools: new InstitutionSchoolService(deps),
      students: new InstitutionSchoolStudentsService(deps),
      admin: new InstitutionSchoolAdminService({
        repo: new DrizzleSchoolStaffRepository(connection.db),
        logger: silentLogger,
      }),
    }
  }

  /** Uma escola em uso com a gestão aceita, o contrato em vigor, o ano de 2027 e as turmas. */
  async function escolaE3(slug: string, opts: { seats?: number; capacities?: number[] } = {}) {
    const services = escolaE3Services()
    const RENATA = randomUUID()
    const C = await escolaE2Nova(slug, RENATA)
    const gestao = { userId: RENATA, name: 'Renata', roles: ['gestao' as const] }
    const contrato = await services.admin.createContract(
      C,
      { seats: opts.seats ?? 20, startsOn: '2027-02-01' },
      ACTOR,
    )
    await services.admin.activate(C, contrato.id, ACTOR)
    const ano = await services.schools.createYear(
      C,
      { label: '2027', startsOn: '2027-02-01', endsOn: '2027-12-15', status: 'ativo' },
      gestao,
    )
    const turmas = []
    for (const [i, capacity] of (opts.capacities ?? [40]).entries())
      turmas.push(
        await services.schools.createClass(
          C,
          { schoolYearId: ano.id, name: `${5 + i}º ano A`, grade: 'ef5', shift: 'manha', capacity },
          gestao,
        ),
      )
    return { ...services, C, gestao, contrato, ano, turmas }
  }

  /** `n` alunos com a matrícula ativa na turma, gravados pela equipe. */
  async function ativas(institutionId: string, classId: string, n: number): Promise<void> {
    await withStaff(connection.db, async (tx) => {
      for (let i = 0; i < n; i++) {
        const [r] = await tx.execute<{ id: string }>(sql`
          insert into institutions.learner_registrations (institution_id, stable_key, name_key,
            full_name, birth_date, class_name, status)
          values (${institutionId}, ${`ra:${9000 + i}`}, ${`nome:aluno ${i}|2016-01-01`},
            ${`Aluno ${i}`}, '2016-01-01', '5º A', 'matriculada') returning id`)
        await tx.execute(sql`
          insert into institutions.class_enrollments (institution_id, class_id, registration_id,
            status, activated_at)
          values (${institutionId}, ${classId}, ${r?.id}, 'ativa', now())`)
      }
    })
  }

  const CSV_CABECALHO = 'nome;turma;nascimento;e-mail do responsável'

  test('E3: no papel de B, a planilha, o cadastro e a matrícula de A não são lidos, gravados nem mudados', async () => {
    const repoB = new DrizzleSchoolTenantRepository(connection.db, B)
    const lido = await repoB.run(null, async (tx) => ({
      batchA: await tx.findBatch(semente.A.planilha ?? ''),
      enrollmentA: await tx.findEnrollment(semente.A.matricula ?? ''),
      studentA: await tx.student(semente.A.cadastro ?? ''),
      students: (await tx.students({}, { after: null, limit: 500 })).map((r) => r.registration.id),
      byKeys: (await tx.registrationsByKeys(['nome:aluno semente|2016-03-14'])).map((r) => r.id),
      openOfA: (await tx.openEnrollments([semente.A.cadastro ?? ''])).length,
      seats: await tx.seatCounts(),
      counts: await tx.studentCounts(),
      classesOfA: (await tx.activeClassesOfYear(semente.A.ano ?? '')).length,
      byClassOfA: (await tx.studentsByClass([semente.A.turma ?? ''])).size,
      exportOfA: (await tx.exportRows(semente.A.ano ?? '')).length,
      exportOfB: (await tx.exportRows(semente.B.ano ?? '')).map((r) => r.fullName),
    }))
    expect(lido).toEqual({
      ok: true,
      value: {
        batchA: null,
        enrollmentA: null,
        studentA: null,
        students: [semente.B.cadastro],
        byKeys: [semente.B.cadastro],
        openOfA: 0,
        seats: { used: 1, reserved: 0 },
        counts: { solicitada: 0, ativa: 1, arquivada: 0 },
        classesOfA: 0,
        byClassOfA: 0,
        exportOfA: 0,
        exportOfB: ['Aluno Semente'],
      },
    })
    // Gravar com o institution_id de A: a política (WITH CHECK) recusa.
    for (const statement of [
      sql`insert into institutions.import_batches (institution_id, school_year_id, file_name, row_count, created_by)
          values (${A}, ${semente.A.ano}, 'intrusa.csv', 0, ${ACTOR.id})`,
      sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name)
          values (${A}, 'nome:intruso|2016-01-01', 'nome:intruso|2016-01-01', 'Intruso', '2016-01-01', '5º A')`,
      sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id)
          values (${A}, ${semente.A.turma}, ${semente.A.cadastro})`,
      sql`update institutions.learner_registrations set institution_id = ${A} where id = ${semente.B.cadastro}`,
      sql`update institutions.class_enrollments set institution_id = ${A} where id = ${semente.B.matricula}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // Com o institution_id de B, a turma, o cadastro, a planilha e o ano de A não existem para as
    // FKs compostas (a matrícula encerrada não esbarra no único da aberta).
    for (const statement of [
      sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_at, ended_reason)
          values (${B}, ${semente.A.turma}, ${semente.B.cadastro}, 'encerrada', now(), 'equipe')`,
      sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_at, ended_reason)
          values (${B}, ${semente.B.turma}, ${semente.A.cadastro}, 'encerrada', now(), 'equipe')`,
      sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name, class_id)
          values (${B}, 'nome:outro|2016-01-01', 'nome:outro|2016-01-01', 'Outro', '2016-01-01', '5º A', ${semente.A.turma})`,
      sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name, source_batch_id)
          values (${B}, 'nome:outra|2016-01-01', 'nome:outra|2016-01-01', 'Outra', '2016-01-01', '5º A', ${semente.A.planilha})`,
      sql`insert into institutions.import_batches (institution_id, school_year_id, file_name, row_count, created_by)
          values (${B}, ${semente.A.ano}, 'intrusa.csv', 0, ${ACTOR.id})`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('23503')
    // Mudar as linhas de A no papel de B não alcança nenhuma.
    for (const statement of [
      sql`update institutions.class_enrollments set status = 'encerrada', ended_at = now(), ended_reason = 'equipe' where id = ${semente.A.matricula} returning id`,
      sql`update institutions.learner_registrations set full_name = 'Invadido' where id = ${semente.A.cadastro} returning id`,
      sql`update institutions.import_batches set status = 'descartada', applied_at = null where id = ${semente.A.planilha} returning id`,
    ]) {
      const rows = await withInstitution(connection.db, B, (tx) => tx.execute(statement))
      expect(rows.length).toBe(0)
    }
    // O repositório de B também não alcança.
    const mudou = await repoB.run(null, async (tx) => ({
      enrollment: await tx.updateEnrollment(semente.A.matricula ?? '', ['ativa'], {
        status: 'encerrada',
        endedAt: new Date(),
        endedReason: 'equipe',
      }),
      registration: await tx.updateRegistration(semente.A.cadastro ?? '', { status: 'arquivada' }),
      batch: await tx.updateBatch(semente.A.planilha ?? '', { rows: [] }),
      endYear: await tx.endEnrollmentsOfYear(semente.A.ano ?? '', new Date(), '2028-03-14'),
    }))
    expect(mudou).toEqual({
      ok: true,
      value: { enrollment: null, registration: null, batch: null, endYear: 0 },
    })
    const [deA] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; reg: string; nome: string; planilha: string }>(sql`
        select e.status, r.status as reg, r.full_name as nome, b.status as planilha
        from institutions.class_enrollments e
        join institutions.learner_registrations r on r.id = e.registration_id
        join institutions.import_batches b on b.id = r.source_batch_id
        where e.id = ${semente.A.matricula}`),
    )
    expect(deA).toEqual({
      status: 'ativa',
      reg: 'matriculada',
      nome: 'Aluno Semente',
      planilha: 'aplicada',
    })
  })

  test('E3: o espaço não apaga planilha, cadastro nem matrícula (também os próprios)', async () => {
    for (const table of ['import_batches', 'learner_registrations', 'class_enrollments'])
      expect(
        await sqlState(() =>
          withInstitution(connection.db, B, (tx) =>
            tx.execute(
              sql`delete from ${sql.identifier('institutions')}.${sql.identifier(table)} where institution_id = ${B}`,
            ),
          ),
        ),
      ).toBe('42501')
  })

  test('E3: as regras do banco: uma matrícula aberta por aluno, a chave estável e os CHECKs', async () => {
    const naEquipe = (statement: ReturnType<typeof sql>) =>
      sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))
    const turma = semente.B.turma
    const cadastro = semente.B.cadastro
    const casos: [string, ReturnType<typeof sql>, string][] = [
      [
        'situação fora da lista',
        sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_at, ended_reason)
            values (${B}, ${turma}, ${cadastro}, 'pausada', now(), 'equipe')`,
        '23514',
      ],
      [
        'encerrada sem a data',
        sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_reason)
            values (${B}, ${turma}, ${cadastro}, 'encerrada', 'equipe')`,
        '23514',
      ],
      [
        'encerrada sem o motivo',
        sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_at)
            values (${B}, ${turma}, ${cadastro}, 'encerrada', now())`,
        '23514',
      ],
      [
        'motivo fora da lista',
        sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, ended_at, ended_reason)
            values (${B}, ${turma}, ${cadastro}, 'encerrada', now(), 'sumiu')`,
        '23514',
      ],
      [
        'apagar em 90 dias na aberta',
        sql`update institutions.class_enrollments set delete_after = '2028-03-14' where id = ${semente.B.matricula}`,
        '23514',
      ],
      [
        'ativa sem desde quando',
        sql`update institutions.class_enrollments set activated_at = null where id = ${semente.B.matricula}`,
        '23514',
      ],
      [
        'segunda matrícula aberta do mesmo aluno',
        sql`insert into institutions.class_enrollments (institution_id, class_id, registration_id)
            values (${B}, ${turma}, ${cadastro})`,
        '23505',
      ],
      [
        'a mesma chave estável na escola',
        sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name)
            values (${B}, 'nome:aluno semente|2016-03-14', 'nome:aluno semente|2016-03-14', 'Aluno Semente', '2016-03-14', '5º A')`,
        '23505',
      ],
      [
        'chave sem o prefixo',
        sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name)
            values (${B}, 'aluno', 'nome:aluno|2016-03-14', 'Aluno Novo', '2016-03-14', '5º A')`,
        '23514',
      ],
      [
        'e-mail com maiúsculas',
        sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name, guardian_email)
            values (${B}, 'ra:1', 'nome:aluno novo|2016-03-14', 'Aluno Novo', '2016-03-14', '5º A', 'Mae@Email.com')`,
        '23514',
      ],
      [
        'nome com espaço nas pontas',
        sql`insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name, birth_date, class_name)
            values (${B}, 'ra:2', 'nome:aluno novo|2016-03-14', ' Aluno Novo', '2016-03-14', '5º A')`,
        '23514',
      ],
      [
        'planilha com mais de 500 linhas',
        sql`insert into institutions.import_batches (institution_id, school_year_id, file_name, row_count, created_by)
            values (${B}, ${semente.B.ano}, 'grande.csv', 501, ${ACTOR.id})`,
        '23514',
      ],
      [
        'salva sem a data',
        sql`insert into institutions.import_batches (institution_id, school_year_id, status, file_name, row_count, created_by)
            values (${B}, ${semente.B.ano}, 'aplicada', 'a.csv', 1, ${ACTOR.id})`,
        '23514',
      ],
      [
        'situação da planilha fora da lista',
        sql`insert into institutions.import_batches (institution_id, school_year_id, status, file_name, row_count, created_by)
            values (${B}, ${semente.B.ano}, 'outra', 'a.csv', 1, ${ACTOR.id})`,
        '23514',
      ],
    ]
    for (const [caso, statement, esperado] of casos)
      expect({ caso, estado: await naEquipe(statement) }).toEqual({ caso, estado: esperado })
    // O histórico pode: a encerrada e a nova aberta do mesmo aluno convivem.
    await withStaff(connection.db, async (tx) => {
      await tx.execute(sql`
        update institutions.class_enrollments set status = 'encerrada', ended_at = now(),
          ended_reason = 'mudou_de_turma', delete_after = '2028-03-14' where id = ${semente.B.matricula}`)
      await tx.execute(sql`
        insert into institutions.class_enrollments (institution_id, class_id, registration_id)
        values (${B}, ${turma}, ${cadastro})`)
    })
    const [contagem] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.class_enrollments where registration_id = ${cadastro}`,
      ),
    )
    expect(contagem?.n).toBe(2)
  })

  test('E3: o fluxo no SQL de verdade: prévia, salvar, ativar, mudar de turma, encerrar, exportar e a virada do ano', async () => {
    const { schools, students, C, gestao, ano, turmas } = await escolaE3('escola-e3-fluxo', {
      capacities: [40, 2],
    })
    const [quinto, sexto] = turmas
    if (!quinto || !sexto) throw new Error('seed')
    const csv = [
      CSV_CABECALHO,
      'Theo Almeida Costa;5º A;14/03/2016;Mariana.Costa@email.com',
      'Sofia Almeida Costa;5 ano a;09/07/2017;mariana.costa@email.com',
      'Caio Nunes;5º A;31/02/2016;',
      'theo almeida costa;5º A;14/03/2016;',
      'Lucas Prado;6º A;30/01/2015;',
      'Yasmin Rocha;6º A;11/05/2015;',
      'Bruno Tavares;6º A;21/08/2016;',
      'Davi Souza;8º A;21/08/2016;',
    ].join('\n')
    const { batch } = await students.preview(C, { fileName: 'alunos.csv', csv }, gestao)
    expect(batch.summary).toEqual({
      ok: 4,
      erro: 1,
      duplicada: 1,
      ja_existe: 0,
      turma_nao_existe: 1,
      turma_cheia: 1,
      sem_vaga: 0,
    })
    expect(batch.seats).toEqual({ contracted: 20, used: 0, reserved: 4, free: 16 })
    // Salvar duas vezes ao mesmo tempo: uma salva, a outra espera e devolve a mesma; nada duplica.
    const [um, dois] = await Promise.all([
      students.apply(C, batch.id, gestao),
      students.apply(C, batch.id, gestao),
    ])
    expect([um.batch.status, dois.batch.status]).toEqual(['aplicada', 'aplicada'])
    expect(dois.batch.summary.ok).toBe(4)
    const contar = async () => {
      const [row] = await withStaff(connection.db, (tx) =>
        tx.execute<{ cadastros: number; matriculas: number; nomes: number }>(sql`
          select (select count(*)::int from institutions.learner_registrations where institution_id = ${C}) as cadastros,
                 (select count(*)::int from institutions.class_enrollments where institution_id = ${C}) as matriculas,
                 (select count(*)::int from institutions.import_batches b, jsonb_array_elements(b.rows) r
                   where b.institution_id = ${C} and r->>'fullName' is not null) as nomes`),
      )
      return row
    }
    // As linhas da planilha salva não guardam mais nome nenhum.
    expect(await contar()).toEqual({ cadastros: 4, matriculas: 4, nomes: 0 })
    // A mesma planilha de novo: os quatro já estão; nada duplica.
    const deNovo = await students.preview(C, { csv }, gestao)
    expect(deNovo.batch.summary).toMatchObject({ ok: 0, ja_existe: 4 })
    await students.discard(C, deNovo.batch.id, gestao)
    // Os alunos (G9), ativar e as contas do G5.
    const lista = await students.students(C, gestao)
    expect(
      lista.students.map((s) => [s.fullName, s.enrollment?.className, s.guardianEmail]),
    ).toEqual([
      ['Lucas Prado', '6º ano A', null],
      ['Sofia Almeida Costa', '5º ano A', 'mariana.costa@email.com'],
      ['Theo Almeida Costa', '5º ano A', 'mariana.costa@email.com'],
      ['Yasmin Rocha', '6º ano A', null],
    ])
    const theo = lista.students.find((s) => s.fullName === 'Theo Almeida Costa')
    const lucas = lista.students.find((s) => s.fullName === 'Lucas Prado')
    if (!theo?.enrollment || !lucas?.enrollment) throw new Error('seed')
    await students.activate(C, theo.enrollment.id, gestao)
    await students.activate(C, lucas.enrollment.id, gestao)
    expect((await schools.contract(C, gestao)).contract).toMatchObject({
      seatsUsed: 2,
      seatsReserved: 2,
      seatsFree: 16,
    })
    // O 6º A está cheio: o Theo não entra; o Lucas vai para o 5º A e continua ativo.
    const cheia = await erroDe(() => students.move(C, theo.enrollment?.id ?? '', sexto.id, gestao))
    expect((cheia as SchoolCapacityError).kind).toBe('class')
    const mudou = (await students.move(C, lucas.enrollment.id, quinto.id, gestao)).student
    expect(mudou.enrollment).toMatchObject({ classId: quinto.id, status: 'ativa' })
    const hoje = saoPauloDayKey(new Date())
    const em90 = new Date(Date.parse(`${hoje}T00:00:00Z`) + 90 * 86_400_000)
      .toISOString()
      .slice(0, 10)
    const [antiga] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; ended_reason: string; delete_after: string }>(sql`
        select status, ended_reason, delete_after::text from institutions.class_enrollments
        where id = ${lucas.enrollment?.id}`),
    )
    expect(antiga).toEqual({
      status: 'encerrada',
      ended_reason: 'mudou_de_turma',
      delete_after: em90,
    })
    // Encerrar a matrícula do Theo libera a vaga na hora e arquiva o cadastro.
    const saiu = (await students.end(C, theo.enrollment.id, gestao)).student
    expect(saiu).toMatchObject({
      status: 'arquivada',
      enrollment: { status: 'encerrada', endedReason: 'saiu_da_escola', deleteAfter: em90 },
    })
    expect((await schools.unit(C, gestao)).seats).toEqual({
      contracted: 20,
      used: 1,
      reserved: 2,
      free: 17,
    })
    // A turma com alunos não encerra; a planilha das turmas sai antes de encerrar o ano.
    expect(
      ((await erroDe(() => schools.closeClass(C, quinto.id, gestao))) as Error).message,
    ).toContain('ainda tem alunos')
    const exportada = await students.exportYear(C, ano.id, gestao)
    // O cabeçalho, as cinco matrículas (a do Lucas antes e depois de mudar) e o fim da última linha.
    expect(exportada.csv.split('\r\n').length).toBe(1 + 5 + 1)
    expect(exportada.csv).toContain(
      '5º ano A;Theo Almeida Costa;14/03/2016;mariana.costa@email.com;Encerrada',
    )
    // A virada: encerrar o ano encerra as matrículas abertas (fim do ano, 90 dias) e arquiva.
    await schools.updateYear(C, ano.id, { status: 'encerrado' }, gestao)
    const depois = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; ended_reason: string; delete_after: string }>(sql`
        select status, ended_reason, delete_after::text from institutions.class_enrollments
        where institution_id = ${C} order by created_at, id`),
    )
    expect(depois.filter((e) => e.ended_reason === 'fim_do_ano').length).toBe(3)
    expect(depois.every((e) => e.status === 'encerrada' && e.delete_after === em90)).toBe(true)
    expect((await students.students(C, gestao)).counts).toEqual({
      solicitada: 0,
      ativa: 0,
      arquivada: 4,
    })
    // O ano seguinte: a planilha volta o Theo para o mesmo cadastro.
    const proximo = await schools.createYear(
      C,
      { label: '2028', startsOn: '2028-02-01', endsOn: '2028-12-15', status: 'ativo' },
      gestao,
    )
    await schools.createClass(
      C,
      { schoolYearId: proximo.id, name: '6º ano B', grade: 'ef6', shift: 'manha' },
      gestao,
    )
    const volta = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nTheo Almeida Costa;6º B;14/03/2016;` },
      gestao,
    )
    expect(volta.batch.rows[0]).toMatchObject({
      outcome: 'ok',
      registrationId: theo.registrationId,
    })
    await students.apply(C, volta.batch.id, gestao)
    expect(await contar()).toEqual({ cadastros: 4, matriculas: 6, nomes: 0 })
  })

  test('E3: as corridas com a trava de verdade: o último lugar da turma e a última vaga do contrato', async () => {
    const { students, admin, C, gestao, contrato, turmas } = await escolaE3('escola-e3-corrida', {
      seats: 21,
      capacities: [1, 40],
    })
    const [unica, grande] = turmas
    if (!unica || !grande) throw new Error('seed')
    // Duas planilhas, cada uma com um aluno para a turma de um lugar, salvas ao mesmo tempo.
    const primeira = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nAna Lima;5º A;01/01/2016;` },
      gestao,
    )
    const segunda = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nBia Lima;5º A;02/01/2016;` },
      gestao,
    )
    expect([primeira.batch.summary.ok, segunda.batch.summary.ok]).toEqual([1, 1])
    const salvas = await Promise.all([
      students.apply(C, primeira.batch.id, gestao),
      students.apply(C, segunda.batch.id, gestao),
    ])
    expect(salvas.map((r) => r.batch.rows[0]?.outcome).sort()).toEqual(['ok', 'turma_cheia'])
    const [naTurma] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.class_enrollments where class_id = ${unica.id}`,
      ),
    )
    expect(naTurma?.n).toBe(1)
    // 18 ativas e três solicitadas ocupam as 21 vagas (a solicitada guarda o lugar). Baixar o
    // contrato para 20 é recusado (revisão da E3: nunca abaixo das ativas mais as solicitadas). O
    // contrato que já estava abaixo (dado de antes da regra, gravado direto) mostra a trava da
    // ativação: a da turma de um lugar ativa (19) e as outras duas, ao mesmo tempo, disputam a
    // última vaga; só uma cabe.
    await ativas(C, grande.id, 18)
    const terceira = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nCris Lima;6º A;03/01/2016;\nDuda Lima;6º A;04/01/2016;` },
      gestao,
    )
    expect((await students.apply(C, terceira.batch.id, gestao)).batch.summary.ok).toBe(2)
    expect(
      await erroDe(() => admin.updateContract(C, contrato.id, { seats: 20 }, ACTOR)),
    ).toBeInstanceOf(SchoolConflictError)
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.contracts set seats = 20 where id = ${contrato.id}`),
    )
    const daTurmaUnica = (await students.students(C, gestao, { classId: unica.id })).students[0]
    await students.activate(C, daTurmaUnica?.enrollment?.id ?? '', gestao)
    const solicitadas = (await students.students(C, gestao, { status: 'solicitada' })).students
    expect(solicitadas).toHaveLength(2)
    const corrida = await Promise.allSettled(
      solicitadas.map((s) => students.activate(C, s.enrollment?.id ?? '', gestao)),
    )
    expect(corrida.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const negada = corrida.find((r) => r.status === 'rejected') as PromiseRejectedResult
    expect((negada.reason as SchoolCapacityError).kind).toBe('seats')
    const [ativasAgora] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.class_enrollments where institution_id = ${C} and status = 'ativa'`,
      ),
    )
    expect(ativasAgora?.n).toBe(20)
  })

  test('E3: baixar as vagas do contrato espera a ativação no meio e confere as ativas que ela gravou', async () => {
    const { admin, C, contrato, turmas } = await escolaE3('escola-e3-vagas', { seats: 21 })
    const [turma] = turmas
    if (!turma) throw new Error('seed')
    await ativas(C, turma.id, 20)
    // Outra transação pega a trava das vagas (como a ativação) e grava a 21ª ativa, sem confirmar.
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const outra = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`select pg_advisory_xact_lock(hashtextextended(${`institutions:seats:${C}`}, 0))`
      const [r] = await tx<{ id: string }[]>`
        insert into institutions.learner_registrations (institution_id, stable_key, name_key,
          full_name, birth_date, class_name, status)
        values (${C}, 'ra:21', 'nome:aluno 21|2016-01-01', 'Aluno 21', '2016-01-01', '5º A', 'matriculada')
        returning id`
      await tx`
        insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, activated_at)
        values (${C}, ${turma.id}, ${r?.id ?? ''}, 'ativa', now())`
      pronta()
      await solto
    })
    await Promise.race([travada, outra])
    // Baixar para 20 vagas: a mudança do contrato pega a trava das vagas e espera; depois vê 21 ativas.
    const baixando = erroDe(() => admin.updateContract(C, contrato.id, { seats: 20 }, ACTOR))
    await esperandoTrava()
    soltar()
    await outra
    const erro = await baixando
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toContain('matrícula ativa')
    const [vagas] = await withStaff(connection.db, (tx) =>
      tx.execute<{ seats: number }>(
        sql`select seats from institutions.contracts where id = ${contrato.id}`,
      ),
    )
    expect(vagas?.seats).toBe(21)
  })

  test('E3: salvar a planilha enquanto o ano é encerrado espera e é recusado', async () => {
    const { students, C, gestao, ano } = await escolaE3('escola-e3-ano')
    const { batch } = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nAna Lima;5º A;01/01/2016;` },
      gestao,
    )
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const outra = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`update institutions.school_years set status = 'encerrado' where id = ${ano.id}`
      pronta()
      await solto
    })
    await Promise.race([travada, outra])
    const salvando = erroDe(() => students.apply(C, batch.id, gestao))
    await esperandoTrava()
    soltar()
    await outra
    const erro = await salvando
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toBe('Este ano letivo já foi encerrado.')
    const [nada] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.class_enrollments where institution_id = ${C}`,
      ),
    )
    expect(nada?.n).toBe(0)
  })

  test('E3: mudar de turma enquanto o ano é encerrado espera e não trava (turmas antes das matrículas)', async () => {
    const { students, C, gestao, ano, turmas } = await escolaE3('escola-e3-virada', {
      capacities: [40, 40],
    })
    const [origem, alvo] = turmas
    if (!origem || !alvo) throw new Error('seed')
    const { batch } = await students.preview(
      C,
      { csv: `${CSV_CABECALHO}\nAna Lima;5º A;01/01/2016;` },
      gestao,
    )
    await students.apply(C, batch.id, gestao)
    const [ana] = (await students.students(C, gestao)).students
    const matricula = ana?.enrollment?.id ?? ''
    // Outra transação encerra o ano como o serviço: primeiro as turmas (segura), depois as matrículas.
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const outra = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`update institutions.classes set status = 'encerrada', ended_at = now() where school_year_id = ${ano.id}`
      pronta()
      await solto
      await tx`
        update institutions.class_enrollments set status = 'encerrada', ended_at = now(),
          ended_reason = 'fim_do_ano', delete_after = current_date + 90
        where institution_id = ${C} and status in ('solicitada', 'ativa')`
    })
    await Promise.race([travada, outra])
    // Mudar de turma trava a turma nova antes da matrícula: espera o ano, sem segurar a matrícula
    // que o ano vai encerrar (na ordem contrária, as duas se travariam e o banco derrubaria uma).
    const mudando = erroDe(() => students.move(C, matricula, alvo.id, gestao))
    await esperandoTrava()
    soltar()
    await outra
    const erro = await mudando
    // Depois da espera, a matrícula já foi encerrada pelo fim do ano: 409 com a frase, sem 40P01.
    expect(erro).toBeInstanceOf(SchoolConflictError)
    expect((erro as Error).message).toBe('Esta matrícula já foi encerrada.')
    const [depois] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number; reason: string }>(sql`
        select count(*)::int as n, max(ended_reason) as reason
        from institutions.class_enrollments where institution_id = ${C}`),
    )
    expect(depois).toEqual({ n: 1, reason: 'fim_do_ano' })
    expect(origem.id).not.toBe(alvo.id)
  })

  test('E3 (revisão): o cadastro repetido, o número que corrige, a turma do cadastro, as vagas com as solicitadas e as páginas', async () => {
    const { students, admin, C, gestao, contrato, turmas } = await escolaE3('escola-e3-revisao', {
      seats: 25,
      capacities: [40, 40],
    })
    const [quinto, sexto] = turmas
    if (!quinto || !sexto) throw new Error('seed')
    const COM_NUMERO = 'nome;turma;nascimento;e-mail do responsável;matrícula'
    const entrar = async (linhas: string[]) => {
      const { batch } = await students.preview(
        C,
        { csv: [COM_NUMERO, ...linhas].join('\n') },
        gestao,
      )
      return (await students.apply(C, batch.id, gestao)).batch
    }
    // O Theo entra sem número e o 77 com número; os dois saem.
    await entrar(['Theo Almeida Costa;5º A;14/03/2016;;', 'Caio Nunes;5º A;03/02/2016;;77'])
    for (const aluno of (await students.students(C, gestao)).students)
      await students.end(C, aluno.enrollment?.id ?? '', gestao)
    // Dois números para o Theo (que não tinha): só a primeira linha entra; salvar não dá 409.
    // O 77 volta com o nome e o nascimento corrigidos pela secretaria.
    const salva = await entrar([
      'Theo Almeida Costa;5º A;14/03/2016;;101',
      'Theo Almeida Costa;5º A;14/03/2016;;102',
      'Caio Nunes da Silva;5º A;04/02/2016;;77',
    ])
    expect(salva.rows.map((r) => r.outcome)).toEqual(['ok', 'duplicada', 'ok'])
    const cadastros = await withStaff(connection.db, (tx) =>
      tx.execute<{
        stable_key: string
        full_name: string
        birth_date: string
        name_key: string
      }>(sql`
        select stable_key, full_name, birth_date::text, name_key from institutions.learner_registrations
        where institution_id = ${C} order by stable_key`),
    )
    expect([...cadastros]).toEqual([
      {
        stable_key: 'ra:101',
        full_name: 'Theo Almeida Costa',
        birth_date: '2016-03-14',
        name_key: 'nome:theo almeida costa|2016-03-14',
      },
      {
        stable_key: 'ra:77',
        full_name: 'Caio Nunes da Silva',
        birth_date: '2016-02-04',
        name_key: 'nome:caio nunes da silva|2016-02-04',
      },
    ])
    // Mudar de turma leva o cadastro junto (class_id e class_name), na mesma transação.
    const theo = (await students.students(C, gestao)).students.find(
      (s) => s.fullName === 'Theo Almeida Costa',
    )
    await students.move(C, theo?.enrollment?.id ?? '', sexto.id, gestao)
    const [turmaDoCadastro] = await withStaff(connection.db, (tx) =>
      tx.execute<{ class_id: string; class_name: string }>(sql`
        select class_id, class_name from institutions.learner_registrations where id = ${theo?.registrationId}`),
    )
    expect(turmaDoCadastro).toEqual({ class_id: sexto.id, class_name: '6º ano A' })
    // 21 ativas e as 2 solicitadas: 23. Baixar para 22 é recusado (só as ativas caberiam); 23 cabe.
    await ativas(C, quinto.id, 21)
    const baixar = await erroDe(() => admin.updateContract(C, contrato.id, { seats: 22 }, ACTOR))
    expect(baixar).toBeInstanceOf(SchoolConflictError)
    expect((baixar as Error).message).toContain('esperando o acesso')
    expect((await admin.updateContract(C, contrato.id, { seats: 23 }, ACTOR)).seats).toBe(23)
    // As páginas no SQL de verdade: 23 alunos abertos, de 5 em 5, sem repetir nem pular. Dois deles
    // passam a ter o mesmo nome: o empate sai pelo id, na mesma ordem do `order by`.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.learner_registrations set full_name = 'Aluno Igual'
        where institution_id = ${C} and stable_key in ('ra:9000', 'ra:9001')`),
    )
    const vistos: string[] = []
    let cursor: string | undefined
    for (let i = 0; i < 10; i++) {
      const page = await students.students(C, gestao, { limit: '5', cursor })
      vistos.push(...page.students.map((s) => s.registrationId))
      if (!page.nextCursor) break
      cursor = page.nextCursor
    }
    const todos = (await students.students(C, gestao, { limit: '500' })).students
    expect(todos).toHaveLength(23)
    expect(vistos).toEqual(todos.map((s) => s.registrationId))
    expect(new Set(vistos).size).toBe(23)
    // A impressão dos escolhidos (revisão do E5): o aluno do fim da lista, pelo id da matrícula.
    const repoC = new DrizzleSchoolTenantRepository(connection.db, C)
    const lerC = async (filter: SchoolStudentsFilter, limit: number) => {
      const lido = await repoC.run(null, (tx) => tx.students(filter, { after: null, limit }))
      if (!lido.ok) throw new Error('leitura recusada')
      return lido.value
    }
    const ultimo = (await lerC({ status: 'ativa' }, 500)).at(-1)?.enrollment
    expect(ultimo?.status).toBe('ativa')
    const escolhidos = await lerC(
      { classId: ultimo?.classId, status: 'ativa', enrollmentIds: [ultimo?.id ?? ''] },
      2,
    )
    expect(escolhidos.map((r) => r.enrollment?.id)).toEqual([ultimo?.id])
    expect(await lerC({ status: 'ativa', enrollmentIds: [] }, 2)).toEqual([])
  })

  test('E3 (revisão): a prévia esquecida passa de 7 dias e perde os dados, no espaço e no ciclo da equipe', async () => {
    const { students, C, gestao } = await escolaE3('escola-e3-previa-velha')
    const outra = await escolaE3('escola-e3-previa-velha-2')
    const csv = `${CSV_CABECALHO}\nAna Lima;5º A;01/01/2016;mae@email.com`
    const velha = (await students.preview(C, { csv }, gestao)).batch
    const nova = (await students.preview(C, { csv }, gestao)).batch
    const daOutra = (await outra.students.preview(outra.C, { csv }, outra.gestao)).batch
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.import_batches set created_at = now() - interval '8 days'
        where id in (${velha.id}, ${daOutra.id})`),
    )
    const linhas = (id: string) =>
      withStaff(connection.db, async (tx) => {
        const [row] = await tx.execute<{ status: string; rows: string }>(
          sql`select status, rows::text as rows from institutions.import_batches where id = ${id}`,
        )
        return row
          ? { status: row.status, rows: JSON.parse(row.rows) as Record<string, unknown>[] }
          : null
      })
    // Qualquer pedido da planilha da escola descarta as dela: a velha perde os dados, a nova fica.
    expect((await students.batch(C, velha.id, gestao)).batch.status).toBe('descartada')
    expect(await linhas(velha.id)).toEqual({
      status: 'descartada',
      rows: [
        expect.objectContaining({
          line: 2,
          outcome: 'ok',
          fullName: null,
          className: null,
          birthDate: null,
          birthDateText: null,
          guardianEmail: null,
          stableKey: null,
          nameKey: null,
        }),
      ],
    })
    expect((await linhas(nova.id))?.status).toBe('previa')
    expect((await linhas(nova.id))?.rows[0]?.fullName).toBe('Ana Lima')
    // A da outra escola não é alcançada pelo espaço de C; o ciclo da equipe descarta.
    expect((await linhas(daOutra.id))?.status).toBe('previa')
    const equipe = new DrizzleSchoolStaffRepository(connection.db)
    const corte = new Date(Date.now() - 7 * 86_400_000)
    expect(await equipe.expireImportPreviews(corte)).toBeGreaterThanOrEqual(1)
    expect(await linhas(daOutra.id)).toMatchObject({
      status: 'descartada',
      rows: [expect.objectContaining({ fullName: null, guardianEmail: null })],
    })
    expect((await linhas(nova.id))?.status).toBe('previa')
    // A descartada pelo prazo não salva mais.
    const erro = await erroDe(() => students.apply(C, velha.id, gestao))
    expect((erro as Error).message).toContain('descartada')
    // A prévia travada por quem salva agora fica para depois (skip locked): ninguém espera.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.import_batches set created_at = now() - interval '8 days'
        where id = ${nova.id}`),
    )
    let soltar = () => {}
    const solto = new Promise<void>((resolve) => {
      soltar = resolve
    })
    let pronta = () => {}
    const travada = new Promise<void>((resolve) => {
      pronta = resolve
    })
    const segurando = connection.sql.begin(async (tx) => {
      await tx.unsafe(`set local role ${STAFF_ROLE}`)
      await tx`select id from institutions.import_batches where id = ${nova.id} for update`
      pronta()
      await solto
    })
    await Promise.race([travada, segurando])
    expect(await equipe.expireImportPreviews(corte)).toBe(0)
    soltar()
    await segurando
    expect(await equipe.expireImportPreviews(corte)).toBe(1)
    expect((await linhas(nova.id))?.status).toBe('descartada')
  })

  test('E3: prova por mutação: abrir a política das matrículas deixa B ler a matrícula de A', async () => {
    const lerDeA = () =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute<{ n: number }>(
          sql`select count(*)::int as n from institutions.class_enrollments where institution_id = ${A}`,
        ),
      )
    expect((await lerDeA())[0]?.n).toBe(0)
    let visto = -1
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe(
          'alter policy class_enrollments_tenant_isolation on institutions.class_enrollments using (true)',
        )
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows =
          await tx`select count(*)::int as n from institutions.class_enrollments where institution_id = ${A}`
        visto = Number(rows[0]?.n ?? -1)
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(visto).toBe(1)
    expect((await lerDeA())[0]?.n).toBe(0)
  })
  // ── E4: a atividade da escola, os recados e a aula em sala ──────────────────────────────────

  test('E4: no papel de B, a atividade, quem recebe, a instrução, os recados e a aula de A não são lidos, gravados nem mudados', async () => {
    const repoB = new DrizzleSchoolActivitiesTenantRepository(connection.db, B)
    const lido = await repoB.run(null, async (tx) => ({
      atividadeDeA: await tx.findActivity(semente.A.atividade ?? ''),
      lista: (
        await tx.listActivities({ classIds: null, state: 'abertas' }, { after: null, limit: 50 })
      ).map((a) => a.id),
      recebidos: await tx.activityStudents(semente.A.atividade ?? ''),
      recebidasPeloAlunoDeA: await tx.receivedActivities([semente.A.matricula ?? ''], 50),
      recebidasPeloAlunoDeB: (await tx.receivedActivities([semente.B.matricula ?? ''], 50)).map(
        (r) => [r.activity.id, r.enrollmentId],
      ),
      instrucoes: await tx.instructions(semente.A.atividade ?? ''),
      conversa: await tx.threadOf(semente.A.atividade ?? '', semente.A.matricula ?? ''),
      recados: await tx.messages(semente.A.conversa ?? '', { before: null, limit: 50 }),
      aula: await tx.findSession(semente.A.aula ?? ''),
      aulaDaTurma: await tx.openSessionOf(semente.A.turma ?? ''),
      lidos: await tx.markRead(semente.A.conversa ?? '', 'aluno', new Date()),
      mudou: await tx.updateActivity(semente.A.atividade ?? '', ['ativa'], {
        mayContinueAtHome: true,
      }),
      fechou: await tx.updateSession(semente.A.aula ?? '', {
        closed: { at: new Date(), by: PROF_SEMENTE_B },
      }),
    }))
    expect(lido).toEqual({
      ok: true,
      value: {
        atividadeDeA: null,
        lista: [semente.B.atividade],
        recebidos: [],
        recebidasPeloAlunoDeA: [],
        recebidasPeloAlunoDeB: [[semente.B.atividade, semente.B.matricula]],
        instrucoes: [],
        conversa: null,
        recados: [],
        aula: null,
        aulaDaTurma: null,
        lidos: 0,
        mudou: null,
        fechou: null,
      },
    })
    // Gravar com o institution_id de A: a política (WITH CHECK) recusa.
    for (const statement of [
      sql`insert into institutions.assignment_students (assignment_id, institution_id,
            class_enrollment_id, content_revision_id, instruction_version, added_by)
          values (${semente.A.atividade}, ${A}, ${semente.A.matricula}, ${REVISAO}, 1, ${PROF_SEMENTE_B})`,
      sql`insert into institutions.assignment_instructions (assignment_id, institution_id, version, body, created_by)
          values (${semente.A.atividade}, ${A}, 2, 'Intrusa', ${PROF_SEMENTE_B})`,
      sql`insert into institutions.assignment_threads (institution_id, assignment_id, class_enrollment_id)
          values (${A}, ${semente.A.atividade}, ${semente.A.matricula})`,
      sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body)
          values (${A}, ${semente.A.conversa}, 'professor', ${PROF_SEMENTE_B}, 'Intruso')`,
      sql`insert into institutions.class_sessions (institution_id, class_id, opened_by, closes_at)
          values (${A}, ${semente.A.turma}, ${PROF_SEMENTE_B}, now() + interval '1 hour')`,
      sql`update institutions.class_sessions set institution_id = ${A} where id = ${semente.B.aula}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // Com o institution_id de B, apontando para as linhas de A: as FKs compostas recusam.
    for (const statement of [
      sql`insert into institutions.assignment_students (assignment_id, institution_id,
            class_enrollment_id, content_revision_id, instruction_version, added_by)
          values (${semente.A.atividade}, ${B}, ${semente.B.matricula}, ${REVISAO}, 1, ${PROF_SEMENTE_B})`,
      sql`insert into institutions.assignment_students (assignment_id, institution_id,
            class_enrollment_id, content_revision_id, instruction_version, added_by)
          values (${semente.B.atividade}, ${B}, ${semente.A.matricula}, ${REVISAO}, 1, ${PROF_SEMENTE_B})`,
      sql`insert into institutions.assignment_instructions (assignment_id, institution_id, version, body, created_by)
          values (${semente.A.atividade}, ${B}, 2, 'Intrusa', ${PROF_SEMENTE_B})`,
      sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body)
          values (${B}, ${semente.A.conversa}, 'professor', ${PROF_SEMENTE_B}, 'Intruso')`,
      // Encerrada: o único da aula aberta (que viria antes da FK) não entra na conta.
      sql`insert into institutions.class_sessions (institution_id, class_id, opened_by, closes_at, closed_at)
          values (${B}, ${semente.A.turma}, ${PROF_SEMENTE_B}, now() + interval '1 hour', now())`,
      sql`insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
            class_id, content_kind, content_ref_id, content_revision_id, content_title, content_parent_id,
            content_parent_title, audience)
          values (${B}, 'tarefa', 'rascunho', ${PROF_SEMENTE_B}, 'professor', ${semente.A.turma},
            'jornada_aula', ${AULA}, ${REVISAO}, 'Intrusa', ${CURSO}, 'Curso', 'turma')`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('23503')
    // A conversa de B na atividade de A (a FK de quem recebeu), também pelo papel da equipe.
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.assignment_threads (institution_id, assignment_id, class_enrollment_id)
            values (${B}, ${semente.A.atividade}, ${semente.B.matricula})`),
        ),
      ),
    ).toBe('23503')
    // Atualizar as linhas de A no papel de B não alcança nenhuma.
    for (const statement of [
      sql`update institutions.assignment_students set seen_instruction_version = 1, first_opened_at = now()
          where institution_id = ${A} returning id`,
      sql`update institutions.assignment_messages set read_by_student_at = now() where institution_id = ${A} returning id`,
      sql`update institutions.class_sessions set zappy_window = true where institution_id = ${A} returning id`,
      sql`update institutions.assignments set may_continue_at_home = true where id = ${semente.A.atividade} returning id`,
    ]) {
      const rows = await withInstitution(connection.db, B, (tx) => tx.execute(statement))
      expect(rows.length).toBe(0)
    }
    // A porta do sistema da rota interna filtra pela escola pedida.
    const system = new DrizzleSchoolActivitiesSystemRepository(connection.db)
    expect(await system.classSessionStatus(B, { classId: semente.A.turma ?? '' })).toBeNull()
    expect(
      (await system.classSessionStatus(A, { classId: semente.A.turma ?? '' }))?.session?.id,
    ).toBe(semente.A.aula)
    // A, intacta.
    const [daA] = await withStaff(connection.db, (tx) =>
      tx.execute<{ casa: boolean; lido: string | null; zappy: boolean }>(sql`
        select a.may_continue_at_home as casa, m.read_by_student_at as lido, s.zappy_window as zappy
        from institutions.assignments a, institutions.assignment_messages m, institutions.class_sessions s
        where a.id = ${semente.A.atividade} and m.id = ${semente.A.recado} and s.id = ${semente.A.aula}`),
    )
    expect(daA).toEqual({ casa: false, lido: null, zappy: false })
  })

  test('E4: o espaço não apaga nada e não muda o texto do recado, a instrução nem a conversa', async () => {
    for (const statement of [
      sql`delete from institutions.assignment_students where institution_id = ${B}`,
      sql`delete from institutions.assignment_instructions where institution_id = ${B}`,
      sql`delete from institutions.assignment_threads where institution_id = ${B}`,
      sql`delete from institutions.assignment_messages where institution_id = ${B}`,
      sql`delete from institutions.class_sessions where institution_id = ${B}`,
      sql`update institutions.assignment_messages set body = 'Outro texto' where institution_id = ${B}`,
      sql`update institutions.assignment_messages set author_user_id = ${PROF_SEMENTE_A} where institution_id = ${B}`,
      sql`update institutions.assignment_instructions set body = 'Outra' where institution_id = ${B}`,
      sql`update institutions.assignment_threads set class_enrollment_id = ${semente.B.matricula} where institution_id = ${B}`,
      // Revisão: em quem recebeu, a revisão presa, a versão de quando recebeu e o "entrou depois"
      // nunca mudam (a permissão é só das duas colunas da versão vista).
      sql`update institutions.assignment_students set content_revision_id = ${randomUUID()} where institution_id = ${B}`,
      sql`update institutions.assignment_students set instruction_version = 7 where institution_id = ${B}`,
      sql`update institutions.assignment_students set late_join = true where institution_id = ${B}`,
      sql`update institutions.assignment_students set class_enrollment_id = ${semente.B.matricula} where institution_id = ${B}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // Só as colunas de leitura mudam: o aluno leu o recado da professora.
    const lidos = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.assignment_messages set read_by_student_at = now() where institution_id = ${B} returning id`,
      ),
    )
    expect(lidos.length).toBe(1)
    // E em quem recebeu, só a versão vista: o aluno abriu a atividade.
    const abertos = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.assignment_students set seen_instruction_version = 1, first_opened_at = now()
            where institution_id = ${B} returning id`,
      ),
    )
    expect(abertos.length).toBe(1)
    const [recebido] = await withStaff(connection.db, (tx) =>
      tx.execute<{ revisao: string; versao: number; depois: boolean }>(sql`
        select content_revision_id as revisao, instruction_version as versao, late_join as depois
        from institutions.assignment_students where id = ${semente.B.recebido}`),
    )
    expect(recebido).toEqual({ revisao: REVISAO, versao: 1, depois: false })
  })

  test('E4: as regras do banco: a tarefa antiga e a atividade da turma não se misturam, os CHECKs e os únicos', async () => {
    const turma = semente.A.turma
    const atividade = semente.A.atividade
    const naEquipe = (statement: ReturnType<typeof sql>) =>
      sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
    const casos: [ReturnType<typeof sql>, string][] = [
      // A atividade da turma sem o conteúdo.
      [
        sql`insert into institutions.assignments (institution_id, kind, created_by, created_by_role, class_id, audience)
            values (${A}, 'tarefa', ${ACTOR.id}, 'gestao', ${turma}, 'turma')`,
        '23514',
      ],
      // O plano combinado não vira atividade da turma.
      [
        sql`insert into institutions.assignments (institution_id, kind, created_by, created_by_role, class_id,
              content_kind, content_ref_id, content_revision_id, content_title, content_parent_id,
              content_parent_title, audience, plan_profile_id)
            values (${A}, 'plano', ${ACTOR.id}, 'gestao', ${turma}, 'jornada_aula', ${AULA}, ${REVISAO},
              'Aula', ${CURSO}, 'Curso', 'turma', ${PERFIL_SEMENTE_A})`,
        '23514',
      ],
      // A atividade da turma não leva o retrato do conjunto.
      [
        sql`insert into institutions.assignments (institution_id, kind, created_by, created_by_role, class_id,
              content_kind, content_ref_id, content_revision_id, content_title, content_parent_id,
              content_parent_title, audience, lesson_set_id, lesson_set_title, course_id, course_title,
              lesson_ids, lessons)
            values (${A}, 'tarefa', ${ACTOR.id}, 'gestao', ${turma}, 'jornada_aula', ${AULA}, ${REVISAO},
              'Aula', ${CURSO}, 'Curso', 'turma', ${CONJUNTO}, 'Conjunto', ${CURSO}, 'Curso',
              array[${AULA}]::uuid[], ${lessons}::jsonb)`,
        '23514',
      ],
      // A tarefa antiga sem o conjunto, ou com a instrução da atividade.
      [
        sql`insert into institutions.assignments (institution_id, kind, created_by, created_by_role)
            values (${A}, 'tarefa', ${ACTOR.id}, 'gestao')`,
        '23514',
      ],
      [
        sql`insert into institutions.assignments (institution_id, kind, created_by, created_by_role,
              lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons, instruction_version)
            values (${A}, 'tarefa', ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Conjunto', ${CURSO}, 'Curso',
              array[${AULA}]::uuid[], ${lessons}::jsonb, 1)`,
        '23514',
      ],
      // Os escolhidos só no rascunho; o conteúdo de outro tipo.
      [
        sql`update institutions.assignments set draft_enrollment_ids = array[${semente.A.matricula}]::uuid[]
            where id = ${atividade}`,
        '23514',
      ],
      [
        sql`update institutions.assignments set content_kind = 'curso' where id = ${atividade}`,
        '23514',
      ],
      // Quem recebe: uma vez por atividade; a versão vista com a data.
      [
        sql`insert into institutions.assignment_students (assignment_id, institution_id,
              class_enrollment_id, content_revision_id, instruction_version, added_by)
            values (${atividade}, ${A}, ${semente.A.matricula}, ${REVISAO}, 1, ${ACTOR.id})`,
        '23505',
      ],
      [
        sql`update institutions.assignment_students set seen_instruction_version = 1 where id = ${semente.A.recebido}`,
        '23514',
      ],
      // A instrução: versão de 1 em diante, sem repetir, até 2.000 caracteres.
      [
        sql`insert into institutions.assignment_instructions (assignment_id, institution_id, version, body, created_by)
            values (${atividade}, ${A}, 1, 'Repetida', ${ACTOR.id})`,
        '23505',
      ],
      [
        sql`insert into institutions.assignment_instructions (assignment_id, institution_id, version, body, created_by)
            values (${atividade}, ${A}, 0, 'Zero', ${ACTOR.id})`,
        '23514',
      ],
      [
        sql`insert into institutions.assignment_instructions (assignment_id, institution_id, version, body, created_by)
            values (${atividade}, ${A}, 2, ${'x'.repeat(2001)}, ${ACTOR.id})`,
        '23514',
      ],
      // Uma conversa por atividade e aluno.
      [
        sql`insert into institutions.assignment_threads (institution_id, assignment_id, class_enrollment_id)
            values (${A}, ${atividade}, ${semente.A.matricula})`,
        '23505',
      ],
      // O recado: até 2.000 caracteres, não vazio, só professora ou aluno, e a leitura do outro lado.
      [
        sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body)
            values (${A}, ${semente.A.conversa}, 'aluno', ${PERFIL_SEMENTE_A}, ${'x'.repeat(2001)})`,
        '23514',
      ],
      [
        sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body)
            values (${A}, ${semente.A.conversa}, 'aluno', ${PERFIL_SEMENTE_A}, '')`,
        '23514',
      ],
      [
        sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body)
            values (${A}, ${semente.A.conversa}, 'familia', ${FAMILIA_A}, 'Oi')`,
        '23514',
      ],
      [
        sql`update institutions.assignment_messages set read_by_teacher_at = now() where id = ${semente.A.recado}`,
        '23514',
      ],
      // A aula em sala: uma aberta por turma, até 4 horas, e a janela desligada no fim.
      [
        sql`insert into institutions.class_sessions (institution_id, class_id, opened_by, closes_at)
            values (${A}, ${turma}, ${ACTOR.id}, now() + interval '1 hour')`,
        '23505',
      ],
      [
        sql`insert into institutions.class_sessions (institution_id, class_id, opened_by, closes_at, closed_at)
            values (${A}, ${turma}, ${ACTOR.id}, now() + interval '5 hours', now())`,
        '23514',
      ],
      [
        sql`update institutions.class_sessions set closed_at = now(), zappy_window = true where id = ${semente.A.aula}`,
        '23514',
      ],
    ]
    for (const [statement, code] of casos)
      expect({ code: await naEquipe(statement) }).toEqual({ code })
  })

  /** A escola do E4: a do E3 com a professora do 5º e do 6º, alunos e a Biblioteca só no 5º. */
  async function escolaE4(slug: string) {
    const base = await escolaE3(slug, { capacities: [40, 40] })
    const [quinto, sexto] = base.turmas
    if (!quinto || !sexto) throw new Error('seed')
    const PAULA = randomUUID()
    await aceita(base.C, PAULA, 'professor', 'Paula')
    await withStaff(connection.db, async (tx) => {
      await tx.execute(
        sql`update institutions.classes set grade = 'ef6', name = '6º ano A' where id = ${sexto.id}`,
      )
      await tx.execute(sql`
        insert into institutions.class_teachers (class_id, institution_id, user_id)
        values (${quinto.id}, ${base.C}, ${PAULA}), (${sexto.id}, ${base.C}, ${PAULA})`)
      await tx.execute(sql`
        insert into institutions.contract_modules (contract_id, institution_id, module, class_ids)
        values (${base.contrato.id}, ${base.C}, 'biblioteca_escolar', ${JSON.stringify([quinto.id])}::jsonb)`)
    })
    await ativas(base.C, quinto.id, 2)
    const PERFIL = randomUUID()
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.class_enrollments set profile_id = ${PERFIL}
        where id = (select ce.id from institutions.class_enrollments ce
          join institutions.learner_registrations lr on lr.id = ce.registration_id
          where ce.institution_id = ${base.C} and lr.full_name = 'Aluno 0')`),
    )
    const gateway = new FakeActivitiesGateway()
    gateway.contents.set(AULA, {
      kind: 'jornada_aula',
      id: AULA,
      revisionId: REVISAO,
      title: 'A luz do farol',
      parentId: CURSO,
      parentTitle: 'A Chave do Farol',
      number: 3,
      librarySlug: null,
      available: true,
    })
    gateway.contents.set(CONJUNTO, {
      kind: 'biblioteca_atividade',
      id: CONJUNTO,
      revisionId: randomUUID(),
      title: 'Grupos que multiplicam',
      parentId: randomUUID(),
      parentTitle: 'Biblioteca Escolar',
      number: null,
      librarySlug: 'biblioteca-escolar',
      available: true,
    })
    const activities = new InstitutionSchoolActivitiesService({
      tenant: schoolActivitiesTenantFactory(connection.db),
      system: new DrizzleSchoolActivitiesSystemRepository(connection.db),
      gateway,
      logger: silentLogger,
    })
    const paula = { userId: PAULA, name: 'Paula', roles: ['professor' as const] }
    return { ...base, quinto, sexto, PAULA, PERFIL, paula, gateway, activities }
  }

  test('indicadores pedagógicos escolares: unidade, última correção, piso por pessoas e RLS no SQL real', async () => {
    const filters = PedagogicalIndicatorFiltersSchema.parse({
      from: '2026-12-11',
      to: '2026-12-11',
    })
    const ids: {
      id: string
      enrollment: string
      record: import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision
    }[] = []
    await withStaff(connection.db, async (tx) => {
      for (let i = 0; i < 10; i++) {
        const [registration] = await tx.execute<{ id: string }>(
          sql`insert into institutions.learner_registrations(institution_id,stable_key,name_key,full_name,birth_date,class_name,status) values (${A},${`ra:indicador${i}`},${`nome:indicador ${i}`},${`Aluno privado ${i}`},'2016-01-01','5º A','matriculada') returning id`,
        )
        const [enrollment] = await tx.execute<{ id: string }>(
          sql`insert into institutions.class_enrollments(institution_id,class_id,registration_id,status,activated_at) values (${A},${semente.A.turma},${registration!.id},'ativa',now()) returning id`,
        )
        await tx.execute(
          sql`insert into institutions.assignment_students(assignment_id,institution_id,class_enrollment_id,content_revision_id,instruction_version,added_by) values (${semente.A.atividade},${A},${enrollment!.id},${REVISAO},1,${PROF_SEMENTE_A})`,
        )
        for (let n = 0; n < 2; n++) {
          const id = randomUUID(),
            record = {
              id,
              revision: 1,
              observation: {
                ...observationFixture(),
                taskDifficulty: 'basic' as const,
                tool: i < 5 ? ('pinta' as const) : ('molda' as const),
                supportKinds: ['accessibility' as const],
                action: 'SEGREDO_ESCOLAR_INDIVIDUAL da atividade observada.',
              },
              correctionReason: '',
              createdBy: PROF_SEMENTE_A,
              createdAt: '2026-12-11T15:00:00Z',
              contentRevision: REVISAO,
              planningRevision: 1,
            }
          await tx.execute(
            sql`insert into institutions.assignment_pedagogical_observations(id,revision,institution_id,assignment_id,class_enrollment_id,record) values (${id},1,${A},${semente.A.atividade},${enrollment!.id},${JSON.stringify(record)}::jsonb)`,
          )
          ids.push({ id, enrollment: enrollment!.id, record })
        }
      }
    })
    const read = (space: string, query = filters) =>
      withInstitution(connection.db, space, (tx) =>
        readSchoolPedagogicalIndicators(tx, A, semente.A.turma!, query),
      )
    const rows = await read(A)
    expect(rows.find((m) => m.id === 'observations')?.value).toBe(20)
    expect(rows.find((m) => m.id === 'observed_people')?.value).toBe(10)
    expect(JSON.stringify(rows)).not.toContain('SEGREDO_ESCOLAR_INDIVIDUAL')
    expect((await read(B)).every((m) => m.value === null)).toBe(true)
    expect((await read(A, { ...filters, tool: 'pinta' })).every((m) => m.value === null)).toBe(true)
    expect(
      (
        await withInstitution(connection.db, B, (tx) =>
          readSchoolPedagogicalContents(tx, A, semente.A.turma!, {}),
        )
      ).items,
    ).toEqual([])
    expect(
      (
        await withInstitution(connection.db, A, (tx) =>
          readSchoolPedagogicalContents(tx, A, semente.A.turma!, {}),
        )
      ).items.some((c) => c.id === AULA),
    ).toBe(true)
    const first = ids[0]!,
      record = {
        ...first.record,
        revision: 2,
        observation: { ...first.record.observation, observedOn: '2026-12-12' },
      }
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`insert into institutions.assignment_pedagogical_observations(id,revision,institution_id,assignment_id,class_enrollment_id,record) values (${first.id},2,${A},${semente.A.atividade},${first.enrollment},${JSON.stringify(record)}::jsonb)`,
      ),
    )
    expect((await read(A)).find((m) => m.id === 'observations')?.value).toBe(19)
  })

  test('E4: o fluxo no SQL de verdade: atribuir, a versão por aluno, quem entra depois, os recados, o resultado e a família', async () => {
    const { C, quinto, sexto, PERFIL, paula, gestao, gateway, activities } =
      await escolaE4('escola-e4-fluxo')
    const jornada = { kind: 'jornada_aula', lessonId: AULA }
    const { activity } = await activities.create(
      C,
      {
        classId: quinto.id,
        content: jornada,
        instruction: 'Teste o farol.',
        dueOn: saoPauloDayKey(new Date(Date.now() + 7 * 86_400_000)),
        open: true,
      },
      paula,
    )
    expect(
      activity.recipients.map((r) => [r.name, r.contentRevisionId, r.instructionVersion]),
    ).toEqual([
      ['Aluno 0', REVISAO, 1],
      ['Aluno 1', REVISAO, 1],
    ])
    expect(activity.recipients.map((r) => r.hasProfile)).toEqual([true, false])
    // Revisão: as abertas do aluno saem pela junção com quem recebeu (o filtro antes do teto). A
    // atividade só para o Aluno 1 não aparece para o Aluno 0.
    const aluno1 = activity.recipients.find((r) => r.name === 'Aluno 1')?.enrollmentId ?? ''
    await activities.create(
      C,
      {
        classId: quinto.id,
        content: jornada,
        audience: 'alunos',
        enrollmentIds: [aluno1],
        open: true,
      },
      paula,
    )
    expect((await activities.studentActivities(C, PERFIL)).map((a) => a.id)).toEqual([activity.id])
    // A tarefa antiga (lote 18) nunca vê a atividade da turma: nem a lista, nem o ciclo, nem o Admin.
    expect(
      await new DrizzleAssignmentTenantRepository(connection.db, C).list(
        { scope: 'todas' },
        'abertas',
        100,
      ),
    ).toEqual([])
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.assignments set due_at = now() - interval '1 day', starts_at = now() - interval '2 days' where id = ${activity.id}`,
      ),
    )
    const sistema = new DrizzleAssignmentSystemRepository(connection.db)
    expect((await sistema.pendingDue(new Date(), 50)).map((a) => a.id)).not.toContain(activity.id)
    expect(await sistema.findById(activity.id)).toBeNull()
    expect((await sistema.adminList(C, new Date(), 50))?.items).toEqual([])
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.assignments set due_at = now() + interval '7 days' where id = ${activity.id}`,
      ),
    )
    // A instrução nova: versão 2; quem recebeu guarda a 1; o aluno abre e vê a 2.
    const v2 = await activities.update(
      C,
      activity.id,
      { instruction: 'Teste com e sem a chave.' },
      paula,
    )
    expect(v2.instruction?.version).toBe(2)
    expect((await activities.studentOpen(C, PERFIL, activity.id)).instruction?.version).toBe(2)
    // Quem entra depois: aparece para confirmar e recebe a revisão presa e a versão de agora.
    await withStaff(connection.db, async (tx) => {
      const [r] = await tx.execute<{ id: string }>(sql`
        insert into institutions.learner_registrations (institution_id, stable_key, name_key, full_name,
          birth_date, class_name, status)
        values (${C}, 'ra:7777', 'nome:dani lima|2016-01-01', 'Dani Lima', '2016-01-01', '5º A', 'matriculada')
        returning id`)
      await tx.execute(sql`
        insert into institutions.class_enrollments (institution_id, class_id, registration_id, status, activated_at)
        values (${C}, ${quinto.id}, ${r?.id}, 'ativa', now())`)
    })
    const antes = await activities.get(C, activity.id, paula)
    expect(antes.joiners.map((j) => j.name)).toEqual(['Dani Lima'])
    const dani = antes.joiners[0]?.enrollmentId ?? ''
    const { added, activity: depois } = await activities.addStudents(
      C,
      activity.id,
      { enrollmentIds: [dani] },
      paula,
    )
    expect(added).toBe(1)
    expect(depois.recipients.find((r) => r.enrollmentId === dani)).toMatchObject({
      lateJoin: true,
      contentRevisionId: REVISAO,
      instructionVersion: 2,
    })
    expect(depois.recipients.find((r) => r.name === 'Aluno 0')?.seenInstructionVersion).toBe(2)
    // Os recados nos dois sentidos, com a leitura de cada lado.
    const aluno0 = depois.recipients.find((r) => r.name === 'Aluno 0')?.enrollmentId ?? ''
    await activities.sendMessage(
      C,
      activity.id,
      aluno0,
      { body: 'Falta testar sem a chave.' },
      paula,
    )
    expect((await activities.studentThread(C, PERFIL, activity.id)).messages).toHaveLength(1)
    await activities.studentSend(C, PERFIL, activity.id, { body: 'Testei!' })
    const conversa = await activities.thread(C, activity.id, aluno0, paula)
    expect(conversa.messages.map((m) => [m.author, m.authorName, m.readAt === null])).toEqual([
      ['aluno', 'Aluno 0', true],
      ['professor', 'Paula', false],
    ])
    expect((await activities.markThreadRead(C, activity.id, aluno0, paula)).read).toBe(1)
    // O resultado: as evidências do Members de quem tem perfil; os outros, sem acesso ainda.
    gateway.evidence = (body) => ({
      until: new Date().toISOString(),
      lessons: [
        { lessonId: AULA, title: 'A luz do farol', available: true, objectives: [], quizzes: 0 },
      ],
      profiles: body.profileIds.map((profileId) => ({
        profileId,
        lessons: [
          {
            lessonId: AULA,
            opened: true,
            completedAt: null,
            verifications: 1,
            lastVerificationAt: new Date().toISOString(),
            objectives: [],
            quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
          },
        ],
      })),
    })
    const resultado = await activities.results(C, activity.id, paula, { limit: '2' })
    expect(resultado.total).toBe(3)
    expect(resultado.rows.map((r) => [r.name, r.progress])).toEqual([
      ['Aluno 0', 'em_andamento'],
      ['Aluno 1', 'sem_acesso'],
    ])
    const resto = await activities.results(C, activity.id, paula, {
      limit: '2',
      cursor: resultado.nextCursor ?? undefined,
    })
    expect(resto.rows.map((r) => r.name)).toEqual(['Dani Lima'])
    // A biblioteca só no 5º (o contrato); no 6º, 409.
    const biblioteca = { kind: 'biblioteca_atividade', activityId: CONJUNTO }
    expect(
      (await activities.create(C, { classId: quinto.id, content: biblioteca }, gestao)).created,
    ).toBe(true)
    expect(
      await erroDe(() => activities.create(C, { classId: sexto.id, content: biblioteca }, paula)),
    ).toBeInstanceOf(SchoolContentUnavailableError)
    // A família lê só os recados do perfil que o auth disse ser dela.
    const FAMILIA = randomUUID()
    gateway.owners.set(PERFIL, FAMILIA)
    const familia = await activities.familyThreads(FAMILIA, PERFIL)
    expect(familia.map((t) => [t.activityTitle, t.messages.length])).toEqual([
      ['A luz do farol', 2],
    ])
    expect(familia[0]?.messages.map((m) => m.authorName)).toEqual(['Aluno 0', 'Paula'])
    expect(await erroDe(() => activities.familyThreads(randomUUID(), PERFIL))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // A lista em páginas com o cursor exato (os microssegundos): nada repete, nada falta.
    for (const n of [1, 2, 3])
      await activities.create(
        C,
        { classId: quinto.id, content: jornada, instruction: `Rascunho ${n}` },
        paula,
      )
    const primeira = await activities.list(C, paula, { state: 'rascunhos', limit: '2' })
    const segunda = await activities.list(C, paula, {
      state: 'rascunhos',
      limit: '2',
      cursor: primeira.nextCursor ?? undefined,
    })
    const vistos = [...primeira.items, ...segunda.items].map((i) => i.instruction?.text)
    expect(vistos).toEqual(['Rascunho 3', 'Rascunho 2', 'Rascunho 1'])
    expect(segunda.nextCursor).toBeNull()
  })

  test('F: a escola do filho no SQL de verdade: só a matrícula ativa do perfil, nada dos colegas nem de outra escola', async () => {
    const { C, quinto, PERFIL, paula, gateway, activities } = await escolaE4('escola-f-familia')
    const outra = await escolaE4('escola-f-outra')
    const jornada = { kind: 'jornada_aula', lessonId: AULA }
    const { activity: aberta } = await activities.create(
      C,
      { classId: quinto.id, content: jornada, mayContinueAtHome: true, open: true },
      paula,
    )
    // Só para o Aluno 1: o perfil (Aluno 0) não recebeu e não vê.
    const aluno1 = aberta.recipients.find((r) => r.name === 'Aluno 1')?.enrollmentId ?? ''
    await activities.create(
      C,
      {
        classId: quinto.id,
        content: jornada,
        audience: 'alunos',
        enrollmentIds: [aluno1],
        open: true,
      },
      paula,
    )
    const { activity: encerrada } = await activities.create(
      C,
      { classId: quinto.id, content: jornada, open: true },
      paula,
    )
    await activities.close(C, encerrada.id, paula)
    await activities.create(C, { classId: quinto.id, content: jornada }, paula)
    // A outra escola com uma atividade aberta para o perfil DELA (outro perfil).
    await outra.activities.create(
      outra.C,
      { classId: outra.quinto.id, content: jornada, open: true },
      outra.paula,
    )
    const FAMILIA = randomUUID()
    gateway.owners.set(PERFIL, FAMILIA)
    const escola = await activities.familySchool(FAMILIA, PERFIL)
    expect(escola.enrollments).toHaveLength(1)
    expect(escola.enrollments[0]).toMatchObject({ className: quinto.name, teacherNames: ['Paula'] })
    expect(escola.enrollments[0]?.activeSince).not.toBeNull()
    expect(escola.enrollments[0]?.activities.map((a) => [a.activityId, a.status])).toEqual([
      [aberta.id, 'ativa'],
      [encerrada.id, 'encerrada'],
    ])
    expect(escola.enrollments[0]?.activities[0]?.mayContinueAtHome).toBe(true)
    // Outra família não lê; o perfil da outra escola não vê a escola desta.
    expect(await erroDe(() => activities.familySchool(randomUUID(), PERFIL))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    outra.gateway.owners.set(outra.PERFIL, FAMILIA)
    const daOutra = await outra.activities.familySchool(FAMILIA, outra.PERFIL)
    const [outraEscola] = await withStaff(connection.db, (tx) =>
      tx.execute<{ name: string }>(
        sql`select name from institutions.institutions where id = ${outra.C}`,
      ),
    )
    expect(daOutra.enrollments.map((e) => e.institutionName)).toEqual([outraEscola?.name ?? ''])
    expect(daOutra.enrollments[0]?.activities.every((a) => a.activityId !== aberta.id)).toBe(true)
    // A matrícula encerrada some da leitura da família.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.class_enrollments
        set status = 'encerrada', ended_at = now(), ended_reason = 'saiu_da_escola'
        where profile_id = ${PERFIL}`),
    )
    expect((await activities.familySchool(FAMILIA, PERFIL)).enrollments).toEqual([])
  })

  test('E-2 das oficinas: no papel de B, a delegação de A não é lida, gravada nem mudada; o espaço só revoga a própria', async () => {
    await withInstitution(connection.db, B, async (tx) => {
      const [visto] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.educator_delegations where institution_id = ${A}`,
      )
      expect(visto?.n).toBe(0)
      const revogadas = await tx.execute(
        sql`update institutions.educator_delegations set revoked_at = now(), revoked_by = ${ACTOR.id}
            where id = ${semente.A.delegacao} returning id`,
      )
      expect(revogadas.length).toBe(0)
    })
    // Gravar a delegação em A pelo espaço de B: a política recusa.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.educator_delegations (institution_id, user_id, label, actions,
              all_classes, formats, starts_on, created_by)
            values (${A}, ${PROF_SEMENTE_B}, 'monitor', '["assist"]'::jsonb, true, '["onsite"]'::jsonb,
              '2027-03-01', ${ACTOR.id})`),
        ),
      ),
    ).toBe('42501')
    // O espaço não apaga nem muda as ações, as turmas, os formatos, as datas nem a pessoa.
    for (const statement of [
      sql`delete from institutions.educator_delegations where institution_id = ${B}`,
      sql`update institutions.educator_delegations set actions = '["conduct","schedule"]'::jsonb where institution_id = ${B}`,
      sql`update institutions.educator_delegations set formats = '["classroom"]'::jsonb where institution_id = ${B}`,
      sql`update institutions.educator_delegations set ends_on = '2027-12-31' where institution_id = ${B}`,
      sql`update institutions.educator_delegations set user_id = ${PROF_SEMENTE_A} where institution_id = ${B}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // As regras do banco, também na equipe.
    const recusas: [string, ReturnType<typeof sql>, string][] = [
      [
        'a ação desconhecida',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, created_by)
            values (${B}, ${randomUUID()}, 'monitor', '["publish_course"]'::jsonb, true, '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'sem ação',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, created_by)
            values (${B}, ${randomUUID()}, 'monitor', '[]'::jsonb, true, '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o formato desconhecido',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, created_by)
            values (${B}, ${randomUUID()}, 'monitor', '["assist"]'::jsonb, true, '["auditorio"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o rótulo de fora',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, created_by)
            values (${B}, ${randomUUID()}, 'staff', '["assist"]'::jsonb, true, '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'todas as turmas com a lista',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, class_ids, formats, starts_on, created_by)
            values (${B}, ${randomUUID()}, 'monitor', '["assist"]'::jsonb, true, ${JSON.stringify([semente.B.turma])}::jsonb, '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'o fim antes do começo',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, ends_on, created_by)
            values (${B}, ${randomUUID()}, 'monitor', '["assist"]'::jsonb, true, '["onsite"]'::jsonb, '2027-03-01', '2027-02-01', ${ACTOR.id})`,
        '23514',
      ],
      [
        'a revogação sem quem revogou',
        sql`update institutions.educator_delegations set revoked_at = now() where id = ${semente.B.delegacao}`,
        '23514',
      ],
      [
        'duas delegações em aberto para a mesma pessoa',
        sql`insert into institutions.educator_delegations (institution_id, user_id, label, actions, all_classes, formats, starts_on, created_by)
            values (${B}, ${PROF_SEMENTE_B}, 'monitor', '["assist"]'::jsonb, true, '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id})`,
        '23505',
      ],
    ]
    for (const [caso, statement, code] of recusas)
      expect({
        caso,
        code: await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement))),
      }).toEqual({
        caso,
        code,
      })
    // O espaço revoga a própria (só as duas colunas da revogação) e pode conceder outra depois.
    await withInstitution(connection.db, B, async (tx) => {
      const revogadas = await tx.execute(
        sql`update institutions.educator_delegations set revoked_at = now(), revoked_by = ${ACTOR.id}
            where id = ${semente.B.delegacao} returning id`,
      )
      expect(revogadas.length).toBe(1)
      const nova = await tx.execute(sql`
        insert into institutions.educator_delegations (institution_id, user_id, label, actions,
          all_classes, formats, starts_on, created_by)
        values (${B}, ${PROF_SEMENTE_B}, 'professor', '["conduct","assist"]'::jsonb, true,
          '["onsite"]'::jsonb, '2027-03-01', ${ACTOR.id}) returning id`)
      expect(nova.length).toBe(1)
    })
    // A porta do espaço (o repositório Drizzle): conceder, ler as de A só em A, revogar uma vez.
    const pessoa = randomUUID()
    const espacoA = schoolTenantFactory(connection.db)(A)
    const criada = await espacoA.run(null, async (tx) => {
      await tx.lockDelegations()
      return tx.createDelegation({
        userId: pessoa,
        label: 'monitor',
        actions: ['assist'],
        allClasses: false,
        classIds: [semente.A.turma],
        formats: ['onsite', 'classroom'],
        startsOn: '2027-03-01',
        endsOn: '2027-06-30',
        createdBy: ACTOR.id,
      })
    })
    if (!criada.ok) throw new Error('run')
    expect(criada.value).toMatchObject({
      userId: pessoa,
      classIds: [semente.A.turma],
      formats: ['onsite', 'classroom'],
      startsOn: '2027-03-01',
      endsOn: '2027-06-30',
      revokedAt: null,
    })
    const deA = await espacoA.run(null, (tx) => tx.delegations())
    expect(deA.ok && deA.value.map((d) => d.userId)).toEqual([pessoa, PROF_SEMENTE_A])
    const deB = await schoolTenantFactory(connection.db)(B).run(null, (tx) => tx.delegations())
    expect(deB.ok && deB.value.some((d) => d.userId === pessoa)).toBe(false)
    const revogar = () =>
      espacoA.run(null, (tx) => tx.revokeDelegation(criada.value.id, ACTOR.id, new Date()))
    const primeira = await revogar()
    expect(primeira.ok && primeira.value?.revokedBy).toBe(ACTOR.id)
    const segunda = await revogar()
    expect(segunda.ok && segunda.value).toBeNull()
  })

  test('E-3 das oficinas: a oferta de A fora do alcance de B; o espaço não troca o curso nem apaga', async () => {
    await withInstitution(connection.db, B, async (tx) => {
      const [visto] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.workshop_offerings where institution_id = ${A}`,
      )
      expect(visto?.n).toBe(0)
      const mudadas = await tx.execute(
        sql`update institutions.workshop_offerings set title = 'Invadida' where id = ${semente.A.oferta} returning id`,
      )
      expect(mudadas.length).toBe(0)
    })
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.workshop_offerings (institution_id, course_id, course_title, format,
              title, lessons, created_by, updated_by)
            values (${A}, ${CURSO}, 'Curso', 'onsite', 'Oficina de A',
              ${JSON.stringify([{ id: AULA, title: 'Aula' }])}::jsonb, ${ACTOR.id}, ${ACTOR.id})`),
        ),
      ),
    ).toBe('42501')
    for (const statement of [
      sql`delete from institutions.workshop_offerings where institution_id = ${B}`,
      sql`update institutions.workshop_offerings set course_id = ${randomUUID()} where institution_id = ${B}`,
      sql`update institutions.workshop_offerings set course_title = 'Outro' where institution_id = ${B}`,
      sql`update institutions.workshop_offerings set created_by = ${ACTOR.id} where institution_id = ${B}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    for (const [caso, statement] of [
      [
        'o formato desconhecido',
        sql`update institutions.workshop_offerings set format = 'auditorio' where id = ${semente.B.oferta}`,
      ],
      [
        'a situação desconhecida',
        sql`update institutions.workshop_offerings set status = 'apagada' where id = ${semente.B.oferta}`,
      ],
      [
        'o recorte vazio',
        sql`update institutions.workshop_offerings set lessons = '[]'::jsonb where id = ${semente.B.oferta}`,
      ],
      [
        'a versão zero',
        sql`update institutions.workshop_offerings set version = 0 where id = ${semente.B.oferta}`,
      ],
      [
        'o título curto',
        sql`update institutions.workshop_offerings set title = ' a ' where id = ${semente.B.oferta}`,
      ],
    ] as const)
      expect({
        caso,
        code: await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement))),
      }).toEqual({ caso, code: '23514' })
    // A porta do espaço (o repositório Drizzle): mudar na versão vista sobe a versão; a velha não muda.
    const espacoB = schoolTenantFactory(connection.db)(B)
    const mudar = (version: number) =>
      espacoB.run(null, (tx) =>
        tx.updateOffering(semente.B.oferta, version, {
          title: 'Oficina mudada',
          format: 'classroom',
          updatedBy: PROF_SEMENTE_B,
        }),
      )
    const primeira = await mudar(1)
    expect(primeira.ok && primeira.value).toMatchObject({
      title: 'Oficina mudada',
      format: 'classroom',
      version: 2,
      courseId: CURSO,
    })
    const velha = await mudar(1)
    expect(velha.ok && velha.value).toBeNull()
    const lidas = await espacoB.run(null, (tx) => tx.offerings())
    expect(lidas.ok && lidas.value.map((o) => o.id)).toEqual([semente.B.oferta])
  })

  test('E-4 das oficinas: a agenda de A fora do alcance de B; a linha não muda além da situação', async () => {
    await withInstitution(connection.db, B, async (tx) => {
      const [visto] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.workshop_schedules where institution_id = ${A}`,
      )
      expect(visto?.n).toBe(0)
      const canceladas = await tx.execute(
        sql`update institutions.workshop_schedules set status = 'cancelada', cancelled_at = now(),
              cancelled_by = ${ACTOR.id} where id = ${semente.A.agenda} returning id`,
      )
      expect(canceladas.length).toBe(0)
    })
    for (const statement of [
      sql`delete from institutions.workshop_schedules where institution_id = ${B}`,
      sql`update institutions.workshop_schedules set encounters = '[]'::jsonb where institution_id = ${B}`,
      sql`update institutions.workshop_schedules set class_id = ${semente.B.turma} where institution_id = ${B}`,
      sql`update institutions.workshop_schedules set conductor_user_ids = ${JSON.stringify([ACTOR.id])}::jsonb where institution_id = ${B}`,
      sql`update institutions.workshop_schedules set version = 9 where institution_id = ${B}`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    // As FKs compostas: a turma e a oferta de A não entram na agenda de B, também na equipe.
    for (const [caso, statement, code] of [
      [
        'a turma de A na agenda de B',
        sql`insert into institutions.workshop_schedules (institution_id, offering_id, offering_version,
              offering_title, format, class_id, conductor_user_ids, encounters, starts_at, ends_at, created_by)
            values (${B}, ${semente.B.oferta}, 1, 'X', 'onsite', ${semente.A.turma}, ${JSON.stringify([ACTOR.id])}::jsonb,
              '[{"lessonId":"a","startsAt":"2027-03-10T16:00:00Z","endsAt":"2027-03-10T17:00:00Z"}]'::jsonb,
              '2027-03-10T16:00:00Z', '2027-03-10T17:00:00Z', ${ACTOR.id})`,
        '23503',
      ],
      [
        'a oferta de A na agenda de B',
        sql`insert into institutions.workshop_schedules (institution_id, offering_id, offering_version,
              offering_title, format, class_id, conductor_user_ids, encounters, starts_at, ends_at, created_by)
            values (${B}, ${semente.A.oferta}, 1, 'X', 'onsite', ${semente.B.turma}, ${JSON.stringify([ACTOR.id])}::jsonb,
              '[{"lessonId":"a","startsAt":"2027-03-10T16:00:00Z","endsAt":"2027-03-10T17:00:00Z"}]'::jsonb,
              '2027-03-10T16:00:00Z', '2027-03-10T17:00:00Z', ${ACTOR.id})`,
        '23503',
      ],
      [
        'reagendada sem a nova',
        sql`update institutions.workshop_schedules set status = 'reagendada' where id = ${semente.B.agenda}`,
        '23514',
      ],
      [
        'cancelada sem quem cancelou',
        sql`update institutions.workshop_schedules set status = 'cancelada', cancelled_at = now() where id = ${semente.B.agenda}`,
        '23514',
      ],
    ] as const)
      expect({
        caso,
        code: await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement))),
      }).toEqual({ caso, code })
    // A porta do espaço (o repositório Drizzle): reagendar cria a nova e marca a anterior uma vez.
    const espacoB = schoolTenantFactory(connection.db)(B)
    const reagendar = await espacoB.run(null, async (tx) => {
      await tx.lockSchedules()
      const atual = await tx.findSchedule(semente.B.agenda)
      if (!atual) throw new Error('semente')
      const nova = await tx.createSchedule({
        ...atual,
        encounters: [
          {
            lessonId: AULA,
            startsAt: '2027-03-11T16:00:00.000Z',
            endsAt: '2027-03-11T17:00:00.000Z',
          },
        ],
        version: 2,
        previousId: atual.id,
      })
      return {
        nova,
        primeira: await tx.markRescheduled(atual.id, nova.id),
        segunda: await tx.markRescheduled(atual.id, nova.id),
      }
    })
    if (!reagendar.ok) throw new Error('run')
    expect(reagendar.value.nova).toMatchObject({
      version: 2,
      previousId: semente.B.agenda,
      status: 'agendada',
    })
    expect([reagendar.value.primeira, reagendar.value.segunda]).toEqual([true, false])
    const cancelar = await espacoB.run(null, (tx) =>
      tx.cancelSchedule(reagendar.value.nova.id, ACTOR.id, new Date()),
    )
    expect(cancelar.ok && cancelar.value?.status).toBe('cancelada')
    // E-5: o espaço grava o resultado do Members (só esta coluna a mais) e lê os alunos com perfil.
    const materializada = await espacoB.run(null, (tx) =>
      tx.setMaterialization(semente.B.agenda, {
        state: 'done',
        cohortId: randomUUID(),
        reason: null,
        excludedProfileIds: [],
        at: new Date().toISOString(),
      }),
    )
    expect(materializada.ok && materializada.value?.materialization?.state).toBe('done')
    const alunos = await espacoB.run(null, (tx) => tx.classStudentProfiles(semente.B.turma))
    expect(alunos.ok && alunos.value.every((aluno) => typeof aluno.profileId === 'string')).toBe(
      true,
    )
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(
            sql`update institutions.workshop_schedules set offering_title = 'Outro' where institution_id = ${B}`,
          ),
        ),
      ),
    ).toBe('42501')
  })

  test('C2 (revisão): a atividade da aula para a trava do tablet: só a aberta, recebida na matrícula ativa, na escola da sessão', async () => {
    const { C, quinto, PERFIL, paula, activities } = await escolaE4('escola-c2-aula')
    const outra = await escolaE4('escola-c2-aula-outra')
    const jornada = { kind: 'jornada_aula', lessonId: AULA }
    const nao: SchoolStudentLessonAssignmentView = { assigned: false, assignmentId: null }
    const pergunta = (escola: { C: string; activities: typeof activities }, profileId = PERFIL) =>
      escola.activities.studentLessonAssignment({
        institutionId: escola.C,
        profileId,
        lessonId: AULA,
      })
    // O mesmo perfil também tem matrícula ativa na outra escola (a política separa as duas).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.class_enrollments set profile_id = ${PERFIL}
        where id = (select ce.id from institutions.class_enrollments ce
          join institutions.learner_registrations lr on lr.id = ce.registration_id
          where ce.institution_id = ${outra.C} and lr.full_name = 'Aluno 1')`),
    )
    expect(await pergunta({ C, activities })).toEqual(nao)
    // O rascunho não conta.
    await activities.create(C, { classId: quinto.id, content: jornada }, paula)
    expect(await pergunta({ C, activities })).toEqual(nao)
    // A atividade só para o colega (outro aluno da turma) não conta.
    const [colega] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        select ce.id from institutions.class_enrollments ce
        join institutions.learner_registrations lr on lr.id = ce.registration_id
        where ce.institution_id = ${C} and lr.full_name = 'Aluno 1'`),
    )
    const aluno1 = colega?.id ?? ''
    await activities.create(
      C,
      {
        classId: quinto.id,
        content: jornada,
        audience: 'alunos',
        enrollmentIds: [aluno1],
        open: true,
      },
      paula,
    )
    expect(await pergunta({ C, activities })).toEqual(nao)
    // A aberta para a turma: sim, com o id da atividade.
    const { activity: aberta } = await activities.create(
      C,
      { classId: quinto.id, content: jornada, open: true },
      paula,
    )
    expect(await pergunta({ C, activities })).toEqual({ assigned: true, assignmentId: aberta.id })
    // A outra escola não vê a atividade de C, nem pelo mesmo perfil.
    expect(await pergunta(outra)).toEqual(nao)
    // Um aluno da outra escola nunca é aluno de C.
    expect(await erroDe(() => pergunta({ C, activities }, outra.PERFIL))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // A encerrada não conta.
    await activities.close(C, aberta.id, paula)
    expect(await pergunta({ C, activities })).toEqual(nao)
    // A matrícula encerrada não conta (a rota responde que não).
    const { activity: deNovo } = await activities.create(
      C,
      { classId: quinto.id, content: jornada, open: true },
      paula,
    )
    expect(await pergunta({ C, activities })).toEqual({ assigned: true, assignmentId: deNovo.id })
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.class_enrollments
        set status = 'encerrada', ended_at = now(), ended_reason = 'saiu_da_escola'
        where profile_id = ${PERFIL} and institution_id = ${C}`),
    )
    expect(await erroDe(() => pergunta({ C, activities }))).toBeInstanceOf(SchoolNotFoundError)
  })

  test('A3 (revisão): o que pede a atenção só nas turmas de quem dá aula; a política esconde a outra escola', async () => {
    const c = await escolaE4('escola-a3-atencao-c')
    const d = await escolaE4('escola-a3-atencao-d')
    const jornada = { kind: 'jornada_aula', lessonId: AULA }
    const abrir = async (escola: typeof c, content: Record<string, unknown>) =>
      (
        await escola.activities.create(
          escola.C,
          { classId: escola.quinto.id, content, open: true },
          escola.paula,
        )
      ).activity
    // Em C, o Rui dá aula só no 6º; a Paula, no 5º e no 6º.
    const RUI = randomUUID()
    await aceita(c.C, RUI, 'professor', 'Rui')
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.class_teachers (class_id, institution_id, user_id)
        values (${c.sexto.id}, ${c.C}, ${RUI})`),
    )
    const rui = { userId: RUI, name: 'Rui', roles: ['professor' as const] }
    // Em C, no 5º: a mais velha com o recado do Aluno 0 sem ler, uma encerrada também com recado,
    // uma aberta sem nada e a biblioteca com a tentativa em revisão.
    const velha = await abrir(c, jornada)
    await c.activities.studentSend(c.C, c.PERFIL, velha.id, { body: 'Travei.' })
    const encerrada = await abrir(c, jornada)
    await c.activities.studentSend(c.C, c.PERFIL, encerrada.id, { body: 'Terminei!' })
    await c.activities.close(c.C, encerrada.id, c.paula)
    const nova = await abrir(c, jornada)
    const livro = await abrir(c, { kind: 'biblioteca_atividade', activityId: CONJUNTO })
    const agora = new Date().toISOString()
    c.gateway.attempts = [
      {
        assignmentId: livro.id,
        profileId: c.PERFIL,
        attemptId: randomUUID(),
        revisionId: randomUUID(),
        state: 'ready_for_review',
        completionMode: null,
        startedAt: agora,
        updatedAt: agora,
        completedAt: null,
      },
    ]
    // Em D, outra escola, um recado sem ler também.
    const deD = await abrir(d, jornada)
    await d.activities.studentSend(d.C, d.PERFIL, deD.id, { body: 'Oi' })

    const atencao = await c.activities.attention(c.C, c.paula)
    expect(atencao.progressUnavailable).toBe(false)
    expect(
      atencao.items.map((i) => [i.activity.id, i.activity.status, i.unreadMessages, i.toLook]),
    ).toEqual([
      [livro.id, 'ativa', 0, 1],
      [encerrada.id, 'encerrada', 1, 0],
      [velha.id, 'ativa', 1, 0],
    ])
    expect(atencao.items.map((i) => i.activity.id)).not.toContain(nova.id)
    // O Rui (só o 6º de C) não vê as contas do 5º; a Paula de D vê só a de D.
    expect(await c.activities.attention(c.C, rui)).toEqual({
      items: [],
      progressUnavailable: false,
    })
    expect((await d.activities.attention(d.C, d.paula)).items.map((i) => i.activity.id)).toEqual([
      deD.id,
    ])
    // A Paula de C não é da equipe de D.
    expect(await erroDe(() => d.activities.attention(d.C, c.paula))).toBeInstanceOf(Error)
    // A política: no espaço de D, as turmas de C não têm conta nenhuma, nem pedindo pelos ids; no
    // de C, a turma de D pedida junto não traz nada de D.
    const repoD = new DrizzleSchoolActivitiesTenantRepository(connection.db, d.C)
    expect(
      await repoD.run(null, (tx) => tx.unreadActivities([c.quinto.id, c.sexto.id], 20)),
    ).toEqual({ ok: true, value: [] })
    const repoC = new DrizzleSchoolActivitiesTenantRepository(connection.db, c.C)
    const deC = await repoC.run(null, (tx) => tx.unreadActivities([c.quinto.id, d.quinto.id], 20))
    expect(deC.ok ? deC.value.map((i) => [i.activity.id, i.unread]) : null).toEqual([
      [encerrada.id, 1],
      [velha.id, 1],
    ])
    // Lido pela professora, sai da conta.
    const aluno0 = velha.recipients.find((r) => r.name === 'Aluno 0')?.enrollmentId ?? ''
    await c.activities.markThreadRead(c.C, velha.id, aluno0, c.paula)
    expect((await c.activities.attention(c.C, c.paula)).items.map((i) => i.activity.id)).toEqual([
      livro.id,
      encerrada.id,
    ])
  })

  test('E4 (revisão): duas criações com o mesmo requestId ao mesmo tempo devolvem a mesma; o pedido da tarefa antiga dá 409', async () => {
    const { C, quinto, paula, gestao, gateway, activities } = await escolaE4('escola-e4-pedido')
    // A corrida de verdade: as duas transações passam pela busca do pedido antes de qualquer uma
    // gravar. A segunda espera o INSERT da primeira no único `assignments_request_uq`, cai nele e
    // relê a que venceu numa transação nova.
    let esperando = 2
    let soltar: () => void = () => {}
    const todas = new Promise<void>((resolve) => {
      soltar = resolve
    })
    const comBarreira = (tx: SchoolActivitiesTx): SchoolActivitiesTx =>
      Object.assign(Object.create(tx) as SchoolActivitiesTx, {
        findActivityByRequest: async (requestId: string) => {
          const found = await tx.findActivityByRequest(requestId)
          if (esperando > 0) {
            esperando -= 1
            if (esperando === 0) soltar()
            await todas
          }
          return found
        },
      })
    const real = schoolActivitiesTenantFactory(connection.db)
    const corrida = new InstitutionSchoolActivitiesService({
      tenant: (institutionId) => {
        const repo = real(institutionId)
        return {
          institutionId,
          run<T>(
            member: SchoolMemberRef | null,
            work: (tx: SchoolActivitiesTx, role: SchoolStaffRole | null) => Promise<T>,
          ) {
            return repo.run(member, (tx, role) => work(comBarreira(tx), role))
          },
        }
      },
      system: new DrizzleSchoolActivitiesSystemRepository(connection.db),
      gateway,
      logger: silentLogger,
    })
    const pedido = randomUUID()
    const corpo = {
      requestId: pedido,
      classId: quinto.id,
      content: { kind: 'jornada_aula', lessonId: AULA },
    }
    const [uma, outra] = await Promise.all([
      corrida.create(C, corpo, paula),
      corrida.create(C, corpo, gestao),
    ])
    expect(esperando).toBe(0)
    expect([uma.created, outra.created].sort()).toEqual([false, true])
    expect(uma.activity.id).toBe(outra.activity.id)
    const [gravadas] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(sql`
        select count(*)::int as n from institutions.assignments
        where institution_id = ${C} and request_id = ${pedido}`),
    )
    expect(gravadas?.n).toBe(1)
    // O pedido de uma tarefa antiga (lote 18, sem turma) da mesma escola: 409 com a frase, nunca a
    // tarefa no lugar da atividade.
    const antigo = randomUUID()
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.assignments (institution_id, kind, request_id, created_by, created_by_role,
          lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons, accept_late)
        values (${C}, 'tarefa', ${antigo}, ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Antiga', ${CURSO}, 'Curso',
          array[${AULA}]::uuid[], '[]'::jsonb, true)`),
    )
    const recusa = await erroDe(() => activities.create(C, { ...corpo, requestId: antigo }, paula))
    expect(recusa).toBeInstanceOf(SchoolConflictError)
    expect((recusa as Error).message).toContain('tarefa antiga')
  })

  test('E4: a aula em sala no SQL de verdade: a janela do Zappy, a rota interna, o fim e duas aberturas ao mesmo tempo', async () => {
    const { C, quinto, sexto, PERFIL, paula, gestao, activities } = await escolaE4('escola-e4-aula')
    // A regra desliga o Zappy nas faixas Faísca e Explorador: a turma do perfil passa ao 3º ano.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.classes
        set grade = 'ef3', name = '3º ano A', age_band = 'explorador' where id = ${quinto.id}`),
    )
    expect(
      await erroDe(() => activities.openSession(C, quinto.id, { zappyWindow: true }, paula)),
    ).toBeInstanceOf(SchoolInvalidError)
    // Duas aberturas ao mesmo tempo na mesma turma: uma abre, a outra recebe 409.
    const corrida = await Promise.allSettled([
      activities.openSession(C, sexto.id, { zappyWindow: true }, paula),
      activities.openSession(C, sexto.id, { zappyWindow: true }, gestao),
    ])
    expect(corrida.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
    const recusada = corrida.find((r) => r.status === 'rejected')
    expect(recusada?.status === 'rejected' ? recusada.reason : null).toBeInstanceOf(
      SchoolConflictError,
    )
    const aberta = corrida.find((r) => r.status === 'fulfilled')
    const aula = aberta?.status === 'fulfilled' ? aberta.value : null
    if (!aula) throw new Error('nenhuma aula aberta')
    expect(aula.zappyOn).toBe(true)
    expect(
      await activities.classSessionStatus({ institutionId: C, classId: sexto.id }),
    ).toMatchObject({ open: true, zappy: 'em_aula', zappyOn: true, sessionId: aula.id })
    // O 3º ano (Explorador): a regra desliga o Zappy, com ou sem aula; o perfil acha a turma dele.
    expect(
      await activities.classSessionStatus({ institutionId: C, profileId: PERFIL }),
    ).toMatchObject({ classId: quinto.id, zappy: 'desligado', open: false, zappyOn: false })
    // O fim marcado passou sem ninguém encerrar: a próxima aula fecha a anterior no fim marcado.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.class_sessions
        set opened_at = now() - interval '2 hours', closes_at = now() - interval '1 hour' where id = ${aula.id}`),
    )
    expect(
      await activities.classSessionStatus({ institutionId: C, classId: sexto.id }),
    ).toMatchObject({ open: false, zappyOn: false })
    const segunda = await activities.openSession(C, sexto.id, {}, paula)
    const [anterior] = await withStaff(connection.db, (tx) =>
      tx.execute<{ fechou_no_fim: boolean; zappy: boolean }>(sql`
        select closed_at = closes_at as fechou_no_fim, zappy_window as zappy
        from institutions.class_sessions where id = ${aula.id}`),
    )
    expect(anterior).toEqual({ fechou_no_fim: true, zappy: false })
    const encerrada = await activities.closeSession(C, segunda.id, paula)
    expect(encerrada).toMatchObject({ open: false, zappyOn: false })
    expect((await activities.currentSession(C, sexto.id, paula)).session).toBeNull()
  })

  test('E4: prova por mutação: abrir a política dos recados deixa B ler o recado de A', async () => {
    const lerDeA = () =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute<{ n: number }>(
          sql`select count(*)::int as n from institutions.assignment_messages where institution_id = ${A}`,
        ),
      )
    expect((await lerDeA())[0]?.n).toBe(0)
    let visto = -1
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe(
          'alter policy assignment_messages_tenant_isolation on institutions.assignment_messages using (true)',
        )
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows =
          await tx`select count(*)::int as n from institutions.assignment_messages where institution_id = ${A}`
        visto = Number(rows[0]?.n ?? -1)
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(visto).toBe(1)
    expect((await lerDeA())[0]?.n).toBe(0)
  })

  test('E5: o perfil do Auth entra só na matrícula aberta do cadastro, cada escola na dela', async () => {
    const links = new DrizzleSchoolProfileLinksRepository(connection.db)
    const perfilA = randomUUID()
    const perfilB = randomUUID()
    // O cadastro de B dito como se fosse de A: a política de A não acha a linha de B.
    expect(
      await links.apply([
        {
          institutionId: A,
          registrationId: semente.B.cadastro ?? '',
          profileId: perfilA,
          provisional: true,
        },
      ]),
    ).toBe(0)
    expect(await links.hasOpenEnrollment(A, perfilA)).toBe(false)
    // Cada escola grava a dela; repetir não muda nada.
    const ambos = [
      {
        institutionId: A,
        registrationId: semente.A.cadastro ?? '',
        profileId: perfilA,
        provisional: true,
      },
      {
        institutionId: B,
        registrationId: semente.B.cadastro ?? '',
        profileId: perfilB,
        provisional: true,
      },
    ]
    expect(await links.apply(ambos)).toBe(2)
    expect(await links.apply(ambos)).toBe(0)
    expect(await links.hasOpenEnrollment(A, perfilA)).toBe(true)
    expect(await links.hasOpenEnrollment(B, perfilA)).toBe(false)
    expect(await links.hasOpenEnrollment(A, perfilB)).toBe(false)
    // A matrícula encerrada não muda de perfil (o histórico fica com quem fez).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`update institutions.class_enrollments set status = 'encerrada', ended_at = now(),
        ended_reason = 'equipe', delete_after = current_date + 90 where id = ${semente.A.matricula}`),
    )
    expect(
      await links.apply([
        {
          institutionId: A,
          registrationId: semente.A.cadastro ?? '',
          profileId: randomUUID(),
          provisional: false,
        },
      ]),
    ).toBe(0)
  })

  // ── Lote K: o "Chamar a professora" do tablet ───────────────────────────────────────────────

  test('K: o chamado é só do aluno, o tipo nunca muda e a conversa de B não acha o chamado de A', async () => {
    // O CHECK: a professora nunca chama; um tipo que não existe é recusado.
    for (const statement of [
      sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body, kind)
          values (${A}, ${semente.A.conversa}, 'professor', ${PROF_SEMENTE_A}, 'Venha', 'ajuda')`,
      sql`insert into institutions.assignment_messages (institution_id, thread_id, author_kind, author_user_id, body, kind)
          values (${A}, ${semente.A.conversa}, 'aluno', ${PERFIL_SEMENTE_A}, 'Oi', 'aviso')`,
    ])
      expect(
        await sqlState(() => withInstitution(connection.db, A, (tx) => tx.execute(statement))),
      ).toBe('23514')
    // O aluno chama pela porta do espaço de A, na conversa da atividade dele.
    const repoA = new DrizzleSchoolActivitiesTenantRepository(connection.db, A)
    const chamado = await repoA.run(null, (tx) =>
      tx.addMessage({
        threadId: semente.A.conversa ?? '',
        authorKind: 'aluno',
        kind: 'ajuda',
        authorUserId: PERFIL_SEMENTE_A,
        body: 'Preciso de ajuda nesta atividade.',
        at: new Date(),
      }),
    )
    expect(chamado.ok && chamado.value.kind).toBe('ajuda')
    const aberto = await repoA.run(null, (tx) => tx.openHelpCall(semente.A.conversa ?? ''))
    expect(aberto.ok && aberto.value?.id).toBe(chamado.ok ? chamado.value.id : 'x')
    // O espaço de B não acha o chamado de A nem pela conversa de A.
    const repoB = new DrizzleSchoolActivitiesTenantRepository(connection.db, B)
    const deB = await repoB.run(null, (tx) => tx.openHelpCall(semente.A.conversa ?? ''))
    expect(deB.ok && deB.value).toBeNull()
    // A conta do P1 (só a turma de quem dá aula): o chamado conta como recado e como chamado.
    const atencao = await repoA.run(null, (tx) => tx.unreadActivities([semente.A.turma ?? ''], 20))
    expect(
      atencao.ok && atencao.value.map((item) => [item.activity.id, item.unread, item.helpCalls]),
    ).toEqual([[semente.A.atividade, 1, 1]])
    // O tipo nunca muda (a 0023 só deixa as duas colunas de leitura), nem no próprio espaço.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, A, (tx) =>
          tx.execute(
            sql`update institutions.assignment_messages set kind = 'recado' where institution_id = ${A}`,
          ),
        ),
      ),
    ).toBe('42501')
    // Um chamado aberto por conversa (o único parcial): o segundo, mesmo pela porta crua, é recusado,
    // e dois toques ao mesmo tempo devolvem o mesmo chamado.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, A, (tx) =>
          tx.execute(sql`insert into institutions.assignment_messages
            (institution_id, thread_id, author_kind, author_user_id, body, kind)
            values (${A}, ${semente.A.conversa}, 'aluno', ${PERFIL_SEMENTE_A}, 'De novo', 'ajuda')`),
        ),
      ),
    ).toBe('23505')
    const toques = await Promise.all(
      [1, 2].map(() =>
        repoA.run(null, (tx) =>
          tx.addHelpCall({
            threadId: semente.A.conversa ?? '',
            authorUserId: PERFIL_SEMENTE_A,
            body: 'Preciso de ajuda nesta atividade.',
            at: new Date(),
          }),
        ),
      ),
    )
    expect(toques.map((t) => t.ok && [t.value.message.id, t.value.created])).toEqual([
      [chamado.ok ? chamado.value.id : 'x', false],
      [chamado.ok ? chamado.value.id : 'x', false],
    ])
    // Lido pela professora, o chamado sai da fila e o próximo é outro recado.
    await repoA.run(null, (tx) => tx.markRead(semente.A.conversa ?? '', 'professor', new Date()))
    const depois = await repoA.run(null, (tx) => tx.openHelpCall(semente.A.conversa ?? ''))
    expect(depois.ok && depois.value).toBeNull()
    const corrida = await Promise.all(
      [1, 2].map(() =>
        repoA.run(null, (tx) =>
          tx.addHelpCall({
            threadId: semente.A.conversa ?? '',
            authorUserId: PERFIL_SEMENTE_A,
            body: 'Preciso de ajuda nesta atividade.',
            at: new Date(),
          }),
        ),
      ),
    )
    const criados = corrida.map((t) => t.ok && t.value.created)
    expect(criados.sort()).toEqual([false, true])
    expect(new Set(corrida.map((t) => t.ok && t.value.message.id)).size).toBe(1)
  })

  test('C4: o mural da escola: o segmento, a turma de quem dá aula e a matrícula ativa com perfil, nunca a outra escola', async () => {
    const c = await escolaE4('escola-c4-mural')
    const d = await escolaE4('escola-c4-mural-outra')
    // Em C: o Aluno 1 do 5º ganha perfil; um aluno ativo no 6º (anos finais) com perfil. O Rui dá
    // aula só no 6º.
    const PERFIL1 = randomUUID()
    const PERFIL6 = randomUUID()
    const RUI = randomUUID()
    await withStaff(connection.db, async (tx) => {
      await tx.execute(sql`
        update institutions.class_enrollments set profile_id = ${PERFIL1}
        where id = (select ce.id from institutions.class_enrollments ce
          join institutions.learner_registrations lr on lr.id = ce.registration_id
          where ce.institution_id = ${c.C} and lr.full_name = 'Aluno 1')`)
      const [sexto] = await tx.execute<{ id: string }>(sql`
        insert into institutions.learner_registrations (institution_id, stable_key, name_key,
          full_name, birth_date, class_name, status)
        values (${c.C}, 'ra:c4-6', 'nome:duda prado|2015-01-01', 'Duda Prado', '2015-01-01',
          '6º ano A', 'matriculada') returning id`)
      await tx.execute(sql`
        insert into institutions.class_enrollments (institution_id, class_id, registration_id,
          status, activated_at, profile_id)
        values (${c.C}, ${c.sexto.id}, ${sexto?.id}, 'ativa', now(), ${PERFIL6})`)
      await tx.execute(sql`
        insert into institutions.class_teachers (class_id, institution_id, user_id)
        values (${c.sexto.id}, ${c.C}, ${RUI})`)
    })
    await aceita(c.C, RUI, 'professor', 'Rui')
    const repoC = new DrizzleSchoolWallTenantRepository(connection.db, c.C)
    const repoD = new DrizzleSchoolWallTenantRepository(connection.db, d.C)
    const ids = (run: { ok: true; value: { profileId: string }[] } | { ok: false }) =>
      run.ok ? run.value.map((s) => s.profileId).sort() : null
    // O segmento do 5º: só os do 5º com perfil; os anos finais só no segmento deles.
    expect(
      ids(
        await repoC.run(null, (tx) => tx.wallStudents({ grades: schoolWallSegmentGrades('ef5') })),
      ),
    ).toEqual([c.PERFIL, PERFIL1].sort())
    expect(
      ids(
        await repoC.run(null, (tx) => tx.wallStudents({ grades: schoolWallSegmentGrades('ef6') })),
      ),
    ).toEqual([PERFIL6])
    // A escola inteira de C nunca traz o aluno de D, nem pedindo as turmas de D.
    expect(ids(await repoC.run(null, (tx) => tx.wallStudents({})))).toEqual(
      [c.PERFIL, PERFIL1, PERFIL6].sort(),
    )
    expect(
      ids(await repoC.run(null, (tx) => tx.wallStudents({ classIds: [d.quinto.id] }))),
    ).toEqual([])
    // No espaço de D, o perfil de C não tem matrícula, e as turmas de quem dá aula em C somem.
    const deD = await repoD.run(null, async (tx) => ({
      me: await tx.wallStudentOfProfile(c.PERFIL),
      rui: await tx.teacherClassIds(RUI),
      todos: (await tx.wallStudents({})).map((s) => s.profileId),
    }))
    expect(deD.ok ? deD.value : null).toEqual({ me: null, rui: [], todos: [d.PERFIL] })
    const minha = await repoC.run(null, (tx) => tx.wallStudentOfProfile(c.PERFIL))
    expect(minha.ok ? [minha.value?.classId, minha.value?.grade] : null).toEqual([
      c.quinto.id,
      'ef5',
    ])
    // Pelo serviço, com o espaço de verdade: o Rui (só o 6º) alcança só o aluno do 6º.
    const gateway = new FakeSchoolWallGateway()
    const wall = new InstitutionSchoolWallService({
      tenant: schoolWallTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    const rui = { userId: RUI, name: 'Rui', roles: ['professor' as const] }
    await wall.review(c.C, rui, {})
    expect(gateway.queries.at(-1)?.authors).toEqual([PERFIL6])
    expect(await erroDe(() => wall.review(c.C, rui, { classId: c.quinto.id }))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // O aluno do 5º no tablet: o segmento dele (sem o 6º e sem a outra escola).
    await wall.studentWall(c.C, c.PERFIL, { view: 'todos' })
    expect([...(gateway.queries.at(-1)?.authors ?? [])].sort()).toEqual([c.PERFIL, PERFIL1].sort())
    // A matrícula encerrada sai do mural na hora.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.class_enrollments
        set status = 'encerrada', ended_at = now(), ended_reason = 'saiu_da_escola'
        where profile_id = ${PERFIL1} and institution_id = ${c.C}`),
    )
    await wall.studentWall(c.C, c.PERFIL, { view: 'todos' })
    expect(gateway.queries.at(-1)?.authors).toEqual([c.PERFIL])
    expect(await erroDe(() => wall.studentWall(c.C, PERFIL1, {}))).toBeInstanceOf(
      SchoolNotFoundError,
    )
    // Quem não é da equipe de C não lê a revisão de C.
    expect(await erroDe(() => wall.review(c.C, d.paula, {}))).toBeInstanceOf(Error)
  })

  test('revisão final: mais alunos que o teto do hub: a lista do mural vem inteira e o hub recebe lotes', async () => {
    const c = await escolaE4('escola-final-mural-grande')
    // 2001 alunos ativos no 5º, com perfil, todos depois do "Aluno 1" no alfabeto.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        with regs as (
          insert into institutions.learner_registrations (institution_id, stable_key, name_key,
            full_name, birth_date, class_name, status)
          select ${c.C}, 'ra:fim-' || n, 'nome:zz aluno ' || lpad(n::text, 4, '0') || '|2016-01-01',
            'Zz Aluno ' || lpad(n::text, 4, '0'), '2016-01-01', '5º ano B', 'matriculada'
          from generate_series(1, 2001) as n
          returning id
        )
        insert into institutions.class_enrollments (institution_id, class_id, registration_id,
          status, activated_at, profile_id)
        select ${c.C}, ${c.quinto.id}, id, 'ativa', now(), gen_random_uuid() from regs`),
    )
    const repo = new DrizzleSchoolWallTenantRepository(connection.db, c.C)
    const segment = await repo.run(null, (tx) =>
      tx.wallStudents({ grades: schoolWallSegmentGrades('ef5') }),
    )
    const students = segment.ok ? segment.value : []
    // Todos, sem o teto antigo de 2000 (o PERFIL da escola mais os 2001 novos).
    expect(students.length).toBe(2002)
    const last = students.at(-1)
    expect(last?.fullName).toBe('Zz Aluno 2001')
    // O último do alfabeto abre o mural; o hub nunca recebe mais que o teto num pedido.
    const gateway = new FakeSchoolWallGateway()
    const wall = new InstitutionSchoolWallService({
      tenant: schoolWallTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    await wall.studentWall(c.C, last?.profileId ?? '', { view: 'todos' })
    const sent = gateway.queries.map((q) => q.authors.length)
    expect(sent.length).toBe(2)
    expect(sent.every((n) => n <= SCHOOL_WALL_AUTHORS_MAX)).toBe(true)
    expect(sent.reduce((a, b) => a + b, 0)).toBe(2002)
  }, 60_000)

  test('lote M: a junção leva a matrícula de S para F pela régua das vagas e a volta devolve', async () => {
    const S = '2a2a2a2a-2a2a-4a2a-8a2a-2a2a2a2a2a2a'
    const F = '2b2b2b2b-2b2b-4b2b-8b2b-2b2b2b2b2b2b'
    const matricula = semente.A.matricula ?? ''
    await connection.sql`update institutions.class_enrollments set profile_id = ${S} where id = ${matricula}`
    // A decisão da família é append-only e nominal (a 0013 tira UPDATE da equipe): fica em S, só
    // contada na prévia.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.enrollment_authorization_decisions (institution_id, enrollment_id,
          profile_id, actor_id, version, text, decided_at)
        values (${A}, ${inscricaoA}, ${S}, ${FAMILIA_A}, ${ENROLLMENT_AUTHORIZATION_VERSION},
          'Texto da autorização.', now())`),
    )
    const changing: string[][] = []
    const seated: string[][] = []
    const repo = new DrizzleProfileMergeInstitutionsRepository(connection.db, {
      registrationsChanging: async (institutionId, registrationIds, work) => {
        changing.push([institutionId, ...registrationIds])
        return work()
      },
      seatRegistrations: async (institutionId, registrationIds, releases = []) => {
        seated.push([institutionId, ...registrationIds, ...releases])
      },
    })
    const pair = { sourceProfileId: S, targetProfileId: F }
    const runId = '3c3c3c3c-3c3c-4c3c-8c3c-3c3c3c3c3c3c'
    const preview = await repo.preview(runId, pair)
    expect(preview.moves.class_enrollments).toBe(1)
    expect(preview.moves.enrollment_authorization_decisions).toBeUndefined()
    expect(preview.kept.enrollment_authorization_decisions).toBe(1)
    const request = {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'apply' as const,
      peer: 'institutions' as const,
      runId,
      pair,
      consentHash: 'c'.repeat(64),
      inventoryHash: preview.inventoryHash,
      choices: {},
    }
    const receipt = await repo.apply(request)
    expect(receipt.moved.class_enrollments).toBe(1)
    expect(receipt.kept.enrollment_authorization_decisions).toBe(1)
    expect(changing).toEqual([[A, semente.A.cadastro ?? '']])
    const [moved] = await connection.sql<{ profile_id: string }[]>`
      select profile_id from institutions.class_enrollments where id = ${matricula}`
    expect(moved?.profile_id).toBe(F)
    const decided = await connection.sql<{ profile_id: string }[]>`
      select profile_id::text from institutions.enrollment_authorization_decisions
      where profile_id in (${S}, ${F})`
    expect(decided.map((row) => row.profile_id)).toEqual([S])
    // O livro é só da equipe: o espaço da escola não lê.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, A, (tx) =>
          tx.execute(
            sql`select count(*)::int as n from institutions.profile_merge_receipts where institution_id = ${A}`,
          ),
        ),
      ),
    ).toBe('42501')
    expect(seated).toEqual([])
    // A repetição devolve o recibo e acerta as vagas de novo (S pode perder a dele).
    expect((await repo.apply(request)).replay).toBe(true)
    expect(seated).toEqual([[A, semente.A.cadastro ?? '', S]])
    const back = await repo.revert({
      purpose: 'profile_merge_peer_v1',
      action: 'revert',
      peer: 'institutions',
      runId,
      pair,
      consentHash: 'c'.repeat(64),
    })
    expect(back.moved.class_enrollments).toBe(1)
    const [restored] = await connection.sql<{ profile_id: string }[]>`
      select profile_id from institutions.class_enrollments where id = ${matricula}`
    expect(restored?.profile_id).toBe(S)
    // Depois da volta, o livro fica enxuto (sem as cópias), e a volta repetida acerta as vagas com F.
    const [ledger] = await withStaff(connection.db, (tx) =>
      tx.execute<{ rows: unknown[] }>(
        sql`select rows from institutions.profile_merge_receipts where run_id = ${runId}`,
      ),
    )
    expect(ledger?.rows.length).toBe(1)
    seated.length = 0
    const again = await repo.revert({
      purpose: 'profile_merge_peer_v1',
      action: 'revert',
      peer: 'institutions',
      runId,
      pair,
      consentHash: 'c'.repeat(64),
    })
    expect(again.replay).toBe(true)
    expect(seated).toEqual([[A, semente.A.cadastro ?? '', F]])
  })

  test('lote M: a troca da atividade dos dois volta uma vez só, também em paralelo', async () => {
    const S = '4d4d4d4d-4d4d-4d4d-8d4d-4d4d4d4d4d4d'
    const F = '4e4e4e4e-4e4e-4e4e-8e4e-4e4e4e4e4e4e'
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula da troca' }])
    const [tarefa] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
          lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons,
          plan_profile_id, starts_at, passed_at, accept_late, objective)
        values (${A}, 'tarefa', 'ativa', ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Troca', ${CURSO}, 'Curso',
          array[${AULA}]::uuid[], ${lessons}::jsonb, null, now() - interval '1 day', now() - interval '1 day', true, null)
        returning id`),
    )
    const assignmentId = tarefa?.id ?? ''
    await withStaff(connection.db, async (tx) => {
      await tx.execute(sql`
        insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
        values (${assignmentId}, ${A}, ${S}, ${inscricaoA}), (${assignmentId}, ${A}, ${F}, ${inscricaoA})`)
      await tx.execute(sql`
        insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at,
          lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed,
          verifications, lessons_done_at, did_lessons, done_before_start)
        values (${assignmentId}, ${A}, ${S}, now(), 1, 1, 0, 0, 0, 0, 0, now(), true, false),
               (${assignmentId}, ${A}, ${F}, now(), 1, 0, 0, 0, 0, 0, 0, null, false, false)`)
    })
    const doneOf = async (profileId: string) => {
      const [row] = await withStaff(connection.db, (tx) =>
        tx.execute<{
          lessons_done: number
        }>(sql`select lessons_done from institutions.assignment_results
          where assignment_id = ${assignmentId} and profile_id = ${profileId}`),
      )
      return row?.lessons_done ?? null
    }
    const repo = new DrizzleProfileMergeInstitutionsRepository(connection.db, null)
    const pair = { sourceProfileId: S, targetProfileId: F }
    const runId = '5f5f5f5f-5f5f-4f5f-8f5f-5f5f5f5f5f5f'
    const preview = await repo.preview(runId, pair)
    const key = `institutions:activity:${assignmentId}`
    expect(preview.items.map((item) => item.key)).toEqual([key])
    const request = {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'apply' as const,
      peer: 'institutions' as const,
      runId,
      pair,
      consentHash: 'c'.repeat(64),
      inventoryHash: preview.inventoryHash,
      choices: { [key]: 'school' as const },
    }
    // Dois pedidos iguais ao mesmo tempo: um aplica, o outro devolve o recibo (nunca "mudou").
    const applied = await Promise.all([repo.apply(request), repo.apply(request)])
    expect(applied.map((receipt) => receipt.replay).sort()).toEqual([false, true])
    expect([await doneOf(S), await doneOf(F)]).toEqual([0, 1])
    const revert = {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'revert' as const,
      peer: 'institutions' as const,
      runId,
      pair,
      consentHash: 'c'.repeat(64),
    }
    const reverted = await Promise.all([repo.revert(revert), repo.revert(revert)])
    expect(reverted.map((receipt) => receipt.replay).sort()).toEqual([false, true])
    // A troca voltou uma vez só: cada resultado com o dono de antes.
    expect([await doneOf(S), await doneOf(F)]).toEqual([1, 0])
    const other = await repo
      .revert({ ...revert, consentHash: 'd'.repeat(64) })
      .catch((error: unknown) => error)
    expect(other instanceof ProfileMergeError).toBe(true)
  })
})
