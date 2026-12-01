import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { MAX_TEXTOS_POR_PEDIDO } from '../../src/lib/voz-zappy-limites'

mock.module('server-only', () => ({}))
mock.module('@/lib/env', () => ({
  getEnv: () => ({
    ELEVENLABS_API_KEY: 'ct02-fixture-never-sent',
    ELEVENLABS_VOICE_ID: 'ct02-fixture',
  }),
}))
let cache = new Set<string>()
let uploads = 0
mock.module('@/server/r2', () => ({
  MediaNotConfiguredError: class extends Error {},
  r2ObjectExists: async (key: string) => cache.has(key),
  r2PublicUrl: (key: string) => 'https://qa.invalid/' + key,
  r2PutObject: async ({ key }: { key: string }) => {
    cache.add(key)
    uploads++
    return { url: 'https://qa.invalid/' + key }
  },
}))
const { gerarVozes } = await import('../../src/server/voz-zappy')
const servers: Array<{ stop(closeActiveConnections?: boolean): void }> = []
function provider(handler: (request: Request) => Response | Promise<Response>): URL {
  const server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: handler })
  servers.push(server)
  return server.url
}
const originalFetch = globalThis.fetch
type FetchCall = (...args: Parameters<typeof fetch>) => ReturnType<typeof fetch>
function interceptFetch(implementation: FetchCall) {
  return spyOn(globalThis, 'fetch').mockImplementation(
    new Proxy(originalFetch, {
      apply: (_target, _receiver, args) => implementation(args[0], args[1]),
    }),
  )
}
const speech = (text: string) => ({ speechText: text, visibleText: text })
const mp3 = () =>
  new Response(new Uint8Array([73, 68, 51, 1]), {
    headers: { 'content-type': 'audio/mpeg' },
  })
beforeEach(() => {
  cache = new Set()
  uploads = 0
})
afterEach(() => {
  globalThis.fetch = originalFetch
  mock.restore()
  for (const server of servers.splice(0)) server.stop(true)
})
test('limita as sínteses reais do lote a quatro pedidos simultâneos', async () => {
  let active = 0
  let maximum = 0
  let calls = 0
  let release = () => {}
  let firstWave = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const started = new Promise<void>((resolve) => {
    firstWave = resolve
  })
  const endpoint = provider(() => mp3())
  interceptFetch(async (input, init) => {
    expect(String(input)).toStartWith('https://api.elevenlabs.io/v1/text-to-speech/')
    calls++
    active++
    maximum = Math.max(maximum, active)
    if (active === 4) firstWave()
    await gate
    try {
      return await originalFetch(endpoint, init)
    } finally {
      active--
    }
  })
  const pending = gerarVozes(Array.from({ length: 12 }, (_, i) => speech('Frase de teste ' + i)))
  await started
  await new Promise<void>((resolve) => setImmediate(resolve))
  try {
    expect(maximum).toBe(4)
  } finally {
    release()
    await pending
  }
  expect(calls).toBe(12)
  expect(uploads).toBe(12)
  expect(maximum).toBe(4)
})
test('retoma após 429 e reaproveita somente os áudios confirmados no cache', async () => {
  let unavailable = true
  const requests: string[] = []
  const endpoint = provider(async (request) => {
    const payload = (await request.json()) as { text: string }
    requests.push(payload.text)
    if (unavailable && payload.text === 'Segunda frase.') {
      return Response.json({ detail: 'concurrent_limit_exceeded' }, { status: 429 })
    }
    return mp3()
  })
  interceptFetch(async (_input, init) => originalFetch(endpoint, init))
  const input = [speech('Primeira frase.'), speech('Segunda frase.')]
  const first = await gerarVozes(input)
  expect(first.geradas).toBe(1)
  expect(Object.keys(first.vozes)).toHaveLength(1)
  expect(uploads).toBe(1)
  unavailable = false
  const resumed = await gerarVozes(input)
  expect(resumed).toMatchObject({ geradas: 1, reaproveitadas: 1 })
  expect(Object.keys(resumed.vozes)).toHaveLength(2)
  expect(requests.filter((text) => text === 'Primeira frase.')).toHaveLength(1)
  expect(requests.filter((text) => text === 'Segunda frase.')).toHaveLength(2)
  expect(uploads).toBe(2)
})
test('recusa falha total de síntese em vez de devolver geração pronta', async () => {
  const endpoint = provider(() =>
    Response.json({ detail: 'concurrent_limit_exceeded' }, { status: 429 }),
  )
  interceptFetch(async (_input, init) => originalFetch(endpoint, init))
  await expect(gerarVozes([speech('Falha sem áudio.')])).rejects.toThrow(
    'Nenhuma frase pôde ser gerada',
  )
  expect(uploads).toBe(0)
  expect(cache.size).toBe(0)
})
test('texto repetido usa o mesmo áudio e uma retomada completa não chama o provedor', async () => {
  const endpoint = provider(() => mp3())
  const fetches = interceptFetch(async (_input, init) => originalFetch(endpoint, init))
  const input = [speech('Uma frase.'), speech('Uma frase.')]
  expect(await gerarVozes(input)).toMatchObject({ geradas: 1, reaproveitadas: 0 })
  expect(await gerarVozes(input)).toMatchObject({ geradas: 0, reaproveitadas: 1 })
  expect(fetches).toHaveBeenCalledTimes(1)
  expect(uploads).toBe(1)
})

test('lote máximo novo termina em três ondas com quatro sínteses simultâneas', async () => {
  let announceWave = () => {}
  let waveReady = new Promise<void>((resolve) => {
    announceWave = resolve
  })
  const gates: Array<() => void> = []
  let calls = 0,
    waves = 0
  const endpoint = provider(() => mp3())
  interceptFetch(async (_input, init) => {
    calls++
    const gate = new Promise<void>((resolve) => gates.push(resolve))
    if (gates.length === Math.min(4, MAX_TEXTOS_POR_PEDIDO - waves * 4)) announceWave()
    await gate
    return originalFetch(endpoint, init)
  })
  const pending = gerarVozes(
    Array.from({ length: MAX_TEXTOS_POR_PEDIDO }, (_, i) => speech('Lote máximo ' + i)),
  )
  for (let done = 0; done < MAX_TEXTOS_POR_PEDIDO; done += 4) {
    await waveReady
    const current = gates.splice(0)
    waves++
    waveReady = new Promise<void>((resolve) => {
      announceWave = resolve
    })
    for (const release of current) release()
  }
  const result = await pending
  expect(result.geradas).toBe(MAX_TEXTOS_POR_PEDIDO)
  expect(calls).toBe(MAX_TEXTOS_POR_PEDIDO)
  expect(waves).toBe(3)
})
