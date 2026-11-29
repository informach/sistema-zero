import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { prepareTestDatabase } from './test-database'

/**
 * Famílias e Escolas, lote 16: o espelho SQL do `isPaidCodePlanEntitlement` do core
 * (`listCodePlanPayerAccounts`, a rota interna dos pagantes pelo código) no Postgres de verdade.
 * Relógio em 2032: nenhum fixture de outro arquivo cai aqui (o banco é compartilhado).
 */
const url = await prepareTestDatabase()
describe.skipIf(!url)('pagantes do plano pelo código: SQL no Postgres real', () => {
  let conn: DbConnection
  let repo: DrizzleEntitlementRepository
  const NOW = new Date('2032-05-10T15:00:00Z')
  const DAY = 86_400_000
  const users: string[] = Array.from({ length: 14 }, () => randomUUID())
  const u = (index: number) => users[index] as string

  beforeAll(async () => {
    conn = createDbConnection(url as string)
    repo = new DrizzleEntitlementRepository(conn.db)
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

  /** Uma matrícula da chave-mestra Kids com o snapshot pedido (o `offerSlug` pode não ser texto). */
  async function insert(row: {
    userId: string
    sourceKind: string
    sourceId: string
    snapshot: Record<string, unknown>
    status?: string
    expiresAt?: Date | null
  }) {
    await conn.sql`insert into members.entitlements
      (id, user_id, access_type, source_kind, source_id, status, expires_at, snapshot)
      values (${randomUUID()}, ${row.userId}, 'all_kids_courses', ${row.sourceKind}, ${row.sourceId},
        ${row.status ?? 'active'}, ${row.expiresAt?.toISOString() ?? null},
        ${JSON.stringify(row.snapshot)}::jsonb)`
  }

  test('contam a mensal, a mensal cancelada valendo e os 6 meses; o resto não', async () => {
    const futuro = new Date(NOW.getTime() + 20 * DAY)
    // Contam:
    await insert({
      userId: u(0),
      sourceKind: 'subscription',
      sourceId: 'sub-0',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
      expiresAt: futuro,
    })
    // A mesma conta com duas matrículas: aparece uma vez (distinct).
    await insert({
      userId: u(0),
      sourceKind: 'subscription',
      sourceId: 'sub-0',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
      expiresAt: futuro,
    })
    // A mensal cancelada: o status segue ativo até o fim do mês pago.
    await insert({
      userId: u(1),
      sourceKind: 'subscription',
      sourceId: 'sub-1',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
      expiresAt: new Date(NOW.getTime() + DAY),
    })
    await insert({
      userId: u(2),
      sourceKind: 'payment',
      sourceId: 'pix-2',
      snapshot: { offerSlug: 'plano-familia-codigo-6-meses' },
      expiresAt: futuro,
    })
    // O slug igual ao SKU também é do plano pelo código.
    await insert({
      userId: u(3),
      sourceKind: 'payment',
      sourceId: 'pix-3',
      snapshot: { offerSlug: 'plano-familia-codigo' },
    })
    // Não contam:
    await insert({
      userId: u(4),
      sourceKind: 'manual',
      sourceId: `institution:${randomUUID()}:cortesia:${randomUUID()}:2032-05`,
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
      expiresAt: futuro,
    })
    await insert({
      userId: u(5),
      sourceKind: 'manual',
      sourceId: 'scholarship:presente',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
    })
    await insert({
      userId: u(6),
      sourceKind: 'payment',
      sourceId: 'pix-6',
      snapshot: { offerSlug: 'plano-familia-codigo-6-meses' },
      status: 'expired',
      expiresAt: new Date(NOW.getTime() - DAY),
    })
    // Vencida pela data, mesmo com o status ainda ativo (o `expireLapsed` passa depois).
    await insert({
      userId: u(7),
      sourceKind: 'payment',
      sourceId: 'pix-7',
      snapshot: { offerSlug: 'plano-familia-codigo-6-meses' },
      expiresAt: new Date(NOW.getTime() - 1000),
    })
    await insert({
      userId: u(8),
      sourceKind: 'payment',
      sourceId: 'pix-8',
      snapshot: { offerSlug: 'plano-familia-codigo-6-meses' },
      status: 'revoked',
    })
    await insert({
      userId: u(9),
      sourceKind: 'subscription',
      sourceId: 'sub-9',
      snapshot: { offerSlug: 'comunidade-dos-criadores-mensal' },
    })
    // O slug que não é texto (snapshot antigo): fora, como na régua do lote 12.
    await insert({
      userId: u(10),
      sourceKind: 'payment',
      sourceId: 'pix-10',
      snapshot: { offerSlug: ['plano-familia-codigo-mensal'] },
    })
    // Um slug parecido (com sublinhado no lugar do hífen) não é do plano pelo código.
    await insert({
      userId: u(11),
      sourceKind: 'payment',
      sourceId: 'pix-11',
      snapshot: { offerSlug: 'plano_familia_codigo-x' },
    })
    // O plano liberado à mão pela equipe (manual sem instituição): fora.
    await insert({
      userId: u(12),
      sourceKind: 'manual',
      sourceId: 'admin:liberado',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
    })
    // Uma conta que paga, mas não foi perguntada.
    await insert({
      userId: u(13),
      sourceKind: 'payment',
      sourceId: 'pix-13',
      snapshot: { offerSlug: 'plano-familia-codigo-mensal' },
    })
    const payers = await repo.listCodePlanPayerAccounts(users.slice(0, 13), NOW)
    expect(payers.sort()).toEqual([u(0), u(1), u(2), u(3)].sort())
    expect(await repo.listCodePlanPayerAccounts([], NOW)).toEqual([])
  })
})
