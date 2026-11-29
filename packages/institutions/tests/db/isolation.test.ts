import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { InstitutionPeopleService } from '../../src/application/institution-people.service'
import { InstitutionCodeTakenError, InvitationConflictError } from '../../src/domain/institution'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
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
})
