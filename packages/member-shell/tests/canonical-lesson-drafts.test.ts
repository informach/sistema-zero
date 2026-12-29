/**
 * Virada, lote V6: os rascunhos da aula da família e do adulto. `canonical_subject` usa o
 * transporte de todo sujeito da V5 (`/api/criacoes/aulas/...`) com as MESMAS marcas da nuvem V1;
 * `migrating` começa na nuvem V1 com a pílula "migrando" e passa ao canônico quando o gravador V1
 * diz que a virada foi ativada. O texto da pausa é curto e calmo.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  createMigratingLessonDraftCloud,
  createSubjectLessonDraftCloud,
  creationSourceFromServer,
  lessonDraftCloudForSource,
} from '../src/lib/canonical-creations-cloud'
import type { FetchLike } from '../src/lib/creations-cloud'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import { COMMON_LESSON_COPY } from '../src/lib/lesson-copy'
import {
  createCanonicalSubjectLessonDraftCloud,
  disposeSchoolOriginLessonDraftCloudsForTests,
} from '../src/lib/school-lesson-draft-transport'

const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const VIEWER = '22222222-2222-4222-8222-222222222222'
const canonicalBase = `/api/criacoes/aulas/${LESSON}/rascunhos`
const fingerprint = `v1:${'b'.repeat(64)}`

afterEach(async () => {
  await disposeSchoolOriginLessonDraftCloudsForTests()
})

type Call = { method: string; url: string; headers: Record<string, string>; body: unknown }
/** O BFF canônico da aula e o V1 de mentira, cada um respondendo ao modo da fonte. */
function fakeServer(initial: { mode: 'legacy' | 'frozen' | 'canonical'; revision: number }) {
  const state = { ...initial, stored: new Map<string, Uint8Array>(), pintaFormat: 8 }
  const calls: Call[] = []
  const json = (status: number, payload: unknown, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { 'content-type': 'application/json', ...headers },
    })
  const fetch: FetchLike = async (input, init = {}) => {
    const url = String(input),
      method = init.method ?? 'GET',
      headers = Object.fromEntries(new Headers(init.headers).entries()),
      raw = init.body,
      body =
        raw instanceof Uint8Array
          ? raw
          : typeof raw === 'string'
            ? (JSON.parse(raw) as unknown)
            : null
    calls.push({ method, url, headers, body })
    if (url.startsWith('https://r2.test/')) {
      if (method === 'PUT') {
        state.stored.set(url, body as Uint8Array)
        return new Response(null, { status: 200 })
      }
      const bytes = state.stored.get(url.replace('/get/', '/put/'))
      return bytes ? new Response(Uint8Array.from(bytes)) : new Response(null, { status: 404 })
    }
    const pause = () =>
      json(503, { error: { code: 'CREATION_SOURCE_MIGRATING' } }, { 'retry-after': '0' })
    if (url.startsWith(canonicalBase)) {
      if (state.mode === 'frozen') return pause()
      if (state.mode === 'legacy')
        return json(409, {
          error: { code: 'CREATION_REOPEN_REQUIRED' },
          details: { creationSource: 'legacy' },
        })
      const tool = url.slice(canonicalBase.length + 1).split('/')[0]
      if (url.endsWith('/reservar')) {
        state.revision += 1
        return json(200, {
          revision: state.revision,
          method: 'PUT',
          uploadUrl: `https://r2.test/put/${tool}/${state.revision}`,
          headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
          parts: [],
        })
      }
      if (url.endsWith('/confirmar')) return json(200, { item: { revision: state.revision } })
      if (url.endsWith('/baixar'))
        return json(200, { url: `https://r2.test/get/${tool}/${state.revision}`, parts: [] })
      return json(200, {
        item: state.revision
          ? {
              revision: state.revision,
              formatVersion: tool === 'lesson-pinta' ? state.pintaFormat : 2,
              syncedAt: '2026-12-05T13:00:00.000Z',
              contentFingerprint: fingerprint,
            }
          : null,
      })
    }
    if (url.startsWith('/api/creations/lesson-')) {
      // A leitura V1: nada na conta (o bloco sobe o que está neste aparelho).
      if (url.endsWith('/download')) return json(404, { error: { code: 'CREATION_NOT_FOUND' } })
      if (state.mode === 'frozen') return pause()
      if (state.mode === 'canonical')
        return json(409, {
          error: { code: 'CREATION_REOPEN_REQUIRED' },
          details: { creationSource: 'canonical_subject' },
        })
      if (url.endsWith('/upload'))
        return json(200, {
          revision: state.revision + 1,
          formatVersion: 2,
          bytes: (body as { bytes: number }).bytes,
          uploadUrl: 'https://r2.test/put/v1',
          method: 'PUT',
          headers: { 'content-type': 'application/gzip' },
          parts: [],
        })
      if (url.endsWith('/commit')) {
        state.revision += 1
        return json(200, { item: { revision: state.revision } })
      }
    }
    return json(500, { error: { code: 'UNHANDLED', message: url } })
  }
  return { calls, fetch, state }
}
const marksFor = () => ({
  studio: createMemorySyncedMarks(),
  pinta: createMemorySyncedMarks(),
  molda: createMemorySyncedMarks(),
})
const molda = (updatedAt: number) => async () => ({
  document: { kind: 'scene', name: 'peca', updatedAt },
  name: 'peca',
  kind: 'model',
  updatedAt,
  fingerprint,
  formatVersion: 2,
})
const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

describe('canonical_subject: o rascunho da aula no transporte de todo sujeito', () => {
  test('a mesma revisão vira a base (as marcas da nuvem V1 valem) e a subida vai à V5', async () => {
    const server = fakeServer({ mode: 'canonical', revision: 4 })
    const marks = marksFor()
    // O que este aparelho confirmou com o V1 antes da virada: a revisão 4 (a importação a manteve).
    marks.molda.set(BLOCK, 100, 4)
    const cloud = createCanonicalSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks,
      gzip: async (text) => new Uint8Array(gzipSync(text)),
      gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
      idleMs: 0,
      retryMs: [0],
    })
    cloud.molda?.enqueue(BLOCK, molda(200))
    await cloud.molda?.confirm(BLOCK, 2000)
    const reserve = server.calls.find((call) => call.url.endsWith('/reservar'))
    expect(reserve?.url).toBe(`${canonicalBase}/lesson-molda/${BLOCK}/reservar`)
    expect(reserve?.headers['x-sz-viewer']).toBe(VIEWER)
    expect(reserve?.body).toMatchObject({ baseRevision: 4, blockId: BLOCK, tool: 'lesson-molda' })
    expect(marks.molda.revision(BLOCK)).toBe(5)
    expect(server.calls.some((call) => call.url.startsWith('/api/creations/'))).toBe(false)
    await cloud.dispose()
  })

  test('o desenho do Pinta de antes do formato completo (importado do V1) abre como objeto', async () => {
    const server = fakeServer({ mode: 'canonical', revision: 2 })
    server.state.pintaFormat = 6
    server.state.stored.set('https://r2.test/put/lesson-pinta/2', gzipSync('{"id":"desenho"}'))
    const cloud = createCanonicalSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks: marksFor(),
      gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
      idleMs: 0,
    })
    const remote = await cloud.pinta.peek(BLOCK)
    expect(remote?.formatVersion).toBe(6)
    expect(await remote?.load()).toEqual({ id: 'desenho' })
    // O formato completo segue como texto, como na nuvem V1.
    server.state.pintaFormat = 8
    server.state.stored.set('https://r2.test/put/lesson-pinta/2', gzipSync('{"rootId":"r"}'))
    expect(await (await cloud.pinta.peek(BLOCK))?.load()).toBe('{"rootId":"r"}')
    await cloud.dispose()
  })

  test('na pausa, o bloco diz "migrando", espera sem contar tentativa e sobe depois', async () => {
    const server = fakeServer({ mode: 'frozen', revision: 1 })
    const cloud = createCanonicalSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks: marksFor(),
      gzip: async (text) => new Uint8Array(gzipSync(text)),
      idleMs: 0,
      retryMs: [],
    })
    cloud.molda?.enqueue(BLOCK, molda(300))
    // Espera pela resposta da pausa, não por um prazo fixo: com a máquina do CI ocupada, 30 ms
    // não bastavam para a fila chegar ao primeiro 503 (o bloco ainda estava em "salvando").
    const paused = () => server.calls.filter((call) => call.url.startsWith(canonicalBase)).length
    for (let i = 0; i < 100 && cloud.molda?.getState(BLOCK).migrating !== true; i += 1)
      await settle()
    expect(cloud.molda?.getState(BLOCK)).toMatchObject({ status: 'saving', migrating: true })
    // Mais pausas que o teto de tentativas (vazio): o trabalho segue na fila.
    const seen = paused()
    for (let i = 0; i < 100 && paused() < seen + 2; i += 1) await settle()
    expect(paused()).toBeGreaterThanOrEqual(seen + 2)
    expect(cloud.molda?.getState(BLOCK).status).toBe('saving')
    server.state.mode = 'canonical'
    await cloud.molda?.confirm(BLOCK, 3000)
    expect(cloud.molda?.getState(BLOCK)).toEqual({ status: 'saved', message: null })
    await cloud.dispose()
  })
})

describe('migrating: a nuvem da pausa', () => {
  test('a pausa que acaba desfeita esvazia a fila no V1, com a pílula "migrando" no meio', async () => {
    const server = fakeServer({ mode: 'frozen', revision: 3 })
    const marks = marksFor()
    marks.molda.set(BLOCK, 100, 3)
    const cloud = createMigratingLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks,
    })
    cloud.molda?.enqueue(BLOCK, molda(400))
    await new Promise((resolve) => setTimeout(resolve, 1700))
    expect(cloud.molda?.getState(BLOCK)).toMatchObject({ status: 'saving', migrating: true })
    server.state.mode = 'legacy'
    await cloud.molda?.confirm(BLOCK, 4000)
    expect(marks.molda.revision(BLOCK)).toBe(4)
    expect(server.calls.some((call) => call.url.startsWith(canonicalBase))).toBe(false)
    await cloud.dispose()
  })

  test('a pausa que acaba com a virada ativa passa o bloco ao canônico, com a mesma base', async () => {
    const server = fakeServer({ mode: 'canonical', revision: 3 })
    const marks = marksFor()
    marks.molda.set(BLOCK, 100, 3)
    const cloud = createMigratingLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks,
    })
    cloud.molda?.enqueue(BLOCK, molda(500))
    await cloud.molda?.flush(4000)
    // O V1 recusou dizendo `canonical_subject`: o bloco passa ao canônico.
    for (let i = 0; i < 100 && marks.molda.revision(BLOCK) !== 4; i += 1) await settle()
    const reserve = server.calls.find((call) => call.url.endsWith('/reservar'))
    expect(reserve?.url).toBe(`${canonicalBase}/lesson-molda/${BLOCK}/reservar`)
    expect(reserve?.body).toMatchObject({ baseRevision: 3 })
    expect(marks.molda.revision(BLOCK)).toBe(4)
    await cloud.dispose()
  })
})

describe('o valor do servidor e o texto da pausa', () => {
  test('canonical_subject e migrating; o canonical da escola não vira a nuvem de todo sujeito', () => {
    expect(creationSourceFromServer('canonical_subject')).toBe('canonical')
    expect(creationSourceFromServer('migrating')).toBe('migrating')
    expect(creationSourceFromServer('canonical')).toBe('legacy')
  })

  test('curto, calmo, diz que está neste aparelho, sem travessão', () => {
    const text = COMMON_LESSON_COPY.rascunho.migrando
    expect(text).toContain('neste aparelho')
    expect(text.includes('—')).toBe(false)
    expect(text.length).toBeLessThan(80)
  })
})

describe('o rascunho do Estúdio importado do V1 abre pela régua da nuvem V1', () => {
  /** A leitura e a baixa canônicas de um rascunho do Estúdio guardado como `stored`. */
  function studioServer(stored: unknown, parts: Record<string, unknown> = {}) {
    const objects = new Map<string, Uint8Array>([
      ['https://r2.test/get/main', gzipSync(JSON.stringify(stored))],
    ])
    const listed: Array<{ hash: string; url: string }> = []
    for (const [hash, value] of Object.entries(parts)) {
      // A parte guardada é o JSON canônico do material (o mesmo que o hash cobre).
      objects.set(`https://r2.test/get/${hash}`, gzipSync(canonicalJson(value)))
      listed.push({ hash, url: `https://r2.test/get/${hash}` })
    }
    const fetch: FetchLike = async (input) => {
      const url = String(input)
      const bytes = objects.get(url)
      if (bytes) return new Response(Uint8Array.from(bytes))
      if (url.endsWith('/baixar'))
        return Response.json({ url: 'https://r2.test/get/main', parts: listed })
      return Response.json({
        item: {
          revision: 2,
          formatVersion: 3,
          syncedAt: '2026-12-05T13:00:00.000Z',
          contentFingerprint: fingerprint,
        },
      })
    }
    return createCanonicalSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch,
      marks: marksFor(),
      gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
      idleMs: 0,
    })
  }

  test('o projeto inteiro importado (sem materiais) passa como está', async () => {
    const project = { id: BLOCK, name: 'Jogo', kind: 'classic', files: { main: 'x' }, assets: [] }
    const cloud = studioServer(project)
    expect(await (await cloud.studio.peek(BLOCK))?.load()).toEqual(project)
    await cloud.dispose()
  })

  test('o projeto inteiro antigo com os materiais embutidos passa como está', async () => {
    const project = {
      id: BLOCK,
      name: 'Jogo',
      kind: 'classic',
      files: { main: 'x' },
      assets: [{ id: 'a1', kind: 'sprite', data: 'data:image/png;base64,AAAA' }],
    }
    const cloud = studioServer(project)
    expect(await (await cloud.studio.peek(BLOCK))?.load()).toEqual(project)
    await cloud.dispose()
  })

  test('o manifesto de partes v1 importado resolve as partes conferidas pelo hash', async () => {
    const { sha256Hex } = await import('@sistemazero/core/creations')
    const asset = { id: 'a1', kind: 'sprite', data: 'data:image/png;base64,BBBB' }
    const hash = await sha256Hex(canonicalJson(asset))
    const manifest = {
      format: 'sz-studio-parts',
      version: 1,
      program: { id: BLOCK, name: 'Jogo', kind: 'classic', files: { main: 'x' } },
      assets: [hash],
    }
    const cloud = studioServer(manifest, { [hash]: asset })
    const loaded = (await (await cloud.studio.peek(BLOCK))?.load()) as { assets: unknown[] }
    expect(loaded.assets).toEqual([asset])
    await cloud.dispose()
  })
})

describe('a nuvem que segue a fonte nos dois sentidos (revisão)', () => {
  test('a leitura canônica recusada com `legacy` volta ao V1 e lê de novo lá', async () => {
    const server = fakeServer({ mode: 'legacy', revision: 2 })
    const cloud = createSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks: marksFor(),
      source: 'canonical',
    })
    expect(await cloud.molda?.peek(BLOCK)).toBeNull()
    expect(server.calls.map((call) => call.url)).toEqual([
      `${canonicalBase}/lesson-molda/${BLOCK}`,
      `/api/creations/lesson-molda/${BLOCK}/download`,
    ])
    // A subida seguinte já vai ao V1, com a base das marcas.
    cloud.molda?.enqueue(BLOCK, molda(700))
    await cloud.molda?.confirm(BLOCK, 4000)
    expect(server.calls.some((call) => call.url.endsWith('/reservar'))).toBe(false)
    expect(server.state.revision).toBe(3)
    await cloud.dispose()
  })

  test('a escrita canônica recusada com `legacy` sobe de novo no V1, sem perder o trabalho', async () => {
    const server = fakeServer({ mode: 'legacy', revision: 2 })
    const marks = marksFor()
    marks.molda.set(BLOCK, 100, 2)
    const cloud = createSubjectLessonDraftCloud({
      lessonId: LESSON,
      viewerId: VIEWER,
      fetch: server.fetch,
      marks,
      source: 'canonical',
    })
    cloud.molda?.enqueue(BLOCK, molda(800))
    for (let i = 0; i < 100 && marks.molda.revision(BLOCK) !== 3; i += 1) await settle()
    expect(marks.molda.revision(BLOCK)).toBe(3)
    expect(cloud.unsaved()).toBe(false)
    await cloud.dispose()
  })

  test('na pausa, trocar de aula não descarta a fila: o envio sobe quando a pausa acaba', async () => {
    const server = fakeServer({ mode: 'frozen', revision: 1 })
    const realFetch = globalThis.fetch
    globalThis.fetch = Object.assign(server.fetch, { preconnect: realFetch.preconnect })
    try {
      const first = lessonDraftCloudForSource('migrating', { lessonId: LESSON, viewerId: VIEWER })
      first.molda?.enqueue(BLOCK, molda(900))
      await new Promise((resolve) => setTimeout(resolve, 1300))
      expect(first.molda?.getState(BLOCK)).toMatchObject({ status: 'saving', migrating: true })
      // A criança vai para a próxima aula: a nuvem da aula anterior ainda tem trabalho a guardar.
      const next = lessonDraftCloudForSource('migrating', {
        lessonId: '77777777-7777-4777-8777-777777777777',
        viewerId: VIEWER,
      })
      expect(next).not.toBe(first)
      // A pausa acaba (a virada volta atrás): a fila da aula anterior sobe sozinha.
      server.state.mode = 'legacy'
      for (let i = 0; i < 150 && server.state.revision < 2; i += 1) await settle()
      expect(server.state.revision).toBe(2)
      expect(
        server.calls.filter((call) => call.url === `/api/creations/lesson-molda/${BLOCK}/commit`),
      ).toHaveLength(1)
      // A mesma aula devolve a mesma nuvem (a coleção é do sujeito).
      expect(lessonDraftCloudForSource('migrating', { lessonId: LESSON, viewerId: VIEWER })).toBe(
        first,
      )
    } finally {
      globalThis.fetch = realFetch
    }
  })
})
