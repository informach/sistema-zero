import { describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import { LessonCreationRequestSchema } from '@sistemazero/core/creations/lesson-creation-intent'
import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import {
  LESSON_MOLDA_MAX_READ_VERSION,
  LessonDraftOutdatedError,
} from '../src/lib/lesson-draft-cloud'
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
    reply: ((call: Call) => Response | undefined | Promise<Response | undefined>) | undefined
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
    const custom = await reply?.(call)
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

  // Revisão do C1.
  test('confirmar um bloco já resolvido responde na hora, mesmo com outro bloco subindo', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    const OTHER = '77777777-7777-4777-8777-777777777777',
      REFUSED = '66666666-6666-4666-8666-666666666666'
    const gate = Promise.withResolvers<void>(),
      started = Promise.withResolvers<void>()
    server.answer((call) => {
      if (call.url.includes(REFUSED) && call.url.endsWith('/reservar'))
        return Response.json({ error: { code: 'SCHOOL_LESSON_FILE_INVALID' } }, { status: 409 })
      if (call.url.includes(OTHER) && call.url.endsWith('/reservar')) {
        started.resolve()
        return gate.promise.then(() => undefined)
      }
      return undefined
    })
    cloud.molda?.enqueue(BLOCK, molda(1000))
    await cloud.molda?.confirm(BLOCK, 5000)
    cloud.molda?.enqueue(REFUSED, molda(1000))
    let refused: unknown = null
    try {
      await cloud.molda?.confirm(REFUSED, 5000)
    } catch (caught) {
      refused = caught
    }
    expect(refused).not.toBeNull()
    // B fica subindo (a reserva não responde): A guardado e C recusado respondem pelo estado.
    cloud.molda?.enqueue(OTHER, molda(2000))
    await started.promise
    const at = Date.now()
    await cloud.molda?.confirm(BLOCK, 1000)
    let again: unknown = null
    try {
      await cloud.molda?.confirm(REFUSED, 1000)
    } catch (caught) {
      again = caught
    }
    expect(Date.now() - at < 500).toBe(true)
    expect((again as Error | null)?.message).toBe(
      'Não deu para guardar agora. O trabalho continua neste tablet.',
    )
    gate.resolve()
    await cloud.molda?.confirm(OTHER, 5000)
    expect(cloud.molda?.getState(OTHER).status).toBe('saved')
  })

  test('nome e tipo cortados no limite não terminam em espaço: o pedido passa no esquema do core', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    const name = `${'a'.repeat(CREATION_LIMITS.maxNameChars - 1)} ${'b'.repeat(10)}`,
      kind = `${'k'.repeat(CREATION_LIMITS.maxKindChars - 1)} ${'z'.repeat(5)}`
    cloud.molda?.enqueue(BLOCK, async () => ({
      document: { kind: 'scene', name, updatedAt: 1000 },
      name: `  ${name}`,
      kind,
      updatedAt: 1000,
      fingerprint: `v1:${'b'.repeat(64)}`,
      formatVersion: 2,
    }))
    await cloud.molda?.confirm(BLOCK, 5000)
    const request = server.calls[0]?.body as { name: string; kind: string }
    expect(LessonCreationRequestSchema.safeParse(request).success).toBe(true)
    expect(request.name).toBe('a'.repeat(CREATION_LIMITS.maxNameChars - 1))
    expect(request.kind).toBe('k'.repeat(CREATION_LIMITS.maxKindChars - 1))
  })

  test('revisão do C2b: o desenho da aula só é selado quando o servidor diz', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    const item = {
      revision: 4,
      formatVersion: 8,
      syncedAt: '2026-12-05T13:00:00.000Z',
      contentFingerprint: `v1:${'a'.repeat(64)}`,
    }
    let sealed = false
    server.answer((call) =>
      call.url === `${base}/lesson-pinta/${BLOCK}`
        ? Response.json({
            item,
            ...(sealed ? { pintaLessonStorage: 'pinta-lesson-sealed-v1' } : {}),
          })
        : undefined,
    )
    expect((await cloud.pinta?.peek(BLOCK))?.pintaLessonStorage).toBeUndefined()
    sealed = true
    expect((await cloud.pinta?.peek(BLOCK))?.pintaLessonStorage).toBe('pinta-lesson-sealed-v1')
  })

  test('Molda guardado por um editor mais novo: a leitura pede a página nova', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    server.answer((call) =>
      call.url === `${base}/lesson-molda/${BLOCK}`
        ? Response.json({
            item: {
              revision: 4,
              formatVersion: LESSON_MOLDA_MAX_READ_VERSION + 1,
              syncedAt: '2026-12-05T13:00:00.000Z',
              contentFingerprint: null,
            },
          })
        : undefined,
    )
    let error: unknown = null
    try {
      await cloud.molda?.peek(BLOCK)
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(LessonDraftOutdatedError)
  })

  test('Molda do Construtor, do Inventor, do Arquiteto e do Visionário (3 a 6) volta; a subida declara a versão do produtor', async () => {
    expect(LESSON_MOLDA_MAX_READ_VERSION).toBe(6)
    for (const formatVersion of [3, 4, 5, 6]) {
      const server = fakeServer(),
        { cloud } = cloudWith(server)
      server.answer((call) =>
        call.url === `${base}/lesson-molda/${BLOCK}`
          ? Response.json({
              item: {
                revision: 4,
                formatVersion,
                syncedAt: '2026-12-05T13:00:00.000Z',
                contentFingerprint: null,
              },
            })
          : undefined,
      )
      expect((await cloud.molda?.peek(BLOCK))?.formatVersion).toBe(formatVersion)
    }
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    cloud.molda?.enqueue(BLOCK, async () => ({
      ...(await molda(1000)()),
      formatVersion: 4,
    }))
    await cloud.molda?.confirm(BLOCK, 5000)
    const request = server.calls[0]?.body as Record<string, unknown>
    expect(request.formatVersion).toBe(4)
    expect(LessonCreationRequestSchema.safeParse(request).success).toBe(true)
  })

  test('401 que não é da sessão do crachá não vira "outro aluno no tablet"', async () => {
    const SESSION_MESSAGE = 'A vez de outro aluno começou neste tablet. Abra a aula de novo.'
    for (const [code, session] of [
      ['UNAUTHORIZED', false],
      ['SCHOOL_SESSION_REQUIRED', true],
    ] as const) {
      const server = fakeServer(),
        { cloud } = cloudWith(server)
      server.answer(() => Response.json({ error: { code } }, { status: 401 }))
      cloud.molda?.enqueue(BLOCK, molda(1000))
      let error: unknown = null
      try {
        await cloud.molda?.confirm(BLOCK, 5000)
      } catch (caught) {
        error = caught
      }
      expect(error).not.toBeNull()
      expect(server.calls.length).toBe(1)
      const state = cloud.molda?.getState(BLOCK)
      expect(state?.status).toBe('error')
      expect(state?.message === SESSION_MESSAGE).toBe(session)
    }
  })

  test('conflito sem fim para depois de duas novas tentativas; revisão inválida para na hora', async () => {
    // Trava do teste: depois de 10 reservas o servidor recusa, para nunca girar sem fim.
    const stale = (server: ReturnType<typeof fakeServer>, currentRevision: unknown) => {
      let reserves = 0
      server.answer((call) => {
        if (!call.url.endsWith('/reservar')) return undefined
        reserves++
        return reserves > 10
          ? Response.json({ error: { code: 'SCHOOL_LESSON_FILE_INVALID' } }, { status: 409 })
          : Response.json(
              { error: { code: 'CREATION_STALE_BASE' }, details: { currentRevision } },
              { status: 409 },
            )
      })
      return () => reserves
    }
    const attempt = async (cloud: ReturnType<typeof cloudWith>['cloud']) => {
      try {
        await cloud.molda?.confirm(BLOCK, 3000)
        return null
      } catch (caught) {
        return caught
      }
    }

    const server = fakeServer(),
      { cloud, marks } = cloudWith(server)
    server.setRevision(3)
    const reserves = stale(server, 3)
    let conflicts = 0
    cloud.molda?.enqueue(BLOCK, molda(1000), async () => {
      conflicts++
      return undefined
    })
    expect(await attempt(cloud)).not.toBeNull()
    expect(reserves()).toBe(3)
    expect(conflicts).toBe(3)
    expect(cloud.molda?.getState(BLOCK).status).toBe('error')
    expect(marks.molda.revision(BLOCK)).toBe(3)
    // Nada é apagado: o trabalho continua no tablet.
    expect(server.calls.some((call) => call.method === 'DELETE')).toBe(false)

    for (const [currentRevision, peeked] of [
      ['x', 0],
      [-1, 0],
      [undefined, 0],
      [3, 2.5],
    ] as const) {
      const other = fakeServer(),
        next = cloudWith(other)
      other.setRevision(peeked)
      const count = stale(other, currentRevision)
      next.cloud.molda?.enqueue(BLOCK, molda(1000))
      expect(await attempt(next.cloud)).not.toBeNull()
      expect(count()).toBe(1)
      expect(next.marks.molda.revision(BLOCK)).toBeUndefined()
      expect(next.cloud.molda?.getState(BLOCK).status).toBe('error')
    }
  })

  test('revisão do C2: as marcas de sincronia ficam na memória da sessão do crachá, nunca no tablet', async () => {
    const saved = new Map<string, string>()
    const storage = {
      get length() {
        return saved.size
      },
      key: (index: number) => [...saved.keys()][index] ?? null,
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        saved.set(key, String(value))
      },
      removeItem: (key: string) => {
        saved.delete(key)
      },
      clear: () => saved.clear(),
    }
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
    try {
      const server = fakeServer()
      const open = (sessionId: string, lessonId = LESSON) =>
        createSchoolLessonDraftCloud({
          lessonId,
          sessionId,
          fetch: server.fetch,
          gzip: async (text) => new Uint8Array(gzipSync(text)),
          gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
          idleMs: 0,
          retryMs: [0, 0],
        })
      const first = open(SESSION)
      first.molda?.enqueue(BLOCK, molda(1000))
      await first.molda?.confirm(BLOCK, 5000)
      expect(first.molda?.mark(BLOCK)).toEqual({ revision: 1, updatedAt: 1000 })
      // Nada do aluno fica no armazenamento do tablet compartilhado.
      expect([...saved.keys()]).toEqual([])
      // A mesma sessão em outra aula (nuvem nova) parte da revisão confirmada.
      expect(open(SESSION, randomUUID()).molda?.mark(BLOCK)).toEqual({
        revision: 1,
        updatedAt: 1000,
      })
      // O próximo aluno (outra sessão) começa do zero, e a sessão anterior não volta.
      expect(open(randomUUID()).molda?.mark(BLOCK)).toBeNull()
      expect(open(SESSION).molda?.mark(BLOCK)).toBeNull()
      expect([...saved.keys()]).toEqual([])
    } finally {
      if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
      else delete (globalThis as { localStorage?: unknown }).localStorage
    }
  })

  test('revisão do C2: `unsaved` diz se algum rascunho ainda não chegou à nuvem (o "Sair" do tablet)', async () => {
    const server = fakeServer(),
      { cloud } = cloudWith(server)
    expect(cloud.unsaved()).toBe(false)
    cloud.molda?.enqueue(BLOCK, molda(1000))
    expect(cloud.unsaved()).toBe(true)
    await cloud.molda?.confirm(BLOCK, 5000)
    expect(cloud.unsaved()).toBe(false)
    // Recusado pelo servidor: o trabalho continua no tablet e conta como não salvo.
    server.answer((call) =>
      call.url.endsWith('/reservar')
        ? Response.json({ error: { code: 'SCHOOL_SEAT_REQUIRED' } }, { status: 403 })
        : undefined,
    )
    cloud.molda?.enqueue(BLOCK, molda(2000))
    await cloud.molda?.confirm(BLOCK, 5000).catch(() => {})
    expect(cloud.molda?.getState(BLOCK).status).toBe('error')
    expect(cloud.unsaved()).toBe(true)
  })
})

describe('virada, lote V6 (revisão): a fila do tablet não fica presa', () => {
  test('um confirm no meio da espera de uma nova tentativa não trava a fila: a subida acontece', async () => {
    const server = fakeServer()
    let failures = 1
    server.answer((call) => {
      if (call.url.endsWith('/reservar') && failures > 0) {
        failures -= 1
        return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }
      return undefined
    })
    const marks = {
      studio: createMemorySyncedMarks(),
      pinta: createMemorySyncedMarks(),
      molda: createMemorySyncedMarks(),
    }
    const cloud = createSchoolLessonDraftCloud({
      lessonId: LESSON,
      sessionId: SESSION,
      fetch: server.fetch,
      marks,
      gzip: async (text) => new Uint8Array(gzipSync(text)),
      gunzip: async (bytes) => gunzipSync(bytes).toString('utf8'),
      idleMs: 0,
      // A nova tentativa espera 300 ms: o confirm chega no meio da espera.
      retryMs: [300],
    })
    cloud.molda?.enqueue(BLOCK, molda(1000))
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(cloud.molda?.getState(BLOCK).status).toBe('saving')
    // Antes da correção, este confirm deixava `running` preso e a nova tentativa nunca rodava.
    await cloud.molda?.confirm(BLOCK, 3000)
    expect(server.calls.filter((call) => call.url.endsWith('/reservar'))).toHaveLength(2)
    expect(marks.molda.revision(BLOCK)).toBe(1)
    expect(cloud.molda?.getState(BLOCK)).toEqual({ status: 'saved', message: null })
    await cloud.dispose()
  })
})

test('Pensa envia o quadro v1 pelo protocolo da aula, com revisão e fingerprint', async () => {
  const server = fakeServer(),
    { cloud } = cloudWith(server)
  const document = emptyPensaBoard(),
    fingerprint = await pensaContentFingerprint(document)
  expect(cloud.pensa).toBeDefined()
  cloud.pensa!.enqueue(BLOCK, async () => ({
    document,
    name: document.title,
    kind: 'board',
    updatedAt: 1000,
    fingerprint,
    formatVersion: 1,
  }))
  await cloud.pensa!.confirm(BLOCK, 5000)
  const reserve = server.calls.find((call) => call.url.endsWith('/reservar'))
  const request = LessonCreationRequestSchema.parse(reserve?.body)
  expect(request).toMatchObject({
    tool: 'lesson-pensa',
    baseRevision: 0,
    formatVersion: 1,
    kind: 'board',
    encoding: { kind: 'pensa_board_document' },
    parts: [],
  })
  const put = server.calls.find((call) => call.method === 'PUT')
  expect(JSON.parse(gunzipSync(put!.body as Uint8Array).toString('utf8'))).toEqual(document)
  expect(reserve?.headers['x-sz-session']).toBe(SESSION)
  expect(cloud.pensa!.getState(BLOCK).status).toBe('saved')
  await cloud.dispose()
})
