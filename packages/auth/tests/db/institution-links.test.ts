import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { InstitutionIdentityCommand } from '@sistemazero/core/institutions'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import {
  InstitutionLinkProjectionFixture,
  type SaveInstitutionLinkInput,
} from '../fakes/institution-link-projection'

/**
 * Vínculos com instituições (Famílias e Escolas, lote 10) no Postgres REAL: o que o fake não
 * prova. O único parcial decide entre criar e atualizar (inclusive em pedidos simultâneos), os
 * CHECKs seguram o vocabulário e as regras de sujeito, a leitura do token filtra por id E tipo, e
 * a exclusão da conta leva os vínculos dela e dos perfis. Mesmo banco e mesma regra de pulo de
 * `repositories.test.ts` (`TEST_DATABASE_URL`, senão o Docker local na 5433 em `sistemazero_test`).
 */
const TEST_DB_NAME = 'sistemazero_test'
const FALLBACK_URL = 'postgres://postgres:postgres@localhost:5433/sistemazero'

async function prepareTestDatabase(): Promise<string | null> {
  const override = process.env.TEST_DATABASE_URL
  const baseUrl = override ?? process.env.DATABASE_URL ?? FALLBACK_URL
  const admin = postgres(baseUrl, { max: 1, connect_timeout: 2, onnotice: () => {} })
  try {
    await admin`select 1`
    if (override) return override
    try {
      await admin.unsafe(`CREATE DATABASE ${TEST_DB_NAME}`)
    } catch (error) {
      if ((error as { code?: string }).code !== '42P04') throw error
    }
    const url = new URL(baseUrl)
    url.pathname = `/${TEST_DB_NAME}`
    return url.toString()
  } catch {
    return null
  } finally {
    await admin.end({ timeout: 1 }).catch(() => {})
  }
}

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível: vínculos com instituições PULADOS.')
}

const ESCOLA = '11111111-1111-4111-8111-111111111111'
const CLINICA = '22222222-2222-4222-8222-222222222222'

describe.skipIf(!testDatabaseUrl)('Vínculos com instituições no Postgres real', () => {
  let conn: DbConnection
  let links: InstitutionLinkProjectionFixture
  let users: DrizzleUserRepository

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string, { max: 6 })
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '..',
        '..',
        'src',
        'infrastructure',
        'persistence',
        'drizzle',
        'migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    links = new InstitutionLinkProjectionFixture(conn.db)
    users = new DrizzleUserRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close()
  })

  beforeEach(async () => {
    await conn.sql`delete from auth.institution_link_sources`
    await conn.sql`delete from auth.institution_links`
  })

  async function newAccount(): Promise<string> {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`vinculo-${randomUUID().slice(0, 12)}@example.com`),
      passwordHash: 'hash:x',
      firstName: 'Ana',
      lastName: 'Souza',
    })
    await users.create(user)
    return user.id
  }

  async function newProfile(accountId: string, id: string = randomUUID()): Promise<string> {
    // Data como texto ISO: o postgres.js no Bun não serializa Date cru em parâmetro solto.
    const now = new Date().toISOString()
    await conn.sql`
      insert into auth.profiles (id, account_user_id, name, created_at, updated_at)
      values (${id}, ${accountId}, 'Bia Souza', ${now}, ${now})`
    return id
  }

  function input(over: Partial<SaveInstitutionLinkInput>): SaveInstitutionLinkInput {
    return {
      id: randomUUID(),
      subjectId: randomUUID(),
      subjectKind: 'account',
      institutionId: ESCOLA,
      institutionKind: 'escola',
      role: 'professor',
      grade: null,
      status: 'active',
      endsAt: null,
      now: new Date(Date.now() - 60_000),
      ...over,
    }
  }

  test('gravar cria e, de novo, atualiza a mesma linha (o único parcial decide)', async () => {
    const subjectId = randomUUID()
    const first = await links.save(input({ subjectId }))
    expect(first.created).toBe(true)
    const startsAt = first.link.startsAt

    const endsAt = new Date(Date.now() + 86_400_000)
    const second = await links.save(input({ subjectId, endsAt, status: 'active' }))
    expect(second.created).toBe(false)
    expect(second.link.id).toBe(first.link.id)
    expect(second.link.endsAt?.getTime()).toBe(endsAt.getTime())
    // Sem início no pedido, o gravado continua.
    expect(second.link.startsAt.getTime()).toBe(startsAt.getTime())
  })

  test('pedidos simultâneos deixam UM vínculo aberto', async () => {
    const subjectId = randomUUID()
    const results = await Promise.all(
      Array.from({ length: 5 }, () => links.save(input({ subjectId }))),
    )
    expect(results.filter((r) => r.created)).toHaveLength(1)
    const [row] = await conn.sql<{ count: number }[]>`
      select count(*)::int as count from auth.institution_links where subject_id = ${subjectId}`
    expect(row?.count).toBe(1)
  })

  test('encerrar é idempotente e libera um vínculo novo do mesmo papel', async () => {
    const subjectId = randomUUID()
    const { link } = await links.save(input({ subjectId }))
    const at = new Date()
    const ended = await links.end(link.id, at)
    expect(ended?.status).toBe('ended')
    expect(ended?.endsAt?.getTime()).toBe(at.getTime())
    const again = await links.end(link.id, new Date(Date.now() + 60_000))
    expect(again?.endsAt?.getTime()).toBe(at.getTime())
    expect(await links.end(randomUUID(), new Date())).toBeNull()

    const renewed = await links.save(input({ subjectId }))
    expect(renewed.created).toBe(true)
    expect(renewed.link.id).not.toBe(link.id)
  })

  test('a leitura do token: ativo e no prazo, por id E tipo, em ordem e com limite', async () => {
    // Perfil-padrão legado: o mesmo id para a conta (equipe) e o perfil (aluno).
    const shared = randomUUID()
    await links.save(input({ subjectId: shared, role: 'gestao' }))
    await links.save(
      input({ subjectId: shared, subjectKind: 'profile', role: 'aluno', grade: 'ef4' }),
    )
    await links.save(
      input({
        subjectId: shared,
        institutionId: CLINICA,
        institutionKind: 'clinica',
        role: 'coordenacao',
        status: 'pending',
      }),
    )
    await links.save(
      input({
        subjectId: shared,
        institutionId: CLINICA,
        institutionKind: 'clinica',
        role: 'profissional',
        startsAt: new Date(Date.now() + 3_600_000),
      }),
    )
    const now = new Date()
    const account = await links.listInForce({ id: shared, kind: 'account' }, now, 10)
    expect(account.map((l) => l.role)).toEqual(['gestao'])
    const profile = await links.listInForce({ id: shared, kind: 'profile' }, now, 10)
    expect(profile.map((l) => [l.role, l.grade])).toEqual([['aluno', 'ef4']])

    const many = randomUUID()
    for (let n = 0; n < 12; n++) {
      await links.save(
        input({
          subjectId: many,
          institutionId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
          institutionKind: 'parceira',
          role: 'profissional',
          startsAt: new Date(Date.now() - 600_000 + n * 1000),
        }),
      )
    }
    const limited = await links.listInForce({ id: many, kind: 'account' }, new Date(), 10)
    expect(limited).toHaveLength(10)
    expect(limited[0]?.institutionId).toBe('00000000-0000-4000-8000-000000000000')

    // Jornada única (J4b): a equipe da escola é achada direto, sem o teto de 10 da claim.
    expect(await links.hasInForceSchoolStaff(many, new Date())).toBe(false)
    await links.save(
      input({
        subjectId: many,
        institutionId: ESCOLA,
        institutionKind: 'escola',
        role: 'professor',
        startsAt: new Date(Date.now() - 1000),
      }),
    )
    expect(await links.hasInForceSchoolStaff(many, new Date())).toBe(true)
    expect(await links.hasInForceSchoolStaff(shared, now)).toBe(true)

    const found = await links.findInForce({ subjectId: shared, institutionId: ESCOLA, at: now })
    expect(found.map((l) => l.role).sort()).toEqual(['aluno', 'gestao'])
    expect(
      (
        await links.findInForce({
          subjectId: shared,
          subjectKind: 'account',
          institutionId: ESCOLA,
          role: 'aluno',
          at: now,
        })
      ).length,
    ).toBe(0)
  })

  test('os CHECKs seguram vocabulário e sujeito', async () => {
    const now = new Date().toISOString()
    const insert = (over: Record<string, unknown>) => {
      const row = {
        id: randomUUID(),
        subject_id: randomUUID(),
        subject_kind: 'account',
        institution_id: ESCOLA,
        institution_kind: 'escola',
        role: 'professor',
        grade: null,
        status: 'active',
        starts_at: now,
        ends_at: null,
        created_at: now,
        updated_at: now,
        ...over,
      }
      return conn.sql`insert into auth.institution_links ${conn.sql(row)}`
    }
    const code = async (promise: Promise<unknown>) => {
      try {
        await promise
        return 'ok'
      } catch (error) {
        return (error as { code?: string }).code
      }
    }
    expect(await code(insert({}))).toBe('ok')
    // Aluno é perfil; equipe é conta.
    expect(await code(insert({ role: 'aluno' }))).toBe('23514')
    expect(await code(insert({ subject_kind: 'profile' }))).toBe('23514')
    // Vocabulário.
    expect(await code(insert({ role: 'diretor' }))).toBe('23514')
    expect(await code(insert({ institution_kind: 'faculdade' }))).toBe('23514')
    expect(await code(insert({ status: 'revoked' }))).toBe('23514')
    // Ano escolar só no aluno.
    expect(await code(insert({ grade: 'ef1' }))).toBe('23514')
    expect(await code(insert({ subject_kind: 'profile', role: 'aluno', grade: 'ef10' }))).toBe(
      '23514',
    )
    expect(await code(insert({ subject_kind: 'profile', role: 'aluno', grade: 'em3' }))).toBe('ok')
    // Encerrado sempre com a data do fim.
    expect(await code(insert({ status: 'ended' }))).toBe('23514')
  })

  test('regravar conserva estado, ano e fim que não vieram; o fim antes do início gravado é recusado', async () => {
    const accountId = await newAccount()
    const childId = await newProfile(accountId)
    const fim = new Date(Date.now() + 90 * 86_400_000)
    const base = { subjectId: childId, subjectKind: 'profile' as const, role: 'aluno' as const }
    await links.save(input({ ...base, grade: 'ef5', status: 'pending', endsAt: fim }))
    const kept = await links.save(
      input({ ...base, grade: undefined, status: undefined, endsAt: undefined }),
    )
    expect(kept.created).toBe(false)
    expect(kept.link).toMatchObject({ status: 'pending', grade: 'ef5' })
    expect(kept.link.endsAt?.getTime()).toBe(fim.getTime())

    const pessoa = await newAccount()
    const inicio = new Date(Date.now() + 30 * 86_400_000)
    await links.save(input({ subjectId: pessoa, role: 'professor', startsAt: inicio }))
    let refused: unknown = null
    try {
      await links.save(
        input({
          subjectId: pessoa,
          role: 'professor',
          endsAt: new Date(inicio.getTime() - 86_400_000),
        }),
      )
    } catch (error) {
      refused = error
    }
    expect((refused as Error | null)?.message).toBe('O fim do vínculo precisa ser depois do início')
  })

  test('arquivar o perfil encerra os vínculos dele (e só os dele)', async () => {
    const accountId = await newAccount()
    const childId = await newProfile(accountId)
    const siblingId = await newProfile(accountId)
    await links.save(input({ subjectId: childId, subjectKind: 'profile', role: 'aluno' }))
    await links.save(input({ subjectId: siblingId, subjectKind: 'profile', role: 'aluno' }))
    const profiles = new DrizzleProfileRepository(conn.db)
    expect(
      await profiles.archiveOwned({ accountUserId: accountId, profileId: childId }, new Date()),
    ).toBe(true)
    const rows = await conn.sql<{ subject_id: string; status: string; ends_at: Date | null }[]>`
      select subject_id, status, ends_at from auth.institution_links order by subject_id`
    const byId = new Map(rows.map((r) => [r.subject_id, r]))
    expect(byId.get(childId)?.status).toBe('ended')
    expect(byId.get(childId)?.ends_at).not.toBeNull()
    expect(byId.get(siblingId)?.status).toBe('active')
  })

  test('excluir a conta apaga os vínculos dela e dos perfis, e só eles', async () => {
    const accountId = await newAccount()
    const childId = await newProfile(accountId)
    const legacyId = await newProfile(accountId, accountId)
    const otherAccount = await newAccount()
    await links.save(input({ subjectId: accountId, role: 'gestao' }))
    await links.save(input({ subjectId: childId, subjectKind: 'profile', role: 'aluno' }))
    await links.save(
      input({
        subjectId: legacyId,
        subjectKind: 'profile',
        role: 'aluno',
        institutionId: CLINICA,
        institutionKind: 'clinica',
      }),
    )
    await links.save(input({ subjectId: otherAccount, role: 'professor' }))

    await users.deleteById(accountId)

    const rows = await conn.sql<{ subject_id: string }[]>`
      select subject_id from auth.institution_links`
    expect(rows.map((r) => r.subject_id)).toEqual([otherAccount])
  })
  test('review-001: fontes simultâneas agregam; tombstone vence replay de ativação', async () => {
    const subjectId = await newAccount()
    const command: InstitutionIdentityCommand = {
      sourceRef: `invitation:${randomUUID()}:${subjectId}`,
      version: 1,
      state: 'prepared',
      scope: {
        subjectId,
        subjectKind: 'account',
        institutionId: ESCOLA,
        institutionKind: 'escola',
        role: 'professor',
        grade: null,
      },
    }
    const now = new Date()
    expect((await links.applySource(command, now)).active).toBe(false)
    expect(await links.findInForce({ subjectId, institutionId: ESCOLA, at: now })).toHaveLength(0)
    await links.applySource({ ...command, version: 3, state: 'ended' }, now)
    expect((await links.applySource({ ...command, version: 2, state: 'active' }, now)).state).toBe(
      'ended',
    )
    const other = { ...command, sourceRef: `invitation:${randomUUID()}:${subjectId}` }
    await Promise.all([
      links.applySource({ ...command, version: 2, state: 'active' }, now),
      links.applySource({ ...other, version: 1, state: 'active' }, now),
    ])
    expect(await links.findInForce({ subjectId, institutionId: ESCOLA, at: now })).toHaveLength(1)
    await links.applySource({ ...command, version: 3, state: 'ended' }, now)
    expect(await links.findInForce({ subjectId, institutionId: ESCOLA, at: now })).toHaveLength(1)
    await Promise.all([
      links.applySource({ ...other, version: 3, state: 'ended' }, now),
      links.applySource({ ...other, version: 2, state: 'active' }, now),
    ])
    expect(await links.findInForce({ subjectId, institutionId: ESCOLA, at: now })).toHaveLength(0)
    const [tombstone] = await conn.sql<{ version: number; state: string }[]>`
      select version,state from auth.institution_link_sources where source_ref=${other.sourceRef}`
    expect(tombstone).toEqual({ version: 3, state: 'ended' })
  })
})
