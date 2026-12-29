import { expect, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { IDBFactory } from 'fake-indexeddb'
import type {
  LessonDraftChannel,
  LessonDraftRemote,
  LessonDraftUpload,
} from '../src/lib/lesson-draft-cloud'
import {
  createPensaLessonTransport,
  pensaDraftUpload,
  preparePensaLessonDraft,
} from '../src/lib/pensa-lesson-draft'
import { createPensaLessonStore } from '../src/lib/pensa-lesson-store'

function channelFixture(remote: LessonDraftRemote | null = null) {
  let mark: { revision: number; updatedAt: number } | null = null
  let producer: (() => Promise<LessonDraftUpload | null>) | null = null
  let conflict: Parameters<LessonDraftChannel['enqueue']>[2]
  const channel: LessonDraftChannel = {
    supported: true,
    mark: () => mark,
    setMark: (_id, value) => {
      mark = value
    },
    peek: async () => remote,
    enqueue: (_id, produce, onConflict) => {
      producer = produce
      conflict = onConflict
    },
    flush: async () => {},
    confirm: async () => {},
    getState: () => ({ status: 'idle', message: null }),
    subscribe: () => () => {},
  }
  return {
    channel,
    produced: async () => producer?.(),
    collide: async (value: LessonDraftRemote) => conflict?.(value, { firstContact: false }),
  }
}
const storeFor = () =>
  createPensaLessonStore({
    viewerId: 'a',
    lessonId: 'b',
    blockId: crypto.randomUUID(),
    indexedDB: new IDBFactory(),
  })

test('primeira entrada usa o modelo; novo modelo editorial não apaga trabalho retomado', async () => {
  const store = storeFor()
  const initial = { ...emptyPensaBoard(), title: 'Começo preparado' }
  const input = {
    store,
    channel: null,
    blockId: 'bloco',
    initialBoard: initial,
    submission: null,
    readSubmission: async () => null,
  }
  await preparePensaLessonDraft(input)
  expect((await store.read())?.board.document).toEqual(initial)
  const transport = createPensaLessonTransport({
    store,
    channel: null,
    blockId: (await store.read())!.board.id,
    readOnly: false,
  })
  await transport.request(`/boards/${(await store.read())!.board.id}`, {
    method: 'PUT',
    body: {
      requestId: crypto.randomUUID(),
      baseRevision: 1,
      document: { ...initial, title: 'Minha continuação' },
    },
  })
  await preparePensaLessonDraft({
    ...input,
    initialBoard: { ...initial, title: 'Modelo editorial novo' },
  })
  expect((await store.read())?.board.document.title).toBe('Minha continuação')
  await store.close()
})

test('outro computador atualizado abre a cópia da conta e reconhece sua revisão', async () => {
  const store = storeFor(),
    document = { ...emptyPensaBoard(), title: 'Trabalho em outro computador' }
  const remote: LessonDraftRemote = {
    revision: 7,
    syncedAt: Date.now(),
    serverNow: Date.now(),
    fingerprint: 'v1:remoto',
    formatVersion: 1,
    load: async () => document,
  }
  const f = channelFixture(remote)
  await preparePensaLessonDraft({
    store,
    channel: f.channel,
    blockId: 'bloco',
    initialBoard: emptyPensaBoard(),
    submission: null,
    readSubmission: async () => null,
  })
  expect((await store.read())?.board.document).toEqual(document)
  expect(f.channel.mark('bloco')?.revision).toBe(7)
  expect((await pensaDraftUpload(store)).formatVersion).toBe(1)
  await store.close()
})

test('conflito conserva a cópia remota em Outra versão e produz o quadro local atual', async () => {
  const store = storeFor(),
    row = await store.seed(emptyPensaBoard()),
    f = channelFixture()
  const transport = createPensaLessonTransport({
    store,
    channel: f.channel,
    blockId: row.board.id,
    readOnly: false,
  })
  await transport.request(`/boards/${row.board.id}`, {
    method: 'PUT',
    body: {
      requestId: crypto.randomUUID(),
      baseRevision: 1,
      document: { ...emptyPensaBoard(), title: 'Minha edição' },
    },
  })
  const other = { ...emptyPensaBoard(), title: 'Outra janela' }
  await f.collide({
    revision: 9,
    syncedAt: Date.now(),
    serverNow: Date.now(),
    fingerprint: null,
    load: async () => other,
  })
  expect((await store.other())?.title).toBe('Outra janela')
  expect((await f.produced())?.name).toBe('Minha edição')
  await transport.swapOther()
  expect((await store.read())?.board.document.title).toBe('Outra janela')
  expect((await store.other())?.title).toBe('Minha edição')
  await expect(transport.request('/boards')).rejects.toThrow()
  await expect(transport.request(`/boards/${crypto.randomUUID()}`)).rejects.toThrow()
  await store.close()
})

test('falha de leitura da conta não cria um quadro vazio em cima de trabalho desconhecido', async () => {
  const store = storeFor(),
    f = channelFixture()
  f.channel.peek = async () => {
    throw Error('offline')
  }
  await expect(
    preparePensaLessonDraft({
      store,
      channel: f.channel,
      blockId: 'bloco',
      initialBoard: null,
      submission: null,
      readSubmission: async () => null,
    }),
  ).rejects.toThrow()
  expect(await store.read()).toBeNull()
  await store.close()
})

test('troca de sessão não usa o quadro local como substituto da autorização', async () => {
  const store = storeFor(),
    f = channelFixture()
  await store.seed(emptyPensaBoard())
  f.channel.peek = async () => {
    throw { status: 409, code: 'VIEWER_CHANGED' }
  }
  await expect(
    preparePensaLessonDraft({
      store,
      channel: f.channel,
      blockId: 'bloco',
      initialBoard: null,
      submission: null,
      readSubmission: async () => null,
    }),
  ).rejects.toMatchObject({ code: 'VIEWER_CHANGED' })
  expect((await store.read())?.board.document.title).toBe('Minha ideia')
  await store.close()
})
