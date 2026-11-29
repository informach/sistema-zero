import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { InstitutionCodeTakenError } from '../../src/domain/institution'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleStaffInstitutionRepository,
  DrizzleTenantInstitutionRepository,
} from '../../src/infrastructure/persistence/drizzle/institution.repository'
import { pgErrorCode } from '../../src/infrastructure/persistence/drizzle/pg-errors'
import {
  InvalidInstitutionIdError,
  STAFF_ROLE,
  TENANT_ROLE,
  withInstitution,
  withStaff,
} from '../../src/infrastructure/persistence/drizzle/tenant'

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
const TABLES = ['institutions', 'institution_codes', 'invitations', 'staff_entries'] as const
const ACTOR = { id: '11111111-1111-4111-8111-111111111111', name: 'Equipe' }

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
    await connection.sql`truncate institutions.staff_entries, institutions.invitations, institutions.institution_codes, institutions.institutions`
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
    await staff.createCode(A, 'ESCOLA-AAAA', ACTOR.id)
    await staff.createCode(B, 'CLINICA-BBBB', ACTOR.id)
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
      for (const table of TABLES.filter((t) => t !== 'institutions')) {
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
    expect(await repoB.revokeInvitation(invitationOfA.id)).toBe(false)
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
        for (const table of TABLES) {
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
      expect(counts).toEqual([0, 0, 0, 0])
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
})
