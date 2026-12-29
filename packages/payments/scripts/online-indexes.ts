import type postgres from 'postgres'

type Sql = ReturnType<typeof postgres>

/**
 * Índices de tabelas grandes (payments, subscriptions) que não podem nascer dentro da transação do
 * migrador: um CREATE INDEX comum trava as escritas da tabela durante o build. Eles estão no
 * `schema.ts` e no snapshot (o `db:generate` não os gera de novo), mas não no SQL da migration;
 * nascem aqui com CREATE INDEX CONCURRENTLY, fora de transação, depois das migrations.
 *
 * Regras (o mesmo desenho do Auth, `packages/auth/scripts/migration-operations.ts`):
 * - índice com o nome e a definição esperados, válido e pronto: nada a fazer;
 * - mesmo nome com OUTRA definição: erro (nenhum índice é substituído);
 * - build CONCURRENTLY interrompido deixa o índice inválido: só esse, com a definição esperada,
 *   é apagado (DROP INDEX CONCURRENTLY) e criado de novo;
 * - no fim, o índice precisa estar válido e pronto, senão o deploy fica parado.
 */
export const PAYMENTS_ONLINE_INDEXES = [
  {
    // Mesa da família, lote 6: o histórico da família por e-mail, mais novos primeiro.
    name: 'payments_customer_email_created_idx',
    create: `CREATE INDEX CONCURRENTLY IF NOT EXISTS "payments_customer_email_created_idx" ON "payments"."payments" USING btree (lower(("customer" ->> 'email')),"created_at")`,
    definition:
      "CREATE INDEX payments_customer_email_created_idx ON payments.payments USING btree (lower((customer ->> 'email'::text)), created_at)",
  },
  {
    // Mesa da família, lote 6: as assinaturas do pacote de uma família.
    name: 'subscriptions_family_order_family_idx',
    create: `CREATE INDEX CONCURRENTLY IF NOT EXISTS "subscriptions_family_order_family_idx" ON "payments"."subscriptions" USING btree (("metadata" ->> 'familyId')) WHERE ("metadata" ->> 'billingAudienceSource') = 'family-order-v1'`,
    definition:
      "CREATE INDEX subscriptions_family_order_family_idx ON payments.subscriptions USING btree (((metadata ->> 'familyId'::text))) WHERE ((metadata ->> 'billingAudienceSource'::text) = 'family-order-v1'::text)",
  },
] as const

type Spec = (typeof PAYMENTS_ONLINE_INDEXES)[number]
interface IndexState {
  definition: string
  valid: boolean
  ready: boolean
}

async function readIndex(sql: Sql, spec: Spec): Promise<IndexState | null> {
  const [row] = await sql<IndexState[]>`
    select pg_get_indexdef(i.indexrelid) as definition, i.indisvalid as valid,
      i.indisready as ready
    from pg_index i
    join pg_class idx on idx.oid = i.indexrelid
    join pg_namespace ns on ns.oid = idx.relnamespace
    where ns.nspname = 'payments' and idx.relname = ${spec.name}`
  return row ?? null
}

const normalize = (value: string) => value.replace(/\s+/g, ' ').trim()

/** Fora de qualquer transação. Nunca chamado pelo boot da aplicação. */
export async function ensurePaymentsOnlineIndexes(sql: Sql): Promise<void> {
  for (const spec of PAYMENTS_ONLINE_INDEXES) {
    const existing = await readIndex(sql, spec)
    if (existing && normalize(existing.definition) !== normalize(spec.definition))
      throw new Error(
        `O índice payments.${spec.name} tem definição inesperada. Nenhum índice foi substituído.`,
      )
    if (existing?.valid && existing.ready) continue
    if (existing) await sql.unsafe(`DROP INDEX CONCURRENTLY IF EXISTS "payments"."${spec.name}"`)
    await sql.unsafe(spec.create)
    const complete = await readIndex(sql, spec)
    if (
      !complete ||
      normalize(complete.definition) !== normalize(spec.definition) ||
      !complete.valid ||
      !complete.ready
    )
      throw new Error(
        `O índice payments.${spec.name} não ficou válido. O deploy deve permanecer bloqueado.`,
      )
  }
}
