import { describe, expect, mock, test } from 'bun:test'
import { ReceiveProviderNotificationService } from '../../src/application/receive-provider-notification/receive-provider-notification.service'
import type {
  NotificationLease,
  NotificationResult,
  ProviderNotificationQueue,
} from '../../src/domain/ports/provider-notification-queue.port'
import { ProviderNotificationWorker } from '../../src/infrastructure/workers/provider-notification-worker'
import { silentLogger } from '../fakes/in-memory'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => {
    resolve = r
  })
  return { promise, resolve }
}
function fixture(size = 1) {
  const items: NotificationLease[] = Array.from({ length: size }, (_, i) => ({
    id: crypto.randomUUID(),
    token: `private-${i}`,
    kind: 'TOKEN',
    txid: null,
    requestedVersion: 1n,
    leaseId: crypto.randomUUID(),
    leaseUntil: new Date(Date.now() + 1_000),
  }))
  const queue = {
    enqueue: mock(async (_token: string) => {}),
    enqueuePix: mock(async (_txids: readonly string[]) => {}),
    claim: mock(async (limit: number, _leaseMs: number) => items.splice(0, limit)),
    renew: mock(async (_lease: NotificationLease, _leaseMs: number) => true),
    finish: mock(async (_lease: NotificationLease, _result: NotificationResult) => true),
  } satisfies ProviderNotificationQueue
  return {
    queue,
    options: { intervalMs: 10_000, batchSize: 3, concurrency: 2, leaseMs: 1_000, renewEveryMs: 5 },
  }
}

describe('provider notification reception and read worker', () => {
  test('Pix receipt waits for its batch commit and sanitizes a failed persistence attempt', async () => {
    const persisted = deferred<void>()
    const f = fixture(0)
    f.queue.enqueuePix.mockImplementation(async () => persisted.promise)
    const receive = new ReceiveProviderNotificationService(f.queue)
    const txid = '4edf0c0921fd4483868e4cb3a81db922'
    let done = false
    const work = receive.executePix({ txids: [txid] }).then(() => {
      done = true
    })
    expect(done).toBe(false)
    persisted.resolve()
    await work
    expect(done).toBe(true)
    f.queue.enqueuePix.mockImplementation(async () => {
      throw new Error('SQL includes private txid')
    })
    let failure: unknown
    try {
      await receive.executePix({ txids: [txid] })
    } catch (error) {
      failure = error
    }
    expect(failure).toMatchObject({ code: 'PROVIDER_NOTIFICATION_RECEIPT_UNAVAILABLE' })
    expect(failure instanceof Error && failure.cause === undefined).toBe(true)
    expect(String(failure)).not.toContain('SQL')
    expect(f.queue.enqueue).not.toHaveBeenCalled()
  })

  test('worker dispatches Pix to its own read handler, never to the token GET', async () => {
    const f = fixture(0)
    const lease: NotificationLease = {
      id: crypto.randomUUID(),
      kind: 'PIX',
      token: null,
      txid: '4edf0c0921fd4483868e4cb3a81db922',
      requestedVersion: 1n,
      leaseId: crypto.randomUUID(),
      leaseUntil: new Date(Date.now() + 1_000),
    }
    let claimed = false
    f.queue.claim.mockImplementation(async () => {
      if (claimed) return []
      claimed = true
      return [lease]
    })
    const tokenHandler = { execute: mock(async () => ({ kind: 'COMPLETE' as const })) }
    const pixHandler = {
      execute: mock(async (_input: { items: { txid: string }[] }) => ({
        kind: 'REVIEW' as const,
        reason: 'REFUND_REQUIRES_REVIEW' as const,
      })),
    }
    await new ProviderNotificationWorker(
      f.queue,
      tokenHandler,
      silentLogger,
      f.options,
      pixHandler,
    ).tick()
    expect(tokenHandler.execute).not.toHaveBeenCalled()
    expect(pixHandler.execute.mock.calls).toEqual([[{ items: [{ txid: lease.txid }] }]])
    expect(f.queue.finish.mock.calls[0]?.[1]).toEqual({
      kind: 'REVIEW',
      reason: 'REFUND_REQUIRES_REVIEW',
    })
  })
  test.each([
    'token\n',
    'token\r\n',
    'token\u0000',
    'a'.repeat(257),
  ])('invalid token cannot reach persistence: %j', async (token) => {
    const queue = { enqueue: mock(async () => {}), enqueuePix: mock(async () => {}) }
    await expect(new ReceiveProviderNotificationService(queue).execute({ token })).rejects.toThrow(
      'inválido',
    )
    expect(queue.enqueue).not.toHaveBeenCalled()
  })
  test('receive waits for persistence and replaces SQL parameter errors with a finite safe error', async () => {
    const persisted = deferred<void>()
    const queue = {
      enqueue: mock(async (_token: string) => persisted.promise),
      enqueuePix: mock(async () => {}),
    }
    const receive = new ReceiveProviderNotificationService(queue)
    let done = false
    const work = receive.execute({ token: 'private-token' }).then(() => {
      done = true
    })
    expect(done).toBe(false)
    persisted.resolve()
    await work
    expect(done).toBe(true)
    await expect(receive.execute({ token: 'bad/token' })).rejects.toThrow('inválido')
    expect(queue.enqueue).toHaveBeenCalledTimes(1)
    queue.enqueue.mockImplementation(async () => {
      throw new Error('SQL contains private-token')
    })
    try {
      await receive.execute({ token: 'private-token' })
      throw new Error('Expected failure')
    } catch (error) {
      expect(error).toMatchObject({ code: 'PROVIDER_NOTIFICATION_RECEIPT_UNAVAILABLE' })
      expect(String(error)).not.toContain('private-token')
      expect((error as Error).cause).toBeUndefined()
    }
  })

  test('bounded waves claim only available slots, share overlapping ticks and stop after the batch', async () => {
    const f = fixture(5)
    const release = deferred<void>(),
      entered = deferred<void>()
    let active = 0,
      peak = 0
    const handler = {
      execute: mock(async () => {
        active++
        peak = Math.max(peak, active)
        if (active === 2) entered.resolve()
        await release.promise
        active--
        return { kind: 'COMPLETE' } as const
      }),
    }
    const worker = new ProviderNotificationWorker(f.queue, handler, silentLogger, f.options)
    const work = worker.tick()
    expect(worker.tick()).toBe(work)
    await entered.promise
    expect(f.queue.claim.mock.calls.map((c) => c[0])).toEqual([2])
    release.resolve()
    await work
    expect(f.queue.claim.mock.calls.map((c) => c[0])).toEqual([2, 1])
    expect(peak).toBe(2)
    expect(handler.execute).toHaveBeenCalledTimes(3)
    expect(f.queue.finish).toHaveBeenCalledTimes(3)
  })

  test.each([
    'lost',
    'error',
  ] as const)('renewal %s prevents completion by the old owner', async (mode) => {
    const f = fixture()
    const renewed = deferred<void>(),
      release = deferred<void>()
    f.queue.renew.mockImplementation(async () => {
      renewed.resolve()
      if (mode === 'error') throw new Error('private-token')
      return false
    })
    const worker = new ProviderNotificationWorker(
      f.queue,
      {
        execute: async () => {
          await release.promise
          return { kind: 'COMPLETE' }
        },
      },
      silentLogger,
      f.options,
    )
    const work = worker.tick()
    await renewed.promise
    release.resolve()
    await work
    expect(f.queue.renew).toHaveBeenCalled()
    expect(f.queue.finish).not.toHaveBeenCalled()
  })

  test('shutdown drains current handlers with renewal and does not claim the next wave', async () => {
    const f = fixture(4)
    const entered = deferred<void>(),
      release = deferred<void>(),
      renewed = deferred<void>()
    f.queue.renew.mockImplementation(async () => {
      renewed.resolve()
      return true
    })
    let active = 0
    const worker = new ProviderNotificationWorker(
      f.queue,
      {
        execute: async () => {
          if (++active === 2) entered.resolve()
          await release.promise
          return { kind: 'COMPLETE' }
        },
      },
      silentLogger,
      f.options,
    )
    const work = worker.tick()
    await entered.promise
    let stopped = false
    const stop = worker.stop().then(() => {
      stopped = true
    })
    await renewed.promise
    expect(stopped).toBe(false)
    release.resolve()
    await Promise.all([work, stop])
    expect(f.queue.claim).toHaveBeenCalledTimes(1)
    expect(f.queue.finish).toHaveBeenCalledTimes(2)
    await worker.tick()
    expect(f.queue.claim).toHaveBeenCalledTimes(1)
  })

  test('handler error schedules a sanitized retry; failed finish is left for expiry and restart', async () => {
    const f = fixture()
    f.queue.finish.mockImplementation(async () => {
      throw new Error('sensitive SQL parameters')
    })
    const logs: unknown[] = []
    const logger = {
      ...silentLogger,
      error: (...args: unknown[]) => {
        logs.push(args)
      },
    }
    const worker = new ProviderNotificationWorker(
      f.queue,
      {
        execute: async () => {
          throw new Error('private-token')
        },
      },
      logger,
      f.options,
    )
    await worker.tick()
    expect(f.queue.finish.mock.calls[0]?.[1]).toEqual({ kind: 'RETRY', reason: 'LOCAL_FAILURE' })
    expect(JSON.stringify(logs)).not.toContain('private-token')
    expect(JSON.stringify(logs)).not.toContain('sensitive SQL')
    expect(logs).toHaveLength(1)
  })
})
