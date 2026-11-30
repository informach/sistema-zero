import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createPintaLessonReadRoutes } = await import('../src/routes/pinta-lesson-read')
const user: SessionUser = {
  id: randomUUID(),
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
}
const lessonId = randomUUID(),
  blockId = randomUUID()
function snapshot(owner = user.id, source = blockId) {
  const requestId = randomUUID(),
    copyGeneration = randomUUID()
  return {
    kind: 'pinta-lesson-delivery' as const,
    version: 1 as const,
    requestId,
    copyGeneration,
    blockRevision: 'r1',
    source: {
      itemId: source,
      revision: 3,
      formatVersion: 8 as const,
      storageKey: pintaLessonDeliveryKey(owner, source, requestId, copyGeneration),
    },
  }
}
function fixture(
  raw: unknown,
  status = 200,
  current: SessionUser | null = user,
  gate = async () => {},
) {
  const signed: string[] = [],
    calls: string[] = []
  const read = async (kind: string) => {
    calls.push(kind)
    await gate()
    return { status, body: { asset: raw } }
  }
  const routes = createPintaLessonReadRoutes(
    { getSession: async () => current },
    {
      getOwnPintaSubmission: () => read('own'),
      getPintaCarryover: () => read('chain'),
    },
    async (key) => {
      signed.push(key)
      return 'https://storage.test/private?signature=secret'
    },
  )
  const context = { params: Promise.resolve({ lessonId, blockId }) }
  const request = (signal?: AbortSignal) =>
    new Request('https://kids.test/api?storageKey=forged&userId=forged', { signal })
  return { routes, context, request, signed, calls }
}

test('a própria entrega autoriza apenas sua cópia congelada, sem consultar a criação atual', async () => {
  const ref = snapshot(),
    f = fixture(ref),
    response = await f.routes.own.GET(f.request(), f.context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({
    asset: ref,
    document: { snapshot: ref, downloadUrl: 'https://storage.test/private?signature=secret' },
  })
  expect(f.signed).toEqual([ref.source.storageKey])
  expect(f.calls).toEqual(['own'])
})

test('cadeia usa o bloco anterior escolhido pelo servidor, sem aceitar bloco/chave do cliente', async () => {
  const ref = snapshot(user.id, randomUUID()),
    f = fixture(ref)
  expect((await f.routes.chain.GET(f.request(), f.context)).status).toBe(200)
  expect(f.calls).toEqual(['chain'])
  expect(f.signed).toEqual([ref.source.storageKey])
  const wrong = fixture(ref)
  expect((await wrong.routes.own.GET(wrong.request(), wrong.context)).status).toBe(503)
  expect(wrong.signed).toEqual([])
})

test('outro perfil, referência futura e chave substituída nunca recebem URL privada', async () => {
  for (const ref of [
    snapshot(randomUUID()),
    { ...snapshot(), version: 2 },
    { ...snapshot(), source: { ...snapshot().source, storageKey: 'other/private.gz' } },
  ]) {
    const f = fixture(ref)
    expect((await f.routes.own.GET(f.request(), f.context)).status).toBe(503)
    expect(f.signed).toEqual([])
  }
})

test('acesso recusado, sessão ausente e desenho legado conservam seus contratos sem assinatura', async () => {
  const denied = fixture(snapshot(), 403)
  expect((await denied.routes.own.GET(denied.request(), denied.context)).status).toBe(403)
  expect(denied.signed).toEqual([])
  const anonymous = fixture(snapshot(), 200, null)
  expect((await anonymous.routes.own.GET(anonymous.request(), anonymous.context)).status).toBe(401)
  expect(anonymous.calls).toEqual([])
  for (const raw of [null, { kind: 'pixel-sprite', id: 'legacy' }]) {
    const f = fixture(raw)
    expect(await (await f.routes.own.GET(f.request(), f.context)).json()).toEqual({ asset: raw })
    expect(f.signed).toEqual([])
  }
})

test('cancelar a leitura impede uma autorização tardia de assinar a cópia', async () => {
  let release!: () => void, entered!: () => void
  const active = new Promise<void>((resolve) => {
    entered = resolve
  })
  const barrier = new Promise<void>((resolve) => {
    release = resolve
  })
  const f = fixture(snapshot(), 200, user, async () => {
    entered()
    await barrier
  })
  const controller = new AbortController(),
    response = f.routes.own.GET(f.request(controller.signal), f.context)
  try {
    await active
    controller.abort()
    expect((await response).status).toBe(499)
    expect(f.signed).toEqual([])
  } finally {
    release()
  }
})
