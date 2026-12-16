import { describe, expect, test } from 'bun:test'
import type { FamilySubscriptionNoticeLease } from '../../src/domain/family-billing/family-billing'
import type { Logger } from '../../src/infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import { FamilySubscriptionNoticeWorker } from '../../src/infrastructure/workers/family-subscription-notice-worker'

// Mesa da família, lote 6 (revisão): o trabalhador dos avisos varre, entrega um de cada vez e
// nunca deixa um erro derrubar a volta.

const NOW = new Date('2026-12-16T15:00:00.000Z')

function lease(index: number): FamilySubscriptionNoticeLease {
  return {
    notice: {
      subscriptionId: `44000000-0000-4000-8000-00000000000${index}`,
      accountId: '41000000-0000-4000-8000-00000000000a',
      familyId: '40000000-0000-4000-8000-000000000001',
      action: 'pause',
      actorAccountId: '41000000-0000-4000-8000-00000000000b',
      reminderDays: 30,
      state: 'PENDING',
      attempts: 0,
      nextAttemptAt: NOW,
    },
    token: `token-${index}`,
    leaseUntil: new Date(NOW.getTime() + 60_000),
  }
}

function setup(queue: FamilySubscriptionNoticeLease[], fail: (index: number) => Error | null) {
  const events: string[] = []
  const logs: string[] = []
  const logger: Logger = {
    debug() {},
    info() {},
    warn(event: string) {
      logs.push(event)
    },
    error(event: string) {
      logs.push(event)
    },
  }
  let sweepFails = false
  const worker = new FamilySubscriptionNoticeWorker(
    {
      async claimDue(input) {
        events.push(`claim:${input.limit}:${input.leaseMs}`)
        const next = queue.shift()
        return next ? [next] : []
      },
    },
    {
      async sweep(limit) {
        events.push(`sweep:${limit}`)
        if (sweepFails) throw new Error('auth fora')
        return 0
      },
    },
    {
      async process(item) {
        const index = Number(item.token.split('-')[1])
        events.push(`process:${index}`)
        const error = fail(index)
        if (error) throw error
        return 'sent'
      },
    },
    logger,
    { intervalMs: 60_000, batchSize: 3, leaseMs: 60_000 },
    () => NOW,
  )
  return {
    worker,
    events,
    logs,
    failSweep() {
      sweepFails = true
    },
  }
}

describe('trabalhador dos avisos da família', () => {
  test('varre, entrega até o lote e para quando a fila acaba', async () => {
    const t = setup([lease(1), lease(2), lease(3), lease(4)], () => null)
    await t.worker.tick()
    expect(t.events).toEqual([
      'sweep:3',
      'claim:1:60000',
      'process:1',
      'claim:1:60000',
      'process:2',
      'claim:1:60000',
      'process:3',
    ])
    const short = setup([lease(1)], () => null)
    await short.worker.tick()
    expect(short.events).toEqual(['sweep:3', 'claim:1:60000', 'process:1', 'claim:1:60000'])
  })

  test('falha da varredura ou de um aviso não derruba a volta; só ids no log', async () => {
    const t = setup([lease(1), lease(2)], (index) =>
      index === 1 ? new ConcurrencyConflictError('family-notice') : new Error('ana@example.com'),
    )
    t.failSweep()
    await t.worker.tick()
    expect(t.events.filter((event) => event.startsWith('process'))).toEqual([
      'process:1',
      'process:2',
    ])
    expect(t.logs).toEqual([
      'family_subscription.notice_sweep_failed',
      'family_subscription.notice_lost_race',
      'family_subscription.notice_pending',
    ])
  })

  test('acordar durante uma volta faz mais uma; parado, nada roda', async () => {
    const t = setup([lease(1)], () => null)
    const first = t.worker.tick()
    t.worker.wake()
    await first
    await Bun.sleep(5)
    expect(t.events.filter((event) => event.startsWith('sweep'))).toHaveLength(2)
    await t.worker.stop()
    const before = t.events.length
    await t.worker.tick()
    expect(t.events).toHaveLength(before)
  })
})
