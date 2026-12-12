import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAdultLessonDraftScope } from '../src/lib/adult-lesson-draft-scope'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import type { LessonDraftChannel, LessonDraftRemote } from '../src/lib/lesson-draft-cloud'
import type { createLessonDraftCloud } from '../src/lib/lesson-draft-transport'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function fixture(selectedProfileId?: string) {
  const marks = createMemorySyncedMarks()
  const read = deferred<LessonDraftRemote | null>()
  const confirmation = deferred<void>()
  const flushing = deferred<void>()
  let configuration!: Parameters<typeof createLessonDraftCloud>[0]
  let disposalCount = 0
  let conflict: Parameters<LessonDraftChannel['enqueue']>[2]
  const channel: LessonDraftChannel = {
    supported: true,
    mark: (id) => {
      const revision = marks.revision(id)
      const updatedAt = marks.get(id)
      return revision === undefined || updatedAt === undefined ? null : { revision, updatedAt }
    },
    setMark: (id, mark) => configuration.marks?.studio?.set(id, mark.updatedAt, mark.revision),
    peek: () => read.promise,
    enqueue: (_id, _produce, onConflict) => {
      conflict = onConflict
    },
    flush: async () => {},
    confirm: () => confirmation.promise,
    getState: () => ({ status: 'saved', message: null }),
    subscribe: () => () => {},
  }
  const createCloud: typeof createLessonDraftCloud = (config) => {
    configuration = config
    return {
      studio: channel,
      pinta: channel,
      molda: channel,
      registerEditor: () => () => {},
      isSaving: () => false,
      subscribeSaving: () => () => {},
      withSavedDrafts: async (_id, action) => {
        await confirmation.promise
        return action()
      },
      flushAll: async () => {},
      dispose: () => {
        disposalCount++
        return flushing.promise
      },
    }
  }
  const requests: Headers[] = []
  const input: Parameters<typeof createAdultLessonDraftScope>[0] = {
    viewerId: 'adult-A',
    sessionId: 'sid-A',
    lessonId: 'lesson-A',
    selectedProfileId,
    marks: { studio: marks, pinta: marks, molda: marks },
    createCloud,
    fetch: async (_input, init) => {
      requests.push(new Headers(init?.headers))
      return new Response()
    },
  }
  const scope = createAdultLessonDraftScope(input)
  return {
    scope,
    input,
    marks,
    read,
    confirmation,
    flushing,
    requests,
    configuration: () => configuration,
    conflict: () => conflict,
    disposalCount: () => disposalCount,
  }
}

test('o flush conserva conta, SID e perfil originais mesmo se o objeto de opções mudar', async () => {
  const profileId = randomUUID(),
    f = fixture(profileId)
  f.input.viewerId = 'adult-B'
  f.input.sessionId = 'sid-B'
  f.input.selectedProfileId = randomUUID()
  f.input.lessonId = 'lesson-B'
  const closing = f.scope.close()
  const send = f.configuration().fetch
  if (!send) throw new Error('Expected the captured document transport')
  await send('/api/creations/lesson-molda/upload')
  await expect(
    send(`/api/creations/lesson-molda/upload?perfilDeEstudo=${randomUUID()}`),
  ).rejects.toMatchObject({ code: 'VIEWER_MISMATCH' })
  await send('https://storage.example/put')
  expect(f.requests[0]?.get('x-sz-viewer')).toBe('adult-A')
  expect(f.requests[0]?.get('x-sz-session')).toBe('sid-A')
  expect(f.requests[0]?.get('x-learning-profile-id')).toBe(profileId)
  expect(f.requests[1]?.has('x-learning-profile-id')).toBe(false)
  expect(f.configuration().selectedProfileId).toBe(profileId)
  f.flushing.resolve()
  await closing
})

test('o flush da conta não adota intenção de perfil adicionada em cabeçalho ou URL', async () => {
  const f = fixture(),
    send = f.configuration().fetch
  if (!send) throw new Error('Expected the account document transport')
  await send('/api/creations/lesson-molda/upload', {
    headers: { 'x-learning-profile-id': randomUUID() },
  })
  expect(f.requests[0]?.get('x-learning-profile-id')).toBeNull()
  await expect(
    send(`/api/creations/lesson-molda/upload?perfilDeEstudo=${randomUUID()}`),
  ).rejects.toMatchObject({ code: 'VIEWER_MISMATCH' })
  expect(f.requests).toHaveLength(1)
  f.flushing.resolve()
  await f.scope.close()
})

const remote: LessonDraftRemote = {
  revision: 1,
  syncedAt: 1,
  fingerprint: null,
  serverNow: 1,
  load: async () => ({ old: true }),
}

test('ACK da montagem A não marca salvo depois do fechamento, mesmo que A seja aberto novamente', async () => {
  const old = fixture()
  old.scope.cloud.studio.setMark('block', { revision: 1, updatedAt: 10 })
  const closing = old.scope.close()
  const reopened = fixture()
  reopened.scope.cloud.studio.setMark('block', { revision: 3, updatedAt: 30 })
  old.configuration().marks?.studio?.set('block', 20, 2)
  expect(old.marks.revision('block')).toBe(1)
  expect(reopened.marks.revision('block')).toBe(3)
  expect(old.scope.cloud.studio.getState('block').status).toBe('error')
  expect(() => old.scope.assertCurrent()).toThrow('A sessão mudou')
  old.flushing.resolve()
  await closing
})

test('leitura iniciada antes da troca não entrega um projeto depois dela', async () => {
  const f = fixture()
  const pending = f.scope.cloud.studio.peek('block')
  const closing = f.scope.close()
  f.read.resolve(remote)
  await expect(pending).rejects.toMatchObject({ code: 'VIEWER_MISMATCH' })
  f.flushing.resolve()
  await closing
})

test('download já autorizado não aplica bytes tardios na nova montagem', async () => {
  const f = fixture()
  const bytes = deferred<unknown>()
  f.read.resolve({ ...remote, load: () => bytes.promise })
  const result = await f.scope.cloud.studio.peek('block')
  const pending = result!.load()
  const closing = f.scope.close()
  bytes.resolve({ old: true })
  await expect(pending).rejects.toMatchObject({ code: 'VIEWER_MISMATCH' })
  f.flushing.resolve()
  await closing
})

test('conflito tardio não executa callback que pode substituir o rascunho local', async () => {
  const f = fixture()
  let replaced = false
  f.scope.cloud.studio.enqueue(
    'block',
    async () => null,
    async () => {
      replaced = true
      return undefined
    },
  )
  const closing = f.scope.close()
  await expect(f.conflict()!(remote, { firstContact: false })).rejects.toMatchObject({
    code: 'VIEWER_MISMATCH',
  })
  expect(replaced).toBe(false)
  f.flushing.resolve()
  await closing
})

test('conclusão aguardando salvamento não executa ação após desmontar ou trocar SID', async () => {
  const f = fixture()
  let completed = false
  const pending = f.scope.cloud.withSavedDrafts('lesson-A', async () => {
    completed = true
  })
  const closing = f.scope.close()
  f.confirmation.resolve()
  await expect(pending).rejects.toMatchObject({ code: 'VIEWER_MISMATCH' })
  expect(completed).toBe(false)
  f.flushing.resolve()
  await closing
})

test('flush final usa somente viewer e SID capturados, sem enviar headers privados ao R2', async () => {
  const f = fixture()
  const closing = f.scope.close()
  await f.configuration().fetch!('/api/creations/lesson-studio/upload', {
    headers: { 'x-sz-session': 'sid-B' },
  })
  await f.configuration().fetch!('https://storage.example/put')
  expect(f.requests[0]?.get('x-sz-session')).toBe('sid-A')
  expect(f.requests[0]?.get('x-sz-viewer')).toBe('adult-A')
  expect(f.requests[1]?.has('x-sz-session')).toBe(false)
  expect(f.scope.close()).toBe(closing)
  expect(f.disposalCount()).toBe(1)
  f.flushing.resolve()
  await closing
})

test('virada, lote V6: canonical vai ao transporte de todo sujeito, com a origem da montagem', async () => {
  const seen: Array<{ url: string; session: string | null; viewer: string | null }> = []
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)
    seen.push({
      url: String(input),
      session: headers.get('x-sz-session'),
      viewer: headers.get('x-sz-viewer'),
    })
    return Response.json({ item: null })
  }
  const lessonId = '88888888-8888-4888-8888-888888888888',
    blockId = '99999999-9999-4999-8999-999999999999'
  const marks = {
    studio: createMemorySyncedMarks(),
    pinta: createMemorySyncedMarks(),
    molda: createMemorySyncedMarks(),
  }
  const scope = createAdultLessonDraftScope({
    viewerId: 'viewer-a',
    sessionId: 'sid-a',
    lessonId,
    fetch,
    marks,
    source: 'canonical',
  })
  expect(await scope.cloud.studio.peek(blockId)).toBeNull()
  expect(seen).toEqual([
    {
      url: `/api/criacoes/aulas/${lessonId}/rascunhos/lesson-studio/${blockId}`,
      session: 'sid-a',
      viewer: 'viewer-a',
    },
  ])
  // Fechar é terminal também no canônico.
  await scope.close()
  let refused: unknown = null
  try {
    await scope.cloud.studio.peek(blockId)
  } catch (error) {
    refused = error
  }
  expect((refused as { code?: string } | null)?.code).toBe('VIEWER_MISMATCH')
  expect(seen).toHaveLength(1)
})
