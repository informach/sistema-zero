import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalJson,
  creationStorageKey,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
  PINTA_PALETTE_LIBRARY_KIND,
  sha256Hex,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { pintaPaletteBlobKey } from '@sistemazero/core/creations/pinta-palette-writer'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * Virada, lote V5: o BFF dos transportes canônicos de todo sujeito (os rascunhos da aula e as
 * ferramentas livres), escuro antes da V7. A sessão de agora (o perfil do Kids de qualquer origem ou
 * a conta adulta) com a prova da página; o Members recebe só as claims conferidas e, nos rascunhos,
 * o `subjectId`; as recusas da fonte voltam com o código (a pausa com o `retry-after`).
 */
mock.module('server-only', () => ({}))
const { createNativeCreationRoutes } = await import('../src/routes/native-creations')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const REGULAR = '66666666-6666-4666-8666-666666666666'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const NOW = Date.parse('2026-12-05T13:00:00.000Z')
const EXPIRES = '2099-01-01T00:00:00.000Z'
const kid = {
  id: PROFILE,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'student',
  status: 'active',
  sessionExpiresAt: EXPIRES,
  kids: { kind: 'student', sessionId: SESSION, deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: ACCOUNT, name: 'Ana' },
} as unknown as SessionUser
const adult = {
  id: ACCOUNT,
  email: 'adulto@example.test',
  firstName: 'Bia',
  lastName: '',
  role: 'customer',
  status: 'active',
  sessionExpiresAt: EXPIRES,
  regularSessionId: REGULAR,
} as unknown as SessionUser

function harness(user: SessionUser) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [],
    gets: string[] = []
  let reply: (path: string) => { status: number; body: unknown; retryAfter?: string } = () => ({
    status: 200,
    body: {},
  })
  const routes = createNativeCreationRoutes({
    session: {
      getSession: async () => user,
      verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
    },
    refresh: { refreshSession: async () => ({ state: 'expired' }) as never },
    gateway: {
      // A mesma assinatura do módulo do gateway (`opts` opcional, `T` com padrão).
      gatewayFetchHmac: async <T = unknown>(path: string, opts: CallOpts = {}) => {
        calls.push({ path, body: opts.body as Record<string, unknown> })
        return reply(path) as GatewayResponse<T>
      },
    },
    storage: {
      open: async () => null,
      create: async () => true,
      presignPut: async (input) => `https://r2.test/put/${input.key}`,
      presignGet: async (objectKey) => {
        gets.push(objectKey)
        return `https://r2.test/get/${objectKey}`
      },
    },
    clock: () => NOW,
  })
  return {
    routes,
    calls,
    gets,
    answer: (fn: typeof reply) => {
      reply = fn
    },
  }
}
const lessonCtx = {
  params: Promise.resolve({ lessonId: LESSON, tool: 'lesson-molda', blockId: BLOCK }),
}
const request = (
  path: string,
  headers: { session: string; viewer: string },
  init: RequestInit = {},
) =>
  new Request(`http://app.test/api/criacoes/${path}`, {
    ...init,
    headers: { 'x-sz-session': headers.session, 'x-sz-viewer': headers.viewer },
  })
const kidHeaders = { session: SESSION, viewer: PROFILE },
  adultHeaders = { session: REGULAR, viewer: ACCOUNT }

describe('virada, lote V5: o BFF dos rascunhos da aula de todo sujeito', () => {
  test('o perfil da família e o adulto: só as claims conferidas e o `subjectId` da sessão', async () => {
    for (const [user, headers, subjectId, kind] of [
      [kid, kidHeaders, PROFILE, 'learner_profile'],
      [adult, adultHeaders, ACCOUNT, 'adult_account'],
    ] as const) {
      const h = harness(user)
      h.answer(() => ({ status: 200, body: { item: null } }))
      const response = await h.routes.canonicalLessonDraft.GET(
        request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, headers),
        lessonCtx,
      )
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ item: null })
      expect(h.calls).toHaveLength(1)
      expect(h.calls[0]?.path).toBe(`/members/internal/lesson-creations/lesson-molda/${BLOCK}/read`)
      expect(h.calls[0]?.body).toMatchObject({ lessonId: LESSON, subjectId, actor: { kind } })
    }
  })

  test('outra página ou outro sujeito na fila: nada sai', async () => {
    const h = harness(adult)
    const changed = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, {
        ...adultHeaders,
        session: SESSION,
      }),
      lessonCtx,
    )
    expect(changed.status).toBe(409)
    expect(await changed.json()).toMatchObject({ error: { code: 'SESSION_CHANGED' } })
    const viewer = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, {
        ...adultHeaders,
        viewer: PROFILE,
      }),
      lessonCtx,
    )
    expect(viewer.status).toBe(409)
    expect(await viewer.json()).toMatchObject({ error: { code: 'VIEWER_CHANGED' } })
    expect(h.calls).toEqual([])
  })

  test('as recusas da fonte voltam com o código; a pausa leva o retry-after', async () => {
    const h = harness(kid)
    h.answer(() => ({ status: 409, body: { error: { code: 'CREATION_REOPEN_REQUIRED' } } }))
    const reopen = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, kidHeaders),
      lessonCtx,
    )
    expect(reopen.status).toBe(409)
    expect(await reopen.json()).toMatchObject({ error: { code: 'CREATION_REOPEN_REQUIRED' } })
    expect(reopen.headers.get('retry-after')).toBeNull()
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
      retryAfter: '45',
    }))
    const paused = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, kidHeaders),
      lessonCtx,
    )
    expect(paused.status).toBe(503)
    expect(paused.headers.get('retry-after')).toBe('45')
  })

  test('baixar do adulto: só o endereço adulto derivado da fonte é assinado', async () => {
    const identity = { kind: 'adult_account' as const, accountId: ACCOUNT }
    const key = canonicalLessonCreationObjectKey(
      identity,
      BIRTH,
      creationStorageKey(ACCOUNT, 'lesson-molda', BLOCK, 1, 'adult'),
    )
    const download = (storageRef: string) => ({
      status: 200,
      body: {
        item: { itemId: BLOCK, revision: 1 },
        storageRef,
        parts: [],
        source: { identity, generationCreatedAt: BIRTH },
      },
    })
    const h = harness(adult)
    h.answer(() => download(key))
    const signed = await h.routes.canonicalLessonDraftDownload.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}/baixar`, adultHeaders),
      lessonCtx,
    )
    expect(signed.status).toBe(200)
    expect(h.gets).toEqual([key])
    // Um endereço que não é o derivado da revisão guardada nunca é assinado.
    h.answer(() =>
      download(
        canonicalLessonCreationObjectKey(
          identity,
          BIRTH,
          creationStorageKey(ACCOUNT, 'lesson-molda', BLOCK, 2, 'adult'),
        ),
      ),
    )
    const refused = await h.routes.canonicalLessonDraftDownload.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}/baixar`, adultHeaders),
      lessonCtx,
    )
    expect(refused.status).toBe(409)
    expect(h.gets).toEqual([key])
  })
})

describe('virada, lote V5: o BFF das ferramentas livres canônicas', () => {
  const listCtx = { params: Promise.resolve({ tool: 'molda' }) }
  test('o perfil vai ao caminho do perfil com o catálogo dele; o adulto, ao dele', async () => {
    for (const [user, headers, namespace, catalogAudience] of [
      [kid, kidHeaders, 'learner', 'kids'],
      [adult, adultHeaders, 'adult', 'adult'],
    ] as const) {
      const h = harness(user)
      h.answer(() => ({ status: 409, body: { error: { code: 'CREATION_REOPEN_REQUIRED' } } }))
      const response = await h.routes.nativeFreeList.GET(request('livres/molda', headers), listCtx)
      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({ error: { code: 'CREATION_REOPEN_REQUIRED' } })
      expect(h.calls[0]?.path).toBe(`/members/internal/free-creations/${namespace}/list`)
      expect(h.calls[0]?.body).toMatchObject({ input: { tool: 'molda', catalogAudience } })
    }
  })

  test('a pausa leva o retry-after; a página trocada não chama o Members', async () => {
    const h = harness(kid)
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
      retryAfter: '30',
    }))
    const paused = await h.routes.nativeFreeList.GET(request('livres/molda', kidHeaders), listCtx)
    expect(paused.status).toBe(503)
    expect(await paused.json()).toMatchObject({ error: { code: 'CREATION_SOURCE_MIGRATING' } })
    expect(paused.headers.get('retry-after')).toBe('30')
    const before = h.calls.length
    const changed = await h.routes.nativeFreeRemove.DELETE(
      request(
        'livres/molda/obra',
        { ...kidHeaders, viewer: ACCOUNT },
        {
          method: 'DELETE',
          body: JSON.stringify({ baseRevision: 1, maxFormatVersion: 1 }),
        },
      ),
      { params: Promise.resolve({ tool: 'molda', itemId: 'obra' }) },
    )
    expect(changed.status).toBe(409)
    expect(h.calls).toHaveLength(before)
  })

  test('o envio numerado só aceita Pinta e Molda, com o pedido do mesmo item', async () => {
    const h = harness(kid)
    const studio = await h.routes.nativeFreeNumberedReserve.POST(
      request('livres/studio/obra/reservar', kidHeaders, { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ tool: 'studio', itemId: 'obra' }) },
    )
    expect(studio.status).toBe(400)
    const malformed = await h.routes.nativeFreeNumberedReserve.POST(
      request('livres/molda/obra/reservar', kidHeaders, {
        method: 'POST',
        body: JSON.stringify({ tool: 'molda', itemId: 'outra' }),
      }),
      { params: Promise.resolve({ tool: 'molda', itemId: 'obra' }) },
    )
    expect(malformed.status).toBe(400)
    expect(h.calls).toEqual([])
  })
})

/**
 * Virada, lote V6: o que a nuvem canônica do navegador usa além da V5. A miniatura no envio
 * numerado, a paleta do Pinta e o Estúdio selado, com as respostas que a fila V1 já conhece.
 */
describe('virada, lote V6: a paleta, o Estúdio selado e a miniatura no canônico', () => {
  const itemCtx = (tool: string, itemId: string) => ({ params: Promise.resolve({ tool, itemId }) })
  const kidIdentity = {
    kind: 'learner_profile' as const,
    profileId: PROFILE,
    creatorAccountSnapshotId: ACCOUNT,
  }
  /** O recibo privado que o Members devolve junto (a sessão e o pedido desta chamada). */
  function receipt(tool: 'pinta' | 'studio' | 'molda', operation: string) {
    return {
      purpose: 'free_tool_access_read_v1',
      request: {
        purpose: 'free_tool_access_v1',
        actor: learningDeliveryActor(kid),
        selection: { resource: { kind: 'free_tool', tool }, catalogAudience: 'kids', operation },
      },
      identity: kidIdentity,
      generationCreatedAt: BIRTH,
      observationHash: 'a'.repeat(64),
      checkedAt: new Date(NOW).toISOString(),
      validUntil: new Date(NOW + 1500).toISOString(),
    }
  }
  const numbered = async (thumb: string | null) => ({
    acceptance: { operationId: randomUUID(), gzipSha256: 'b'.repeat(64), parts: [] },
    limits: { maxItemBytes: 41943040, maxTotalBytes: 1073741824, maxItemsPerTool: 2000 },
    tool: 'molda',
    itemId: 'obra',
    baseRevision: 3,
    name: 'Obra',
    kind: 'prop',
    itemUpdatedAt: '2026-12-01T10:00:00.000Z',
    bytes: 20,
    formatVersion: 2,
    maxReadFormatVersion: null,
    thumbSha256: await sha256Hex(canonicalJson(thumb)),
    contentFingerprint: null,
    parts: [],
  })

  test('a confirmação já gravada devolve só o item da operação solicitada', async () => {
    const h = harness(kid),
      operationId = randomUUID()
    const item = {
      tool: 'molda',
      itemId: 'obra',
      name: 'Obra',
      kind: 'prop',
      itemUpdatedAt: new Date(NOW - 3000).toISOString(),
      revision: 4,
      formatVersion: 2,
      bytes: 20,
      thumb: null,
      syncedAt: new Date(NOW - 500).toISOString(),
    }
    h.answer(() => ({
      status: 200,
      body: {
        readReceipt: receipt('molda', 'read_own'),
        result: {
          state: 'committed',
          ack: { operationId, item, ticketHash: 'b'.repeat(64), proofHash: 'c'.repeat(64) },
        },
      },
    }))
    const send = (id: string) =>
      h.routes.nativeFreeNumberedConfirm.POST(
        request('livres/molda/obra/confirmar', kidHeaders, {
          method: 'POST',
          body: JSON.stringify({ operationId: id }),
        }),
        itemCtx('molda', 'obra'),
      )
    const ack = await send(operationId)
    expect(ack.status).toBe(200)
    expect(await ack.json()).toEqual({ item })
    expect(h.calls).toHaveLength(1)
    expect(h.calls[0]?.path).toEndWith('/numbered-intent')
    expect((await send(randomUUID())).status).toBe(503)
  })
  test('o envio numerado leva a miniatura declarada; a que não bate com o hash não sai', async () => {
    const thumb = 'data:image/png;base64,AAAA'
    const h = harness(kid)
    h.answer(() => ({ status: 503, body: { error: { code: 'CREATION_SOURCE_MIGRATING' } } }))
    const send = (body: unknown) =>
      h.routes.nativeFreeNumberedReserve.POST(
        request('livres/molda/obra/reservar', kidHeaders, {
          method: 'POST',
          body: JSON.stringify(body),
        }),
        itemCtx('molda', 'obra'),
      )
    const wrong = await send({ request: await numbered(null), thumb })
    expect(wrong.status).toBe(400)
    expect(h.calls).toEqual([])
    const paused = await send({ request: await numbered(thumb), thumb })
    expect(paused.status).toBe(503)
    expect(h.calls[0]?.path).toBe('/members/internal/free-creations/learner/reserve')
    expect(h.calls[0]?.body).toMatchObject({
      input: { tool: 'molda', itemId: 'obra', thumb, baseRevision: 3 },
    })
    // O pedido sem o envelope (o da V5) segue valendo, sem miniatura.
    await send(await numbered(null))
    expect('thumb' in (h.calls[1]?.body.input as object)).toBe(false)
  })

  test('a paleta vai ao cabeçote, à reserva, ao tíquete e à lixeira canônicos', async () => {
    const h = harness(kid)
    h.answer(() => ({ status: 409, body: { error: { code: 'CREATION_REOPEN_REQUIRED' } } }))
    const palette = PINTA_PALETTE_LIBRARY_ITEM_ID
    const ctx = itemCtx('pinta', palette)
    await h.routes.nativeFreeDownload.GET(
      request(`livres/pinta/${palette}/baixar?paletteWrite=palette-cas-v1`, kidHeaders),
      ctx,
    )
    await h.routes.nativeFreeNumberedReserve.POST(
      request(`livres/pinta/${palette}/reservar`, kidHeaders, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Paletas',
          kind: PINTA_PALETTE_LIBRARY_KIND,
          itemUpdatedAt: '2026-12-01T10:00:00.000Z',
          bytes: 30,
          thumb: null,
          baseRevision: 2,
          paletteWrite: { protocol: 'palette-cas-v1', baseGeneration: null },
        }),
      }),
      ctx,
    )
    const nonce = randomUUID()
    await h.routes.nativeFreeNumberedConfirm.POST(
      request(`livres/pinta/${palette}/confirmar`, kidHeaders, {
        method: 'POST',
        body: JSON.stringify({ revision: 3, paletteWrite: { protocol: 'palette-cas-v1', nonce } }),
      }),
      ctx,
    )
    await h.routes.nativeFreeRemove.DELETE(
      request(`livres/pinta/${palette}`, kidHeaders, {
        method: 'DELETE',
        body: JSON.stringify({
          baseRevision: 3,
          paletteWrite: { protocol: 'palette-cas-v1', baseGeneration: null },
        }),
      }),
      ctx,
    )
    expect(h.calls.map((call) => call.path.split('/').at(-1))).toEqual([
      'palette-head',
      'reserve',
      'palette-ticket',
      'remove',
    ])
    expect(h.calls[1]?.body).toMatchObject({
      input: { tool: 'pinta', itemId: palette, baseRevision: 2, formatVersion: 1 },
    })
    expect(h.calls[2]?.body).toMatchObject({ input: { nonce, revision: 3 } })
    expect(h.calls[3]?.body).toMatchObject({
      input: { baseRevision: 3, maxFormatVersion: 1, paletteWrite: { baseGeneration: null } },
    })
    // A paleta não aceita o pedido de outra ferramenta, nem o protocolo errado.
    const before = h.calls.length
    const wrong = await h.routes.nativeFreeDownload.GET(
      request(`livres/molda/${palette}/baixar?paletteWrite=palette-cas-v1`, kidHeaders),
      itemCtx('molda', palette),
    )
    expect(wrong.status).toBe(400)
    expect(h.calls).toHaveLength(before)
  })

  test('o cabeçote da paleta assina só o endereço canônico do próprio sujeito', async () => {
    const generation = randomUUID(),
      nonce = randomUUID()
    const sealed = canonicalCreationObjectKey(
      kidIdentity,
      pintaPaletteBlobKey({ userId: PROFILE, audience: 'kids' }, { nonce, revision: 2 }, 'sealed'),
    )
    const head = {
      protocol: 'palette-cas-v1',
      generation,
      revision: 2,
      exists: true,
      adopted: true,
    }
    const download = (storageKey: string) => ({
      storageKey,
      revision: 2,
      bytes: 30,
      summary: {
        tool: 'pinta',
        itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
        name: 'Paletas',
        kind: PINTA_PALETTE_LIBRARY_KIND,
        itemUpdatedAt: '2026-12-01T10:00:00.000Z',
        revision: 2,
        formatVersion: 1,
        bytes: 30,
        thumb: null,
        syncedAt: '2026-12-01T10:00:00.000Z',
      },
      parts: [],
    })
    const h = harness(kid)
    h.answer(() => ({
      status: 200,
      body: {
        result: { paletteHead: head, download: download(sealed) },
        readReceipt: receipt('pinta', 'read_own'),
      },
    }))
    const ok = await h.routes.nativeFreeDownload.GET(
      request(
        `livres/pinta/${PINTA_PALETTE_LIBRARY_ITEM_ID}/baixar?paletteWrite=palette-cas-v1`,
        kidHeaders,
      ),
      itemCtx('pinta', PINTA_PALETTE_LIBRARY_ITEM_ID),
    )
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ paletteHead: head, revision: 2 })
    expect(h.gets).toEqual([sealed])
    // O endereço de outro sujeito nunca é assinado.
    const other = canonicalCreationObjectKey(
      { ...kidIdentity, profileId: REGULAR },
      pintaPaletteBlobKey({ userId: REGULAR, audience: 'kids' }, { nonce, revision: 2 }, 'sealed'),
    )
    h.answer(() => ({
      status: 200,
      body: {
        result: { paletteHead: head, download: download(other) },
        readReceipt: receipt('pinta', 'read_own'),
      },
    }))
    const refused = await h.routes.nativeFreeDownload.GET(
      request(
        `livres/pinta/${PINTA_PALETTE_LIBRARY_ITEM_ID}/baixar?paletteWrite=palette-cas-v1`,
        kidHeaders,
      ),
      itemCtx('pinta', PINTA_PALETTE_LIBRARY_ITEM_ID),
    )
    expect(refused.status).toBe(503)
    expect(h.gets).toEqual([sealed])
    // A biblioteca que não existe: 404 com o cabeçote, como no V1.
    const empty = {
      protocol: 'palette-cas-v1',
      generation: null,
      revision: 0,
      exists: false,
      adopted: false,
    }
    h.answer(() => ({
      status: 200,
      body: {
        result: { paletteHead: empty, download: null },
        readReceipt: receipt('pinta', 'read_own'),
      },
    }))
    const missing = await h.routes.nativeFreeDownload.GET(
      request(
        `livres/pinta/${PINTA_PALETTE_LIBRARY_ITEM_ID}/baixar?paletteWrite=palette-cas-v1`,
        kidHeaders,
      ),
      itemCtx('pinta', PINTA_PALETTE_LIBRARY_ITEM_ID),
    )
    expect(missing.status).toBe(404)
    expect(await missing.json()).toEqual({ paletteHead: empty })
  })

  test('o Estúdio selado: cabeça, reserva e lixeira canônicas; o conflito vira o código da fila', async () => {
    const h = harness(kid)
    const sealCtx = (operation: string) => ({
      params: Promise.resolve({ itemId: 'jogo', operation }),
    })
    const generation = randomUUID()
    const studioHead = {
      protocol: 'studio-sealed-v1',
      generation,
      revision: 4,
      exists: true,
      adopted: true,
    }
    h.answer(() => ({
      status: 200,
      body: { result: { studioHead }, readReceipt: receipt('studio', 'read_own') },
    }))
    const head = await h.routes.nativeFreeStudioSeal.POST(
      request('livres/studio/jogo/seal/head', kidHeaders, { method: 'POST' }),
      sealCtx('head'),
    )
    expect(head.status).toBe(200)
    expect(await head.json()).toEqual({ studioHead })
    expect(h.calls[0]?.path).toBe('/members/internal/free-creations/learner/studio-head')
    expect(h.calls[0]?.body).toMatchObject({ input: { catalogAudience: 'kids', itemId: 'jogo' } })
    // A cabeça que andou: a base vencida com a revisão; o projeto do plano restaurado: reabrir.
    for (const [conflictHead, code] of [
      [studioHead, 'CREATION_STALE_BASE'],
      [{ ...studioHead, exists: false, revision: 0 }, 'CREATION_REOPEN_REQUIRED'],
    ] as const) {
      h.answer(() => ({
        status: 409,
        body: {
          error: { code: 'STUDIO_SEALED_WRITE_CONFLICT' },
          reason: 'head-changed',
          studioHead: conflictHead,
        },
      }))
      const refused = await h.routes.nativeFreeStudioSeal.POST(
        request('livres/studio/jogo/seal/delete', kidHeaders, {
          method: 'POST',
          body: JSON.stringify({
            protocol: 'studio-sealed-v1',
            baseGeneration: generation,
            itemId: 'jogo',
            baseRevision: 3,
          }),
        }),
        sealCtx('delete'),
      )
      expect(refused.status).toBe(409)
      const body = (await refused.json()) as { error: { code: string }; details?: unknown }
      expect(body.error.code).toBe(code)
      if (code === 'CREATION_STALE_BASE') expect(body.details).toEqual({ currentRevision: 4 })
    }
    const remove = h.calls.at(-1)
    expect(remove?.path).toBe('/members/internal/free-creations/learner/remove')
    expect(remove?.body).toMatchObject({
      input: {
        tool: 'studio',
        itemId: 'jogo',
        baseRevision: 3,
        studioSeal: { protocol: 'studio-sealed-v1', baseGeneration: generation },
      },
    })
    // A recusa de reabrir que diz a fonte segue com a indicação (o navegador volta ao V1).
    h.answer(() => ({
      status: 409,
      body: { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource: 'legacy' } },
    }))
    const legacy = await h.routes.nativeFreeStudioSeal.POST(
      request('livres/studio/jogo/seal/head', kidHeaders, { method: 'POST' }),
      sealCtx('head'),
    )
    expect(legacy.status).toBe(409)
    expect(await legacy.json()).toMatchObject({
      error: { code: 'CREATION_REOPEN_REQUIRED' },
      details: { creationSource: 'legacy' },
    })
    // Outra operação ou outro item: nada sai.
    const before = h.calls.length
    const unknown = await h.routes.nativeFreeStudioSeal.POST(
      request('livres/studio/jogo/seal/apagar', kidHeaders, { method: 'POST' }),
      sealCtx('apagar'),
    )
    expect(unknown.status).toBe(404)
    expect(h.calls).toHaveLength(before)
  })
})
