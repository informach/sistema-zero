import { expect, test } from 'bun:test'
import { STUDIO_PUBLIC_ARTIFACT_DECISION_MS } from '@sistemazero/core/studio/artifact-authorization'
import { createPublicationAuthorizer } from '../src/publications'
import { publicPlay } from './helpers/artifact-decisions'

/**
 * O autorizador vive no escopo do isolado do Worker e atende pedidos diferentes. Um `fetch`
 * começado por um pedido pertence ao contexto de I/O DELE: se o pedido acaba ou é cancelado, a
 * resposta nunca chega para quem esperava junto (o mesmo risco do catálogo Python, item 1a de
 * `docs/qa/multiplayer/FALHAS-STAGING-20261230.md`). Só a decisão PRONTA passa de um pedido para
 * outro.
 */
const ENDPOINT = 'https://kids.test/api/internal/studio-play'
const abortError = () => new DOMException('O pedido foi cancelado.', 'AbortError')

function within<T>(promise: Promise<T>, ms = 1000) {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('O pedido ficou preso esperando o de outro.')), ms),
    ),
  ])
}

test('o cancelamento do pedido A não derruba o pedido B da mesma revisão', async () => {
  const playId = crypto.randomUUID()
  let calls = 0
  const authorize = createPublicationAuthorizer(ENDPOINT, 'private', async (_url, init) => {
    calls++
    if (calls === 1) {
      // O pedido A: o navegador desistiu e o Worker cancela o subpedido dele.
      return new Promise<Response>((_, reject) => {
        const signal = init?.signal
        if (signal?.aborted) reject(abortError())
        signal?.addEventListener('abort', () => reject(abortError()), { once: true })
        queueMicrotask(() => reject(abortError()))
      })
    }
    return Response.json({ visible: true })
  })
  const a = authorize(publicPlay(playId))
  const b = authorize(publicPlay(playId))
  expect((await within(a)).allowed).toBe(false)
  expect((await within(b)).allowed).toBe(true)
  expect(calls).toBe(2)
})

test('um pedido pendurado não trava os outros pedidos do isolado', async () => {
  const playId = crypto.randomUUID()
  let calls = 0
  const authorize = createPublicationAuthorizer(ENDPOINT, 'private', async () => {
    calls++
    // O primeiro nunca responde, nem ao próprio prazo: no Worker, as continuações de um pedido
    // que acabou são descartadas.
    if (calls === 1) return new Promise<Response>(() => {})
    return Response.json({ visible: true })
  })
  void authorize(publicPlay(playId))
  expect((await within(authorize(publicPlay(playId)))).allowed).toBe(true)
  expect(calls).toBe(2)
})

test('o sinal do pedido chega ao fetch: quem cancela libera só o próprio pedido', async () => {
  const playId = crypto.randomUUID()
  const seen: AbortSignal[] = []
  const authorize = createPublicationAuthorizer(ENDPOINT, 'private', (_url, init) => {
    const signal = init?.signal
    if (!signal) throw new Error('O fetch precisa de um sinal.')
    seen.push(signal)
    if (seen.length === 1)
      return new Promise<Response>((_, reject) => {
        if (signal.aborted) reject(abortError())
        signal.addEventListener('abort', () => reject(abortError()), { once: true })
      })
    return Promise.resolve(Response.json({ visible: true }))
  })
  const request = new AbortController()
  const a = authorize(publicPlay(playId), request.signal)
  const b = authorize(publicPlay(playId))
  request.abort()
  expect(seen).toHaveLength(2)
  expect(seen[0]?.aborted).toBe(true)
  expect(seen[1]?.aborted).toBe(false)
  expect((await within(a)).allowed).toBe(false)
  expect((await within(b)).allowed).toBe(true)
})

test('pedidos simultâneos perguntam cada um por si, e nada fica guardado entre pedidos', async () => {
  const playId = crypto.randomUUID()
  const now = 1_000_000
  let visible = true
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const authorize = createPublicationAuthorizer(
    ENDPOINT,
    'private',
    async (_url, init) => {
      calls++
      expect(init?.redirect).toBe('manual')
      await gate
      return Response.json({ visible })
    },
    undefined,
    () => now,
  )
  const a = authorize(publicPlay(playId))
  const b = authorize(publicPlay(playId))
  release()
  const approved = {
    allowed: true as const,
    revision: 'a'.repeat(64),
    expiresAt: now + STUDIO_PUBLIC_ARTIFACT_DECISION_MS,
  }
  expect(await a).toEqual(approved)
  expect(await b).toEqual(approved)
  expect(calls).toBe(2)
  // Retirada a visibilidade, o pedido seguinte já recebe a resposta nova (MP-27).
  visible = false
  expect((await authorize(publicPlay(playId))).allowed).toBe(false)
  expect(calls).toBe(3)
})
