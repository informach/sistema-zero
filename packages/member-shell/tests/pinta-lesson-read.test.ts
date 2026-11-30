import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { pintaLessonModelKey } from '@sistemazero/core/learning/pinta-lesson-model'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createPintaLessonReadRoutes, createPintaLessonModelReadRoute } = await import(
  '../src/routes/pinta-lesson-read'
)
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
      getArtSlots: async () => {
        calls.push('art')
        await gate()
        return {
          status,
          body: {
            slots: [
              { name: 'personagem', mode: 'replace' as const, replaces: 'heroi', asset: raw },
            ],
          },
        }
      },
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

test('vaga de arte assina a entrega nativa do próprio perfil selecionada pelo Members', async () => {
  const ref = snapshot(user.id, randomUUID()),
    f = fixture(ref)
  const response = await f.routes.art.GET(f.request(), f.context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = await response.json()
  expect(body.slots[0]).toEqual({
    name: 'personagem',
    mode: 'replace',
    replaces: 'heroi',
    asset: ref,
    document: { snapshot: ref, downloadUrl: 'https://storage.test/private?signature=secret' },
  })
  expect(f.signed).toEqual([ref.source.storageKey])
  expect(f.calls).toEqual(['art'])
})

test('vaga negada, dono errado, formato futuro e sessão ausente não assinam o documento', async () => {
  for (const f of [
    fixture(snapshot(), 403),
    fixture(snapshot(randomUUID())),
    fixture({ ...snapshot(), version: 2 }),
    fixture(snapshot(), 200, null),
  ]) {
    const response = await f.routes.art.GET(f.request(), f.context)
    expect(response.status).not.toBe(200)
    expect(f.signed).toEqual([])
    expect(await response.text()).not.toContain('signature=')
  }
  const legacy = fixture({ kind: 'pixel-sprite', id: 'historical' })
  expect(
    (await (await legacy.routes.art.GET(legacy.request(), legacy.context)).json()).slots[0].asset,
  ).toEqual({ kind: 'pixel-sprite', id: 'historical' })
  expect(legacy.signed).toEqual([])
})

const teacherModel = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  sha256: 'a'.repeat(64),
  bytes: 100,
  contentFingerprint: 'v2:' + 'b'.repeat(64),
  root: { id: 'mapa', name: 'modelo', kind: 'tilemap' },
  storageRef: 'r2priv:' + pintaLessonModelKey('a'.repeat(64)),
}
function modelReadFixture(
  raw: unknown = teacherModel,
  status = 200,
  current: SessionUser | null = user,
  gate = async () => {},
) {
  const signed: string[] = [],
    calls: string[] = []
  const route = createPintaLessonModelReadRoute(
    { getSession: async () => current },
    {
      getPintaModel: async (lesson, block) => {
        calls.push(lesson + '/' + block)
        await gate()
        return { status, body: { model: raw } }
      },
    },
    async (key) => {
      signed.push(key)
      return 'https://private.test/' + key + '?signature=secret'
    },
  )
  return {
    route,
    signed,
    calls,
    context: { params: Promise.resolve({ lessonId, blockId }) },
    request: (signal?: AbortSignal) =>
      new Request('https://kids.test/api?storageKey=forged&userId=forged', { signal }),
  }
}
test('modelo didático assina somente a referência retornada pelo bloco autorizado, ignorando chave e dono da query', async () => {
  const f = modelReadFixture(),
    response = await f.route.GET(f.request(), f.context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({
    model: teacherModel,
    downloadUrl:
      'https://private.test/' + pintaLessonModelKey(teacherModel.sha256) + '?signature=secret',
  })
  expect(f.calls).toEqual([lessonId + '/' + blockId])
  expect(f.signed).toEqual([pintaLessonModelKey(teacherModel.sha256)])
})
test('modelo futuro, arquivo pessoal, acesso negado e sessão inválida não recebem assinatura privada', async () => {
  for (const [f, status] of [
    [modelReadFixture({ ...teacherModel, version: 2 }), 503],
    [modelReadFixture({ ...teacherModel, storageRef: 'r2priv:creations/private.gz' }), 503],
    [modelReadFixture(teacherModel, 403), 403],
    [modelReadFixture(teacherModel, 200, null), 401],
    [modelReadFixture(teacherModel, 200, { ...user, status: 'inactive' }), 403],
  ] as const) {
    expect((await f.route.GET(f.request(), f.context)).status).toBe(status)
    expect(f.signed).toEqual([])
  }
})
test('cancelar a autorização do modelo não assina uma resposta tardia', async () => {
  let release: () => void = () => {},
    entered: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
      release = resolve
    }),
    started = new Promise<void>((resolve) => {
      entered = resolve
    })
  const f = modelReadFixture(teacherModel, 200, user, async () => {
      entered()
      await gate
    }),
    controller = new AbortController()
  try {
    const pending = f.route.GET(f.request(controller.signal), f.context)
    await started
    controller.abort()
    expect((await pending).status).toBe(499)
    expect(f.signed).toEqual([])
  } finally {
    release()
  }
})
