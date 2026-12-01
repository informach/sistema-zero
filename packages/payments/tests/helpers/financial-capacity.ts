import { sql } from 'drizzle-orm'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import type { DrizzleFinancialSourceJournal } from '../../src/infrastructure/persistence/drizzle/financial-source-journal'

/** Controlled SQL fixture owned by Payments, using the writer's own Drizzle types and source lock. */
export async function appendControlledFinancialCaptures(
  journal: DrizzleFinancialSourceJournal,
  input: {
    sourceId: string
    consumerId: string
    templatePaymentId: string
    total: 3200 | 4097
    reviewed: boolean
  },
) {
  assertDisposableEnvironment(process.env)
  return journal.transact(
    { kind: 'subscription', id: input.sourceId },
    input.consumerId,
    async (tx) => {
      // The fixture starts with two independently captured native payments.
      await tx.execute(sql`insert into payments.payments
      (id,version,consumer_id,status,method,amount_in_cents,currency,provider,provider_payment_id,
       idempotency_key,metadata,cycle_access,subscription_id,created_at,updated_at,paid_at)
      select gen_random_uuid(),0,consumer_id,status,method,amount_in_cents,currency,provider,
        provider_payment_id || n::text,gen_random_uuid()::text,metadata,cycle_access,
        subscription_id,created_at,updated_at,paid_at
      from payments.payments cross join generate_series(3,${input.total}::integer) n where id=${input.templatePaymentId}::uuid`)
      if (input.reviewed)
        await tx.execute(sql`update payments.payments set version=version+1,metadata=metadata || jsonb_build_object(
        'providerFinancialReview',jsonb_build_object('version',1,'origin','AUTHENTICATED_PROVIDER_DETAIL',
        'paymentId',id::text,'consumerId',consumer_id,'provider','EFI','method',method::text,
        'providerPaymentId',provider_payment_id,'txid',null,'amountInCents',amount_in_cents::text,'currency','BRL',
        'occurrences',jsonb_build_array(jsonb_build_object('id',gen_random_uuid()::text,'reason','CONTESTED',
        'observedAt',to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),'resolution',null))))
        where subscription_id=${input.sourceId}::uuid`)
    },
  )
}
