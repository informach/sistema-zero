import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { ListUsersService } from '../../src/application/admin/list-users/list-users.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { openProfileAdmissionTestDatabase } from './profile-admission-database'

const baseUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
describe.skipIf(!baseUrl)('e-mail administrativo exato no PostgreSQL real', () => {
  let connection: DbConnection | undefined
  let target: URL | undefined
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Banco da prova ausente')
    target = new URL(baseUrl)
    target.pathname = `/kids_journey_auth_admin_email_${randomUUID().replaceAll('-', '')}`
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
  test('limita somente depois de filtrar igualdade e não confunde prefixos com a conta marcada', async () => {
    if (!connection) throw new Error('Banco da prova ausente')
    const repo = new DrizzleUserRepository(connection.db)
    for (const email of [
      'ana@example.test',
      ...Array.from({ length: 12 }, (_, index) => `outra${index}-ana@example.test`),
    ])
      await repo.create(
        UserAggregate.register({
          id: randomUUID(),
          email: Email.create(email),
          passwordHash: 'synthetic-only',
          firstName: 'Pessoa',
          lastName: 'Teste',
        }),
      )
    const service = new ListUsersService(repo)
    const result = await service.execute({ email: ' ANA@example.test ', limit: 1, offset: 0 })
    expect(result.total).toBe(1)
    expect(result.items.map((item) => item.email)).toEqual(['ana@example.test'])
    expect(
      (await service.execute({ email: 'ausente@example.test', limit: 1, offset: 0 })).total,
    ).toBe(0)
  })
})
