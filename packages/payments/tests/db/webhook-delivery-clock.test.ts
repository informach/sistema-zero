import { expect, setSystemTime, test } from 'bun:test'

import { resolve } from 'node:path'

import { DrizzleWebhookDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/webhook-delivery.repository'

import { migrate } from '../drizzle-migrator'

import { openIsolatedPeriodDatabase } from './isolated-period-database'

import { prepareTestDatabase } from './test-database'

const url = await prepareTestDatabase('payments_webhook_clock_test')

test.skipIf(!url)(
  'a fila HTTP compara elegibilidade e grava o lease no relógio do banco proprietário',
  async () => {
    if (!url) throw new Error('Banco não disponível')

    const owned = await openIsolatedPeriodDatabase(url)

    const connection = owned.connection

    try {
      await migrate(connection.db, {
        migrationsFolder: resolve(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),

        migrationsTable: 'payments_migrations',

        migrationsSchema: 'drizzle',
      })

      const consumer = `clock-${crypto.randomUUID()}`

      await connection.sql`insert into payments.consumers(id,name,hmac_secret) values(${consumer},'Owned clock proof','controlled-test-secret')`

      const queue = new DrizzleWebhookDeliveryRepository(connection.db)

      await queue.enqueue({
        consumerId: consumer,
        eventName: 'entitlement_source.changed',
        dedupKey: 'due',
        payload: { sourceVersion: 1 },
      })

      await queue.enqueue({
        consumerId: consumer,
        eventName: 'entitlement_source.changed',
        dedupKey: 'future',
        payload: { sourceVersion: 2 },
      })

      await connection.sql`update payments.webhook_deliveries set next_attempt_at=clock_timestamp()+interval '1 day' where consumer_id=${consumer} and dedup_key='future'`

      // A process clock behind the database must not hide a freshly committed notification.

      // This mock is confined to this test and restored before releasing its owned database.

      setSystemTime(new Date(Date.now() - 60_000))

      const claimed = await queue.claimDue(10, 30_000)

      expect(claimed).toHaveLength(1)

      expect(claimed[0]?.payload).toEqual({ sourceVersion: 1 })

      expect(claimed[0]?.attempts).toBe(1)

      const [lease] = await connection.sql<{ valid: boolean; duration: number }[]>`

      select next_attempt_at>clock_timestamp() as valid,

        extract(epoch from next_attempt_at-updated_at)*1000 as duration

      from payments.webhook_deliveries where consumer_id=${consumer} and dedup_key='due'`

      expect(lease?.valid).toBe(true)

      expect(Number(lease?.duration)).toBe(30_000)

      expect(await queue.claimDue(10, 30_000)).toEqual([])

      // An ahead process clock must not reserve a delivery whose database deadline is future.

      setSystemTime(new Date(Date.now() + 3 * 86_400_000))

      expect(await queue.claimDue(10, 30_000)).toEqual([])
    } finally {
      setSystemTime()

      await owned.close()
    }
  },
  60_000,
)
