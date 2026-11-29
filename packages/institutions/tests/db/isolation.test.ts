import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { ENROLLMENT_AUTHORIZATION_VERSION } from '@sistemazero/core/institutions'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import {
  childRefForNewChild,
  InstitutionEnrollmentService,
} from '../../src/application/institution-enrollment.service'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { EnrollmentConflictError, type PendingEnrollmentPatch } from '../../src/domain/enrollment'
import { InstitutionCodeTakenError, InvitationConflictError } from '../../src/domain/institution'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleEnrollmentRepository,
  DrizzleEnrollmentTenantRepository,
  enrollmentTenantFactory,
} from '../../src/infrastructure/persistence/drizzle/enrollment.repository'
import {
  DrizzleInvitationLookupRepository,
  DrizzleStaffInstitutionRepository,
  DrizzleTenantInstitutionRepository,
  tenantRepositoryFactory,
} from '../../src/infrastructure/persistence/drizzle/institution.repository'
import { pgErrorCode } from '../../src/infrastructure/persistence/drizzle/pg-errors'
import {
  InvalidInstitutionIdError,
  STAFF_ROLE,
  TENANT_ROLE,
  withInstitution,
  withStaff,
} from '../../src/infrastructure/persistence/drizzle/tenant'
import { FakeInstitutionsGateway, silentLogger } from '../fakes/in-memory'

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
] as const
/**
 * Tabelas que o espaço da instituição NÃO lê (lote 14): sem permissão, ler dá 42501 também na
 * própria instituição. A política existe por defesa em profundidade.
 */
const STAFF_ONLY_TABLES: readonly string[] = ['enrollment_plans']
const TENANT_TABLES = TABLES.filter((t) => !STAFF_ONLY_TABLES.includes(t))
const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }
/** As contas das famílias de A e de B (lote 14). */
const FAMILIA_A = '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a'
const FAMILIA_B = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'
const LEAD = '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c'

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
  })

  afterAll(async () => {
    await connection?.close()
  })

  beforeEach(async () => {
    await connection.sql`truncate institutions.enrollment_plans, institutions.enrollments, institutions.staff_entries, institutions.invitations, institutions.institution_codes, institutions.institutions`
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
    const service = new InstitutionEnrollmentService({
      repo: new DrizzleEnrollmentRepository(connection.db),
      tenant: enrollmentTenantFactory(connection.db),
      gateway: new FakeInstitutionsGateway(),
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
    const service = new InstitutionEnrollmentService({
      repo,
      tenant: enrollmentTenantFactory(connection.db),
      gateway: new FakeInstitutionsGateway(),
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
})
