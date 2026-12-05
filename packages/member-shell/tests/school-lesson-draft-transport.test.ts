import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import { createSchoolLessonDraftCloud } from '../src/lib/school-lesson-draft-transport'

/**
 * C1 (Sistema Zero Escola): o rascunho da aula no tablet fala só com o BFF do crachá, sempre com a
 * prova da sessão, reserva, sobe os bytes assinados e confirma com o pedido inteiro de novo.
 */
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const SESSION = '33333333-3333-4333-8333-333333333333'
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const base = `/api/escola/aulas/${LESSON}/rascunhos`

type Call = { method: string; url: string; headers: Record<string, string>; body: unknown }
function fakeServer() {
  const calls: Call[] = [],
    stored = new Map<string, Uint8Array>()
  let revision = 0,
    reply: ((call: Call) => Response | undefined) | undefined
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
    stored,
    fetch,
    setRevision: (value: number) => {
      revision = value
    },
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
  const cloud = createSchoolLessonDraftCloud({
    lessonId: LESSON,
    sessionId: SESSION,
    profileId: randomUUID(),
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

describe('rascunho da aula no tablet da escola', () => {
  test('subir: reserva com a prova da sessão, PUT dos bytes assinados e confirmação com o mesmo pedido', async () => {
    const server = fakeServer(),
      { cloud, marks } = cloudWith(server)
    cloud.molda?.enqueue(BLOCK, molda(1000))
    await cloud.molda?.confirm(BLOCK, 5000)
    expect(server.calls.map((call) => `${call.method} ${call.url.replace(base, '')}`)).toEqual([
      `POST /lesson-molda/${BLOCK}/reservar`,
      'PUT https://r2.test/put/lesson-molda/1',
      `POST /lesson-molda/${BLOCK}/confirmar`,
    ])
    const [reserve, put, confirm] = server.calls
    expect(reserve?.headers['x-sz-session']).toBe(SESSION)
    expect(confirm?.headers['x-sz-session']).toBe(SESSION)
    const request = reserve?.body as Record<string, unknown>
    expect(request).toMatchObject({
      tool: 'lesson-molda',
      blockId: BLOCK,
      baseRevision: 0,
      name: 'peca',
      kind: 'model',
      formatVersion: 2,
      maxReadFormatVersion: null,
      contentFingerprint: `v1:${'b'.repeat(64)}`,
      encoding: { kind: 'molda_document' },
      parts: [],
    })
    expect(request.gzipSha256).toBe(sha(put?.body as Uint8Array))
    expect(request.bytes).toBe((put?.body as Uint8Array).byteLength)
    expect(put?.headers['if-none-match']).toBe('*')
    expect(confirm?.body).toEqual({ request })
    expect(marks.molda.revision(BLOCK)).toBe(1)
    expect(cloud.molda?.getState(BLOCK).status).toBe('saved')
    // A próxima subida parte da revisão confirmada.
    cloud.molda?.enqueue(BLOCK, molda(2000))
    await cloud.molda?.confirm(BLOCK, 5000)
    expect((server.calls[3]?.body as { baseRevision: number }).baseRevision).toBe(1)
  })

  test('ler e baixar: a cópia da conta e o documento, só pelo BFF com a prova da sessão', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    expect(await cloud.molda?.peek(BLOCK)).toBeNull()
    cloud.molda?.enqueue(BLOCK, molda(1000, 'castelo'))
    await cloud.molda?.confirm(BLOCK, 5000)
    const remote = await cloud.molda?.peek(BLOCK)
    expect(remote).toMatchObject({ revision: 1, fingerprint: `v1:${'a'.repeat(64)}` })
    expect(await remote?.load()).toEqual({ kind: 'scene', name: 'castelo', updatedAt: 1000 })
    expect(
      server.calls
        .filter((call) => call.url.startsWith('/api/'))
        .every((call) => call.headers['x-sz-session'] === SESSION),
    ).toBe(true)
  })

  test('conflito: a versão da conta vira a outra e a daqui sobe por cima com a base certa', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    server.setRevision(3)
    let stale = true
    server.answer((call) => {
      if (stale && call.url.endsWith('/reservar')) {
        stale = false
        return Response.json(
          { error: { code: 'CREATION_STALE_BASE' }, details: { currentRevision: 3 } },
          { status: 409 },
        )
      }
      return undefined
    })
    const seen: Array<{ revision: number; firstContact: boolean }> = []
    cloud.molda?.enqueue(BLOCK, molda(1000), async (remote, context) => {
      seen.push({ revision: remote.revision, firstContact: context.firstContact })
      return undefined
    })
    await cloud.molda?.confirm(BLOCK, 5000)
    expect(seen).toEqual([{ revision: 3, firstContact: true }])
    const reserves = server.calls.filter((call) => call.url.endsWith('/reservar'))
    expect(reserves.map((call) => (call.body as { baseRevision: number }).baseRevision)).toEqual([
      0, 3,
    ])
  })

  test('outro aluno entrou no tablet: a página antiga para sem tentar de novo', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    server.answer(() => Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409 }))
    cloud.molda?.enqueue(BLOCK, molda(1000))
    let error: unknown = null
    try {
      await cloud.molda?.confirm(BLOCK, 5000)
    } catch (caught) {
      error = caught
    }
    expect(error).not.toBeNull()
    expect(server.calls.length).toBe(1)
    expect(cloud.molda?.getState(BLOCK)).toMatchObject({ status: 'error' })
  })

  test('sem internet: espera e tenta de novo; o servidor que recusa não entra em laço', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    let offline = 1
    server.answer(() => {
      if (offline > 0) {
        offline--
        throw new TypeError('Failed to fetch')
      }
      return undefined
    })
    cloud.molda?.enqueue(BLOCK, molda(1000))
    await cloud.molda?.confirm(BLOCK, 5000)
    expect(cloud.molda?.getState(BLOCK).status).toBe('saved')
    const refused = fakeServer(),
      other = cloudWith(refused)
    refused.answer(() =>
      Response.json({ error: { code: 'SCHOOL_LESSON_FILE_INVALID' } }, { status: 409 }),
    )
    other.cloud.molda?.enqueue(BLOCK, molda(1000))
    let error: unknown = null
    try {
      await other.cloud.molda?.confirm(BLOCK, 5000)
    } catch (caught) {
      error = caught
    }
    expect(error).not.toBeNull()
    expect(refused.calls.length).toBe(1)
  })

  test('Estúdio sobe no envelope selado, com o nome do índice e os requisitos do programa', async () => {
    const { createBlankProjectSnapshot } = await import('@sistemazero/studio/blank-project')
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    const project = { ...createBlankProjectSnapshot(BLOCK, '  Meu jogo  '), kind: 'classic' }
    cloud.studio.enqueue(BLOCK, async () => ({
      document: project,
      name: 'ignorado',
      kind: 'ignorado',
      updatedAt: 5,
      fingerprint: `v1:${'c'.repeat(64)}`,
    }))
    await cloud.studio.confirm(BLOCK, 5000)
    const request = server.calls[0]?.body as Record<string, unknown>
    expect(request).toMatchObject({
      tool: 'lesson-studio',
      name: 'Meu jogo',
      kind: 'classic',
      itemUpdatedAt: new Date(project.updatedAt).toISOString(),
      formatVersion: project.formatVersion,
      encoding: {
        kind: 'studio_parts',
        requirements: {
          envelopeVersion: 2,
          projectFormat: project.formatVersion,
          materials: 'legacy',
        },
      },
      parts: [],
    })
    const manifest = JSON.parse(gunzipSync(server.calls[1]?.body as Uint8Array).toString('utf8'))
    expect(manifest).toMatchObject({ format: 'sz-studio-parts', version: 2, assets: [] })
    expect(manifest.program.id).toBe(BLOCK)
  })
})
