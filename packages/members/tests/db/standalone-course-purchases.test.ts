import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleStandaloneCoursePurchaseReader } from '../../src/infrastructure/persistence/drizzle/standalone-course-purchases.repository'
import { prepareTestDatabase } from './test-database'

/**
 * Proposta Família, crédito do curso avulso: o filtro SQL das matrículas que podem dar origem ao
 * crédito (curso comprado avulso, ativo, sem assinatura e fora de instituição) no Postgres real.
 * Relógio em 2033: nenhum fixture de outro arquivo cai aqui (o banco é compartilhado).
 */
const url = await prepareTestDatabase()
describe.skipIf(!url)('cursos avulsos para o crédito do curso: SQL no Postgres real', () => {
  let conn: DbConnection
  let reader: DrizzleStandaloneCoursePurchaseReader
  const NOW = new Date('2033-03-10T15:00:00Z')
  const DAY = 86_400_000
  const users = [randomUUID(), randomUUID(), randomUUID()]
  const [buyer, partner, outsider] = users as [string, string, string]

  beforeAll(async () => {
    conn = createDbConnection(url as string)
    reader = new DrizzleStandaloneCoursePurchaseReader(conn.db)
    await conn.sql.unsafe(`create table if not exists members.entitlements (
      id uuid primary key, user_id uuid not null)`)
    await conn.sql.unsafe(`alter table members.entitlements
      add column if not exists version integer not null default 0,
      add column if not exists product_id uuid not null default gen_random_uuid(),
      add column if not exists product_kind text not null default 'course',
      add column if not exists access_type text not null default 'course',
      add column if not exists course_ref text,
      add column if not exists offer_id uuid,
      add column if not exists snapshot jsonb not null default '{}'::jsonb,
      add column if not exists status text not null default 'active',
      add column if not exists source_kind text not null default 'payment',
      add column if not exists source_id text not null default 'seed',
      add column if not exists subscription_id text,
      add column if not exists granted_at timestamp with time zone not null default now(),
      add column if not exists expires_at timestamp with time zone,
      add column if not exists revoked_at timestamp with time zone,
      add column if not exists idempotency_key text not null default gen_random_uuid()::text,
      add column if not exists created_at timestamp with time zone not null default now(),
      add column if not exists updated_at timestamp with time zone not null default now()`)
  })

  async function cleanup() {
    await conn.sql`delete from members.entitlements where user_id in ${conn.sql(users)}`
  }
  beforeEach(cleanup)
  afterAll(async () => {
    await cleanup()
    await conn.sql.end()
  })

  async function insert(row: {
    userId: string
    sourceId: string
    sourceKind?: string
    productKind?: string
    accessType?: string
    subscriptionId?: string | null
    status?: string
    expiresAt?: Date | null
    offerId?: string | null
    snapshot?: Record<string, unknown>
  }) {
    // Com as migrations de verdade, as colunas obrigatórias sem padrão (produto, concessão,
    // idempotência e datas) precisam vir no insert; a tabela mínima do beforeAll tem padrões.
    await conn.sql`insert into members.entitlements
      (id, user_id, product_id, product_kind, access_type, source_kind, source_id, subscription_id,
       status, expires_at, offer_id, snapshot, granted_at, idempotency_key, created_at, updated_at)
      values (${randomUUID()}, ${row.userId}, ${randomUUID()}, ${row.productKind ?? 'course'},
        ${row.accessType ?? 'course'}, ${row.sourceKind ?? 'payment'}, ${row.sourceId},
        ${row.subscriptionId ?? null}, ${row.status ?? 'active'},
        ${row.expiresAt?.toISOString() ?? null}, ${row.offerId ?? null},
        ${JSON.stringify(row.snapshot ?? { offerSlug: 'curso-x', name: 'Curso X' })}::jsonb,
        ${NOW.toISOString()}, ${randomUUID()}, ${NOW.toISOString()}, ${NOW.toISOString()})`
  }

  test('só curso avulso ativo de pagamento, das contas pedidas; o resto fica fora', async () => {
    const offerId = randomUUID()
    const later = new Date(NOW.getTime() + 30 * DAY)
    // Entram: com prazo futuro (oferta e nome do snapshot) e vitalício do outro adulto.
    await insert({ userId: buyer, sourceId: 'pay-curso', offerId, expiresAt: later })
    await insert({ userId: partner, sourceId: 'pay-vitalicio', snapshot: {} })
    // Ficam fora: assinatura, instituição, presente manual, vencido pela data, revogado,
    // plano (não curso), acesso amplo e conta que não foi pedida.
    await insert({ userId: buyer, sourceId: 'sub-1', subscriptionId: 'sub-1' })
    await insert({ userId: buyer, sourceId: `institution:${randomUUID()}:cortesia` })
    await insert({ userId: buyer, sourceId: 'scholarship:presente', sourceKind: 'manual' })
    await insert({
      userId: buyer,
      sourceId: 'pay-vencido',
      expiresAt: new Date(NOW.getTime() - DAY),
    })
    await insert({ userId: buyer, sourceId: 'pay-revogado', status: 'revoked' })
    await insert({ userId: buyer, sourceId: 'pay-plano', productKind: 'plan' })
    await insert({ userId: buyer, sourceId: 'pay-amplo', accessType: 'all_kids_courses' })
    await insert({ userId: outsider, sourceId: 'pay-outro' })

    const rows = await reader.listActive([buyer, partner], NOW)
    expect(
      rows
        .map((row) => ({ ...row, expiresAt: row.expiresAt?.toISOString() ?? null }))
        .sort((a, b) => a.paymentId.localeCompare(b.paymentId)),
    ).toEqual([
      {
        paymentId: 'pay-curso',
        accountId: buyer,
        offerId,
        offerSlug: 'curso-x',
        name: 'Curso X',
        expiresAt: later.toISOString(),
      },
      {
        paymentId: 'pay-vitalicio',
        accountId: partner,
        offerId: null,
        offerSlug: 'curso',
        name: 'Curso',
        expiresAt: null,
      },
    ])
    expect(await reader.listActive([], NOW)).toEqual([])
  })
})
