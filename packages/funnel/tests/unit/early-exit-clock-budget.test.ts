import { afterEach, expect, spyOn, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalEarlyExitIntentSource,
  type EarlyExitIntentReadRequest,
} from '@sistemazero/core/commerce/family-order'
import { sha256Hex } from '@sistemazero/core/security'
import { drizzle } from 'drizzle-orm/postgres-js'
import { AcceptedEarlyExit } from '../../../members/src/domain/commerce/accepted-early-exit'
import { schema } from '../../src/db/schema'
import {
  CurrentEarlyExitAuthority,
  EarlyExitAuthorityUnavailableError,
} from '../../src/server/family-order/early-exit-authority'
import { readEarlyExitIntentSource } from '../../src/server/family-order/early-exit-intent-source'
import { syntheticEarlyExitAuthority } from '../fixtures/early-exit-authority'

const start = Date.parse('2026-12-04T12:00:00.000Z')
let monotonic = 0
let restorePerformance = () => {}
afterEach(() => restorePerformance())
function clockFrame() {
  restorePerformance()
  monotonic = 0
  const performanceNow = spyOn(performance, 'now').mockImplementation(() => monotonic)
  restorePerformance = () => performanceNow.mockRestore()
  return performanceNow
}
const rejection = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
const command = () => ({
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: randomUUID(),
  reason: 'Prova temporal sintética.',
})

async function human(
  options: { readElapsed?: number; ttl?: number; jwtTtl?: number; clock?: () => Date } = {},
) {
  const actor = {
    userId: randomUUID(),
    sessionId: randomUUID(),
    sessionExpiresAt: new Date(start + (options.jwtTtl ?? 3600000)).toISOString(),
  }
  return CurrentEarlyExitAuthority.capture({
    actor,
    action: 'early-exit',
    body: command(),
    clock: options.clock ?? (() => new Date(start)),
    async read(request) {
      monotonic += options.readElapsed ?? 0
      return {
        state: 'resolved',
        request,
        accountId: actor.userId,
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(start).toISOString(),
        validUntil: new Date(start + (options.ttl ?? 2000)).toISOString(),
      }
    },
  })
}

async function delivery() {
  const body = command(),
    at = new Date(start)
  const authority = await syntheticEarlyExitAuthority('early-exit', body, () => at)
  const record = authority.acceptance({
    command: body,
    familyId: randomUUID(),
    endsAt: at.toISOString(),
    basis: {
      sourceId: randomUUID(),
      sourceVersion: 1,
      fulfillmentOperationId: randomUUID(),
      componentHash: 'a'.repeat(64),
      period: { startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-12-01T00:00:00.000Z' },
    },
  })
  return {
    record,
    input: {
      protocol: 'family_early_exit_v2' as const,
      command: {
        operationId: body.operationId,
        orderId: body.orderId,
        componentId: body.componentId,
        endsAt: record.endsAt,
      },
      acceptanceHash: record.recordHash,
    },
  }
}
async function accepted(options: { readElapsed?: number; ttl?: number; clock?: () => Date } = {}) {
  const { record, input } = await delivery()
  return AcceptedEarlyExit.capture(
    input,
    {
      async read(request) {
        monotonic += options.readElapsed ?? 0
        const source = {
          source: 'funnel-family-early-exit-intent-v2' as const,
          request,
          decision: { state: 'accepted' as const, record },
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + (options.ttl ?? 2000)).toISOString(),
        }
        return { ...source, snapshotHash: sha256Hex(canonicalEarlyExitIntentSource(source)) }
      },
    },
    options.clock ?? (() => new Date(start)),
  )
}

test('autoridade humana consome os 2s monotônicos desde antes do RPC mesmo com clock civil parado', async () => {
  clockFrame()
  expect(await rejection(human({ readElapsed: 2000 }))).toMatchObject({
    code: 'EARLY_EXIT_AUTHORITY_UNAVAILABLE',
  })
})
test('autoridade humana limita também o prazo Auth menor e o JWT sem reiniciar após captura', async () => {
  clockFrame()
  const current = await human({ ttl: 300, readElapsed: 200 })
  monotonic = 299
  expect(() => current.assertCurrent()).not.toThrow()
  monotonic = 300
  expect(() => current.assertCurrent()).toThrow(EarlyExitAuthorityUnavailableError)
  clockFrame()
  const shortJwt = await human({ jwtTtl: 150 })
  monotonic = 150
  expect(() => shortJwt.assertCurrent()).toThrow(EarlyExitAuthorityUnavailableError)
})
test('autoridade humana não renasce após falha temporal e recuperação aparente do relógio', async () => {
  clockFrame()
  let at = start
  const current = await human({ clock: () => new Date(at) })
  at += 100
  current.assertCurrent()
  at--
  expect(() => current.assertCurrent()).toThrow()
  at += 2
  expect(() => current.assertCurrent()).toThrow()
})
test('beforeSql não abre uma instrução após prazo monotônico e não reabre com relógio recuperado', async () => {
  clockFrame()
  const current = await human({ ttl: 300 })
  const db = drizzle.mock({ schema }),
    execute = spyOn(db, 'execute')
  try {
    monotonic = 300
    expect(await rejection(current.beforeSql(db))).toBeInstanceOf(
      EarlyExitAuthorityUnavailableError,
    )
    monotonic = 100
    expect(await rejection(current.beforeSql(db))).toBeInstanceOf(
      EarlyExitAuthorityUnavailableError,
    )
    expect(execute).not.toHaveBeenCalled()
  } finally {
    execute.mockRestore()
  }
})
test('intenção Members consome orçamento original durante RPC e não renova a captura', async () => {
  clockFrame()
  expect(await rejection(accepted({ readElapsed: 2000 }))).toMatchObject({
    code: 'EARLY_EXIT_INTENT_UNAVAILABLE',
  })
})
test('remainingMs da intenção intersecta monotônico com janela menor da fonte', async () => {
  clockFrame()
  const current = await accepted({ ttl: 300, readElapsed: 200 })
  expect(current.remainingMs()).toBe(100)
  monotonic = 300
  expect(() => current.remainingMs()).toThrow()
  monotonic = 201
  expect(() => current.remainingMs()).toThrow()
})
test('intenção Members permanece fechada após retrocesso civil observado', async () => {
  clockFrame()
  let at = start
  const current = await accepted({ clock: () => new Date(at) })
  at += 100
  current.assertCurrent()
  at--
  expect(() => current.assertCurrent()).toThrow()
  at += 2
  expect(() => current.assertCurrent()).toThrow()
})
test('fonte Funnel recusa orçamento monotônico vencido antes de abrir SQL', async () => {
  const performanceNow = clockFrame()
  const { input } = await delivery()
  const request: EarlyExitIntentReadRequest = {
    purpose: 'family_early_exit_intent_v2',
    nonce: randomUUID(),
    delivery: input,
    window: {
      checkedAt: new Date(start).toISOString(),
      validUntil: new Date(start + 2000).toISOString(),
    },
  }
  const db = drizzle.mock({ schema }),
    transaction = spyOn(db, 'transaction')
  let observations = 0
  performanceNow.mockImplementation(() => (observations++ === 0 ? 0 : 2000))
  try {
    const error = await rejection(readEarlyExitIntentSource(db, request, () => new Date(start)))
    expect(error).toBeInstanceOf(EarlyExitAuthorityUnavailableError)
    expect(transaction).not.toHaveBeenCalled()
  } finally {
    transaction.mockRestore()
  }
})
