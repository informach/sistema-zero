import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { InstitutionAssignmentService } from '../../src/application/institution-assignment.service'
import { InstitutionEnrollmentService } from '../../src/application/institution-enrollment.service'
import { InstitutionIdentityService } from '../../src/application/institution-identity.service'
import { InstitutionMuralService } from '../../src/application/institution-mural.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import type { AssignmentActor } from '../../src/domain/assignment'
import { EnrollmentInvalidError } from '../../src/domain/enrollment'
import { InvitationConflictError } from '../../src/domain/institution'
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
import { pgErrorCode } from '../../src/infrastructure/persistence/drizzle/pg-errors'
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

/**
 * Todas as tabelas do schema; tabela nova sem política faz o primeiro teste reprovar. E1
 * (04/12/2026, migrations 0014 e 0015): saíram `institution_codes`, `enrollment_plans`,
 * `courtesy_counts`, `courtesies` e `courtesy_grants` (as políticas e as permissões foram junto).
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
] as const
/**
 * Tabelas que o espaço da instituição NÃO lê: sem permissão, ler dá 42501 também na própria
 * instituição. E1: as duas que havia (`enrollment_plans` e `courtesy_grants`) saíram; a lista fica
 * para a próxima.
 */
const STAFF_ONLY_TABLES: readonly string[] = []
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

function hash(): string {
  return randomBytes(32).toString('hex')
}

/** `novo:<sha256 hex de lower(NFC(nome))|nascimento>`: a criança nova, ainda sem perfil. */
function novoRef(name: string, birthDate: string): string {
  const key = `${name.normalize('NFC').toLowerCase()}|${birthDate}`
  return `novo:${createHash('sha256').update(key).digest('hex')}`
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
    await connection.sql`truncate institutions.identity_intents, institutions.enrollment_authorization_decisions, institutions.assignment_results, institutions.assignment_recipients, institutions.assignments, institutions.enrollments, institutions.staff_entries, institutions.invitations, institutions.institutions`
    // E1: as duas são escolas (a clínica e a parceira saíram); só a grade.
    const a = await staff.createInstitution({
      kind: 'escola',
      name: 'Escola A',
      slug: 'escola-a',
      contractModes: ['grade'],
      document: null,
      createdBy: ACTOR.id,
    })
    const b = await staff.createInstitution({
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
    await staff.recordStaffEntry(A, ACTOR, 'Entrada da equipe na escola A')
    await staff.recordStaffEntry(B, ACTOR, 'Entrada da equipe na escola B')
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
      role: 'professor',
      tokenHash: hash(),
      invitedBy: ACTOR.id,
      expiresAt,
    })
    // Lote 14: uma inscrição esperando o pagamento em cada uma, gravada pelo espaço dela, com a
    // decisão da família (E1: sem o código; `code_id` fica nulo, como histórico).
    const semear = async (institutionId: string, accountId: string, grade: 'ef4' | null) => {
      const rows = await withInstitution(connection.db, institutionId, async (tx) => {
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
    await withStaff(connection.db, (tx) =>
      tx.execute(sql`
      insert into institutions.identity_intents (source_ref,institution_id,entity_kind,entity_id,subject_id,subject_kind,institution_kind,role,grade,version,state,payload)
      values (${`enrollment:${inscricaoA}:${PERFIL_SEMENTE_A}`}, ${A}, 'enrollment', ${inscricaoA}, ${PERFIL_SEMENTE_A}, 'profile', 'escola', 'aluno', 'ef4', 1, 'ended', '{}'::jsonb),
             (${`enrollment:${inscricaoB}:${PERFIL_SEMENTE_B}`}, ${B}, 'enrollment', ${inscricaoB}, ${PERFIL_SEMENTE_B}, 'profile', 'escola', 'aluno', 'ef4', 1, 'ended', '{}'::jsonb)`),
    )
    // Lote 18: uma tarefa passada em cada uma, com um destinatário (a inscrição semeada da própria
    // instituição) e um resultado, gravados pela equipe.
    const lessons = JSON.stringify([{ id: AULA, number: 1, title: 'Aula 1' }])
    const tarefas = await withStaff(connection.db, (tx) =>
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
    await withStaff(connection.db, async (tx) => {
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
      institutionName: 'Escola B',
      institutionKind: 'escola',
      role: 'coordenacao',
      emailHint: 'pr***@clinica-b.com',
      state: 'valid',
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
})
