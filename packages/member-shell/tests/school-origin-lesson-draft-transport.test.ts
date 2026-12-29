import { describe, expect, test } from 'bun:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import { createSchoolOriginLessonDraftCloud } from '../src/lib/school-lesson-draft-transport'

/**
 * C3b (Sistema Zero Escola): em casa, o rascunho da aula do perfil que a família assumiu da escola
 * fala só com o BFF do Kids (`/api/aulas/...`), sempre com o perfil da fila, pelo mesmo protocolo
 * do tablet: o que a criança guardou no tablet abre aqui (a mesma revisão do mesmo bloco).
 */
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const VIEWER = '22222222-2222-4222-8222-222222222222'
const base = `/api/aulas/${LESSON}/rascunhos`

type Call = { method: string; url: string; headers: Record<string, string>; body: unknown }
function fakeServer(start: { revision: number; document?: string } = { revision: 0 }) {
  const calls: Call[] = [],
    stored = new Map<string, Uint8Array>()
  let revision = start.revision,
    reply: ((call: Call) => Response | undefined) | undefined
  if (start.document)
    stored.set(`https://r2.test/put/lesson-molda/${revision}`, gzipSync(start.document))
  const fetch = async (input: RequestInfo | URL, init: RequestInit = {}) => {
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
    const call = { method, url, headers, body }
    calls.push(call)
    const custom = reply?.(call)
    if (custom) return custom
    if (url.startsWith('https://r2.test/')) {
      if (method === 'PUT') {
        stored.set(url, body as Uint8Array)
        return new Response(null, { status: 200 })
      }
      const bytes = stored.get(url.replace('/get/', '/put/'))
      return bytes ? new Response(Uint8Array.from(bytes)) : new Response(null, { status: 404 })
    }
    const tool = url.slice(base.length + 1).split('/')[0]
    if (url.endsWith('/reservar')) {
      revision += 1
      return Response.json({
        operationId: (body as { operationId: string }).operationId,
        revision,
        method: 'PUT',
        uploadUrl: `https://r2.test/put/${tool}/${revision}`,
        headers: { 'content-type': 'application/gzip', 'if-none-match': '*' },
        parts: [],
      })
    }
    if (url.endsWith('/confirmar')) return Response.json({ item: { revision } })
    if (url.endsWith('/baixar'))
      return Response.json({ url: `https://r2.test/get/${tool}/${revision}`, parts: [] })
    return Response.json({
      item: revision
        ? {
            revision,
            formatVersion: 2,
            syncedAt: '2026-12-05T13:00:00.000Z',
            contentFingerprint: `v1:${'a'.repeat(64)}`,
          }
        : null,
    })
  }
  return {
    calls,
    fetch,
    answer: (fn: typeof reply) => {
      reply = fn
    },
  }
}
function cloudWith(server: ReturnType<typeof fakeServer>) {
  const marks = {
    studio: createMemorySyncedMarks(),
    pinta: createMemorySyncedMarks(),
    molda: createMemorySyncedMarks(),
  }
  const cloud = createSchoolOriginLessonDraftCloud({
    lessonId: LESSON,
    viewerId: VIEWER,
    fetch: server.fetch,
    marks,
    gzip: async (text) => new Uint8Array(gzipSync(text)),
    gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
    idleMs: 0,
    retryMs: [0, 0],
  })
  return { cloud, marks }
}
const molda =
  (updatedAt: number, name = 'peca') =>
  async () => ({
    document: { kind: 'scene', name, updatedAt },
    name,
    kind: 'model',
    updatedAt,
    fingerprint: `v1:${'b'.repeat(64)}`,
    formatVersion: 2,
  })

describe('C3b: o rascunho da aula em casa do perfil assumido da escola', () => {
  test('sair da aula durante a leitura local do Pinta evita consultar o rascunho depois', async () => {
    const server = fakeServer()
    const { cloud } = cloudWith(server)
    const controller = new AbortController()
    controller.abort(new Error('aula fechada'))
    await expect(cloud.pinta?.peek(BLOCK, { signal: controller.signal })).rejects.toThrow(
      'aula fechada',
    )
    expect(server.calls).toEqual([])
  })

  test('cancelar a consulta em andamento não interrompe a próxima abertura do Pinta', async () => {
    const controller = new AbortController()
    const server = fakeServer()
    const signals: (AbortSignal | null | undefined)[] = []
    const { cloud } = cloudWith({
      ...server,
      fetch: async (input, init) => {
        signals.push(init?.signal)
        return server.fetch(input, init)
      },
    })
    const reading = cloud.pinta?.peek(BLOCK, { signal: controller.signal })
    controller.abort(new Error('mudou de aula'))
    await expect(reading).rejects.toThrow('mudou de aula')
    expect(signals[0]).toBe(controller.signal)
    expect(await cloud.pinta?.peek(BLOCK)).toBeNull()
    expect(signals[1]).toBeUndefined()
  })

  test('o rascunho guardado no tablet abre em casa: a mesma revisão, baixada pelo BFF do Kids', async () => {
    const scene = JSON.stringify({ kind: 'scene', name: 'do tablet' }),
      server = fakeServer({ revision: 3, document: scene }),
      { cloud } = cloudWith(server)
    const remote = await cloud.molda?.peek(BLOCK)
    expect(remote?.revision).toBe(3)
    expect(await remote?.load()).toEqual({ kind: 'scene', name: 'do tablet' })
    expect(server.calls.map((call) => `${call.method} ${call.url.replace(base, '')}`)).toEqual([
      `GET /lesson-molda/${BLOCK}`,
      `GET /lesson-molda/${BLOCK}/baixar`,
      'GET https://r2.test/get/lesson-molda/3',
    ])
    for (const call of server.calls.filter((item) => item.url.startsWith(base)))
      expect(call.headers['x-sz-viewer']).toBe(VIEWER)
  })

  test('subir por cima da revisão do tablet: reserva com a base certa, PUT e confirmação', async () => {
    const server = fakeServer({ revision: 3 }),
      { cloud, marks } = cloudWith(server)
    cloud.molda?.setMark(BLOCK, { revision: 3, updatedAt: 500 })
    cloud.molda?.enqueue(BLOCK, molda(1000))
    await cloud.molda?.confirm(BLOCK, 5000)
    expect(server.calls.map((call) => `${call.method} ${call.url.replace(base, '')}`)).toEqual([
      `POST /lesson-molda/${BLOCK}/reservar`,
      'PUT https://r2.test/put/lesson-molda/4',
      `POST /lesson-molda/${BLOCK}/confirmar`,
    ])
    const [reserve, , confirm] = server.calls
    expect(reserve?.headers['x-sz-viewer']).toBe(VIEWER)
    expect(reserve?.body).toMatchObject({ tool: 'lesson-molda', blockId: BLOCK, baseRevision: 3 })
    expect(confirm?.body).toEqual({ request: reserve?.body })
    expect(marks.molda.revision(BLOCK)).toBe(4)
    expect(cloud.molda?.getState(BLOCK)).toEqual({ status: 'saved', message: null })
  })

  test('outro perfil na aba ou a recusa do servidor param sem laço, com o recado de casa', async () => {
    const changed = fakeServer()
    // Revisão do C3b: o BFF de casa diz `VIEWER_CHANGED`, como as rotas irmãs da entrega.
    changed.answer((call) =>
      call.url.endsWith('/reservar')
        ? Response.json({ error: { code: 'VIEWER_CHANGED' } }, { status: 409 })
        : undefined,
    )
    const first = cloudWith(changed)
    first.cloud.molda?.enqueue(BLOCK, molda(1000))
    expect(
      await first.cloud.molda?.confirm(BLOCK, 5000).then(
        () => 'ok',
        () => 'falhou',
      ),
    ).toBe('falhou')
    expect(first.cloud.molda?.getState(BLOCK)).toEqual({
      status: 'error',
      message: 'O perfil mudou neste aparelho. Abra a aula de novo para guardar.',
    })
    expect(changed.calls.filter((call) => call.url.endsWith('/reservar')).length).toBe(1)

    const refused = fakeServer()
    refused.answer((call) =>
      call.url.endsWith('/reservar')
        ? Response.json({ error: { code: 'CREATION_PROFILE_NOT_ADMITTED' } }, { status: 409 })
        : undefined,
    )
    const second = cloudWith(refused)
    second.cloud.molda?.enqueue(BLOCK, molda(1000))
    expect(
      await second.cloud.molda?.confirm(BLOCK, 5000).then(
        () => 'ok',
        () => 'falhou',
      ),
    ).toBe('falhou')
    // Revisão do C3b: o perfil ainda sem admissão é um estado conhecido, com o recado do domínio.
    const state = second.cloud.molda?.getState(BLOCK)
    expect(state?.status).toBe('error')
    expect(state?.message).toBe(
      'Este perfil ainda está sendo preparado. O trabalho continua guardado neste aparelho.',
    )
    expect(state?.message?.includes('tablet')).toBe(false)
    expect(refused.calls.filter((call) => call.url.endsWith('/reservar')).length).toBe(1)
    expect(
      await second.cloud.molda?.confirm(BLOCK, 5000).then(
        () => 'ok',
        (error: Error) => error.message,
      ),
    ).toBe('Este perfil ainda está sendo preparado. O trabalho continua guardado neste aparelho.')
  })

  test('revisão do C3b: a sessão vencida pede para entrar de novo, sem dizer que o perfil mudou', async () => {
    const expired = fakeServer()
    expired.answer((call) =>
      call.url.endsWith('/reservar')
        ? Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
        : undefined,
    )
    const { cloud } = cloudWith(expired)
    cloud.molda?.enqueue(BLOCK, molda(1000))
    expect(
      await cloud.molda?.confirm(BLOCK, 5000).then(
        () => 'ok',
        () => 'falhou',
      ),
    ).toBe('falhou')
    expect(cloud.molda?.getState(BLOCK)).toEqual({
      status: 'error',
      message: 'Entre de novo para continuar guardando.',
    })
    expect(expired.calls.filter((call) => call.url.endsWith('/reservar')).length).toBe(1)
  })
})
