/**
 * Virada, lote V1: com a fonte das criações pausada, o Members responde 503
 * `CREATION_SOURCE_MIGRATING` com `retry-after`. O BFF repassa o cabeçalho só nesse 503; a fila de
 * criações guarda o trabalho neste aparelho e volta depois da espera, sem contar tentativa, sem
 * sair da fila e sem selo de erro; a fila causal do Pinta recebe a espera no erro.
 */
import { describe, expect, test } from 'bun:test'
import {
  type CloudSyncState,
  createCreationsCloud,
  type FetchLike,
  isCreationSourceMigratingError,
} from '../src/lib/creations-cloud'
import {
  createPintaCausalCloud,
  PINTA_CAUSAL_SOURCE_MIGRATING,
  PintaCausalRequestError,
} from '../src/lib/pinta-causal-cloud'
import {
  CREATION_SOURCE_RETRY_AFTER_SECONDS,
  creationSourceRetryAfterSeconds,
  creationSourceRetryHeaders,
  isCreationSourceMigrating,
  upstreamRetryAfter,
} from '../src/server/creation-source-migrating'

const migrating = {
  error: {
    code: 'CREATION_SOURCE_MIGRATING',
    message: 'Estamos organizando as criações.',
  },
}

describe('BFF: o retry-after só no 503 da fonte pausada', () => {
  test('repassa o valor do Members (1 a 300 s); ausente ou estranho vira 30 s', () => {
    expect(CREATION_SOURCE_RETRY_AFTER_SECONDS).toBe(30)
    expect(creationSourceRetryHeaders({ status: 503, body: migrating, retryAfter: '12' })).toEqual({
      'retry-after': '12',
    })
    for (const retryAfter of [undefined, '0', '-1', '1.5', '301', 'Wed, 21 Oct 2026 07:28:00 GMT'])
      expect(creationSourceRetryHeaders({ status: 503, body: migrating, retryAfter })).toEqual({
        'retry-after': '30',
      })
    expect(creationSourceRetryAfterSeconds('300')).toBe(300)
  })

  test('outros erros seguem sem o cabeçalho', () => {
    const other = { error: { code: 'LEARNING_STORAGE_UNAVAILABLE', message: 'x' } }
    expect(creationSourceRetryHeaders({ status: 503, body: other, retryAfter: '5' })).toEqual({})
    expect(creationSourceRetryHeaders({ status: 409, body: migrating, retryAfter: '5' })).toEqual(
      {},
    )
    expect(creationSourceRetryHeaders({ status: 503, body: null })).toEqual({})
    expect(isCreationSourceMigrating({ status: 503, body: 'texto' })).toBe(false)
    expect(upstreamRetryAfter({ status: 503, body: null, retryAfter: '9' })).toBe('9')
    expect(upstreamRetryAfter({ status: 200, body: {} })).toBeUndefined()
  })
})

/** Um BFF e um R2 de mentira: a reserva responde 503 da fonte pausada `pausedTimes` vezes. */
function fakeServer(opts: { pausedTimes: number; retryAfter?: string; pauseDelete?: number }) {
  let paused = opts.pausedTimes
  let pausedDelete = opts.pauseDelete ?? 0
  const calls: Array<{ url: string; method: string }> = []
  const json = (status: number, payload: unknown, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'content-type': 'application/json', ...headers },
    })
  const pause = () =>
    json(503, migrating, opts.retryAfter === undefined ? {} : { 'retry-after': opts.retryAfter })
  const fetchImpl: FetchLike = async (input, init) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    calls.push({ url, method })
    if (url.endsWith('/upload')) {
      if (paused > 0) {
        paused -= 1
        return pause()
      }
      return json(200, {
        revision: 1,
        bytes: 10,
        uploadUrl: 'https://r2.test/creations/d-1/1',
        method: 'PUT',
        headers: { 'content-type': 'application/gzip' },
        parts: [],
      })
    }
    if (url.startsWith('https://r2.test/') && method === 'PUT')
      return new Response(null, { status: 200 })
    if (url.endsWith('/commit')) return json(200, { item: { itemId: 'd-1', revision: 1 } })
    if (method === 'DELETE') {
      if (pausedDelete > 0) {
        pausedDelete -= 1
        return pause()
      }
      return json(200, { deleted: true, revision: 1 })
    }
    return json(500, { error: { code: 'UNHANDLED', message: url } })
  }
  return { fetchImpl, calls }
}

describe('fila das criações com a fonte pausada', () => {
  test('o trabalho fica na fila além do teto de tentativas e sobe depois da pausa, sem erro', async () => {
    const server = fakeServer({ pausedTimes: 5, retryAfter: '7' })
    const waits: number[] = []
    const cloud = createCreationsCloud({
      tool: 'pinta',
      fetch: server.fetchImpl,
      idleMs: 0,
      wait: async (ms) => {
        waits.push(ms)
      },
    })
    const statuses: string[] = []
    const uploaded: number[] = []
    cloud.subscribe((state: CloudSyncState) => statuses.push(state.status))
    cloud.enqueueUpload(
      'd-1',
      async () => ({ json: '{"x":1}', meta: { updatedAt: 1 } }),
      ({ revision }) => {
        uploaded.push(revision)
      },
    )
    await cloud.flush()
    // Cinco pausas (mais que as 3 tentativas do 5xx comum): cada uma espera os 7 s pedidos.
    expect(waits.filter((ms) => ms === 7000)).toHaveLength(5)
    expect(server.calls.filter((call) => call.url.endsWith('/upload'))).toHaveLength(6)
    expect(uploaded).toEqual([1])
    expect(statuses).not.toContain('error')
    expect(cloud.getState()).toMatchObject({ status: 'saved', lastError: null, pending: 0 })
    expect(cloud.getItemState('d-1')).toMatchObject({ status: 'saved', code: null })
    cloud.dispose()
  })

  test('sem retry-after espera 30 s; zero vira 1 s (sem bater a cada passo)', async () => {
    for (const [retryAfter, expected] of [
      [undefined, 30_000],
      ['0', 1000],
    ] as const) {
      const server = fakeServer({ pausedTimes: 1, ...(retryAfter ? { retryAfter } : {}) })
      const waits: number[] = []
      const cloud = createCreationsCloud({
        tool: 'pinta',
        fetch: server.fetchImpl,
        idleMs: 0,
        wait: async (ms) => {
          waits.push(ms)
        },
      })
      cloud.enqueueUpload('d-1', async () => ({ json: '{"x":1}', meta: { updatedAt: 1 } }))
      await cloud.flush()
      expect({ retryAfter, waits }).toEqual({ retryAfter, waits: [expected] })
      expect(cloud.getState().status).toBe('saved')
      cloud.dispose()
    }
  })

  test('a lixeira pausada também espera na fila e apaga depois', async () => {
    const server = fakeServer({ pausedTimes: 0, pauseDelete: 4, retryAfter: '3' })
    const waits: number[] = []
    const cloud = createCreationsCloud({
      tool: 'pinta',
      fetch: server.fetchImpl,
      idleMs: 0,
      wait: async (ms) => {
        waits.push(ms)
      },
    })
    const removed: unknown[] = []
    cloud.enqueueRemove('d-1', 1, (result) => removed.push(result))
    await cloud.flush()
    expect(waits).toEqual([3000, 3000, 3000, 3000])
    expect(removed).toHaveLength(1)
    expect(cloud.getState().status).toBe('saved')
    cloud.dispose()
  })

  test('a espera da pausa não é interrompida por flush: o flush no meio não bate na conta', async () => {
    const server = fakeServer({ pausedTimes: 1, retryAfter: '1' })
    const cloud = createCreationsCloud({
      tool: 'pinta',
      fetch: server.fetchImpl,
      idleMs: 0,
      wait: (ms, wake) => Promise.race([new Promise<void>((r) => setTimeout(r, ms)), wake]),
    })
    cloud.enqueueUpload('d-1', async () => ({ json: '{"x":1}', meta: { updatedAt: 1 } }))
    await new Promise((r) => setTimeout(r, 50))
    expect(server.calls.filter((call) => call.url.endsWith('/upload'))).toHaveLength(1)
    expect(cloud.getItemState('d-1')).toMatchObject({ status: 'saving', lastError: null })
    await cloud.flush({ timeoutMs: 30 })
    expect(server.calls.filter((call) => call.url.endsWith('/upload'))).toHaveLength(1)
    await new Promise((r) => setTimeout(r, 1100))
    expect(server.calls.filter((call) => call.url.endsWith('/upload'))).toHaveLength(2)
    expect(cloud.getState().status).toBe('saved')
    cloud.dispose()
  })

  test('só o 503 com o código da virada é a pausa', () => {
    expect(isCreationSourceMigratingError({ status: 503, code: 'CREATION_SOURCE_MIGRATING' })).toBe(
      true,
    )
    expect(isCreationSourceMigratingError({ status: 503, code: 'INTERNAL' })).toBe(false)
    expect(isCreationSourceMigratingError({ status: 409, code: 'CREATION_SOURCE_MIGRATING' })).toBe(
      false,
    )
    expect(isCreationSourceMigratingError(null)).toBe(false)
  })
})

describe('fila causal do Pinta com a fonte pausada', () => {
  test('preserva motivo e Retry-After sem tratar outros 503 como migração', async () => {
    const answer = (reason: string, headers: Record<string, string> = {}) =>
      createPintaCausalCloud({
        viewerId: 'perfil-1',
        audience: 'kids',
        reader: 7,
        signal: new AbortController().signal,
        fetch: async () =>
          new Response(JSON.stringify({ reason }), {
            status: 503,
            headers: { 'content-type': 'application/json', ...headers },
          }),
      })
    const refusal = async (cloud: ReturnType<typeof answer>) => {
      try {
        await cloud.verifyEpoch('1')
        return null
      } catch (error) {
        return error
      }
    }
    const paused = await refusal(answer(PINTA_CAUSAL_SOURCE_MIGRATING, { 'retry-after': '12' }))
    expect(paused).toBeInstanceOf(PintaCausalRequestError)
    expect(paused).toMatchObject({ status: 503, reason: 'source-migrating', retryAfterMs: 12_000 })
    expect(await refusal(answer(PINTA_CAUSAL_SOURCE_MIGRATING))).toMatchObject({
      retryAfterMs: 30_000,
    })
    expect(
      await refusal(answer(PINTA_CAUSAL_SOURCE_MIGRATING, { 'retry-after': '0' })),
    ).toMatchObject({ retryAfterMs: 1000 })
    const other = await refusal(answer('unavailable', { 'retry-after': '12' }))
    expect(other).toMatchObject({ status: 503, reason: 'unavailable', retryAfterMs: 12_000 })
    // A migração tem espera padrão própria; erro transitório sem cabeçalho usa a fila limitada.
    expect(await refusal(answer('unavailable'))).toMatchObject({
      status: 503,
      reason: 'unavailable',
      retryAfterMs: undefined,
    })
  })
})
