import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { RefreshHostingFinancesService } from '../../src/application/studio/refresh-hosting-finances.service'
import { FinancialSourceUnavailableError } from '../../src/domain/entitlement/financial-source.errors'
import type { PurchaseSource } from '../../src/domain/ports/purchase-contract.port'

// Controlled ports exercise orchestration limits. No synthetic proof grants access in this suite.
const binding: PublicationBinding = {
  publicationId: randomUUID(),
  revision: 'a'.repeat(64),
  accountId: randomUUID(),
  profileId: randomUUID(),
  audience: 'kids',
  ownershipVersion: 1,
  space: { kind: 'public', id: null },
}
const sources = (count: number): PurchaseSource[] =>
  Array.from({ length: count }, () => ({ kind: 'payment', id: randomUUID() }))
async function failure(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Expected unavailable refresh')
}

test('the pool deduplicates sources and never starts a fifth concurrent refresh', async () => {
  const selected = sources(6)
  const gates = selected.map(() => Promise.withResolvers<void>())
  const firstWave = Promise.withResolvers<void>(),
    fifth = Promise.withResolvers<void>()
  const calls: string[] = []
  let active = 0,
    maximum = 0
  const batch = new RefreshHostingFinancesService({
    targets: {
      async list(actual) {
        expect(actual).toEqual(binding)
        return [...selected, selected[0]!]
      },
    },
    refresh: {
      async execute(accountId, source) {
        expect(accountId).toBe(binding.accountId)
        const index = calls.length
        calls.push(source.id)
        maximum = Math.max(maximum, ++active)
        if (calls.length === 4) firstWave.resolve()
        if (calls.length === 5) fifth.resolve()
        await gates[index]!.promise
        active--
        return { status: 'busy' }
      },
    },
  })
  const operation = batch.execute(binding)
  try {
    await firstWave.promise
    expect(calls).toHaveLength(4)
    gates[0]!.resolve()
    await fifth.promise
    expect(calls).toHaveLength(5)
  } finally {
    for (const gate of gates) gate.resolve()
    await operation
  }
  expect(calls).toHaveLength(6)
  expect(new Set(calls).size).toBe(6)
  expect(maximum).toBe(4)
})

test('an unavailable source does not prevent later sources from being refreshed', async () => {
  const selected = sources(9),
    called: string[] = []
  const batch = new RefreshHostingFinancesService({
    targets: {
      async list() {
        return selected
      },
    },
    refresh: {
      async execute(_account, source) {
        called.push(source.id)
        if (source.id === selected[0]!.id) throw new FinancialSourceUnavailableError()
        return { status: 'refreshed' }
      },
    },
  })
  await batch.execute(binding)
  expect(new Set(called)).toEqual(new Set(selected.map((source) => source.id)))
})

test('the batch deadline aborts active calls and never starts the remaining queue even for non-cooperative ports', async () => {
  const signals: (AbortSignal | undefined)[] = []
  const batch = new RefreshHostingFinancesService({
    timeoutMs: 20,
    targets: {
      async list() {
        return sources(12)
      },
    },
    refresh: {
      async execute(_account, _source, options) {
        signals.push(options?.signal)
        return new Promise(() => {})
      },
    },
  })
  expect(await failure(batch.execute(binding))).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(signals).toHaveLength(4)
  expect(signals.every((signal) => signal?.aborted)).toBe(true)
})

test('a deadline while discovery is pending cannot start late financial work', async () => {
  const pending = Promise.withResolvers<PurchaseSource[]>()
  let calls = 0
  const batch = new RefreshHostingFinancesService({
    timeoutMs: 20,
    targets: {
      async list() {
        return pending.promise
      },
    },
    refresh: {
      async execute() {
        calls++
        return { status: 'busy' }
      },
    },
  })
  expect(await failure(batch.execute(binding))).toBeInstanceOf(FinancialSourceUnavailableError)
  pending.resolve(sources(2))
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(calls).toBe(0)
})

test('already canceled requests perform no discovery or refresh', async () => {
  const controller = new AbortController()
  controller.abort()
  let discovered = false,
    called = false
  const batch = new RefreshHostingFinancesService({
    targets: {
      async list() {
        discovered = true
        return sources(1)
      },
    },
    refresh: {
      async execute() {
        called = true
        return { status: 'busy' }
      },
    },
  })
  expect(await failure(batch.execute(binding, { signal: controller.signal }))).toBeInstanceOf(
    FinancialSourceUnavailableError,
  )
  expect(discovered).toBe(false)
  expect(called).toBe(false)
})

test('oversized or invalid discovery results start no partial batch', async () => {
  const selections: PurchaseSource[][] = [
    sources(4097),
    [{ kind: 'payment', id: 'invalid-source' }],
  ]
  for (const selected of selections) {
    let calls = 0
    const batch = new RefreshHostingFinancesService({
      targets: {
        async list() {
          return selected
        },
      },
      refresh: {
        async execute() {
          calls++
          return { status: 'busy' }
        },
      },
    })
    expect(await failure(batch.execute(binding))).toBeInstanceOf(FinancialSourceUnavailableError)
    expect(calls).toBe(0)
  }
})

test('timeouts cannot exceed the original financial transport envelope', () => {
  for (const timeoutMs of [0, -1, 12001, Number.NaN, Number.POSITIVE_INFINITY])
    expect(
      () =>
        new RefreshHostingFinancesService({
          timeoutMs,
          targets: {
            async list() {
              return []
            },
          },
          refresh: {
            async execute() {
              return { status: 'busy' }
            },
          },
        }),
    ).toThrow()
})
