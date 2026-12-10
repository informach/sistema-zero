/**
 * Virada, lote V3b ("exclusão sem trava"), no PostgreSQL real com as migrations do Auth: a
 * conferência só de leitura responde o que o `prepare` responderia (a mesma recusa, o mesmo
 * `completed`, a mesma lista de perfis, arquivados inclusive) e não grava nada. O `prepare` segue
 * igual.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { DeleteUserService } from '../../src/application/admin/delete-user/delete-user.service'
import { AccountRemovalRequiredError } from '../../src/domain/family/family.errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { silentLogger } from '../fakes/in-memory'
import { openProfileAdmissionTestDatabase } from './profile-admission-database'

const baseUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const SUPERADMIN = { id: randomUUID(), role: 'superadmin' as const }
async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe.skipIf(!baseUrl)('conferência da exclusão da conta no PostgreSQL real (lote V3b)', () => {
  let connection: DbConnection | undefined
  let target: URL | undefined
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Banco da prova ausente')
    target = new URL(baseUrl)
    target.pathname = `/kids_journey_auth_deletion_eligibility_${randomUUID().replaceAll('-', '')}`
    connection = await openProfileAdmissionTestDatabase(target.toString(), async () => {})
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (!target) return
    const name = target.pathname.slice(1)
    target.pathname = '/postgres'
    const admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
    try {
      await admin.unsafe(`drop database if exists "${name}"`)
    } finally {
      await admin.end()
    }
  }, 30_000)

  const db = () => {
    if (!connection) throw new Error('Banco da prova ausente')
    return connection
  }
  async function account(email: string) {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(email),
      passwordHash: 'synthetic-only',
      firstName: 'Pessoa',
      lastName: 'Teste',
    })
    await new DrizzleUserRepository(db().db).create(user)
    return user.id
  }
  async function state(id: string) {
    const [user] = await db().sql`select status, version from auth.users where id=${id}`
    const [prepared] = await db()
      .sql`select count(*)::int as n from auth.account_deletion_preparations where user_id=${id}`
    return { status: user?.status, version: user?.version, preparations: Number(prepared?.n ?? 0) }
  }
  const service = () => new DeleteUserService(new DrizzleUserRepository(db().db), silentLogger)

  test('devolve os perfis do prepare, arquivado inclusive, sem bloquear nem gravar; o prepare segue igual', async () => {
    const id = await account('elegivel@example.test')
    const active = randomUUID(),
      archived = randomUUID()
    await db()
      .sql`insert into auth.profiles (id, account_user_id, name, status, sort_order, created_at, updated_at)
      values (${active}, ${id}, 'Ativo', 'active', 0, now(), now()),
        (${archived}, ${id}, 'Arquivado', 'archived', 1, now(), now())`
    const before = await state(id)
    const eligible = await service().eligibility({ targetId: id, actor: SUPERADMIN })
    expect(new Set(eligible.profileIds)).toEqual(new Set([active, archived]))
    expect(eligible.completed).toBeUndefined()
    expect(await state(id)).toEqual(before)
    expect(before).toMatchObject({ status: 'active', preparations: 0 })
    // O prepare de sempre: a mesma lista, a conta bloqueada e a intenção gravada.
    const prepared = await service().prepare({ targetId: id, actor: SUPERADMIN })
    expect(new Set(prepared.profileIds)).toEqual(new Set([active, archived]))
    expect(await state(id)).toMatchObject({ status: 'blocked', preparations: 1 })
    // Depois do prepare, a conferência lê a lista gravada (a mesma do retry do prepare).
    const after = await state(id)
    expect(
      new Set((await service().eligibility({ targetId: id, actor: SUPERADMIN })).profileIds),
    ).toEqual(new Set(prepared.profileIds))
    expect(await state(id)).toEqual(after)
  })

  test('a recusa do guard sai igual na conferência e no prepare, e nada muda', async () => {
    const id = await account('protegida@example.test')
    const other = await account('outra-dona@example.test')
    // Um perfil com o UUID da conta e outra dona: o guard da cascata legada recusa.
    await db()
      .sql`insert into auth.profiles (id, account_user_id, name, status, sort_order, created_at, updated_at)
      values (${id}, ${other}, 'Perfil', 'active', 0, now(), now())`
    const before = await state(id)
    expect(
      await failure(service().eligibility({ targetId: id, actor: SUPERADMIN })),
    ).toBeInstanceOf(AccountRemovalRequiredError)
    expect(await state(id)).toEqual(before)
    expect(await failure(service().prepare({ targetId: id, actor: SUPERADMIN }))).toBeInstanceOf(
      AccountRemovalRequiredError,
    )
    expect(await state(id)).toEqual(before)
  })

  test('exclusão concluída: completed com os perfis do recibo, como o prepare', async () => {
    const id = await account('concluida@example.test')
    const profile = randomUUID()
    await db()
      .sql`insert into auth.profiles (id, account_user_id, name, status, sort_order, created_at, updated_at)
      values (${profile}, ${id}, 'Perfil', 'archived', 0, now(), now())`
    await service().prepare({ targetId: id, actor: SUPERADMIN })
    await service().execute({ targetId: id, actor: SUPERADMIN })
    const eligible = await service().eligibility({ targetId: id, actor: SUPERADMIN })
    expect(eligible).toEqual({ profileIds: [profile], completed: true })
    expect(await service().prepare({ targetId: id, actor: SUPERADMIN })).toEqual(eligible)
  })
})
