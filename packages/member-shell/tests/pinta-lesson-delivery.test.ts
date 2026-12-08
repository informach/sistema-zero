import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { type PintaLessonDeliveryPlan, pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createPintaLessonDeliveryRoutes } = await import('../src/routes/pinta-lesson-delivery')
const user: SessionUser = {
  id: randomUUID(),
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: randomUUID() },
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  sessionExpiresAt: new Date(Date.now() + 600_000).toISOString(),
}
const lessonId = randomUUID(),
  blockId = randomUUID(),
  requestId = randomUUID(),
  generation = randomUUID()
const input = {
  requestId,
  revision: 'a'.repeat(32),
  sourceRevision: 3,
  message: 'Meu desenho',
  messageSpoken: true,
}
const context = { params: Promise.resolve({ lessonId, blockId }) }
const request = (body: unknown = input, viewer = user.id, signal?: AbortSignal) =>
  new Request('https://kids.test/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-sz-viewer': viewer },
    body: JSON.stringify(body),
    signal,
  })
function fixture(current: SessionUser | null = user, gate: () => Promise<void> = async () => {}) {
  const storageKey = pintaLessonDeliveryKey(user.id, blockId, requestId, generation)
  let plan: PintaLessonDeliveryPlan = {
    completed: false,
    copyGeneration: generation,
    snapshot: {
      kind: 'pinta-lesson-delivery',
      version: 1,
      requestId,
      copyGeneration: generation,
      blockRevision: input.revision,
      source: { itemId: blockId, revision: 3, formatVersion: 8, storageKey },
    },
    copies: [
      { source: pintaLessonDraftSealedKey(user.id, blockId, 3, 'kids'), destination: storageKey },
    ],
  }
  const calls: { path: string; opts: CallOpts }[] = [],
    storage: string[] = []
  let failed = false
  const route = createPintaLessonDeliveryRoutes(
    {
      audience: 'kids',
      getSession: async () => current,
      verifyAccessToken: async () => ({ ok: false, expired: true }),
    },
    {
      gatewayFetch: async (path, opts) => {
        calls.push({ path, opts })
        return { status: 200, body: plan }
      },
      refreshSession: async () => ({ state: 'invalid' }),
      gatewayFetchHmac: async (path, opts) => {
        calls.push({ path, opts })
        return { status: 200, body: { submittedAt: 'now' } }
      },
    },
    {
      copy: async (source, destination) => {
        storage.push('copy:' + source + ':' + destination)
        await gate()
        if (failed) throw Error('private https://storage.test?signature=secret')
      },
      sign: async (key) => {
        storage.push('sign:' + key)
        return 'https://storage.test/' + key + '?signature=secret'
      },
    },
  )
  return {
    route,
    calls,
    storage,
    storageKey,
    fail() {
      failed = true
    },
    setPlan(value: PintaLessonDeliveryPlan) {
      plan = value
    },
    getPlan() {
      return structuredClone(plan)
    },
  }
}

test('copia uma vez e confirma por HMAC uma referência pequena do dono da sessão', async () => {
  const f = fixture(),
    response = await f.route.POST(request(), context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(f.storage).toHaveLength(2)
  expect(f.calls.map((call) => call.path)).toEqual([
    '/members/lessons/' + lessonId + '/blocks/' + blockId + '/pinta-document-prepare',
    '/members/internal/lessons/' + lessonId + '/blocks/' + blockId + '/pinta-document-commit',
  ])
  expect(f.calls[1]?.opts.body).toEqual({
    actor: learningDeliveryActor(user),
    input,
    copyGeneration: generation,
    source: {
      storageKey: f.storageKey,
      url: 'https://storage.test/' + f.storageKey + '?signature=secret',
    },
  })
  expect(JSON.stringify(f.calls[1]?.opts.body).length).toBeLessThan(2048)
})

test('recibo já aceito não copia nem tenta confirmar outra geração', async () => {
  const f = fixture()
  f.setPlan({ completed: true, result: { submittedAt: 'before' } })
  expect(await (await f.route.POST(request(), context)).json()).toEqual({ submittedAt: 'before' })
  expect(f.storage).toEqual([])
  expect(f.calls).toHaveLength(1)
})

test('perfil mudou, sessão ausente/inativa e suporte readonly não chegam ao armazenamento', async () => {
  for (const [current, viewer, status] of [
    [null, user.id, 401],
    [user, randomUUID(), 409],
    [{ ...user, status: 'suspended' }, user.id, 403],
    [{ ...user, act: { sub: randomUUID(), mode: 'readonly' } }, user.id, 403],
  ] as const) {
    const f = fixture(current)
    expect((await f.route.POST(request(input, viewer), context)).status).toBe(status)
    expect(f.calls).toEqual([])
    expect(f.storage).toEqual([])
  }
})

test('chave/dono fornecidos pelo cliente e corpo excessivo são recusados antes do gateway', async () => {
  for (const [body, status] of [
    [{ ...input, storageKey: 'forged' }, 400],
    [{ ...input, message: 'x'.repeat(9000) }, 413],
  ] as const) {
    const f = fixture()
    expect((await f.route.POST(request(body), context)).status).toBe(status)
    expect(f.calls).toEqual([])
  }
})

test('plano trocado não copia fonte de outra revisão, geração ou perfil', async () => {
  for (const change of ['source', 'destination', 'generation', 'owner']) {
    const f = fixture(),
      plan = f.getPlan()
    if (plan.completed) throw Error('Unexpected completion')
    if (change === 'source')
      plan.copies[0]!.source = pintaLessonDraftSealedKey(user.id, blockId, 2, 'kids')
    if (change === 'destination') plan.copies[0]!.destination += '-other'
    if (change === 'generation') plan.copyGeneration = randomUUID()
    if (change === 'owner')
      plan.snapshot.source.storageKey = pintaLessonDeliveryKey(
        randomUUID(),
        blockId,
        requestId,
        generation,
      )
    f.setPlan(plan)
    expect((await f.route.POST(request(), context)).status).toBe(503)
    expect(f.storage).toEqual([])
    expect(f.calls).toHaveLength(1)
  }
})

test('erro de cópia não confirma, não remove geração incerta e não revela URL assinada', async () => {
  const f = fixture()
  f.fail()
  const response = await f.route.POST(request(), context)
  expect(response.status).toBe(503)
  expect(await response.text()).not.toContain('signature')
  expect(f.calls).toHaveLength(1)
  expect(f.storage).toHaveLength(1)
})

test('cancelamento durante cópia encerra o pedido e impede assinatura/commit tardios', async () => {
  let release!: () => void, entered!: () => void
  const copying = new Promise<void>((resolve) => {
    entered = resolve
  })
  const barrier = new Promise<void>((resolve) => {
    release = resolve
  })
  const f = fixture(user, async () => {
      entered()
      await barrier
    }),
    controller = new AbortController()
  const response = f.route.POST(request(input, user.id, controller.signal), context)
  try {
    await copying
    controller.abort()
    expect((await response).status).toBe(499)
    expect(f.calls).toHaveLength(1)
    expect(f.storage).toHaveLength(1)
  } finally {
    release()
  }
})

test('virada, lote V6: com a fonte canônica, copia do objeto canônico da aula do próprio dono', async () => {
  const { canonicalLessonCreationObjectKey } = await import(
    '@sistemazero/core/creations/lesson-creation-intent'
  )
  const { creationStorageKey } = await import('@sistemazero/core/creations')
  // O perfil do teste nasceu de uma conta: o dono canônico é o da conta (sem proveniência).
  const creatorAccountSnapshotId = user.activeProfile?.accountId
  if (!creatorAccountSnapshotId) throw Error('O perfil do teste precisa da conta')
  const identity = {
    kind: 'learner_profile' as const,
    profileId: user.id,
    creatorAccountSnapshotId,
  }
  const birth = '2026-12-05T12:00:00.123456Z'
  const f = fixture()
  // O gravado no canônico (o numerado, pela função fixa do core) e o selado sob o mesmo prefixo
  // canônico do dono, os dois aceitos pela mesma régua do Members.
  for (const source of [
    canonicalLessonCreationObjectKey(
      identity,
      birth,
      creationStorageKey(user.id, 'lesson-pinta', blockId, 3, 'kids'),
    ),
    `subject-lesson-creations/v1/learner_profile/${birth}/${pintaLessonDraftSealedKey(user.id, blockId, 3, 'kids')}`,
  ]) {
    const plan = f.getPlan()
    if (plan.completed) throw Error('Plano inesperado')
    f.setPlan({ ...plan, copies: [{ source, destination: f.storageKey }] })
    f.storage.length = 0
    const response = await f.route.POST(request(), context)
    expect(response.status).toBe(200)
    expect(f.storage[0]).toBe(`copy:${source}:${f.storageKey}`)
  }
  // O objeto canônico de outro dono (ou de outra revisão) nunca é copiado.
  const other = randomUUID()
  for (const source of [
    canonicalLessonCreationObjectKey(
      { ...identity, profileId: other },
      birth,
      creationStorageKey(other, 'lesson-pinta', blockId, 3, 'kids'),
    ),
    canonicalLessonCreationObjectKey(
      identity,
      birth,
      creationStorageKey(user.id, 'lesson-pinta', blockId, 4, 'kids'),
    ),
  ]) {
    const plan = f.getPlan()
    if (plan.completed) throw Error('Plano inesperado')
    f.setPlan({ ...plan, copies: [{ source, destination: f.storageKey }] })
    f.storage.length = 0
    const refused = await f.route.POST(request(), context)
    expect(refused.status).toBe(503)
    expect(f.storage).toEqual([])
  }
})
