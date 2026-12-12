/**
 * Virada, lote V6: a porta dos clientes. A fábrica `creationsCloudFor` devolve a nuvem V1 de sempre
 * (`legacy`), a nuvem no fio canônico (`canonical`) ou a nuvem da pausa (`migrating`). Os mesmos
 * ids, itens e revisões dos dois lados; a fonte que o servidor indica troca o fio sem perder a fila.
 */
import { describe, expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  canonicalCreationsWire,
  creationSourceFromServer,
  creationsCloudFor,
} from '../src/lib/canonical-creations-cloud'
import { CLOUD_STATUS_COPY, cloudStatusView } from '../src/lib/cloud-status'
import {
  CLOUD_MESSAGES,
  type CreationsCloud,
  createCreationsCloud,
  type FetchLike,
  gunzipToText,
} from '../src/lib/creations-cloud'

type Call = { url: string; method: string; body: string | null }
const json = (status: number, payload: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
const summary = (itemId: string, revision: number) => ({
  itemId,
  name: 'Pedra',
  kind: 'prop',
  itemUpdatedAt: '2026-12-01T10:00:00.000Z',
  revision,
  bytes: 10,
  thumb: null,
  syncedAt: '2026-12-01T10:00:00.000Z',
})

/**
 * Um BFF de mentira com as rotas V1 (`/api/creations`) e as canônicas (`/api/criacoes/livres`).
 * `mode` diz onde as criações moram; cada rota responde como o servidor responderia nesse modo.
 */
function fakeServer(initial: 'legacy' | 'frozen' | 'canonical', opts: { listHint?: boolean } = {}) {
  const state = { mode: initial, revision: 4, puts: [] as Uint8Array[] }
  const calls: Call[] = []
  const v1 = '/api/creations/molda'
  const canonical = '/api/criacoes/livres/molda'
  const pause = () =>
    json(503, { error: { code: 'CREATION_SOURCE_MIGRATING' } }, { 'retry-after': '2' })
  const reopen = (creationSource: string) =>
    json(409, { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource } })
  const hint = () =>
    state.mode === 'canonical'
      ? { creationSource: 'canonical_subject' }
      : state.mode === 'frozen'
        ? { creationSource: 'migrating' }
        : {}
  const fetchImpl: FetchLike = async (input, init) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? init.body : null
    calls.push({ url, method, body })
    if (url.startsWith('https://r2.test/') && method === 'PUT') {
      state.puts.push(new Uint8Array(init?.body as Uint8Array))
      return new Response(null, { status: 200 })
    }
    if (url.startsWith(v1)) {
      const path = url.slice(v1.length)
      if (method === 'GET' && (path === '' || path.startsWith('?')))
        return json(200, {
          items: [summary('pedra', state.revision)],
          nextCursor: null,
          ...(opts.listHint === false ? {} : hint()),
        })
      if (method === 'GET' && path.endsWith('/download'))
        return json(200, {
          downloadUrl: 'https://r2.test/get/v1',
          revision: state.revision,
          bytes: 10,
          item: summary('pedra', state.revision),
          parts: [],
          ...hint(),
        })
      if (state.mode === 'frozen') return pause()
      if (state.mode === 'canonical') return reopen('canonical_subject')
      if (path.endsWith('/upload'))
        return json(200, {
          revision: state.revision + 1,
          formatVersion: 2,
          bytes: JSON.parse(body ?? '{}').bytes,
          uploadUrl: 'https://r2.test/put/v1',
          method: 'PUT',
          headers: { 'content-type': 'application/gzip' },
          parts: [],
        })
      if (path.endsWith('/commit')) {
        state.revision += 1
        return json(200, { item: { itemId: 'pedra', revision: state.revision } })
      }
      if (method === 'DELETE') return json(200, { deleted: true, revision: state.revision + 1 })
    }
    if (url.startsWith(canonical)) {
      if (state.mode === 'frozen') return pause()
      if (state.mode === 'legacy') return reopen('legacy')
      const path = url.slice(canonical.length)
      if (method === 'GET' && (path === '' || path.startsWith('?')))
        return json(200, { items: [summary('pedra', state.revision)], nextCursor: null })
      if (method === 'GET' && path.endsWith('/baixar'))
        return json(200, {
          downloadUrl: 'https://r2.test/get/canonical',
          revision: state.revision,
          bytes: 10,
          item: summary('pedra', state.revision),
          parts: [],
        })
      if (path.endsWith('/reservar')) {
        const sent = JSON.parse(body ?? '{}') as {
          request: { acceptance: { operationId: string }; bytes: number; formatVersion: number }
        }
        return json(200, {
          revision: state.revision + 1,
          formatVersion: sent.request.formatVersion,
          bytes: sent.request.bytes,
          operationId: sent.request.acceptance.operationId,
          expiresAt: '2026-12-07T12:10:00.000Z',
          uploadUrl: 'https://r2.test/put/canonical',
          method: 'PUT',
          headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
          parts: [],
        })
      }
      if (path.endsWith('/confirmar')) {
        state.revision += 1
        return json(200, { item: { ...summary('pedra', state.revision), tool: 'molda' } })
      }
      if (method === 'DELETE') return json(200, { deleted: true, revision: state.revision + 1 })
    }
    return json(500, { error: { code: 'UNHANDLED', message: url } })
  }
  return { fetchImpl, calls, state }
}

const noWait = async () => {}
function molda(
  source: Parameters<typeof creationsCloudFor>[0],
  server: ReturnType<typeof fakeServer>,
  waits?: number[],
) {
  return creationsCloudFor(source, {
    tool: 'molda',
    maxFormatVersion: 2,
    viewerId: '11111111-1111-4111-8111-111111111111',
    fetch: server.fetchImpl,
    idleMs: 0,
    wait: async (ms) => {
      waits?.push(ms)
    },
  })
}
const upload = (cloud: CreationsCloud, baseRevision: number) =>
  cloud.upload(
    {
      itemId: 'pedra',
      name: '  Pedra  ',
      kind: 'prop',
      updatedAt: Date.parse('2026-12-01T10:00:00.000Z'),
      formatVersion: 2,
      baseRevision,
    },
    '{"id":"pedra"}',
  )

describe('editores livres do titular no documento adulto', () => {
  const accountId = '11111111-1111-4111-8111-111111111111'
  const profileId = '22222222-2222-4222-8222-222222222222'
  for (const tool of ['pinta', 'molda', 'studio'] as const) {
    test(`${tool}: lê o canônico mantendo a conta autenticada`, async () => {
      const seen: string[] = []
      const cloud = creationsCloudFor('canonical', {
        tool,
        viewerId: accountId,
        audience: 'adult',
        selectedProfileId: profileId,
        fetch: async (input, init) => {
          seen.push(String(input))
          expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(accountId)
          return json(200, { items: [summary('pedra', 4)], nextCursor: null })
        },
      })
      try {
        expect((await cloud.list()).map((item) => item.itemId)).toEqual(['pedra'])
        expect(seen).toEqual([`/api/criacoes/livres/${tool}`])
      } finally {
        cloud.dispose()
      }
    })
  }

  test('uma recusa canônica não redireciona o histórico à conta V1', async () => {
    const server = fakeServer('legacy')
    const cloud = creationsCloudFor('canonical', {
      tool: 'molda',
      viewerId: accountId,
      audience: 'adult',
      selectedProfileId: profileId,
      fetch: server.fetchImpl,
    })
    try {
      await expect(cloud.list()).rejects.toMatchObject({ code: 'CREATION_REOPEN_REQUIRED' })
      await expect(cloud.peek('pedra')).rejects.toMatchObject({ code: 'CREATION_REOPEN_REQUIRED' })
      await expect(upload(cloud, 4)).rejects.toMatchObject({ code: 'CREATION_REOPEN_REQUIRED' })
      await expect(cloud.remove('pedra', 4)).rejects.toMatchObject({
        code: 'CREATION_REOPEN_REQUIRED',
      })
      expect(server.calls.length).toBe(4)
      expect(server.calls.every((call) => call.url.startsWith('/api/criacoes/livres/molda'))).toBe(
        true,
      )
    } finally {
      cloud.dispose()
    }
  })

  test('recusa a seleção sem fonte canônica, conta adulta ou identidade válida', () => {
    for (const source of [undefined, 'legacy', 'migrating'] as const)
      expect(() =>
        creationsCloudFor(source, {
          tool: 'molda',
          viewerId: accountId,
          audience: 'adult',
          selectedProfileId: profileId,
        }),
      ).toThrow()
    for (const options of [
      { viewerId: accountId, audience: 'kids' as const, selectedProfileId: profileId },
      { audience: 'adult' as const, selectedProfileId: profileId },
      { viewerId: accountId, audience: 'adult' as const, selectedProfileId: 'invalid' },
    ])
      expect(() => creationsCloudFor('canonical', { tool: 'molda', ...options })).toThrow()
  })

  test('o causal mantém a conta adulta e não segue uma recusa para o V1', async () => {
    const seen: string[] = []
    const cloud = creationsCloudFor('canonical', {
      tool: 'pinta',
      viewerId: accountId,
      audience: 'adult',
      selectedProfileId: profileId,
      pintaCausalEnabled: true,
      fetch: async (input, init) => {
        seen.push(String(input))
        expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(accountId)
        expect(new Headers(init?.headers).get('x-sz-viewer-audience')).toBe('adult')
        return json(409, { reason: 'source-legacy' })
      },
    })
    try {
      if (!cloud.pintaCausal) throw new Error('Fila causal ausente.')
      await expect(cloud.pintaCausal.snapshot()).rejects.toMatchObject({ reason: 'source-legacy' })
      await expect(cloud.pintaCausal.snapshot()).rejects.toMatchObject({ reason: 'source-legacy' })
      expect(seen).toEqual([
        '/api/criacoes/livres/pinta/causal/graph?reader=1',
        '/api/criacoes/livres/pinta/causal/graph?reader=1',
      ])
    } finally {
      cloud.dispose()
    }
  })
})

describe('a fonte que o servidor manda', () => {
  test('canonical_subject vira canonical; migrating, migrating; o resto, legacy', () => {
    expect(creationSourceFromServer('canonical_subject')).toBe('canonical')
    expect(creationSourceFromServer('migrating')).toBe('migrating')
    for (const value of [undefined, null, 'canonical', 'legacy', 'school_origin_preparing', 1])
      expect(creationSourceFromServer(value)).toBe('legacy')
  })
})

describe('legacy: a mesma nuvem V1 de hoje', () => {
  test('as mesmas chamadas e os mesmos corpos da nuvem V1, sem rota canônica', async () => {
    const run = async (make: (server: ReturnType<typeof fakeServer>) => CreationsCloud) => {
      const server = fakeServer('legacy')
      const cloud = make(server)
      const listed = await cloud.list()
      const sent = await upload(cloud, 4)
      const removed = await cloud.remove('pedra', 5)
      const downloaded = await cloud.peek('pedra')
      cloud.dispose()
      return {
        listed,
        sent,
        removed,
        revision: downloaded?.summary.revision,
        state: cloud.getState(),
        calls: server.calls.map(({ url, method, body }) => ({
          url,
          method,
          // O gzip varia por execução só no relógio do cabeçalho; o resto do corpo é igual.
          body: url.startsWith('https://') ? null : body,
        })),
      }
    }
    const plain = await run((server) =>
      createCreationsCloud({
        tool: 'molda',
        maxFormatVersion: 2,
        viewerId: '11111111-1111-4111-8111-111111111111',
        fetch: server.fetchImpl,
        idleMs: 0,
        wait: noWait,
      }),
    )
    const factory = await run((server) => molda('legacy', server))
    const absent = await run((server) => molda(undefined, server))
    expect(factory).toEqual(plain)
    expect(absent).toEqual(plain)
    expect(plain.calls.some((call) => call.url.includes('/api/criacoes/'))).toBe(false)
    expect(plain.state.migrating).toBeUndefined()
  })
})

describe('canonical: o fio canônico, com os mesmos ids e revisões', () => {
  test('lista, baixa, envia pelo envio numerado e apaga nas rotas da V5', async () => {
    const server = fakeServer('canonical')
    const cloud = molda('canonical', server)
    const listed = await cloud.list()
    expect(listed.map((item) => [item.itemId, item.revision])).toEqual([['pedra', 4]])
    expect((await cloud.peek('pedra'))?.summary.revision).toBe(4)
    // A base é a revisão que este aparelho conhece (as marcas de sempre): a importação manteve a 4.
    expect(await upload(cloud, 4)).toEqual({ revision: 5 })
    const reserve = server.calls.find((call) => call.url.endsWith('/pedra/reservar'))
    const { request, thumb } = JSON.parse(reserve?.body ?? '{}') as {
      request: Record<string, unknown> & { acceptance: { gzipSha256: string; operationId: string } }
      thumb: unknown
    }
    expect(thumb).toBeNull()
    expect(request).toMatchObject({
      tool: 'molda',
      itemId: 'pedra',
      baseRevision: 4,
      name: 'Pedra',
      kind: 'prop',
      itemUpdatedAt: '2026-12-01T10:00:00.000Z',
      formatVersion: 2,
      maxReadFormatVersion: null,
      contentFingerprint: null,
      parts: [],
      thumbSha256: await sha256Hex(canonicalJson(null)),
    })
    const put = server.state.puts[0] as Uint8Array
    expect(request.bytes).toBe(put.byteLength)
    const digest = Array.from(
      new Uint8Array(await crypto.subtle.digest('SHA-256', Uint8Array.from(put))),
      (b) => b.toString(16).padStart(2, '0'),
    ).join('')
    expect(request.acceptance.gzipSha256).toBe(digest)
    expect(await gunzipToText(put)).toBe('{"id":"pedra"}')
    const confirm = server.calls.find((call) => call.url.endsWith('/pedra/confirmar'))
    expect(JSON.parse(confirm?.body ?? '{}')).toEqual({
      operationId: request.acceptance.operationId,
    })
    await cloud.remove('pedra', 5)
    const removed = server.calls.find((call) => call.method === 'DELETE')
    expect(removed?.url).toBe('/api/criacoes/livres/molda/pedra')
    expect(JSON.parse(removed?.body ?? '{}')).toEqual({ baseRevision: 5, maxFormatVersion: 2 })
    expect(server.calls.some((call) => call.url.startsWith('/api/creations/'))).toBe(false)
    cloud.dispose()
  })

  test('o Estúdio selado, a fila causal e a paleta falam nos endereços canônicos', () => {
    const studio = canonicalCreationsWire('studio')
    expect(studio.base).toBe('/api/criacoes/livres/studio')
    expect(studio.uploadDocument).toBeUndefined()
    const pinta = canonicalCreationsWire('pinta')
    expect(pinta.pintaCausalEndpoint).toBe('/api/criacoes/livres/pinta/causal')
    expect(pinta.suffix).toEqual({ upload: '/reservar', commit: '/confirmar', download: '/baixar' })
    expect(
      pinta.removeBody({
        baseRevision: 3,
        paletteWrite: { protocol: 'pinta-palette-write-v1', baseGeneration: 'g' },
      }),
    ).toEqual({
      baseRevision: 3,
      maxFormatVersion: 1,
      paletteWrite: { protocol: 'pinta-palette-write-v1', baseGeneration: 'g' },
    })
  })

  test('a lista V1 que diz canonical_subject troca o fio e lê de novo pelo canônico', async () => {
    const server = fakeServer('canonical')
    const cloud = molda(undefined, server)
    const listed = await cloud.list()
    expect(listed[0]?.revision).toBe(4)
    expect(server.calls.map((call) => call.url)).toEqual([
      '/api/creations/molda',
      '/api/criacoes/livres/molda',
    ])
    expect(await upload(cloud, 4)).toEqual({ revision: 5 })
    expect(server.calls.some((call) => call.url === '/api/creations/molda/pedra/upload')).toBe(
      false,
    )
    cloud.dispose()
  })

  test('a recusa do gravador V1 que diz canonical_subject repete o trabalho no canônico, na fila', async () => {
    const server = fakeServer('canonical', { listHint: false })
    const cloud = molda('legacy', server)
    const uploaded: number[] = []
    cloud.enqueueUpload(
      'pedra',
      async () => ({
        json: '{"id":"pedra"}',
        meta: { name: 'Pedra', kind: 'prop', updatedAt: 1, formatVersion: 2, baseRevision: 4 },
      }),
      ({ revision }) => {
        uploaded.push(revision)
      },
    )
    await cloud.flush()
    expect(uploaded).toEqual([5])
    expect(cloud.getState()).toMatchObject({ status: 'saved', lastError: null })
    expect(server.calls.map((call) => call.url).slice(0, 2)).toEqual([
      '/api/creations/molda/pedra/upload',
      '/api/criacoes/livres/molda/pedra/reservar',
    ])
    cloud.dispose()
  })

  test('a mesma recusa sem a indicação segue como hoje (a nuvem V1 sem a fábrica não troca)', async () => {
    const server = fakeServer('canonical')
    const cloud = createCreationsCloud({
      tool: 'molda',
      maxFormatVersion: 2,
      fetch: server.fetchImpl,
      idleMs: 0,
      wait: noWait,
    })
    cloud.enqueueUpload('pedra', async () => ({
      json: '{"id":"pedra"}',
      meta: { name: 'Pedra', kind: 'prop', updatedAt: 1, baseRevision: 4 },
    }))
    await cloud.flush()
    expect(cloud.getItemState('pedra')).toMatchObject({
      status: 'error',
      code: 'CREATION_REOPEN_REQUIRED',
      lastError: CLOUD_MESSAGES.reopenRequired,
    })
    expect(server.calls.some((call) => call.url.includes('/api/criacoes/'))).toBe(false)
    cloud.dispose()
  })

  test('o canônico que diz legacy (a virada voltou atrás) devolve a nuvem ao V1', async () => {
    const server = fakeServer('legacy')
    const cloud = molda('canonical', server)
    expect(await upload(cloud, 4)).toEqual({ revision: 5 })
    expect(server.calls.map((call) => call.url).slice(0, 2)).toEqual([
      '/api/criacoes/livres/molda/pedra/reservar',
      '/api/creations/molda/pedra/upload',
    ])
    cloud.dispose()
  })
})

describe('migrating: a fila espera neste aparelho e esvazia depois', () => {
  test('o selo começa em "migrando" e a fila esvazia no V1 quando a pausa acaba (voltou atrás)', async () => {
    const server = fakeServer('frozen')
    const waits: number[] = []
    const cloud = molda('migrating', server, waits)
    expect(cloud.getState().migrating).toBe(true)
    expect(cloudStatusView(cloud.getState())).toMatchObject({
      label: CLOUD_STATUS_COPY.migrating.label,
      text: CLOUD_STATUS_COPY.migrating.text,
      announce: false,
    })
    let tries = 0
    const uploaded: number[] = []
    cloud.enqueueUpload(
      'pedra',
      async () => {
        tries += 1
        // Depois de duas pausas, a virada volta atrás (o descongelamento).
        if (tries === 3) server.state.mode = 'legacy'
        return {
          json: '{"id":"pedra"}',
          meta: { name: 'Pedra', kind: 'prop', updatedAt: 1, formatVersion: 2, baseRevision: 4 },
        }
      },
      ({ revision }) => {
        uploaded.push(revision)
      },
    )
    await cloud.flush()
    expect(waits).toEqual([2000, 2000])
    expect(uploaded).toEqual([5])
    expect(cloud.getState()).toMatchObject({ status: 'saved', lastError: null })
    expect(cloud.getState().migrating).toBeUndefined()
    cloud.dispose()
  })

  test('a pausa que termina com a virada ativa esvazia a fila no canônico, com a mesma base', async () => {
    const server = fakeServer('frozen')
    const cloud = molda('migrating', server)
    let tries = 0
    const uploaded: number[] = []
    cloud.enqueueUpload(
      'pedra',
      async () => {
        tries += 1
        if (tries === 2) server.state.mode = 'canonical'
        return {
          json: '{"id":"pedra"}',
          meta: { name: 'Pedra', kind: 'prop', updatedAt: 1, formatVersion: 2, baseRevision: 4 },
        }
      },
      ({ revision }) => {
        uploaded.push(revision)
      },
    )
    await cloud.flush()
    expect(uploaded).toEqual([5])
    const reserve = server.calls.find((call) => call.url.endsWith('/reservar'))
    expect(JSON.parse(reserve?.body ?? '{}').request.baseRevision).toBe(4)
    cloud.dispose()
  })

  test('a lista V1 da pausa acende o selo; a lista sem a indicação apaga', async () => {
    const server = fakeServer('frozen')
    const cloud = molda(undefined, server)
    expect(cloud.getState().migrating).toBeUndefined()
    await cloud.list()
    expect(cloud.getState().migrating).toBe(true)
    server.state.mode = 'legacy'
    await cloud.list()
    expect(cloud.getState().migrating).toBeUndefined()
    cloud.dispose()
  })

  test('o texto da pausa é curto e calmo, diz que o trabalho está neste aparelho, sem travessão', () => {
    for (const text of [
      CLOUD_MESSAGES.migrating,
      CLOUD_STATUS_COPY.migrating.text,
      CLOUD_STATUS_COPY.migrating.label,
    ]) {
      expect(text.includes('—')).toBe(false)
      expect(text.includes('Salvo')).toBe(false)
    }
    expect(CLOUD_MESSAGES.migrating).toContain('neste aparelho')
    expect(CLOUD_STATUS_COPY.migrating.text).toContain('neste aparelho')
    expect(CLOUD_STATUS_COPY.migrating.text.length).toBeLessThan(140)
  })
})

describe('a fila causal do Pinta segue o fio', () => {
  test('o endereço causal é o do fio de agora; a recusa que diz a fonte troca o fio', async () => {
    const seen: string[] = []
    let refuse = true
    const fetchImpl: FetchLike = async (input) => {
      const url = String(input)
      seen.push(url.split('?')[0] as string)
      if (refuse && url.startsWith('/api/criacoes/livres/pinta/causal')) {
        refuse = false
        return json(409, { reason: 'source-legacy' })
      }
      return json(404, { reason: 'not-found' })
    }
    const cloud = creationsCloudFor('canonical', {
      tool: 'pinta',
      viewerId: '11111111-1111-4111-8111-111111111111',
      audience: 'kids',
      pintaCausalEnabled: true,
      fetch: fetchImpl,
      idleMs: 0,
      wait: noWait,
    })
    expect(cloud.pintaCausal).toBeDefined()
    const failed = await cloud.pintaCausal?.snapshot().catch((error: unknown) => error)
    expect((failed as { reason?: string }).reason).toBe('source-legacy')
    expect(await cloud.pintaCausal?.snapshot()).toBeNull()
    expect(seen).toEqual(['/api/criacoes/livres/pinta/causal/graph', '/api/pinta/causal/graph'])
    cloud.dispose()
  })
})

describe('os editores pela fonte da página', () => {
  test('o Estúdio: a fonte da página escolhe o fio; sem ela, o V1 de sempre', async () => {
    const { createStudioCloudTransport } = await import('../src/lib/studio-cloud-transport')
    for (const [source, expected] of [
      [undefined, '/api/creations/studio'],
      ['legacy', '/api/creations/studio'],
      ['canonical', '/api/criacoes/livres/studio'],
    ] as const) {
      const seen: string[] = []
      const cloud = createStudioCloudTransport({
        viewerId: '11111111-1111-4111-8111-111111111111',
        fetch: async (input) => {
          seen.push(String(input))
          return json(200, { items: [], nextCursor: null })
        },
        ...(source ? { source } : {}),
      })
      await cloud.list()
      expect({ source, seen }).toEqual({ source, seen: [expected] })
      cloud.dispose()
    }
  })
})

describe('as leituras também seguem a fonte (a volta ao V1)', () => {
  test('a lista e a baixa canônicas recusadas com `legacy` voltam ao fio V1 e leem de novo', async () => {
    const server = fakeServer('legacy')
    const cloud = molda('canonical', server)
    const listed = await cloud.list()
    expect(listed[0]?.revision).toBe(4)
    expect(server.calls.map((call) => call.url)).toEqual([
      '/api/criacoes/livres/molda',
      '/api/creations/molda',
    ])
    expect((await cloud.peek('pedra'))?.summary.revision).toBe(4)
    expect(server.calls.at(-1)?.url).toBe('/api/creations/molda/pedra/download')
    cloud.dispose()
  })

  test('sem a indicação, a recusa da leitura segue como erro (a nuvem V1 de sempre não troca)', async () => {
    const seen: string[] = []
    const cloud = createCreationsCloud({
      tool: 'molda',
      fetch: async (input) => {
        seen.push(String(input))
        return json(409, { error: { code: 'CREATION_REOPEN_REQUIRED' } })
      },
      idleMs: 0,
      wait: noWait,
    })
    let failed: unknown = null
    try {
      await cloud.list()
    } catch (error) {
      failed = error
    }
    expect((failed as { code?: string }).code).toBe('CREATION_REOPEN_REQUIRED')
    expect(seen).toEqual(['/api/creations/molda'])
    cloud.dispose()
  })
})
