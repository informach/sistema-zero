import { expect, test } from 'bun:test'
import { PintaPaletteHeadSchema } from '@sistemazero/core/creations/pinta-palette-writer'
import { StudioSealedHeadSchema } from '@sistemazero/core/creations/studio-sealed-writer'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { CreationSummary } from '../src/domain/creations/creation'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import {
  NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES,
  nativeFreeCreationsBodyLimit,
} from '../src/interfaces/http/native-free-creations-body-limit'
import { nativeFreeCreationsRoutes } from '../src/interfaces/http/routes/native-free-creations.routes'
import { buildApp } from './helpers'
import {
  maximalNativeStudioConfirmation,
  NATIVE_FREE_ID,
  nativeFreeActors,
  nativeFreeTransportFixture,
} from './support/native-free-creations-transport-fixture'

function fixture(realServer = false) {
  const f = nativeFreeTransportFixture()
  const app: { handle(request: Request): Promise<Response> } = realServer
    ? buildApp()
        .app.use(nativeFreeCreationsRoutes(f.deps))
        // Declared only in the test: an undeclared URL returns 404 before parsing.
        .post('/members/internal/free-creations/learner/unknown', () => ({ unexpected: true }))
    : new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const mapped = buildErrorResponse({
            code,
            error,
            logger: createLogger({ level: 'error' }),
          })
          set.status = mapped.status
          return mapped.body
        })
        .use(nativeFreeCreationsRoutes(f.deps))
  const send = (
    operation: string,
    body: unknown,
    kind = 'learner',
    patch: Record<string, string> = {},
  ) =>
    app.handle(
      new Request(`http://members/members/internal/free-creations/${kind}/${operation}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': f.deps.internalToken ?? '',
          'x-consumer-id': 'member-shell',
          ...patch,
        },
        body: JSON.stringify(body),
      }),
    )
  return { ...f, app, send }
}
const selection = { tool: 'studio', catalogAudience: 'kids' }

test('a rota adulta aceita o perfil próprio e devolve o mesmo sujeito histórico; a rota Kids o recusa', async () => {
  const f = fixture(),
    actor = {
      kind: 'owned_learner_profile',
      accountId: NATIVE_FREE_ID,
      profileId: '22222222-2222-4222-8222-222222222222',
      sessionId: '33333333-3333-4333-8333-333333333333',
      sessionExpiresAt: '2026-12-03T13:00:00.000Z',
    },
    body = {
      actor,
      input: {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'inspect',
        catalogAudience: 'adult',
      },
    }
  const response = await f.send('inspect', body, 'adult')
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({
    readReceipt: {
      request: { actor },
      identity: { kind: 'learner_profile', profileId: actor.profileId },
    },
  })
  expect((await f.send('inspect', body, 'learner')).status).toBe(400)
})

test('private controller dispatches every operation in both exact namespaces and converts the metadata date', async () => {
  const f = fixture()
  const cases: [string, unknown][] = [
    [
      'inspect',
      {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'inspect',
        catalogAudience: 'kids',
      },
    ],
    ['list', { ...selection, limit: 25 }],
    ['usage', selection],
    [
      'reserve',
      {
        ...selection,
        itemId: 'item',
        name: 'Criação',
        kind: 'classic',
        itemUpdatedAt: '2026-12-03T12:00:00.000Z',
        bytes: 10,
      },
    ],
    ['confirm', { ...selection, itemId: 'item', revision: 1 }],
    ['download', { ...selection, itemId: 'item' }],
    ['remove', { ...selection, itemId: 'item', baseRevision: 1 }],
    [
      'numbered-intent',
      { ...selection, tool: 'pinta', itemId: 'item', operationId: NATIVE_FREE_ID },
    ],
    ['palette-head', { catalogAudience: 'kids' }],
    ['palette-ticket', { catalogAudience: 'kids', nonce: NATIVE_FREE_ID, revision: 1 }],
    ['studio-head', { catalogAudience: 'kids', itemId: 'item' }],
    [
      'studio-ticket',
      { catalogAudience: 'kids', itemId: 'item', nonce: NATIVE_FREE_ID, revision: 1 },
    ],
  ]
  for (const kind of ['learner', 'adult'] as const)
    for (const [operation, input] of cases) {
      const response = await f.send(operation, { actor: nativeFreeActors[kind], input }, kind)
      expect(response.status).toBe(operation === 'inspect' || operation === 'list' ? 200 : 400)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      const last = f.calls.at(-1)
      expect(last?.operation).toBe(operation)
      if (operation === 'reserve')
        expect(last?.args[1]).toMatchObject({ itemUpdatedAt: new Date('2026-12-03T12:00:00.000Z') })
      else if (operation !== 'inspect') expect(last?.args).toEqual([nativeFreeActors[kind], input])
      if (operation === 'list')
        expect(await response.json()).toEqual({
          result: { items: [], nextCursor: null },
          readReceipt: f.receiptFor({
            purpose: 'free_tool_access_v1',
            actor: nativeFreeActors[kind],
            selection: {
              resource: { kind: 'free_tool', tool: 'studio' },
              operation: 'read_own',
              catalogAudience: 'kids',
            },
          }),
        })
    }
  expect(f.calls).toHaveLength(24)
})

test('token, consumer, original actor and strict metadata are required before service dispatch, with private errors', async () => {
  const f = fixture(),
    body = { actor: nativeFreeActors.learner, input: selection }
  const invalidHeaders: Record<string, string>[] = [
    { 'x-internal-token': '' },
    { 'x-consumer-id': 'admin-bff' },
    { authorization: 'Bearer private-sid' },
    { authorization: '' },
    { 'x-auth-user-id': NATIVE_FREE_ID },
    { 'x-auth-custom': 'private-sid' },
  ]
  for (const headers of invalidHeaders) {
    const response = await f.send('usage', body, 'learner', headers)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).not.toContain('private-sid')
  }
  for (const input of [
    { ...selection, tool: 'lesson-studio' },
    { ...selection, role: 'admin' },
    { ...selection, privileged: true },
    { ...selection, accountId: NATIVE_FREE_ID },
  ])
    expect((await f.send('usage', { ...body, input })).status).toBe(400)
  for (const changed of [
    { ...body, role: 'admin' },
    { ...body, actor: nativeFreeActors.adult },
    { ...body, actor: { ...nativeFreeActors.learner, role: 'aluno' } },
  ]) {
    const response = await f.send('usage', changed)
    expect(response.status).toBe(400)
    expect(await response.text()).not.toContain(NATIVE_FREE_ID)
  }
  f.deps.internalToken = undefined
  const unconfigured = await f.send('usage', body)
  expect(unconfigured.status).toBe(503)
  expect(unconfigured.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls).toHaveLength(0)
})

test('measured sealed proof fits the real server policy; over-limit Content-Length and chunked requests never dispatch', async () => {
  const f = fixture(true),
    body = maximalNativeStudioConfirmation(),
    text = JSON.stringify(body),
    size = Buffer.byteLength(text)
  expect(size).toBeGreaterThan(64 * 1024)
  expect(size).toBeLessThanOrEqual(NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES)
  console.info('native-free-creations maximal valid sealed proof bytes', size)
  const valid = await f.send('confirm', body)
  expect(valid.status).toBe(400)
  expect(f.calls.at(-1)?.operation).toBe('confirm')
  const prior = f.calls.length,
    path = 'http://members/members/internal/free-creations/learner/confirm'
  const headers = {
    'content-type': 'application/json',
    'x-internal-token': f.deps.internalToken ?? '',
    'x-consumer-id': 'member-shell',
  }
  const huge = `${text}${' '.repeat(NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES)}`
  for (const request of [
    new Request(path, {
      method: 'POST',
      headers: { ...headers, 'content-length': String(Buffer.byteLength(huge)) },
      body: huge,
    }),
    new Request(path, {
      method: 'POST',
      headers,
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(huge))
          controller.close()
        },
      }),
    }),
  ]) {
    const response = await f.app.handle(request)
    expect(response.status).toBe(413)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(f.calls.length).toBe(prior)
  expect(
    nativeFreeCreationsBodyLimit('/members/internal/free-creations/learner/unknown'),
  ).toBeUndefined()
  expect(
    nativeFreeCreationsBodyLimit('/members/internal/free-creations/admin/confirm'),
  ).toBeUndefined()
  expect(
    nativeFreeCreationsBodyLimit('/members/internal/free-creations/learner/confirm/extra'),
  ).toBeUndefined()
  expect(
    (
      await f.app.handle(
        new Request(path.replace('/confirm', '/unknown'), { method: 'POST', headers, body: text }),
      )
    ).status,
  ).toBe(413)
})

test('strict existing numbered/palette/sealed schemas preserve private proofs and refuse malformed or alternate fields', async () => {
  const f = fixture()
  const hash = 'a'.repeat(64)
  const numberedProof = {
    operationId: NATIVE_FREE_ID,
    ticketHash: hash,
    gzipSha256: hash,
    jsonSha256: hash,
    manifestBytes: 10,
    verifiedFormatVersion: 1,
    parts: [],
  }
  const paletteProof = {
    ticket: {
      protocol: 'palette-cas-v1',
      baseGeneration: null,
      nonce: NATIVE_FREE_ID,
      expiresAt: '2026-12-03T12:05:00.000Z',
      bytes: 10,
      baseRevision: 0,
      revision: 1,
      itemUpdatedAt: '2026-12-03T12:00:00.000Z',
    },
    sha256: hash,
  }
  const sealed = maximalNativeStudioConfirmation()
  const commands = [
    {
      actor: nativeFreeActors.learner,
      input: { ...selection, tool: 'pinta', itemId: 'item', revision: 1, numberedProof },
    },
    {
      actor: nativeFreeActors.learner,
      input: { ...selection, tool: 'pinta', itemId: 'item', revision: 1, paletteProof },
    },
    sealed,
  ]
  for (const body of commands) {
    const before = f.calls.length
    await f.send('confirm', body)
    expect(f.calls.length).toBe(before + 1)
    expect(f.calls.at(-1)?.args).toEqual([body.actor, body.input])
    const rejected = await f.send('confirm', {
      ...body,
      input: { ...body.input, privileged: true },
    })
    expect(rejected.status).toBe(400)
    expect(f.calls.length).toBe(before + 1)
  }
  const before = f.calls.length
  for (const proof of [
    { numberedProof: { ...numberedProof, ticketHash: 'invalid' } },
    { paletteProof: { ...paletteProof, role: 'admin' } },
    {
      studioProof: {
        ...sealed.input.studioProof,
        parts: Array(129).fill(sealed.input.studioProof.parts[0]),
      },
    },
  ]) {
    const response = await f.send('confirm', {
      actor: nativeFreeActors.learner,
      input: { ...selection, itemId: 'item', revision: 1, ...proof },
    })
    expect(response.status).toBe(400)
    expect(await response.text()).not.toContain(NATIVE_FREE_ID)
  }
  expect(
    (
      await f.send('numbered-intent', {
        actor: nativeFreeActors.learner,
        input: { ...selection, itemId: 'item', operationId: NATIVE_FREE_ID },
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await f.send('list?accountId=alternate', {
        actor: nativeFreeActors.learner,
        input: selection,
      })
    ).status,
  ).toBe(400)
  expect(f.calls.length).toBe(before)
  const reserve = {
    actor: nativeFreeActors.learner,
    input: {
      ...selection,
      itemId: 'item',
      name: 'Nome',
      kind: 'classic',
      itemUpdatedAt: '2026-12-03T09:00:00-03:00',
      bytes: 10,
      fingerprint: `v2:${hash}`,
    },
  }
  await f.send('reserve', reserve)
  expect(f.calls.at(-1)?.args[1]).toMatchObject({
    itemUpdatedAt: new Date('2026-12-03T12:00:00.000Z'),
    fingerprint: `v2:${hash}`,
  })
})

test('inspect cannot mint a private receipt for reserve, own reads or accepted confirmations', async () => {
  const f = fixture()
  for (const operation of ['reserve', 'read_own', 'export_own', 'remove_own', 'confirm_accepted']) {
    const response = await f.send('inspect', {
      actor: nativeFreeActors.learner,
      input: { resource: { kind: 'free_tool', tool: 'pinta' }, operation, catalogAudience: 'kids' },
    })
    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(f.calls).toHaveLength(0)
})

test('unexpected private storage failure and malformed JSON never echo SQL, actor SID or command', async () => {
  const f = fixture(true),
    secret = 'private-project-sql-sid-sentinel'
  f.deps.creations.confirm = async () => {
    throw new Error(`insert private body ${secret}`)
  }
  const failure = await f.send('confirm', {
    actor: nativeFreeActors.learner,
    input: { ...selection, itemId: 'item', revision: 1 },
  })
  expect(failure.status).toBe(503)
  expect(failure.headers.get('cache-control')).toBe('private, no-store')
  expect(await failure.text()).not.toContain(secret)
  const malformed = await f.app.handle(
    new Request('http://members/members/internal/free-creations/learner/list', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': f.deps.internalToken ?? '',
        'x-consumer-id': 'member-shell',
      },
      body: `{"actor":"${secret}"`,
    }),
  )
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  expect(await malformed.text()).not.toContain(secret)
})

test('summary and tombstone Date fields are explicitly projected without changing receipts or protocol heads', async () => {
  const f = fixture(),
    timestamp = new Date('2026-12-03T12:00:00.123Z'),
    summary: CreationSummary = {
      tool: 'studio',
      itemId: 'item',
      name: 'Criação',
      kind: 'classic',
      itemUpdatedAt: timestamp,
      syncedAt: timestamp,
      revision: 1,
      formatVersion: 1,
      bytes: 10,
      thumb: null,
      deletedAt: null,
    }
  const studioHead = StudioSealedHeadSchema.parse({
    protocol: 'studio-sealed-v1',
    generation: NATIVE_FREE_ID,
    revision: 1,
    exists: true,
    adopted: true,
  })
  const paletteHead = PintaPaletteHeadSchema.parse({
    protocol: 'palette-cas-v1',
    generation: NATIVE_FREE_ID,
    revision: 1,
    exists: true,
    adopted: true,
  })
  const studioSealReceipt = maximalNativeStudioConfirmation().input.studioProof.receipt
  const download = { storageKey: 'test-only-object', revision: 1, bytes: 10, summary, parts: [] }
  f.deps.creations.list = async () => ({
    result: {
      items: [summary, { itemId: 'deleted', revision: 2, deletedAt: timestamp }],
      nextCursor: null,
    },
    readReceipt: f.receipt,
  })
  f.deps.creations.confirm = async () => ({
    result: {
      item: summary,
      previousStorageKey: null,
      releasedStorageKeys: [],
      studioSeal: { studioHead, item: summary, studioSealReceipt },
    },
    readReceipt: f.receipt,
  })
  f.deps.creations.download = async () => ({ result: download, readReceipt: f.receipt })
  f.deps.creations.paletteHead = async () => ({
    result: { paletteHead, download },
    readReceipt: f.receipt,
  })
  f.deps.creations.paletteTicket = async () => ({
    result: { committed: true, paletteHead, item: summary },
    readReceipt: f.receipt,
  })
  f.deps.creations.studioTicket = async () => ({
    result: { committed: true, studioHead, item: summary, studioSealReceipt },
    readReceipt: f.receipt,
  })
  for (const [operation, input] of [
    ['list', selection],
    ['confirm', { ...selection, itemId: 'item', revision: 1 }],
    ['download', { ...selection, itemId: 'item' }],
    ['palette-head', { catalogAudience: 'kids' }],
    ['palette-ticket', { catalogAudience: 'kids', nonce: NATIVE_FREE_ID, revision: 1 }],
    [
      'studio-ticket',
      { catalogAudience: 'kids', itemId: 'item', nonce: NATIVE_FREE_ID, revision: 1 },
    ],
  ] as const) {
    const response = await f.send(operation, { actor: nativeFreeActors.learner, input })
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text).toContain(timestamp.toISOString())
    expect(JSON.parse(text)).toMatchObject({ readReceipt: f.receipt })
  }
  expect(summary.itemUpdatedAt).toBe(timestamp)
  expect(summary.syncedAt).toBe(timestamp)
  expect(summary.deletedAt).toBeNull()
})
