import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyDirectoryReader } from '../../src/infrastructure/persistence/drizzle/family-directory.repository'
import {
  familyAccounts,
  familyMembers,
  profiles,
  studyDevices,
  studyGrants,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'

/**
 * A leitura da família para a equipe (melhoria do admin, Lote 6) no Postgres de verdade: busca
 * por responsável e por criança, vínculo encerrado fora, perfil arquivado fora, idade sem data de
 * nascimento e aparelhos com as crianças liberadas.
 */
const url = process.env.TEST_DATABASE_URL
describe.skipIf(!url)('família para a equipe (SQL)', () => {
  let connection: DbConnection
  let reader: DrizzleFamilyDirectoryReader
  const tag = randomUUID().slice(0, 8)
  const family = randomUUID()
  const otherFamily = randomUUID()
  const mariana = randomUUID()
  const rafael = randomUUID()
  const antigo = randomUUID()
  const theo = randomUUID()
  const arquivado = randomUUID()
  const device = randomUUID()
  const now = new Date('2026-03-01T12:00:00.000Z')

  beforeAll(async () => {
    if (
      !url ||
      new URL(url).hostname !== '127.0.0.1' ||
      new URL(url).pathname !== '/marketing_review_tests'
    )
      throw new Error('Use the isolated native review test database')
    connection = createDbConnection(url)
    await migrate(connection.db, {
      migrationsFolder: 'src/infrastructure/persistence/drizzle/migrations',
      migrationsTable: 'auth_migrations',
    })
    reader = new DrizzleFamilyDirectoryReader(connection.db)
    const user = (id: string, firstName: string, email: string) => ({
      id,
      email,
      passwordHash: 'x',
      firstName,
      lastName: `Teste${tag}`,
      createdAt: now,
      updatedAt: now,
    })
    await connection.db
      .insert(users)
      .values([
        user(mariana, 'Mariana', `mariana-${tag}@exemplo.com`),
        user(rafael, 'Rafael', `rafael-${tag}@exemplo.com`),
        user(antigo, 'Antigo', `antigo-${tag}@exemplo.com`),
      ])
    await connection.db.insert(familyAccounts).values([
      { id: family, state: 'active', principalUserId: mariana, createdAt: now, updatedAt: now },
      { id: otherFamily, state: 'active', principalUserId: antigo, createdAt: now, updatedAt: now },
    ])
    await connection.db.insert(familyMembers).values([
      {
        familyId: family,
        userId: mariana,
        permissions: ['manage_family', 'manage_billing'],
        startsAt: now,
      },
      { familyId: family, userId: rafael, permissions: ['manage_family'], startsAt: now },
      {
        familyId: family,
        userId: antigo,
        permissions: ['manage_family'],
        startsAt: now,
        endsAt: new Date('2026-03-02T00:00:00.000Z'),
      },
      { familyId: otherFamily, userId: antigo, permissions: ['manage_family'], startsAt: now },
    ])
    const profile = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
      id,
      accountUserId: mariana,
      familyId: family,
      custodyKind: 'family_account' as const,
      name,
      createdAt: now,
      updatedAt: now,
      ...extra,
    })
    await connection.db
      .insert(profiles)
      .values([
        profile(theo, `Theo${tag}`, { publicNickname: `Raio${tag}`, birthDate: '2017-03-03' }),
        profile(arquivado, `Arquivado${tag}`, { status: 'archived' }),
      ])
    await connection.db.insert(studyDevices).values({
      id: device,
      familyId: family,
      tokenHash: `hash-${tag}`,
      expiresAt: new Date('2026-06-01T00:00:00.000Z'),
      createdAt: now,
    })
    await connection.db.insert(studyGrants).values({
      id: randomUUID(),
      accountUserId: mariana,
      profileId: theo,
      deviceId: device,
      label: 'Tablet da sala',
      expiresAt: new Date('2026-06-01T00:00:00.000Z'),
      revokedAt: new Date('2026-03-02T00:04:00.000Z'),
      createdAt: now,
    })
  })

  afterAll(async () => {
    await connection?.close()
  })

  test('acha pela criança (nome ou apelido) e pelo responsável, sem o vínculo encerrado', async () => {
    for (const q of [`Raio${tag}`, `Theo${tag}`, `rafael-${tag}`, `Mariana Teste${tag}`]) {
      const page = await reader.search({ q, limit: 10, offset: 0, today: '2026-03-03' })
      expect([q, page.items.map((item) => item.familyId)]).toEqual([q, [family]])
    }
    const page = await reader.search({ q: `Raio${tag}`, limit: 10, offset: 0, today: '2026-03-03' })
    const found = page.items[0]
    expect(found?.guardians.map((guardian) => [guardian.name, guardian.principal])).toEqual([
      [`Mariana Teste${tag}`, true],
      [`Rafael Teste${tag}`, false],
    ])
    // O perfil arquivado não aparece; a idade sai sem a data de nascimento.
    expect(found?.children).toEqual([
      { profileId: theo, name: `Theo${tag}`, nickname: `Raio${tag}`, ageYears: 9 },
    ])
    expect(JSON.stringify(found)).not.toContain('2017-03-03')
    // "%" digitado é literal, não curinga.
    const literal = await reader.search({ q: '%', limit: 10, offset: 0, today: '2026-03-03' })
    expect(literal.items.some((item) => item.familyId === family)).toBe(false)
  })

  test('ficha com aparelhos e família da conta', async () => {
    const detail = await reader.get(family, '2026-03-03')
    expect(detail?.devices).toHaveLength(1)
    expect(detail?.devices[0]?.profiles).toEqual([
      {
        profileId: theo,
        name: `Theo${tag}`,
        label: 'Tablet da sala',
        lastUsedAt: null,
        revokedAt: '2026-03-02T00:04:00.000Z',
      },
    ])
    expect(await reader.get(randomUUID(), '2026-03-03')).toBeNull()
    expect((await reader.familiesOfUser(mariana)).sort()).toEqual([family])
    // O vínculo encerrado com a família não conta; a outra, em que ele é titular, conta.
    expect(await reader.familiesOfUser(antigo)).toEqual([otherFamily])
  })
})
