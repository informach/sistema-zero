import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { InstitutionAreaService } from '../../src/application/institution-area.service'
import { InstitutionAssignmentService } from '../../src/application/institution-assignment.service'
import {
  familyCourtesyOffer,
  InstitutionCourtesyService,
} from '../../src/application/institution-courtesy.service'
import {
  childRefForNewChild,
  InstitutionEnrollmentService,
} from '../../src/application/institution-enrollment.service'
import { InstitutionIdentityService } from '../../src/application/institution-identity.service'
import { InstitutionMuralService } from '../../src/application/institution-mural.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { type AreaActor, ProfessionalInvalidError } from '../../src/domain/area'
import type { AssignmentActor } from '../../src/domain/assignment'
import { EnrollmentConflictError, type PendingEnrollmentPatch } from '../../src/domain/enrollment'
import { InstitutionCodeTakenError, InvitationConflictError } from '../../src/domain/institution'
import {
  areaTenantFactory,
  DrizzleAreaSystemRepository,
  DrizzleAreaTenantRepository,
} from '../../src/infrastructure/persistence/drizzle/area.repository'
import {
  assignmentTenantFactory,
  DrizzleAssignmentSystemRepository,
  DrizzleAssignmentTenantRepository,
} from '../../src/infrastructure/persistence/drizzle/assignment.repository'
import {
  courtesyTenantFactory,
  DrizzleCourtesyRepository,
  DrizzleCourtesyTenantRepository,
} from '../../src/infrastructure/persistence/drizzle/courtesy.repository'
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
import { pgErrorCode } from '../../src/infrastructure/persistence/drizzle/pg-errors'
import {
  ASSIGNMENT_CYCLE_LOCK_KEY,
  COURTESY_CYCLE_LOCK_KEY,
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
import {
  FakeAssignmentsGateway,
  FakeEvidenceWorld,
  lessonSetOption,
} from '../fakes/in-memory-assignments'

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

/** Todas as tabelas do schema; tabela nova sem política faz o primeiro teste reprovar. */
const TABLES = [
  'institutions',
  'institution_codes',
  'invitations',
  'staff_entries',
  'enrollments',
  'enrollment_plans',
  'courtesy_counts',
  'courtesies',
  'courtesy_grants',
  'assignments',
  'assignment_recipients',
  'assignment_results',
  'identity_intents',
  'enrollment_authorization_decisions',
] as const
/**
 * Tabelas que o espaço da instituição NÃO lê (lote 14): sem permissão, ler dá 42501 também na
 * própria instituição. A política existe por defesa em profundidade.
 */
const STAFF_ONLY_TABLES: readonly string[] = ['enrollment_plans', 'courtesy_grants']
const TENANT_TABLES = TABLES.filter((t) => !STAFF_ONLY_TABLES.includes(t))
const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }
/** As contas das famílias de A e de B (lote 14). */
const FAMILIA_A = '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a'
const FAMILIA_B = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'
const LEAD = '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c'
/** Lote 18: o conjunto, a aula e os perfis das sementes da tarefa (A) e do plano (B). */
const CONJUNTO = '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0d'
const CURSO = '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e'
const AULA = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f'
const PERFIL_SEMENTE_A = '1c1c1c1c-1c1c-4c1c-8c1c-1c1c1c1c1c1c'
const PERFIL_SEMENTE_B = '1d1d1d1d-1d1d-4d1d-8d1d-1d1d1d1d1d1d'

function hash(): string {
  return randomBytes(32).toString('hex')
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
  /** As cortesias semeadas de A e de B (lote 16). */
  let cortesiaA: string
  let cortesiaB: string
  /** A tarefa semeada de A e o plano semeado de B (lote 18). */
  let tarefaA: string
  let planoB: string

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

  beforeEach(async () => {
    await connection.sql`truncate institutions.identity_intents, institutions.enrollment_authorization_decisions, institutions.assignment_results, institutions.assignment_recipients, institutions.assignments, institutions.courtesy_grants, institutions.courtesies, institutions.courtesy_counts, institutions.enrollment_plans, institutions.enrollments, institutions.staff_entries, institutions.invitations, institutions.institution_codes, institutions.institutions`
    const a = await staff.createInstitution({
      kind: 'escola',
      name: 'Escola A',
      slug: 'escola-a',
      contractModes: ['grade', 'codigo'],
      document: null,
      createdBy: ACTOR.id,
    })
    const b = await staff.createInstitution({
      kind: 'clinica',
      name: 'Clínica B',
      slug: 'clinica-b',
      contractModes: ['codigo'],
      document: null,
      createdBy: ACTOR.id,
    })
    if (!a || !b) throw new Error('seed')
    A = a.id
    B = b.id
    const codeA = await staff.createCode(A, 'ESCOLA-AAAA', ACTOR.id)
    const codeB = await staff.createCode(B, 'CLINICA-BBBB', ACTOR.id)
    if (!codeA || !codeB) throw new Error('seed')
    await staff.recordStaffEntry(A, ACTOR, 'Entrada da equipe na escola A')
    await staff.recordStaffEntry(B, ACTOR, 'Entrada da equipe na clínica B')
    const expiresAt = new Date(Date.now() + 14 * 86_400_000)
    await new DrizzleTenantInstitutionRepository(connection.db, A).createInvitation({
      email: 'prof@escola-a.com',
      role: 'professor',
      tokenHash: hash(),
      invitedBy: ACTOR.id,
      expiresAt,
    })
    await new DrizzleTenantInstitutionRepository(connection.db, B).createInvitation({
      email: 'pro@clinica-b.com',
      role: 'profissional',
      tokenHash: hash(),
      invitedBy: ACTOR.id,
      expiresAt,
    })
    // Lote 14: uma inscrição esperando o pagamento em cada uma, gravada pelo espaço dela, e uma
    // linha de plano em cada (a equipe grava; o espaço nem lê).
    const semear = (
      institutionId: string,
      codeId: string,
      accountId: string,
      grade: 'ef4' | null,
    ) =>
      new DrizzleEnrollmentTenantRepository(connection.db, institutionId).createEnrollment({
        codeId,
        accountId,
        profileId: null,
        childName: 'Criança Semente',
        childBirthDate: '2017-04-10',
        childRef: childRefForNewChild('Criança Semente', '2017-04-10'),
        grade,
        professionalUserId: null,
        professionalName: null,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        authorizationText: 'Texto da autorização.',
        authorizedAt: new Date(),
      })
    inscricaoA = (await semear(A, codeA.id, FAMILIA_A, 'ef4')).id
    inscricaoB = (await semear(B, codeB.id, FAMILIA_B, null)).id
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.enrollment_plans (enrollment_id, institution_id, account_id, plan_source, plan_sku)
        values (${inscricaoA}, ${A}, ${FAMILIA_A}, 'plano-existente', 'comunidade-dos-criadores'),
               (${inscricaoB}, ${B}, ${FAMILIA_B}, 'plano-existente', 'comunidade-dos-criadores')`),
    )
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
      insert into institutions.identity_intents (source_ref,institution_id,entity_kind,entity_id,subject_id,subject_kind,institution_kind,role,grade,version,state,payload)
      values (${`enrollment:${inscricaoA}:${PERFIL_SEMENTE_A}`}, ${A}, 'enrollment', ${inscricaoA}, ${PERFIL_SEMENTE_A}, 'profile', 'escola', 'aluno', 'ef4', 1, 'ended', '{}'::jsonb),
             (${`enrollment:${inscricaoB}:${PERFIL_SEMENTE_B}`}, ${B}, 'enrollment', ${inscricaoB}, ${PERFIL_SEMENTE_B}, 'profile', 'clinica', 'aluno', null, 1, 'ended', '{}'::jsonb)`),
    )
    // Lote 16: a contagem (de um dia antigo), uma indicação aberta e um mês liberado em cada uma.
    const seeded = await withStaff(connection.db, async (tx) => {
      await tx.execute(sql`
        insert into institutions.courtesy_counts (institution_id, paying_families, counted_on)
        values (${A}, 0, '2000-01-01'), (${B}, 0, '2000-01-01')`)
      return tx.execute<{ id: string; institution_id: string }>(sql`
        insert into institutions.courtesies (institution_id, slot, email, child_name, indicated_via, indicated_by, invite_expires_at)
        values (${A}, 1, 'semente@a.com', 'Semente A', 'equipe', ${ACTOR.id}, now() + interval '30 days'),
               (${B}, 1, 'semente@b.com', 'Semente B', 'equipe', ${ACTOR.id}, now() + interval '30 days')
        returning id, institution_id`)
    })
    cortesiaA = seeded.find((r) => r.institution_id === A)?.id ?? ''
    cortesiaB = seeded.find((r) => r.institution_id === B)?.id ?? ''
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        insert into institutions.courtesy_grants (courtesy_id, institution_id, month, source_id, delivery_id, expires_at)
        values (${cortesiaA}, ${A}, '2026-11', 'semente-a', 'semente-a', now()),
               (${cortesiaB}, ${B}, '2026-11', 'semente-b', 'semente-b', now())`),
    )
    // Lote 18: uma tarefa passada em A e um plano em andamento em B, cada um com um destinatário
    // (a inscrição semeada da própria instituição) e um resultado, gravados pela equipe.
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
    const tarefas = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string; institution_id: string }>(sql`
        insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
          lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons,
          plan_profile_id, starts_at, passed_at, accept_late, objective)
        values (${A}, 'tarefa', 'ativa', ${ACTOR.id}, 'gestao', ${CONJUNTO}, 'Semente A', ${CURSO}, 'Curso',
                array[${AULA}]::uuid[], ${lessons}::jsonb, null, now() - interval '1 day', now() - interval '1 day', true, null),
               (${B}, 'plano', 'ativa', ${ACTOR.id}, 'profissional', ${CONJUNTO}, 'Semente B', ${CURSO}, 'Curso',
                array[${AULA}]::uuid[], ${lessons}::jsonb, ${PERFIL_SEMENTE_B}, now() - interval '1 day', now() - interval '1 day', false, 'Treinar passos')
        returning id, institution_id`),
    )
    tarefaA = tarefas.find((r) => r.institution_id === A)?.id ?? ''
    planoB = tarefas.find((r) => r.institution_id === B)?.id ?? ''
    await withStaff(connection.db, async (tx) => {
      await tx.execute(sql`
        insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id)
        values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_A}, ${inscricaoA}),
               (${planoB}, ${B}, ${PERFIL_SEMENTE_B}, ${inscricaoB})`)
      await tx.execute(sql`
        insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at,
          lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed,
          verifications, lessons_done_at, did_lessons, done_before_start)
        values (${tarefaA}, ${A}, ${PERFIL_SEMENTE_A}, now(), 1, 1, 0, 0, 0, 0, 0, now(), true, false),
               (${planoB}, ${B}, ${PERFIL_SEMENTE_B}, now(), 1, 1, 0, 0, 0, 0, 0, now(), true, false)`)
    })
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
    expect((await repo.codes()).map((c) => c.code)).toEqual(['CLINICA-BBBB'])
    expect((await repo.invitations()).map((i) => i.institutionId)).toEqual([B])
    expect((await repo.staffEntries()).map((e) => e.reason)).toEqual([
      'Entrada da equipe na clínica B',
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
        expect({ table, n: all?.n }).toEqual({ table, n: 1 })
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
            values (${A}, 'intruso@b.com', 'profissional', ${hash()}, ${ACTOR.id}, now() + interval '1 day')`),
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

    // O espaço não apaga convites, não mexe na instituição e não cria código (sem permissão).
    for (const statement of [
      sql`delete from institutions.invitations where institution_id = ${A}`,
      sql`update institutions.institutions set name = 'Invadida' where id = ${A}`,
      sql`insert into institutions.institution_codes (institution_id, code, created_by) values (${B}, 'NOVO-CODIGO', ${ACTOR.id})`,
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
    expect(detail?.codes.map((c) => c.code)).toEqual(['ESCOLA-AAAA'])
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
        institution_codes: 0,
        invitations: 0,
        staff_entries: 0,
        enrollments: 0,
        courtesy_counts: 0,
        courtesies: 0,
        assignments: 0,
        assignment_recipients: 0,
        assignment_results: 0,
        identity_intents: 0,
        enrollment_authorization_decisions: 0,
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
    expect(all.map((i) => i.name)).toEqual(['Clínica B', 'Escola A'])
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

  test('as regras do banco: slug e código únicos, grade só na escola', async () => {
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

    let taken: unknown = null
    try {
      await staff.createCode(B, 'ESCOLA-AAAA', ACTOR.id)
    } catch (error) {
      taken = error
    }
    expect(taken).toBeInstanceOf(InstitutionCodeTakenError)

    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.institutions (kind, name, slug, contract_modes, created_by)
            values ('clinica', 'Clínica com grade', 'clinica-grade', array['grade']::text[], ${ACTOR.id})`),
        ),
      ),
    ).toBe('23514')

    expect(
      await staff.createCode('00000000-0000-4000-8000-999999999999', 'NAO-EXISTE', ACTOR.id),
    ).toBeNull()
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
      institutionName: 'Clínica B',
      institutionKind: 'clinica',
      role: 'coordenacao',
      emailHint: 'pr***@clinica-b.com',
      state: 'valid',
    })
    const USER = '66666666-6666-4666-8666-666666666666'
    expect(
      await people.accept(token, { userId: USER, email: 'pro2@clinica-b.com', name: 'Pro' }),
    ).toEqual({
      institutionId: B,
      institutionName: 'Clínica B',
      institutionKind: 'clinica',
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

  // ── Lote 14: inscrições pelo código ───────────────────────────────────────────────────────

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
    const original = await new DrizzleEnrollmentRepository(connection.db).findWithContext(
      inscricaoA,
    )
    if (!original) throw new Error('seed')
    const patch: PendingEnrollmentPatch = {
      codeId: original.enrollment.codeId,
      childName: 'Outro nome',
      grade: null,
      professionalUserId: null,
      professionalName: null,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      authorizationText: 'Outro texto.',
      authorizedAt: new Date(),
    }
    expect(await repoB.updatePending(inscricaoA, FAMILIA_A, patch)).toBeNull()
    expect(await repoB.cancel(inscricaoA, FAMILIA_A, new Date())).toBeNull()
    expect(await repoB.end(inscricaoA, FAMILIA_A, new Date())).toBeNull()
    // A conta também é conferida: no espaço de A, a família de B não muda a inscrição de A.
    const repoA = new DrizzleEnrollmentTenantRepository(connection.db, A)
    expect(await repoA.updatePending(inscricaoA, FAMILIA_B, patch)).toBeNull()
    // Os profissionais de A não aparecem no espaço de B.
    const [conviteA] = await new DrizzleTenantInstitutionRepository(connection.db, A).invitations()
    expect(await repoB.findProfessional(conviteA?.id ?? '')).toBeNull()
    // Na visão da equipe, a inscrição de A continua igual.
    const intacta = await new DrizzleEnrollmentRepository(connection.db).findWithContext(inscricaoA)
    expect(intacta?.enrollment).toMatchObject({
      childName: 'Criança Semente',
      status: 'aguardando_pagamento',
      authorizationText: 'Texto da autorização.',
    })
  })

  test('o espaço de A não lê nem grava as linhas do plano, nem as dele; a equipe vê as duas tabelas', async () => {
    for (const statement of [
      sql`select * from institutions.enrollment_plans where institution_id = ${A}`,
      sql`insert into institutions.enrollment_plans (enrollment_id, institution_id, account_id, plan_source, plan_sku) values (${inscricaoA}, ${A}, ${FAMILIA_A}, 'plano-existente', 'comunidade-dos-criadores')`,
      sql`update institutions.enrollment_plans set plan_source = 'pagamento' where institution_id = ${A}`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, A, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }
    const counts = await withStaff(connection.db, async (tx) => {
      const [e] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.enrollments`,
      )
      const [p] = await tx.execute<{ n: number }>(
        sql`select count(*)::int as n from institutions.enrollment_plans`,
      )
      return [e?.n, p?.n]
    })
    expect(counts).toEqual([2, 2])
  })

  test('as regras do banco da inscrição: os CHECKs e os dois únicos parciais', async () => {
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
      sql`update institutions.enrollment_plans set plan_sku = 'perfil-extra' where enrollment_id = ${inscricaoA}`,
      sql`update institutions.enrollment_plans set plan_source = 'pagamento' where enrollment_id = ${inscricaoA}`,
    ]) {
      expect(await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement)))).toBe(
        '23514',
      )
    }
    // A mesma criança outra vez, aberta, na mesma instituição e conta: o único parcial recusa.
    const codigoB = await new DrizzleEnrollmentRepository(connection.db).findCode('CLINICA-BBBB')
    if (!codigoB) throw new Error('seed')
    let conflito: unknown = null
    try {
      await new DrizzleEnrollmentTenantRepository(connection.db, B).createEnrollment({
        codeId: codigoB.code.id,
        accountId: FAMILIA_B,
        profileId: null,
        childName: 'Criança Semente',
        childBirthDate: '2017-04-10',
        childRef: childRefForNewChild('Criança Semente', '2017-04-10'),
        grade: null,
        professionalUserId: null,
        professionalName: null,
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        authorizationText: 'Texto.',
        authorizedAt: new Date(),
      })
    } catch (error) {
      conflito = error
    }
    expect(conflito).toBeInstanceOf(EnrollmentConflictError)
    // Um pagamento conta para uma inscrição só.
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            update institutions.enrollment_plans set plan_source = 'pagamento', lead_id = ${LEAD}
            where enrollment_id in (${inscricaoA}, ${inscricaoB})`),
        ),
      ),
    ).toBe('23505')
  })

  test('o fluxo inteiro no banco: criar no espaço de A, confirmar e o espaço lê a inscrição sem o plano', async () => {
    await staff.updateInstitution(A, { status: 'em_uso' })
    const gateway = new FakeInstitutionsGateway()
    const service = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    const familia = { userId: '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0d' }
    const pedido = {
      code: 'ESCOLA-AAAA',
      child: { name: 'Theo Lima', birthDate: '2017-04-10' },
      grade: 'ef4',
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      responsible: true,
    }
    const criada = await service.create(pedido, familia)
    expect(criada.created).toBe(true)
    // A mesma criança outra vez atualiza a pendente.
    expect((await service.create(pedido, familia)).created).toBe(false)
    const segunda = await service.create(
      { ...pedido, child: { name: 'Lia Lima', birthDate: '2015-02-02' }, grade: 'ef6' },
      familia,
    )
    const pago = {
      accountId: familia.userId,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: LEAD,
    }
    // As duas pelo mesmo pagamento: a primeira conta como pagamento, a outra como plano existente.
    const primeira = await service.confirm({ ...pago, enrollmentId: criada.enrollment.id })
    expect(primeira.outcome).toBe('confirmada')
    expect((await service.confirm({ ...pago, enrollmentId: segunda.enrollment.id })).outcome).toBe(
      'confirmada',
    )
    expect((await service.confirm({ ...pago, enrollmentId: criada.enrollment.id })).outcome).toBe(
      'ja_confirmada',
    )
    const planos = await withStaff(connection.db, (tx) =>
      tx.execute<{ enrollment_id: string; plan_source: string }>(
        sql`select enrollment_id, plan_source from institutions.enrollment_plans where institution_id = ${A} and enrollment_id <> ${inscricaoA} order by plan_source`,
      ),
    )
    expect(planos.map((p) => [p.enrollment_id, p.plan_source])).toEqual([
      [criada.enrollment.id, 'pagamento'],
      [segunda.enrollment.id, 'plano-existente'],
    ])
    expect(gateway.studentSaves.map((s) => s.grade)).toEqual(['ef4', 'ef6'])
    // O espaço de A lê as inscrições confirmadas (sem nascimento, com o perfil) e não lê o plano.
    const vistas = await withInstitution(connection.db, A, (tx) =>
      tx.execute<{ status: string; child_birth_date: string | null; profile_id: string | null }>(
        sql`select status, child_birth_date, profile_id from institutions.enrollments where id = ${criada.enrollment.id}`,
      ),
    )
    expect(vistas[0]).toMatchObject({ status: 'confirmada', child_birth_date: null })
    expect(vistas[0]?.profile_id).toBe(primeira.enrollment?.child.profileId ?? '')
    expect(
      await sqlState(() =>
        withInstitution(connection.db, A, (tx) =>
          tx.execute(sql`select * from institutions.enrollment_plans`),
        ),
      ),
    ).toBe('42501')
    // A família lê pela conta; outra conta não acha.
    expect((await service.get(criada.enrollment.id, familia)).status).toBe('confirmada')
    let perdida: unknown = null
    try {
      await service.get(criada.enrollment.id, { userId: FAMILIA_B })
    } catch (error) {
      perdida = error
    }
    expect((perdida as Error | null)?.name).toBe('EnrollmentNotFoundError')
    // Encerrar: o vínculo sai antes e a inscrição vira encerrada; o plano fica.
    expect((await service.end(criada.enrollment.id, familia)).status).toBe('encerrada')
    expect(gateway.ends).toHaveLength(1)
  })

  test('reenviar a pendente por outro código da mesma instituição grava o código novo', async () => {
    await staff.updateInstitution(B, { status: 'em_uso' })
    const codigoNovo = await staff.createCode(B, 'CLINICA-NOVO', ACTOR.id)
    if (!codigoNovo) throw new Error('seed')
    const gateway = new FakeInstitutionsGateway()
    const service = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway,
        logger: silentLogger,
      }),
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    const familia = { userId: '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e01' }
    const pedido = (code: string) => ({
      code,
      child: { name: 'Davi Souza', birthDate: '2016-06-06' },
      professionalRef: null,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      responsible: true,
    })
    const primeira = await service.create(pedido('CLINICA-BBBB'), familia)
    // O código antigo é desativado com a inscrição esperando o pagamento.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.institution_codes set status = 'disabled', disabled_at = now() where code = 'CLINICA-BBBB'`,
      ),
    )
    const check = { enrollmentId: primeira.enrollment.id, accountId: familia.userId }
    expect((await service.check(check)).reason).toBe('codigo-desativado')
    const reenvio = await service.create(pedido('CLINICA-NOVO'), familia)
    expect(reenvio).toMatchObject({
      created: false,
      enrollment: { id: primeira.enrollment.id, code: 'CLINICA-NOVO', payable: true },
    })
    const [linha] = await withStaff(connection.db, (tx) =>
      tx.execute<{ code_id: string }>(
        sql`select code_id from institutions.enrollments where id = ${primeira.enrollment.id}`,
      ),
    )
    expect(linha?.code_id).toBe(codigoNovo.id)
    expect(await service.check(check)).toMatchObject({ payable: true, reason: null })
  })

  test('o pagamento vence o plano existente; teto do plano espera a criança; cancelar apaga o nascimento', async () => {
    await staff.updateInstitution(B, { status: 'em_uso' })
    const gateway = new FakeInstitutionsGateway()
    const service = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    const familia = { userId: '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e' }
    const pedido = (name: string) => ({
      code: 'CLINICA-BBBB',
      child: { name, birthDate: '2016-06-06' },
      professionalRef: null,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      responsible: true,
    })
    const a = await service.create(pedido('Ana Souza'), familia)
    await service.confirm({
      enrollmentId: a.enrollment.id,
      accountId: familia.userId,
      planSource: 'plano-existente',
      planSku: 'plano-familia-codigo',
      offerSlug: null,
      leadId: null,
    })
    const pago = await service.confirm({
      enrollmentId: a.enrollment.id,
      accountId: familia.userId,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-6-meses',
      leadId: '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f',
    })
    expect(pago.outcome).toBe('ja_confirmada')
    const [linha] = await withStaff(connection.db, (tx) =>
      tx.execute<{ plan_source: string; lead_id: string | null }>(
        sql`select plan_source, lead_id from institutions.enrollment_plans where enrollment_id = ${a.enrollment.id}`,
      ),
    )
    expect(linha).toEqual({
      plan_source: 'pagamento',
      lead_id: '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f',
    })
    // Teto do plano: a confirmação deixa esperando a criança, sem nascimento.
    gateway.profileLimit = 1
    const b = await service.create(pedido('Bia Souza'), familia)
    const espera = await service.confirm({
      enrollmentId: b.enrollment.id,
      accountId: familia.userId,
      planSource: 'plano-existente',
      planSku: 'plano-familia-codigo',
      offerSlug: null,
      leadId: null,
    })
    expect(espera.outcome).toBe('aguardando_crianca')
    const [esperando] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; child_birth_date: string | null }>(
        sql`select status, child_birth_date from institutions.enrollments where id = ${b.enrollment.id}`,
      ),
    )
    expect(esperando).toEqual({ status: 'aguardando_crianca', child_birth_date: null })
    // Pendente cancelada: o nascimento sai (CHECK), e o "plano existente" com a instituição pausada
    // é recusado.
    const c = await service.create(pedido('Caio Souza'), familia)
    await staff.updateInstitution(B, { status: 'pausada' })
    let recusa: unknown = null
    try {
      await service.confirm({
        enrollmentId: c.enrollment.id,
        accountId: familia.userId,
        planSource: 'plano-existente',
        planSku: 'comunidade-dos-criadores',
        offerSlug: null,
        leadId: null,
      })
    } catch (error) {
      recusa = error
    }
    expect((recusa as Error | null)?.name).toBe('InstitutionCodeUnavailableError')
    expect((await service.end(c.enrollment.id, familia)).status).toBe('cancelada')
    const [cancelada] = await withStaff(connection.db, (tx) =>
      tx.execute<{ child_birth_date: string | null; ended_by: string }>(
        sql`select child_birth_date, ended_by from institutions.enrollments where id = ${c.enrollment.id}`,
      ),
    )
    expect(cancelada).toEqual({ child_birth_date: null, ended_by: 'familia' })
  })

  // ── Lote 15: o preço do código na tela Planos ─────────────────────────────────────────────

  test('a elegibilidade ao código da família de A nunca traz a inscrição de B', async () => {
    await staff.updateInstitution(A, { status: 'em_uso' })
    await staff.updateInstitution(B, { status: 'em_uso' })
    const repo = new DrizzleEnrollmentRepository(connection.db)
    const gateway = new FakeInstitutionsGateway()
    const service = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway,
        logger: silentLogger,
      }),
      repo,
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
    })
    // Antes de confirmar, a pendente do pagamento não dá o preço a ninguém.
    expect((await service.codePlanEligibility({ accountId: FAMILIA_A })).eligible).toBe(false)
    const pagar = (enrollmentId: string, accountId: string, leadId: string) =>
      service.confirm({
        enrollmentId,
        accountId,
        planSource: 'pagamento',
        planSku: 'plano-familia-codigo',
        offerSlug: 'plano-familia-codigo-mensal',
        leadId,
      })
    expect((await pagar(inscricaoA, FAMILIA_A, LEAD)).outcome).toBe('confirmada')
    expect(
      (await pagar(inscricaoB, FAMILIA_B, '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0d')).outcome,
    ).toBe('confirmada')
    const deA = await service.codePlanEligibility({ accountId: FAMILIA_A })
    expect(deA).toMatchObject({
      eligible: true,
      institutions: [{ id: A, name: 'Escola A', kind: 'escola' }],
      enrollments: [{ id: inscricaoA, institutionId: A, status: 'confirmada' }],
    })
    expect(deA.enrollments).toHaveLength(1)
    const deB = await service.codePlanEligibility({ accountId: FAMILIA_B })
    expect(deB.institutions.map((i) => i.id)).toEqual([B])
    expect(deB.enrollments.map((e) => e.id)).toEqual([inscricaoB])
    // A leitura do repositório filtra pela conta no SQL (a equipe vê tudo; sem o filtro, vazaria).
    const linhas = await repo.listCodePlanCandidates(FAMILIA_A, 50)
    expect(linhas.map((l) => l.enrollment.accountId)).toEqual([FAMILIA_A])
    const ninguem = await service.codePlanEligibility({
      accountId: '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0e',
    })
    expect(ninguem).toEqual({ eligible: false, institutions: [], enrollments: [] })
    // A instituição pausada deixa de dar o preço; o código desativado, não.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.institution_codes set status = 'disabled', disabled_at = now() where code = 'CLINICA-BBBB'`,
      ),
    )
    expect((await service.codePlanEligibility({ accountId: FAMILIA_B })).eligible).toBe(true)
    await staff.updateInstitution(B, { status: 'pausada' })
    expect((await service.codePlanEligibility({ accountId: FAMILIA_B })).eligible).toBe(false)
  })

  // ── Lote 16: o plano de cortesia ──────────────────────────────────────────────────────────

  test('no papel de B, a cortesia de A não é lida, gravada, cancelada nem parada', async () => {
    // Inserir com o institution_id de A: a política (WITH CHECK) recusa.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`
            insert into institutions.courtesies (institution_id, slot, email, child_name, indicated_via, indicated_by, invite_expires_at)
            values (${A}, 2, 'intrusa@b.com', 'Intrusa', 'instituicao', ${ACTOR.id}, now() + interval '1 day')`),
        ),
      ),
    ).toBe('42501')
    // Mudar a de B para A também é recusado; atualizar a de A não alcança nada.
    expect(
      await sqlState(() =>
        withInstitution(connection.db, B, (tx) =>
          tx.execute(sql`update institutions.courtesies set institution_id = ${A}`),
        ),
      ),
    ).toBe('42501')
    const updated = await withInstitution(connection.db, B, (tx) =>
      tx.execute(
        sql`update institutions.courtesies set child_name = 'Invadida' where id = ${cortesiaA} returning id`,
      ),
    )
    expect(updated.length).toBe(0)
    // O espaço não apaga cortesias e não grava a contagem (só lê).
    for (const statement of [
      sql`delete from institutions.courtesies where id = ${cortesiaB}`,
      sql`update institutions.courtesy_counts set paying_families = 99`,
      sql`insert into institutions.courtesy_counts (institution_id, paying_families, counted_on) values (${B}, 1, '2026-12-01') on conflict do nothing`,
    ]) {
      expect(
        await sqlState(() => withInstitution(connection.db, B, (tx) => tx.execute(statement))),
      ).toBe('42501')
    }
    // Pelo repositório do espaço de B, nada alcança a cortesia de A.
    const repoB = new DrizzleCourtesyTenantRepository(connection.db, B)
    expect(await repoB.find(cortesiaA)).toBeNull()
    expect(await repoB.cancel(cortesiaA, new Date())).toBeNull()
    expect(await repoB.stopRenewal(cortesiaA, ACTOR.id, new Date())).toBeNull()
    const quadroB = await repoB.board()
    expect(quadroB?.items.map((i) => i.courtesy.id)).toEqual([cortesiaB])
    expect(quadroB?.count?.institutionId).toBe(B)
    // Na visão da equipe, a de A continua igual.
    const [intacta] = await withStaff(connection.db, (tx) =>
      tx.execute<{ child_name: string; status: string }>(
        sql`select child_name, status from institutions.courtesies where id = ${cortesiaA}`,
      ),
    )
    expect(intacta).toEqual({ child_name: 'Semente A', status: 'indicada' })
  })

  test('a FK composta recusa a cortesia de A apontando para a inscrição de B, também na equipe', async () => {
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(
            sql`update institutions.courtesies set enrollment_id = ${inscricaoB} where id = ${cortesiaA}`,
          ),
        ),
      ),
    ).toBe('23503')
    expect(
      await sqlState(() =>
        new DrizzleCourtesyRepository(connection.db).bind(cortesiaA, FAMILIA_B, inscricaoB),
      ),
    ).toBe('23503')
    // A inscrição da MESMA instituição passa.
    const presa = await new DrizzleCourtesyRepository(connection.db).bind(
      cortesiaA,
      FAMILIA_A,
      inscricaoA,
    )
    expect(presa).toMatchObject({ accountId: FAMILIA_A, enrollmentId: inscricaoA })
  })

  test('as regras do banco da cortesia: os únicos parciais, os CHECKs e a PK do mês', async () => {
    const inserir = (values: ReturnType<typeof sql>) =>
      sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.courtesies (institution_id, slot, email, child_name, indicated_via, indicated_by, invite_expires_at, account_id, enrollment_id)
            values ${values}`),
        ),
      )
    const OUTRA_CONTA = '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0d'
    // A vaga e o e-mail das abertas.
    expect(
      await inserir(
        sql`(${A}, 1, 'outra@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), null, null)`,
      ),
    ).toBe('23505')
    expect(
      await inserir(
        sql`(${A}, 2, 'semente@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), null, null)`,
      ),
    ).toBe('23505')
    // A conta e a inscrição das abertas.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.courtesies set account_id = ${FAMILIA_A}, enrollment_id = ${inscricaoA} where id = ${cortesiaA}`,
      ),
    )
    expect(
      await inserir(
        sql`(${A}, 3, 'conta@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), ${FAMILIA_A}, null)`,
      ),
    ).toBe('23505')
    expect(
      await inserir(
        sql`(${A}, 4, 'inscricao@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), ${OUTRA_CONTA}, ${inscricaoA})`,
      ),
    ).toBe('23505')
    // A mesma conta numa instituição diferente (cada uma gasta a vaga dela) passa.
    expect(
      await inserir(
        sql`(${B}, 2, 'semente@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), ${FAMILIA_A}, null)`,
      ),
    ).toBeNull()
    // A fechada libera a vaga, o e-mail, a conta e a inscrição.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.courtesies set status = 'cancelada', ended_at = now(), ended_reason = 'cancelada' where id = ${cortesiaA}`,
      ),
    )
    expect(
      await inserir(
        sql`(${A}, 1, 'semente@a.com', 'Outra', 'equipe', ${ACTOR.id}, now(), ${FAMILIA_A}, ${inscricaoA})`,
      ),
    ).toBeNull()
    // Os CHECKs de regra e de vocabulário.
    const checks = [
      sql`update institutions.courtesies set status = 'ativa' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set ended_at = now() where id = ${cortesiaB}`,
      sql`update institutions.courtesies set ended_reason = 'prazo' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set status = 'cancelada', ended_at = now() where id = ${cortesiaB}`,
      sql`update institutions.courtesies set granted_month = '2026-13', access_until = now() where id = ${cortesiaB}`,
      sql`update institutions.courtesies set granted_month = '2026-12' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set slot = 0 where id = ${cortesiaB}`,
      sql`update institutions.courtesies set slot = 51 where id = ${cortesiaB}`,
      sql`update institutions.courtesies set email = 'Maiuscula@b.com' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set status = 'sumida' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set indicated_via = 'outro' where id = ${cortesiaB}`,
      sql`update institutions.courtesies set child_name = '  a ' where id = ${cortesiaB}`,
      sql`update institutions.courtesy_counts set paying_families = -1 where institution_id = ${B}`,
      sql`update institutions.courtesy_grants set status = 'liberada' where courtesy_id = ${cortesiaB}`,
      sql`update institutions.courtesy_grants set month = '2026-1' where courtesy_id = ${cortesiaB}`,
      sql`update institutions.courtesy_grants set status = 'sumida' where courtesy_id = ${cortesiaB}`,
      sql`update institutions.enrollment_plans set plan_source = 'outra' where enrollment_id = ${inscricaoA}`,
    ]
    const estados: (string | null)[] = []
    for (const statement of checks) {
      estados.push(await sqlState(() => withStaff(connection.db, (tx) => tx.execute(statement))))
    }
    expect(estados).toEqual(checks.map(() => '23514'))
    // O CHECK novo da linha do plano aceita a cortesia (e as linhas de antes continuam valendo).
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(
            sql`update institutions.enrollment_plans set plan_source = 'cortesia' where enrollment_id = ${inscricaoA}`,
          ),
        ),
      ),
    ).toBeNull()
    // Um mês é liberado uma vez só (a PK).
    expect(
      await sqlState(() =>
        withStaff(connection.db, (tx) =>
          tx.execute(sql`
            insert into institutions.courtesy_grants (courtesy_id, institution_id, month, source_id, delivery_id, expires_at)
            values (${cortesiaB}, ${B}, '2026-11', 'de-novo', 'de-novo', now())`),
        ),
      ),
    ).toBe('23505')
    // O repositório: a linha existente volta igual (on conflict do nothing).
    const repo = new DrizzleCourtesyRepository(connection.db)
    const linha = await repo.ensureGrantRow({
      courtesyId: cortesiaB,
      institutionId: B,
      month: '2026-11',
      sourceId: 'outro',
      deliveryId: 'outro',
      expiresAt: new Date(),
    })
    expect(linha).toMatchObject({ sourceId: 'semente-b', status: 'pendente', attempts: 0 })
  })

  test('o fluxo inteiro no banco: contar, indicar no espaço de A, aceitar, renovar e encerrar', async () => {
    await staff.updateInstitution(A, { status: 'em_uso' })
    const gateway = new FakeInstitutionsGateway()
    const now = { value: new Date('2026-12-10T15:00:00Z') }
    const clock = () => now.value
    const courtesyRepo = new DrizzleCourtesyRepository(connection.db)
    const enrollmentRepo = new DrizzleEnrollmentRepository(connection.db)
    const enrollments = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      repo: enrollmentRepo,
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
      clock,
      courtesyOffer: (institutionId, account) =>
        familyCourtesyOffer(courtesyRepo, institutionId, account),
    })
    const service = new InstitutionCourtesyService({
      repo: courtesyRepo,
      tenant: courtesyTenantFactory(connection.db),
      staff,
      enrollmentRepo,
      enrollments,
      gateway,
      kidsCommunityUrl: 'https://kids.exemplo.com.br',
      lock: (work) => withSessionAdvisoryLock(connection.sql, COURTESY_CYCLE_LOCK_KEY, work),
      logger: silentLogger,
      clock,
    })
    // 20 famílias pagantes pelo código em A (cada uma pagou numa inscrição confirmada de lá).
    const [codigoA] = await new DrizzleTenantInstitutionRepository(connection.db, A).codes()
    const pagantes = await withStaff(connection.db, async (tx) => {
      const rows = await tx.execute<{ id: string; account_id: string }>(sql`
        with s as (
          select g, gen_random_uuid() as account, gen_random_uuid() as profile, gen_random_uuid() as link
          from generate_series(1, 20) g
        )
        insert into institutions.enrollments (institution_id, code_id, account_id, profile_id, child_name, child_ref, grade, status, authorization_version, authorization_text, authorized_at, auth_link_id, confirmed_at)
        select ${A}, ${codigoA?.id ?? ''}, account, profile, 'Pagante', 'profile:' || profile, 'ef4', 'confirmada', 'v', 't', now(), link, now() - (g || ' minutes')::interval
        from s
        returning id, account_id`)
      await tx.execute(sql`
        insert into institutions.enrollment_plans (enrollment_id, institution_id, account_id, plan_source, plan_sku, lead_id)
        select id, institution_id, account_id, 'pagamento', 'plano-familia-codigo', gen_random_uuid()
        from institutions.enrollments where child_name = 'Pagante'`)
      return rows
    })
    for (const row of pagantes) gateway.payingAccounts.add(row.account_id)
    // A semente de A sai do caminho (cancelada pelo espaço de A).
    expect(
      (await courtesyTenantFactory(connection.db)(A).cancel(cortesiaA, now.value))?.status,
    ).toBe('cancelada')
    // A contagem do dia: a equipe grava; o espaço de A lê só o número; B fica com zero.
    expect(await service.runCycle()).toBe('ran')
    expect(gateway.payerQueries.flat().sort()).toEqual(pagantes.map((p) => p.account_id).sort())
    const vistaA = await service.spaceView(A)
    expect(vistaA).toMatchObject({
      payingFamilies: 20,
      countedOn: '2026-12-10',
      slots: 1,
      open: 0,
      canIndicate: true,
    })
    expect((await service.spaceView(B)).payingFamilies).toBe(0)
    expect(await courtesyRepo.latestCountedOn()).toBe('2026-12-10')
    // Indicar no espaço de A (a gestão da escola).
    const gestora = {
      userId: '0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e',
      name: 'Gestora',
      role: 'gestao' as const,
    }
    const { courtesy, emailSent } = await service.indicate(
      A,
      { email: 'mae@escola-a.com', childName: 'Theo Lima' },
      gestora,
    )
    expect(emailSent).toBe(true)
    expect(gateway.emails.at(-1)?.input.variables.link).toBe(
      'https://kids.exemplo.com.br/codigo/ESCOLA-AAAA',
    )
    // A família vê a indicação nas opções, se inscreve e aceita.
    const familia = { userId: '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f', email: 'mae@escola-a.com' }
    expect((await enrollments.options('ESCOLA-AAAA', familia)).courtesy).toEqual({
      id: courtesy.id,
      childName: 'Theo Lima',
    })
    const { enrollment } = await enrollments.create(
      {
        code: 'ESCOLA-AAAA',
        child: { name: 'Theo Lima', birthDate: '2017-04-10' },
        grade: 'ef4',
        authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
        responsible: true,
      },
      familia,
    )
    const aceito = await service.accept(enrollment.id, familia)
    expect(aceito.enrollment.status).toBe('confirmada')
    expect(gateway.calls).toEqual(['grant', 'profile', 'studentLink'])
    const [linhaDoPlano] = await withStaff(connection.db, (tx) =>
      tx.execute<{ plan_source: string; offer_slug: string }>(
        sql`select plan_source, offer_slug from institutions.enrollment_plans where enrollment_id = ${enrollment.id}`,
      ),
    )
    expect(linhaDoPlano).toEqual({
      plan_source: 'cortesia',
      offer_slug: 'plano-familia-codigo-mensal',
    })
    // O espaço de A vê a ativa (sem conta nem plano); o de B não vê nada dela.
    const ativaA = (await service.spaceView(A)).courtesies.find((c) => c.id === courtesy.id)
    expect(ativaA).toMatchObject({
      status: 'ativa',
      childName: 'Theo L.',
      rank: 1,
      renews: true,
      lastDay: '2026-12-31',
    })
    expect((await service.spaceView(B)).courtesies.some((c) => c.id === courtesy.id)).toBe(false)
    const admin = await service.adminView(A)
    expect(admin.courtesies.find((c) => c.id === courtesy.id)?.grants).toEqual([
      { month: '2026-12', status: 'liberada', grantedAt: expect.any(String), attempts: 1 },
    ])
    // A renovação nos últimos 5 dias: o mês seguinte, uma vez só.
    now.value = new Date('2026-12-28T15:00:00Z')
    await service.runCycle()
    await service.runCycle()
    expect(gateway.grants.map((g) => g.sourceId.slice(-7))).toEqual(['2026-12', '2027-01'])
    const [renovada] = await withStaff(connection.db, (tx) =>
      tx.execute<{ granted_month: string; access_until: Date | string }>(
        sql`select granted_month, access_until from institutions.courtesies where id = ${courtesy.id}`,
      ),
    )
    expect(renovada?.granted_month).toBe('2027-01')
    // A contagem cai abaixo de 20: o aviso sai no último dia, uma vez; depois da validade, encerra.
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.courtesy_counts set paying_families = 19, counted_on = '2099-12-31' where institution_id = ${A}`,
      ),
    )
    now.value = new Date('2027-01-31T15:00:00Z')
    await service.runCycle()
    await service.runCycle()
    const avisos = gateway.emails.filter(
      (e) => e.input.templateKey === 'institutions-courtesy-ending',
    )
    expect(avisos.map((a) => a.idempotencyKey)).toEqual([
      `institutions-courtesy-ending:${courtesy.id}:2027-01`,
    ])
    now.value = new Date('2027-02-03T03:00:01Z')
    await service.runCycle()
    const encerrada = (await service.spaceView(A)).courtesies.find((c) => c.id === courtesy.id)
    expect(encerrada).toMatchObject({ status: 'encerrada', endedReason: 'contagem', rank: null })
    expect(gateway.grants).toHaveLength(2)
  })

  test('no banco: a indicação vencida vira cancelada, e a contagem só olha as elegíveis', async () => {
    const repo = new DrizzleCourtesyRepository(connection.db)
    // As sementes ainda não venceram.
    expect(await repo.expireInvites(new Date())).toBe(0)
    // A de B fica presa a uma conta COM um mês liberado: não vence pelo prazo (o ciclo termina o
    // aceite). A presa sem nenhum mês vence (o caso dos consertos da revisão, mais abaixo).
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.courtesies set account_id = ${FAMILIA_B}, granted_month = '2026-11', access_until = now() + interval '3 days' where id = ${cortesiaB}`,
      ),
    )
    expect(await repo.expireInvites(new Date(Date.now() + 31 * 86_400_000))).toBe(1)
    const [vencida] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; ended_reason: string }>(
        sql`select status, ended_reason from institutions.courtesies where id = ${cortesiaA}`,
      ),
    )
    expect(vencida).toEqual({ status: 'cancelada', ended_reason: 'prazo' })
    // As inscrições semeadas esperam o pagamento: nenhuma é candidata à contagem.
    expect(await repo.listPayerCandidates(null, 500)).toEqual([])
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.enrollments
        set status = 'aguardando_crianca', child_birth_date = null, confirmed_at = now()
        where id = ${inscricaoA}`),
    )
    expect(await repo.listPayerCandidates(null, 500)).toEqual([
      {
        accountId: FAMILIA_A,
        institutionId: A,
        enrollmentId: inscricaoA,
        confirmedAt: expect.any(String),
        paidHere: false,
      },
    ])
    // O cursor por conta passa da última.
    expect(await repo.listPayerCandidates(FAMILIA_A, 500)).toEqual([])
  })

  test('consertos da revisão no banco: o prazo da presa, a contagem de todas, descartar, parar e o 429', async () => {
    const repo = new DrizzleCourtesyRepository(connection.db)
    // A presa a uma conta sem nenhum mês liberado vence pelo prazo; a com um mês liberado, não.
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.courtesies
        set account_id = ${FAMILIA_A}, enrollment_id = ${inscricaoA}, invite_expires_at = now() - interval '1 day'
        where id = ${cortesiaA}`),
    )
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.courtesies
        set account_id = ${FAMILIA_B}, invite_expires_at = now() - interval '1 day',
            granted_month = '2026-11', access_until = now() + interval '3 days'
        where id = ${cortesiaB}`),
    )
    expect(await repo.expireInvites(new Date())).toBe(1)
    expect((await repo.findById(cortesiaA))?.endedReason).toBe('prazo')
    expect((await repo.findById(cortesiaB))?.status).toBe('indicada')
    // Uma linha `liberada` também segura (o mês saiu e a cortesia ainda não gravou o mês).
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.courtesies set granted_month = null, access_until = null where id = ${cortesiaB}`),
    )
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.courtesy_grants set status = 'liberada', granted_at = now() where courtesy_id = ${cortesiaB}`),
    )
    expect(await repo.expireInvites(new Date())).toBe(0)

    // A contagem grava todas as instituições: sem o modo codigo, zero.
    await staff.updateInstitution(B, { contractModes: ['vagas'] })
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.courtesy_counts set paying_families = 25 where institution_id = ${B}`,
      ),
    )
    expect(
      await repo.writeCounts(
        new Map([
          [A, 3],
          [B, 9],
        ]),
        '2026-12-10',
      ),
    ).toBe(2)
    const contagens = await withStaff(connection.db, (tx) =>
      tx.execute<{ institution_id: string; paying_families: number; counted_on: string }>(
        sql`select institution_id, paying_families, counted_on::text as counted_on from institutions.courtesy_counts order by paying_families desc`,
      ),
    )
    expect(contagens.map((c) => [c.institution_id, c.paying_families, c.counted_on])).toEqual([
      [A, 3, '2026-12-10'],
      [B, 0, '2026-12-10'],
    ])
    // Sem nenhuma instituição com codigo, o dia avança do mesmo jeito.
    await staff.updateInstitution(A, { contractModes: ['grade'] })
    await repo.writeCounts(new Map(), '2026-12-11')
    expect(await repo.latestCountedOn()).toBe('2026-12-11')

    // O 429 não conta tentativa; a falha comum conta.
    const semente = await withStaff(connection.db, async (tx) => {
      const [row] = await tx.execute<{ courtesy_id: string }>(
        sql`insert into institutions.courtesies (institution_id, slot, email, child_name, indicated_via, indicated_by, invite_expires_at)
            values (${A}, 2, 'nova@a.com', 'Nova Criança', 'equipe', ${ACTOR.id}, now() + interval '30 days')
            returning id as courtesy_id`,
      )
      return row?.courtesy_id ?? ''
    })
    await repo.ensureGrantRow({
      courtesyId: semente,
      institutionId: A,
      month: '2027-01',
      sourceId: 'x',
      deliveryId: 'x',
      expiresAt: new Date(),
    })
    expect(
      await repo.markGrant(semente, '2027-01', {
        outcome: 'pendente',
        httpStatus: 429,
        countAttempt: false,
      }),
    ).toMatchObject({ attempts: 0, lastStatus: 429 })
    expect(
      await repo.markGrant(semente, '2027-01', { outcome: 'pendente', httpStatus: 502 }),
    ).toMatchObject({ attempts: 1, lastStatus: 502 })
    // Descartar a pendente apaga a linha (uma vez).
    expect(await repo.discardPendingGrant(semente, '2027-01')).toBe(true)
    expect(await repo.discardPendingGrant(semente, '2027-01')).toBe(false)
    // A liberada não é descartada.
    expect(await repo.discardPendingGrant(cortesiaB, '2026-11')).toBe(false)

    // A renovação parada pelo sistema (a recusa do members): só na ativa, sem quem parou.
    expect(await repo.stopRenewalBySystem(semente, new Date())).toBeNull()
    const [inscricaoNova] = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        update institutions.enrollments
        set status = 'aguardando_crianca', child_birth_date = null, confirmed_at = now()
        where id = ${inscricaoA} returning id`),
    )
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
        update institutions.courtesies
        set status = 'ativa', account_id = ${FAMILIA_A}, enrollment_id = ${inscricaoNova?.id ?? ''},
            accepted_at = now(), granted_month = '2026-12', access_until = now() + interval '20 days'
        where id = ${semente}`),
    )
    const parada = await repo.stopRenewalBySystem(semente, new Date())
    expect(parada?.renewalStoppedAt).not.toBeNull()
    expect(parada?.renewalStoppedBy).toBeNull()
    expect(await repo.stopRenewalBySystem(semente, new Date())).toBeNull()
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

  test('lote 17: o espaço B não muda o mural de A; o espaço A muda o próprio e não muda nome, situação nem tipo', async () => {
    // As sementes: a escola A nasce ligada e a clínica B desligada (o padrão por tipo).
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
    const intacta = await new DrizzleEnrollmentRepository(connection.db).findWithContext(inscricaoA)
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

  // ── Lote 18: a tarefa e o plano combinado ──────────────────────────────────────────────────

  /** Uma inscrição confirmada gravada pela equipe (a criança que a instituição atende). */
  async function confirmada(
    institutionId: string,
    accountId: string,
    profileId: string,
    childName: string,
  ): Promise<string> {
    const rows = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.enrollments (institution_id, code_id, account_id, profile_id, child_name,
          child_ref, status, authorization_version, authorization_text, authorized_at, auth_link_id, confirmed_at)
        select ${institutionId}, c.id, ${accountId}, ${profileId}, ${childName}, ${`profile:${profileId}`},
          'confirmada', ${ENROLLMENT_AUTHORIZATION_VERSION}, 'Texto da autorização.', now(), ${profileId}, now()
        from institutions.institution_codes c where c.institution_id = ${institutionId} limit 1
        returning id`),
    )
    return rows[0]?.id ?? ''
  }

  test('lote 18: no papel de B, a tarefa de A não é lida, gravada nem mudada', async () => {
    const repoB = new DrizzleAssignmentTenantRepository(connection.db, B)
    expect(await repoB.find(tarefaA)).toBeNull()
    const list = await repoB.list({ scope: 'todas' }, 'abertas', 100)
    expect(list.map((x) => x.assignment.id)).toEqual([planoB])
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
          values (${planoB}, ${B}, ${PERFIL_SEMENTE_B}, now(), 0, 0, 0, 0, 0, 0, 0, false, false)`,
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
          values (${B}, ${input.kind}, ${input.requestId ?? null}, ${ACTOR.id}, 'profissional', ${CONJUNTO},
            'Nova', ${CURSO}, 'Curso', array[${AULA}]::uuid[], '[]'::jsonb, ${input.planProfile ?? null},
            ${input.due ? sql`now() + interval '2 days'` : null}, ${input.objective ?? null},
            ${input.kind === 'tarefa'})`),
      )
    // Um plano aberto por criança (o semeado de B está em andamento para a mesma criança).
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
        `insert into institutions.assignment_recipients (assignment_id, institution_id, profile_id, enrollment_id) values ('${planoB}', '${B}', '${novoPerfil}', '${inscricaoB}')`,
      )
      await tx.unsafe(
        `insert into institutions.assignment_results (assignment_id, institution_id, profile_id, cutoff_at, lessons_total, lessons_done, objectives_total, objectives_passed, quizzes_total, quizzes_passed, verifications, did_lessons, done_before_start) values ('${planoB}', '${B}', '${novoPerfil}', now(), 1, 1, 0, 0, 0, 0, 0, true, false)`,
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
        insert into institutions.enrollments (institution_id, code_id, account_id, profile_id, child_name,
          child_ref, grade, status, authorization_version, authorization_text, authorized_at)
        select ${A}, c.id, ${LEAD}, ${dora}, 'Nome Pendente', ${`profile:${dora}`}, 'ef9',
          'aguardando_pagamento', ${ENROLLMENT_AUTHORIZATION_VERSION}, 'Texto da autorização.', now()
        from institutions.institution_codes c where c.institution_id = ${A} limit 1`),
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

  // ── Lote 19: a área das instituições (contrato `lote-19-area.md`, seções 8 e 15.4) ──────────

  /** Uma pessoa com o convite aceito (gravado pela equipe; o vínculo do auth é de mentira). */
  async function membroAceito(
    institutionId: string,
    role: 'coordenacao' | 'profissional',
    name: string,
  ): Promise<{ userId: string; invitationId: string }> {
    const userId = randomUUID()
    const rows = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.invitations (institution_id, email, role, token_hash, status,
          invited_by, expires_at, accepted_at, accepted_user_id, accepted_name, auth_link_id)
        values (${institutionId}, ${`${userId.slice(0, 8)}@exemplo.com`}, ${role}, ${hash()},
          'accepted', ${ACTOR.id}, now() + interval '14 days', now(), ${userId}, ${name}, ${userId})
        returning id`),
    )
    return { userId, invitationId: rows[0]?.id ?? '' }
  }

  /** A criança confirmada atendida por alguém (a inscrição confirmada do lote 14). */
  async function atendida(
    institutionId: string,
    accountId: string,
    childName: string,
    professional: { userId: string; name: string } | null,
  ): Promise<{ enrollmentId: string; profileId: string }> {
    const profileId = randomUUID()
    const enrollmentId = await confirmada(institutionId, accountId, profileId, childName)
    if (professional)
      await withStaff(connection.db, (tx) =>
        tx.execute(sql`
          update institutions.enrollments
             set professional_user_id = ${professional.userId}, professional_name = ${professional.name}
           where id = ${enrollmentId}`),
      )
    return { enrollmentId, profileId }
  }

  /** Um plano combinado em andamento da criança (gravado pela equipe). */
  async function planoAtivo(institutionId: string, profileId: string): Promise<string> {
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
    const rows = await withStaff(connection.db, (tx) =>
      tx.execute<{ id: string }>(sql`
        insert into institutions.assignments (institution_id, kind, status, created_by, created_by_role,
          lesson_set_id, lesson_set_title, course_id, course_title, lesson_ids, lessons,
          plan_profile_id, starts_at, passed_at, accept_late, objective)
        values (${institutionId}, 'plano', 'ativa', ${ACTOR.id}, 'profissional', ${CONJUNTO}, 'Conjunto',
          ${CURSO}, 'Curso', array[${AULA}]::uuid[], ${lessons}::jsonb, ${profileId},
          now() - interval '1 day', now() - interval '1 day', false, 'Terminar o que começa')
        returning id`),
    )
    return rows[0]?.id ?? ''
  }

  /** O serviço da área sobre os repositórios de verdade e a borda de mentira. */
  function areaDeVerdade() {
    const world = new FakeEvidenceWorld()
    world.lesson(AULA)
    const gateway = new FakeAssignmentsGateway(world)
    const people = new InstitutionPeopleService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      tenant: tenantRepositoryFactory(connection.db),
      lookup: new DrizzleInvitationLookupRepository(connection.db),
      gateway,
      communityUrl: 'https://comunidade.exemplo',
      logger: silentLogger,
    })
    const enrollments = new InstitutionEnrollmentService({
      identity: new InstitutionIdentityService({
        repo: new DrizzleIdentityIntentRepository(connection.db),
        gateway: gateway,
        logger: silentLogger,
      }),
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway,
      logger: silentLogger,
      syncMural: async () => {},
    })
    const area = new InstitutionAreaService({
      tenant: areaTenantFactory(connection.db),
      system: new DrizzleAreaSystemRepository(connection.db),
      people,
      enrollments,
      gateway,
      logger: silentLogger,
    })
    return { world, gateway, people, enrollments, area }
  }

  test('lote 19: as leituras da área no papel de B nunca trazem nada de A', async () => {
    const profA = await membroAceito(A, 'profissional', 'Ana Prado')
    const kidA = await atendida(A, FAMILIA_A, 'Ana Semente', {
      userId: profA.userId,
      name: 'Ana P.',
    })
    await planoAtivo(A, kidA.profileId)
    const profB = await membroAceito(B, 'profissional', 'Camila Souza Lima')
    const kidB = await atendida(B, FAMILIA_B, 'Theo Martins', {
      userId: profB.userId,
      name: 'Camila L.',
    })
    const planB = await planoAtivo(B, kidB.profileId)
    const repoB = new DrizzleAreaTenantRepository(connection.db, B)
    const result = await repoB.run(null, async (reads) => ({
      institution: await reads.institution(),
      counts: await reads.counts(new Date()),
      children: await reads.children({ professionalUserId: null }, 200),
      childA: await reads.child(kidA.profileId, profA.userId),
      enrollmentA: await reads.enrollment(kidA.enrollmentId),
      professionals: await reads.professionals(),
      plansA: await reads.openPlansFor([kidA.profileId]),
      plansB: await reads.openPlansFor([kidB.profileId]),
      code: await reads.oldestActiveCode(),
      latest: await reads.latestCount(),
      acceptedA: await reads.acceptedProfessional(profA.invitationId),
      invitationA: await reads.invitation(profA.invitationId),
      childPlanA: await reads.childPlan(kidA.profileId),
      memberA: await reads.activeMember(profA.userId, 'profissional'),
    }))
    if (!result.ok) throw new Error('sem membro, a leitura roda')
    const v = result.value
    expect(v.institution?.id).toBe(B)
    expect(v.children.map((c) => c.enrollmentId)).toEqual([kidB.enrollmentId])
    expect(v.children[0]?.professional?.invitationId).toBe(profB.invitationId)
    expect(v.counts).toMatchObject({ children: 1, plansActive: 1, professionals: 1 })
    expect(v.childA).toBeNull()
    expect(v.enrollmentA).toBeNull()
    expect(v.professionals.map((p) => p.invitationId)).not.toContain(profA.invitationId)
    expect(v.professionals.find((p) => p.invitationId === profB.invitationId)).toMatchObject({
      children: 1,
      plansActive: 1,
    })
    expect(v.plansA).toEqual([])
    expect(v.plansB.map((p) => p.id)).toEqual([planB])
    expect(v.code).toBe('CLINICA-BBBB')
    expect(v.latest?.countedOn).toBe('2000-01-01')
    expect(v.acceptedA).toBeNull()
    expect(v.invitationA).toBeNull()
    expect(v.childPlanA).toBeNull()
    expect(v.memberA).toBe(false)
    // O membro de A pedindo pelo espaço de B: o convite aceito não está lá.
    expect(await repoB.run({ userId: profA.userId, role: 'profissional' }, async () => 1)).toEqual({
      ok: false,
    })
    // O filtro do profissional (AUTORIZAÇÃO) no papel de B: só as crianças dele.
    const mine = await repoB.run({ userId: profB.userId, role: 'profissional' }, (reads) =>
      reads.children({ professionalUserId: profB.userId }, 200),
    )
    expect(mine.ok && mine.value.map((c) => c.profileId)).toEqual([kidB.profileId])
  })

  test('lote 19: setProfessional e endByInstitution no papel de B não alcançam a inscrição de A', async () => {
    const kidA = await atendida(A, FAMILIA_A, 'Ana Semente', null)
    const profB = await membroAceito(B, 'profissional', 'Camila Souza Lima')
    const changed = await new DrizzleAreaTenantRepository(connection.db, B).run(null, (reads) =>
      reads.setProfessional(kidA.enrollmentId, { userId: profB.userId, name: 'Camila L.' }),
    )
    expect(changed).toEqual({ ok: true, value: null })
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

  test('lote 19: o convite aceito de A não serve como professionalRef numa inscrição de B', async () => {
    const { area } = areaDeVerdade()
    const coordB = await membroAceito(B, 'coordenacao', 'Sílvia Ramos')
    const profA = await membroAceito(A, 'profissional', 'Ana Prado')
    const kidB = await atendida(B, FAMILIA_B, 'Theo Martins', null)
    const actor: AreaActor = { userId: coordB.userId, name: 'Sílvia Ramos', role: 'coordenacao' }
    let refused: unknown = null
    try {
      await area.assignProfessional(
        B,
        kidB.enrollmentId,
        { professionalRef: profA.invitationId },
        actor,
      )
    } catch (error) {
      refused = error
    }
    expect(refused).toBeInstanceOf(ProfessionalInvalidError)
    // Direto no papel de B, o convite de A nem aparece.
    const seen = await new DrizzleAreaTenantRepository(connection.db, B).run(null, (reads) =>
      reads.acceptedProfessional(profA.invitationId),
    )
    expect(seen).toEqual({ ok: true, value: null })
  })

  test('lote 19: a entrada da equipe só pelo papel da equipe; no espaço, segue a permissão de hoje', async () => {
    const system = new DrizzleAreaSystemRepository(connection.db)
    const hourAgo = new Date(Date.now() - 60 * 60_000)
    expect(await system.recentStaffEntry(A, ACTOR.id, hourAgo)).not.toBeNull()
    // Outra pessoa, ou a janela que começa depois da entrada: nada.
    expect(await system.recentStaffEntry(A, randomUUID(), hourAgo)).toBeNull()
    expect(await system.recentStaffEntry(A, ACTOR.id, new Date(Date.now() + 60_000))).toBeNull()
    // O espaço de B lê `staff_entries` (o SELECT de hoje), mas só as linhas dele.
    const rows = await withInstitution(connection.db, B, (tx) =>
      tx.execute<{ institution_id: string }>(
        sql`select institution_id from institutions.staff_entries`,
      ),
    )
    expect(rows.map((r) => r.institution_id)).toEqual([B])
  })

  test('lote 19: o fluxo inteiro no SQL: convidar, aceitar, quem atende, a ficha, tirar do espaço', async () => {
    const { area, people, gateway } = areaDeVerdade()
    const coordB = await membroAceito(B, 'coordenacao', 'Sílvia Ramos')
    const coord: AreaActor = { userId: coordB.userId, name: 'Sílvia Ramos', role: 'coordenacao' }
    // Convidar pelo espaço (o papel é sempre `profissional`) e aceitar pelo link do e-mail.
    const invited = await area.invite(B, { email: 'camila@exemplo.com' }, coord)
    expect(invited.person).toMatchObject({ role: 'profissional', status: 'pending' })
    const link = gateway.emails.at(-1)?.input.variables.link ?? ''
    const token = new URL(link).searchParams.get('token') ?? ''
    const camilaId = randomUUID()
    await people.accept(token, {
      userId: camilaId,
      email: 'camila@exemplo.com',
      name: 'Camila Souza Lima',
    })
    const camila: AreaActor = { userId: camilaId, name: 'Camila Souza Lima', role: 'profissional' }
    // Uma criança confirmada, com o mural autorizado, e o plano em andamento.
    const kid = await atendida(B, FAMILIA_B, 'Theo Martins', null)
    await withStaff(connection.db, (tx) =>
      tx.execute(
        sql`update institutions.enrollments set mural_consent_at = now() where id = ${kid.enrollmentId}`,
      ),
    )
    await planoAtivo(B, kid.profileId)
    // Escolher quem atende.
    const { child } = await area.assignProfessional(
      B,
      kid.enrollmentId,
      { professionalRef: invited.person.invitationId },
      coord,
    )
    expect(child.professional).toEqual({
      ref: invited.person.invitationId,
      shortName: 'Camila L.',
      active: true,
    })
    expect(child.planPhase).toBe('em_andamento')
    // Camila vê só esta criança e abre a ficha (a parte do banco: a inscrição e o plano).
    const mine = await area.children(B, { kind: 'member', actor: camila })
    expect(mine.role === 'profissional' && mine.children.map((c) => c.profileId)).toEqual([
      kid.profileId,
    ])
    const file = await area.childFile(B, kid.profileId, { kind: 'member', actor: camila })
    expect(file.child).toMatchObject({ enrollmentId: kid.enrollmentId, name: 'Theo M.' })
    expect(file.plan?.assignment.objective).toBe('Terminar o que começa')
    // Tirar do espaço: `ended_by`, a autorização do mural zerada e o pedido de sincronização.
    const [before] = await withStaff(connection.db, (tx) =>
      tx.execute<{ requested: string }>(sql`
        select to_char(mural_sync_requested_at, 'YYYY-MM-DD"T"HH24:MI:SS.US') as requested
        from institutions.institutions where id = ${B}`),
    )
    const ended = await area.endEnrollment(B, kid.enrollmentId, coord)
    const [row] = await withStaff(connection.db, (tx) =>
      tx.execute<{ status: string; ended_by: string; mural_consent_at: string | null }>(sql`
        select status, ended_by, mural_consent_at from institutions.enrollments where id = ${kid.enrollmentId}`),
    )
    expect(row).toEqual({ status: 'encerrada', ended_by: 'instituicao', mural_consent_at: null })
    const [after] = await withStaff(connection.db, (tx) =>
      tx.execute<{ requested: string }>(sql`
        select to_char(mural_sync_requested_at, 'YYYY-MM-DD"T"HH24:MI:SS.US') as requested
        from institutions.institutions where id = ${B}`),
    )
    expect((after?.requested ?? '') > (before?.requested ?? '')).toBe(true)
    // Repetir devolve igual; Camila deixa de ver a criança.
    expect(await area.endEnrollment(B, kid.enrollmentId, coord)).toEqual(ended)
    const after2 = await area.children(B, { kind: 'member', actor: camila })
    expect(after2.role === 'profissional' && after2.children).toEqual([])
  })

  test('lote 19: prova por mutação: o `or true` no filtro do profissional e a política aberta', async () => {
    const profB = await membroAceito(B, 'profissional', 'Camila Souza Lima')
    const outraB = await membroAceito(B, 'profissional', 'Tânia Moura')
    await atendida(B, FAMILIA_B, 'Theo Martins', { userId: profB.userId, name: 'Camila L.' })
    await atendida(B, LEAD, 'Davi Pereira', { userId: outraB.userId, name: 'Tânia M.' })
    const kidA = await atendida(A, FAMILIA_A, 'Ana Semente', null)
    // Uma CÓPIA da consulta das crianças do profissional, com e sem o `or true` no filtro.
    const contar = (filtro: ReturnType<typeof sql>) =>
      withInstitution(connection.db, B, (tx) =>
        tx.execute<{ n: number }>(sql`
          select count(*)::int as n from institutions.enrollments
          where status = 'confirmada' and profile_id is not null and (${filtro})`),
      )
    expect((await contar(sql`professional_user_id = ${profB.userId}`))[0]?.n).toBe(1)
    expect((await contar(sql`professional_user_id = ${profB.userId} or true`))[0]?.n).toBe(2)
    // Abrir a política das inscrições (numa transação que volta atrás): B passa a ver a de A.
    let visto: string[] = []
    try {
      await connection.sql.begin(async (tx) => {
        await tx.unsafe(
          'alter policy enrollments_tenant_isolation on institutions.enrollments using (true)',
        )
        await tx`select set_config('app.institution_id', ${B}, true)`
        await tx.unsafe('set local role institutions_tenant')
        const rows =
          await tx`select id from institutions.enrollments where status = 'confirmada' and id = ${kidA.enrollmentId}`
        visto = rows.map((r) => String(r.id))
        throw new Error('desfaz')
      })
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'desfaz') throw error
    }
    expect(visto).toEqual([kidA.enrollmentId])
    // A política voltou: o repositório de B não vê a inscrição de A.
    const back = await new DrizzleAreaTenantRepository(connection.db, B).run(null, (reads) =>
      reads.enrollment(kidA.enrollmentId),
    )
    expect(back).toEqual({ ok: true, value: null })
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
    gateway.profileLimit = 1
    await new DrizzleEnrollmentRepository(connection.db).waitForChild(inscricaoB, {
      source: 'plano-existente',
      sku: 'comunidade-dos-criadores',
      offerSlug: null,
      leadId: null,
    })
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
    let archived = 0
    gateway.beforeIdentityApply = async (command) => {
      if (command.state === 'active' && archived === 0) {
        archived++
        gateway.profiles.get(command.scope.subjectId)!.archived = true
      }
    }
    const result = await service.confirm({
      enrollmentId: inscricaoA,
      accountId: FAMILIA_A,
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: LEAD,
    })
    expect(archived).toBe(1)
    expect(result.outcome).toBe('aguardando_crianca')
    expect(result.enrollment?.child.profileId).toBeNull()
    const queue = await withStaff(connection.db, (tx) =>
      tx.execute<{ state: string; version: number; acknowledged_version: number }>(sql`
      select state,version,acknowledged_version from institutions.identity_intents where entity_id=${inscricaoA} and role='aluno' and state='ended'`),
    )
    expect(queue.some((row) => row.version === row.acknowledged_version && row.version > 1)).toBe(
      true,
    )
    expect(gateway.identityCommands.some((command) => command.state === 'ended')).toBe(true)
    const account = { userId: FAMILIA_A }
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
    const [plans] = await withStaff(connection.db, (tx) =>
      tx.execute<{ n: number }>(sql`
      select count(*)::int n from institutions.enrollment_plans where enrollment_id=${inscricaoA}`),
    )
    expect(plans?.n).toBe(1)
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
      institutionKind: 'clinica',
      institutionName: 'Clínica B',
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
})
