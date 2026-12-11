import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyCommerceAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-authority.repository'
import {
  adultPublicIdentities,
  familyAccounts,
  familyMembers,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'

const baseUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !baseUrl)
  throw new Error('URL familiar obrigatória.')
describe.skipIf(!baseUrl)('autoridade comercial atual — SQL próprio', () => {
  const databaseName = `commerce_authority_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection, admin: ReturnType<typeof postgres>
  let now = new Date()
  beforeAll(async () => {
    if (!baseUrl) throw new Error('URL ausente.')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) || !url.port)
      throw new Error('Exige PostgreSQL local explícito.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${databaseName}"`)
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'auth_migrations',
    })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin)
      try {
        await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })
  async function family() {
    now = new Date()
    const accountId = randomUUID(),
      familyId = randomUUID(),
      profileId = randomUUID()
    await connection.db.insert(users).values({
      id: accountId,
      email: `${accountId}@example.invalid`,
      passwordHash: 'test-only',
      firstName: 'Pessoa',
      lastName: 'Sintética',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: accountId,
      legacyOwnerUserId: accountId,
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(familyMembers).values({
      familyId,
      userId: accountId,
      permissions: ['manage_billing', 'manage_family'],
      startsAt: now,
    })
    await connection.db.insert(profiles).values({
      id: profileId,
      accountUserId: accountId,
      familyId,
      custodyKind: 'family_account',
      name: 'Criança',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    return { accountId, familyId, profileId }
  }
  test('diretório financeiro é paginado, inclui o segundo adulto atual e não expõe e-mail ou gestão sem cobrança', async () => {
    const own = await family(),
      partner = await family(),
      unrelated = await family()
    const repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    const soon = new Date(now.getTime() + 800)
    await connection.db.insert(familyMembers).values({
      familyId: own.familyId,
      userId: partner.accountId,
      permissions: ['manage_billing'],
      startsAt: now,
      endsAt: soon,
    })
    await connection.db.insert(adultPublicIdentities).values([
      {
        userId: own.accountId,
        nickname: 'Pessoa A',
        lastRequestId: randomUUID(),
        createdAt: now,
        updatedAt: now,
      },
      {
        userId: partner.accountId,
        nickname: 'Pessoa B',
        lastRequestId: randomUUID(),
        createdAt: now,
        updatedAt: now,
      },
    ])
    const first = await repo.answer(
      { op: 'billing_directory', accountId: partner.accountId, limit: 1 },
      now,
    )
    if (first.op !== 'billing_directory' || !first.nextCursor)
      throw new Error('Diretório sem cursor')
    expect(first.families.length).toBe(1)
    const next = await repo.answer(
      { op: 'billing_directory', accountId: partner.accountId, cursor: first.nextCursor, limit: 1 },
      now,
    )
    if (next.op !== 'billing_directory') throw new Error('Diretório divergente')
    expect([...first.families, ...next.families].map((item) => item.familyId).sort()).toEqual(
      [own.familyId, partner.familyId].sort(),
    )
    expect(next.nextCursor).toBeNull()
    expect(JSON.stringify(first).includes('@')).toBe(false)
    const owner = await repo.answer(
      { op: 'billing_directory', accountId: own.accountId, limit: 25 },
      now,
    )
    if (owner.op !== 'billing_directory') throw new Error('Diretório divergente')
    expect(owner.validUntil).toBe(soon.toISOString())
    expect(owner.families[0]?.adults.map((adult) => adult.nickname).sort()).toEqual([
      'Pessoa A',
      'Pessoa B',
    ])
    expect(owner.families[0]?.adults.filter((adult) => adult.isViewer).length).toBe(1)
    await connection.db
      .update(familyMembers)
      .set({ permissions: ['manage_family'] })
      .where(eq(familyMembers.userId, unrelated.accountId))
    expect(
      await repo.answer(
        { op: 'billing_directory', accountId: unrelated.accountId, limit: 25 },
        now,
      ),
    ).toMatchObject({ families: [], nextCursor: null })
    now = soon
    expect(
      await repo.answer({ op: 'billing_directory', accountId: partner.accountId, limit: 25 }, now),
    ).toMatchObject({ families: [{ familyId: partner.familyId }] })
  })

  test('checkout correlaciona família, membros e perfis em uma leitura atual', async () => {
    const f = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    expect(await repo.answer({ op: 'checkout_scope', accountId: f.accountId }, now)).toMatchObject({
      op: 'checkout_scope',
      accountId: f.accountId,
      family: { familyId: f.familyId, legacyAccountIds: [f.accountId], profileIds: [f.profileId] },
    })
  })
  test('seleção exige autoridade e cada ID da própria família; revogação não é ignorada', async () => {
    const own = await family(),
      other = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    const request = {
      op: 'selection_scope' as const,
      accountId: own.accountId,
      familyId: own.familyId,
      profileIds: [own.profileId],
    }
    expect(await repo.answer(request, now)).toMatchObject({
      op: 'selection_scope',
      allowed: true,
      profileIds: [own.profileId],
    })
    expect(await repo.answer({ ...request, profileIds: [other.profileId] }, now)).toMatchObject({
      allowed: false,
    })
    await connection.db
      .update(familyMembers)
      .set({ endsAt: now })
      .where(eq(familyMembers.familyId, own.familyId))
    expect(await repo.answer(request, now)).toMatchObject({ allowed: false })
    expect(
      await repo.answer({ op: 'checkout_scope', accountId: own.accountId }, now),
    ).toMatchObject({ family: null })
  })

  test('vaga da oficina: o segundo responsável escolhe a criança da família; outro adulto, não', async () => {
    const own = await family(),
      other = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now),
      guardianId = randomUUID()
    await connection.db.insert(users).values({
      id: guardianId,
      email: `${guardianId}@example.invalid`,
      passwordHash: 'test-only',
      firstName: 'Segundo',
      lastName: 'Responsável',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(familyMembers).values({
      familyId: own.familyId,
      userId: guardianId,
      permissions: ['manage_family'],
      startsAt: now,
    })
    expect(await repo.canSelectProfile(guardianId, own.profileId, now)).toBe(true)
    expect(await repo.canSelectProfile(guardianId, other.profileId, now)).toBe(false)
    expect(await repo.canSelectProfile(other.accountId, own.profileId, now)).toBe(false)
    // Sem `manage_family`, ou com a pertença encerrada, não escolhe.
    await connection.db
      .update(familyMembers)
      .set({ permissions: ['manage_billing'] })
      .where(eq(familyMembers.userId, guardianId))
    expect(await repo.canSelectProfile(guardianId, own.profileId, now)).toBe(false)
    await connection.db
      .update(familyMembers)
      .set({ permissions: ['manage_family'], endsAt: now })
      .where(eq(familyMembers.userId, guardianId))
    expect(await repo.canSelectProfile(guardianId, own.profileId, now)).toBe(false)
  })
  test('crédito do curso: só quem cobra vê os adultos atuais da família, nunca os que saíram', async () => {
    const own = await family(),
      partner = await family(),
      former = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    const soon = new Date(now.getTime() + 1_000)
    await connection.db.insert(familyMembers).values([
      {
        familyId: own.familyId,
        userId: partner.accountId,
        permissions: ['manage_family'],
        startsAt: now,
        endsAt: soon,
      },
      {
        familyId: own.familyId,
        userId: former.accountId,
        permissions: ['manage_family'],
        startsAt: new Date(now.getTime() - 60_000),
        endsAt: now,
      },
    ])
    const request = {
      op: 'course_credit_scope' as const,
      accountId: own.accountId,
      familyId: own.familyId,
    }
    expect(await repo.answer(request, now)).toEqual({
      op: 'course_credit_scope',
      accountId: own.accountId,
      familyId: own.familyId,
      checkedAt: now.toISOString(),
      // A janela não passa do fim da pertença de um adulto listado.
      validUntil: soon.toISOString(),
      family: {
        familyVersion: expect.any(Number),
        principalAccountId: own.accountId,
        adultAccountIds: [own.accountId, partner.accountId].sort(),
      },
    })
    // Sem manage_billing nesta família, ou em família alheia: nenhum adulto é revelado.
    expect(await repo.answer({ ...request, accountId: partner.accountId }, now)).toMatchObject({
      family: null,
    })
    expect(
      await repo.answer({ ...request, accountId: own.accountId, familyId: former.familyId }, now),
    ).toMatchObject({ family: null })
    await connection.db
      .update(familyAccounts)
      .set({ state: 'closed' })
      .where(eq(familyAccounts.id, own.familyId))
    expect(await repo.answer(request, now)).toMatchObject({ family: null })
  })

  test('destinatários financeiros são atuais e limitados, sem autorizar o antigo comprador', async () => {
    const own = await family(),
      partner = await family(),
      former = await family()
    const repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    const soon = new Date(+now + 800)
    await connection.db.insert(familyMembers).values([
      {
        familyId: own.familyId,
        userId: partner.accountId,
        permissions: ['manage_family'],
        startsAt: now,
        endsAt: soon,
      },
      {
        familyId: own.familyId,
        userId: former.accountId,
        permissions: ['manage_billing'],
        startsAt: new Date(+now - 1000),
        endsAt: now,
      },
    ])
    const request = { op: 'billing_recipients' as const, familyId: own.familyId }
    expect(await repo.answer(request, now)).toEqual({
      ...request,
      adultAccountIds: [own.accountId, partner.accountId].sort(),
      checkedAt: now.toISOString(),
      validUntil: soon.toISOString(),
    })
    expect(
      await repo.answer(
        { op: 'course_credit_scope', accountId: former.accountId, familyId: own.familyId },
        now,
      ),
    ).toMatchObject({ family: null })
    await connection.db
      .update(familyMembers)
      .set({ endsAt: now })
      .where(eq(familyMembers.familyId, own.familyId))
    expect(await repo.answer(request, now)).toMatchObject({ adultAccountIds: [] })
    expect(await repo.answer({ ...request, familyId: crypto.randomUUID() }, now)).toMatchObject({
      adultAccountIds: [],
    })
  })

  test('B conserva seleção na recuperação após saída de A sem promoção automática à cobrança', async () => {
    const a = await family(),
      b = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    await connection.db.insert(familyMembers).values({
      familyId: a.familyId,
      userId: b.accountId,
      permissions: ['manage_family'],
      startsAt: now,
    })
    await connection.db
      .update(familyAccounts)
      .set({ state: 'recovery_pending', principalUserId: null, version: 2 })
      .where(eq(familyAccounts.id, a.familyId))
    const selection = {
      op: 'selection_scope' as const,
      accountId: b.accountId,
      familyId: a.familyId,
      profileIds: [a.profileId],
    }
    expect(await repo.answer(selection, now)).toMatchObject({ allowed: true })
    expect(
      await repo.answer(
        { op: 'checkout_scope', accountId: b.accountId, familyId: a.familyId },
        now,
      ),
    ).toMatchObject({ family: null })
    await connection.db
      .update(familyAccounts)
      .set({ state: 'closed' })
      .where(eq(familyAccounts.id, a.familyId))
    expect(await repo.answer(selection, now)).toMatchObject({ allowed: false })
  })

  test('membro B com família própria, ativo ou encerrado, não prova origem das compras legadas de A', async () => {
    const a = await family(),
      b = await family(),
      repo = new DrizzleFamilyCommerceAuthorityRepository(connection.db, () => now)
    await connection.db.insert(familyMembers).values({
      familyId: a.familyId,
      userId: b.accountId,
      permissions: ['manage_family'],
      startsAt: now,
    })
    expect(
      await repo.answer(
        { op: 'checkout_scope', accountId: a.accountId, familyId: a.familyId },
        now,
      ),
    ).toMatchObject({ family: { legacyAccountIds: [a.accountId] } })
    await connection.db
      .update(familyMembers)
      .set({ endsAt: now })
      .where(eq(familyMembers.familyId, a.familyId))
    // Retoma apenas A, mantendo B no histórico da mesma família.
    await connection.db
      .update(familyMembers)
      .set({ endsAt: null })
      .where(eq(familyMembers.userId, a.accountId))
    expect(
      await repo.answer(
        { op: 'checkout_scope', accountId: a.accountId, familyId: a.familyId },
        now,
      ),
    ).toMatchObject({ family: { legacyAccountIds: [a.accountId] } })
  })
})
