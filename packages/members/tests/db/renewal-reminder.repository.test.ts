import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleRenewalReminderRepository } from '../../src/infrastructure/persistence/drizzle/renewal-reminder.repository'
import { prepareTestDatabase } from './test-database'

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — teste de lembrete PULADO.')
}

describe.skipIf(!testDatabaseUrl)('DrizzleRenewalReminderRepository no Postgres real', () => {
  let conn: DbConnection

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await conn.sql.unsafe(`
      create table if not exists members.entitlements (
        id uuid primary key,
        user_id uuid not null
      )
    `)
    await conn.sql.unsafe(`
      alter table members.entitlements
        add column if not exists product_id uuid not null default gen_random_uuid(),
        add column if not exists snapshot jsonb not null default '{}'::jsonb,
        add column if not exists status text not null default 'active',
        add column if not exists source_kind text not null default 'payment',
        add column if not exists subscription_id text,
        add column if not exists expires_at timestamp with time zone,
        add column if not exists access_type text not null default 'course',
        add column if not exists course_ref text,
        add column if not exists granted_at timestamp with time zone not null default now()
    `)
    await conn.sql.unsafe(`
      create table if not exists members.renewal_reminders_sent (
        entitlement_id uuid not null,
        expires_on date not null,
        primary key (entitlement_id, expires_on)
      )
    `)
    await conn.sql.unsafe(`
      create table if not exists members.entitlement_lifecycle_messages_sent (
        entitlement_id uuid not null,
        expires_on date not null,
        message_kind text not null,
        sent_at timestamp with time zone not null default now(),
        primary key (entitlement_id, expires_on, message_kind)
      )
    `)
  })

  afterAll(async () => {
    await conn?.close()
  })

  beforeEach(async () => {
    // Janela exclusiva deste fixture; evita que uma execução anterior do teste
    // influencie qual grupo o LIMIT escolhe no banco persistente de testes.
    await conn.sql`
      delete from members.entitlement_lifecycle_messages_sent
      where entitlement_id in (
        select id from members.entitlements
        where expires_at >= '2027-05-20T00:00:00Z'
          and expires_at <= '2027-05-31T00:00:00Z'
      )
    `
    await conn.sql`
      delete from members.renewal_reminders_sent
      where entitlement_id in (
        select id from members.entitlements
        where expires_at >= '2027-05-25T00:00:00Z'
          and expires_at <= '2027-05-31T00:00:00Z'
      )
    `
    await conn.sql`
      delete from members.entitlements
      where expires_at >= '2027-05-20T00:00:00Z'
        and expires_at <= '2027-05-31T00:00:00Z'
    `
  })

  test('limita grupos sem separar as matrículas de uma compra', async () => {
    const samePurchaseUserId = randomUUID()
    const nextPurchaseUserId = randomUUID()
    const samePurchaseIds = [randomUUID(), randomUUID(), randomUUID()]
    const nextPurchaseId = randomUUID()
    const expiresAt = '2027-05-30T00:00:00Z'
    const nextExpiresAt = '2027-05-31T00:00:00Z'
    const snapshot = JSON.stringify({ offerSlug: 'clube-anual', name: 'Clube dos Criadores' })

    for (const id of samePurchaseIds) {
      await conn.sql`
        insert into members.entitlements
          (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at)
        values (${id}, ${samePurchaseUserId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null, ${expiresAt})
      `
    }
    await conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at)
      values (${nextPurchaseId}, ${nextPurchaseUserId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null, ${nextExpiresAt})
    `

    const rows = await new DrizzleRenewalReminderRepository(conn.db).listExpiringTermEntitlements(
      new Date('2027-05-25T00:00:00Z'),
      new Date('2027-05-31T00:00:00Z'),
      1,
    )

    expect(rows).toHaveLength(3)
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set(samePurchaseIds))
  })

  test.each([
    { durationValue: 30, durationUnit: 'days', grantedAt: '2027-04-30T00:00:00Z' },
    { durationValue: 6, durationUnit: 'months', grantedAt: '2026-11-30T00:00:00Z' },
  ] as const)('Desafio de prazo fixo %p usa cadência própria sem lembrete genérico duplicado', async (policy) => {
    const accountId = randomUUID()
    const entitlementId = randomUUID()
    const snapshot = JSON.stringify({
      offerSlug: 'desafio-primeiro-jogo-30-dias',
      name: 'Desafio do Primeiro Jogo',
      accessPolicy: {
        mode: 'fixed',
        durationValue: policy.durationValue,
        durationUnit: policy.durationUnit,
      },
    })
    await conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
         access_type, course_ref, granted_at)
      values (${entitlementId}, ${accountId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null,
        '2027-05-30T00:00:00Z', 'course', 'desafio-primeiro-jogo', ${policy.grantedAt})
    `

    const repo = new DrizzleRenewalReminderRepository(conn.db)
    const rows = await repo.listFixedAccessLifecycleEntitlements(
      new Date('2027-05-25T12:00:00Z'),
      10,
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]?.messageKind).toBe('expiry_7d')

    await repo.markLifecycleMessageSent(entitlementId, '2027-05-30', 'expiry_7d', new Date())
    expect(
      await repo.listFixedAccessLifecycleEntitlements(new Date('2027-05-25T12:00:00Z'), 10),
    ).toHaveLength(0)

    // Ao entrar na faixa seguinte, a chave muda e o aviso de 3 dias fica elegível.
    const threeDays = await repo.listFixedAccessLifecycleEntitlements(
      new Date('2027-05-28T00:00:00Z'),
      10,
    )
    expect(threeDays[0]?.messageKind).toBe('expiry_3d')

    // O lembrete anual genérico nunca captura um contrato fixed/days.
    expect(
      await repo.listExpiringTermEntitlements(
        new Date('2027-05-25T00:00:00Z'),
        new Date('2027-05-31T00:00:00Z'),
        10,
      ),
    ).toHaveLength(0)
  })

  test('produto fixed/days que não é o Desafio continua no lembrete genérico', async () => {
    const entitlementId = randomUUID()
    const accountId = randomUUID()
    const snapshot = JSON.stringify({
      offerSlug: 'oficina-criativa-15-dias',
      name: 'Oficina Criativa',
      accessPolicy: { mode: 'fixed', durationValue: 15, durationUnit: 'days' },
    })
    await conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
         access_type, course_ref, granted_at)
      values (${entitlementId}, ${accountId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null,
        '2027-05-30T00:00:00Z', 'course', 'oficina-criativa', '2027-05-15T00:00:00Z')
    `

    const rows = await new DrizzleRenewalReminderRepository(conn.db).listExpiringTermEntitlements(
      new Date('2027-05-25T00:00:00Z'),
      new Date('2027-05-31T00:00:00Z'),
      10,
    )

    expect(rows.map((row) => row.id)).toEqual([entitlementId])
  })

  test('vitalício é ignorado e assinatura ou chave-mestra mais forte bloqueiam aviso', async () => {
    const accountId = randomUUID()
    const fixedId = randomUUID()
    const lifetimeId = randomUUID()
    const subscriptionId = randomUUID()
    const masterId = randomUUID()
    const fixedSnapshot = JSON.stringify({
      offerSlug: 'desafio-primeiro-jogo-30-dias',
      name: 'Desafio do Primeiro Jogo',
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })

    await conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
         access_type, course_ref, granted_at)
      values
        (${fixedId}, ${accountId}, ${randomUUID()}, ${fixedSnapshot}::jsonb, 'active', 'payment', null,
          '2027-05-30T00:00:00Z', 'course', 'desafio-primeiro-jogo', '2027-04-30T00:00:00Z'),
        (${lifetimeId}, ${randomUUID()}, ${randomUUID()}, ${JSON.stringify({ accessPolicy: { mode: 'lifetime' } })}::jsonb,
          'active', 'payment', null, null, 'course', 'desafio-primeiro-jogo', now()),
        (${subscriptionId}, ${accountId}, ${randomUUID()}, '{}'::jsonb, 'active', 'subscription', 'sub-1',
          '2027-06-30T00:00:00Z', 'course', 'desafio-primeiro-jogo', now()),
        (${masterId}, ${accountId}, ${randomUUID()}, '{}'::jsonb, 'active', 'manual', null, null,
          'all_kids_courses', null, now())
    `

    const rows = await new DrizzleRenewalReminderRepository(
      conn.db,
    ).listFixedAccessLifecycleEntitlements(new Date('2027-05-25T00:00:00Z'), 10)
    expect(rows).toHaveLength(0)
  })

  test('Desafio adulto entra nos avisos fixos; só a chave-mestra adulta o encobre', async () => {
    const accountId = randomUUID()
    const fixedId = randomUUID()
    const snapshot = JSON.stringify({
      offerSlug: 'desafio-primeiro-jogo-adulto-30-dias',
      name: 'Desafio do Primeiro Jogo (adultos)',
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })
    const master = async (accessType: string) => {
      await conn.sql`
        insert into members.entitlements
          (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
           access_type, course_ref, granted_at)
        values (${randomUUID()}, ${accountId}, ${randomUUID()}, '{}'::jsonb, 'active', 'manual', null,
          '2027-05-30T00:00:00Z', ${accessType}, null, now())
      `
    }
    await conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
         access_type, course_ref, granted_at)
      values (${fixedId}, ${accountId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null,
        '2027-05-30T00:00:00Z', 'course', 'desafio-primeiro-jogo-adulto', '2027-04-30T00:00:00Z')
    `
    const repo = new DrizzleRenewalReminderRepository(conn.db)
    const list = () =>
      repo.listFixedAccessLifecycleEntitlements(new Date('2027-05-25T00:00:00Z'), 10)

    expect(await list()).toEqual([
      expect.objectContaining({ id: fixedId, courseRef: 'desafio-primeiro-jogo-adulto' }),
    ])
    await master('all_kids_courses')
    expect((await list()).map((row) => row.id)).toEqual([fixedId])
    await master('all_courses')
    expect(await list()).toHaveLength(0)
  })

  test('lote 15: quem já renovou a mesma oferta não recebe o lembrete do período antigo', async () => {
    const insert = (row: {
      id: string
      userId: string
      offerSlug: string
      expiresAt: string
      status?: string
      sourceKind?: string
      subscriptionId?: string | null
    }) => conn.sql`
      insert into members.entitlements
        (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at)
      values (${row.id}, ${row.userId}, ${randomUUID()},
        ${JSON.stringify({ offerSlug: row.offerSlug, name: 'Plano', accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'months' } })}::jsonb,
        ${row.status ?? 'active'}, ${row.sourceKind ?? 'payment'}, ${row.subscriptionId ?? null}, ${row.expiresAt})
    `
    const c6 = 'plano-familia-codigo-6-meses'
    const annual = 'comunidade-dos-criadores-anual'
    const old = '2027-05-30T00:00:00Z'
    const later = '2027-11-30T00:00:00Z'
    const users = {
      renewed: randomUUID(),
      revokedRenewal: randomUUID(),
      otherOffer: randomUUID(),
      annualOnCard: randomUUID(),
      bonus: randomUUID(),
    }
    const ids = {
      renewedOld: randomUUID(),
      renewedNew: randomUUID(),
      revokedOld: randomUUID(),
      revokedNew: randomUUID(),
      otherOld: randomUUID(),
      otherNew: randomUUID(),
      annualPix: randomUUID(),
      annualCard: randomUUID(),
      bonusA: randomUUID(),
      bonusB: randomUUID(),
    }
    // Fora da janela de limpeza do `beforeEach`: estas saem no fim do teste.
    const outside = [ids.renewedNew, ids.revokedNew, ids.otherNew, ids.annualCard]
    try {
      // Renovou os 6 meses antes de vencer: o período novo vai mais longe → sem lembrete.
      await insert({ id: ids.renewedOld, userId: users.renewed, offerSlug: c6, expiresAt: old })
      await insert({ id: ids.renewedNew, userId: users.renewed, offerSlug: c6, expiresAt: later })
      // A renovação estornada (revogada) não conta: o lembrete sai.
      await insert({
        id: ids.revokedOld,
        userId: users.revokedRenewal,
        offerSlug: c6,
        expiresAt: old,
      })
      await insert({
        id: ids.revokedNew,
        userId: users.revokedRenewal,
        offerSlug: c6,
        expiresAt: later,
        status: 'revoked',
      })
      // Outra oferta mais longa não é renovação desta.
      await insert({ id: ids.otherOld, userId: users.otherOffer, offerSlug: c6, expiresAt: old })
      await insert({
        id: ids.otherNew,
        userId: users.otherOffer,
        offerSlug: annual,
        expiresAt: later,
      })
      // A Comunidade anual no Pix com a anual no cartão já ativa (mesma oferta) → sem lembrete.
      await insert({
        id: ids.annualPix,
        userId: users.annualOnCard,
        offerSlug: annual,
        expiresAt: old,
      })
      await insert({
        id: ids.annualCard,
        userId: users.annualOnCard,
        offerSlug: annual,
        expiresAt: later,
        sourceKind: 'subscription',
        subscriptionId: 'sub-anual',
      })
      // As matrículas irmãs da MESMA compra (mesmo fim) não se cortam.
      await insert({ id: ids.bonusA, userId: users.bonus, offerSlug: c6, expiresAt: old })
      await insert({ id: ids.bonusB, userId: users.bonus, offerSlug: c6, expiresAt: old })

      const rows = await new DrizzleRenewalReminderRepository(conn.db).listExpiringTermEntitlements(
        new Date('2027-05-25T00:00:00Z'),
        new Date('2027-05-31T00:00:00Z'),
        200,
      )
      const listed = new Set(rows.map((row) => row.id))
      expect(listed.has(ids.renewedOld)).toBe(false)
      expect(listed.has(ids.annualPix)).toBe(false)
      expect(listed.has(ids.revokedOld)).toBe(true)
      expect(listed.has(ids.otherOld)).toBe(true)
      expect(listed.has(ids.bonusA) && listed.has(ids.bonusB)).toBe(true)
    } finally {
      await conn.sql`delete from members.entitlements where id in ${conn.sql(outside)}`
    }
  })

  test('duas compras com o mesmo vencimento elegem uma representante em vez de se anularem', async () => {
    const accountId = randomUUID()
    const ids = [randomUUID(), randomUUID()]
    const snapshot = JSON.stringify({
      offerSlug: 'desafio-primeiro-jogo-30-dias',
      name: 'Desafio do Primeiro Jogo',
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })
    for (const id of ids) {
      await conn.sql`
        insert into members.entitlements
          (id, user_id, product_id, snapshot, status, source_kind, subscription_id, expires_at,
           access_type, course_ref, granted_at)
        values (${id}, ${accountId}, ${randomUUID()}, ${snapshot}::jsonb, 'active', 'payment', null,
          '2027-05-30T00:00:00Z', 'course', 'desafio-primeiro-jogo', '2027-04-30T00:00:00Z')
      `
    }

    const rows = await new DrizzleRenewalReminderRepository(
      conn.db,
    ).listFixedAccessLifecycleEntitlements(new Date('2027-05-25T00:00:00Z'), 10)
    expect(rows).toHaveLength(1)
    expect(ids.some((id) => id === rows[0]!.id)).toBe(true)
  })
})
