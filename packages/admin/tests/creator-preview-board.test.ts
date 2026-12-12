import { expect, test } from 'bun:test'
import {
  emptyPensaBoard,
  PensaBoardListSchema,
  PensaBoardSaveResultSchema,
} from '@sistemazero/core/pensa'
import { createPreviewBoardTransport } from '../src/lib/creator-preview-board'

test('prévia guarda, reabre e repete confirmações sem compartilhar dados entre sessões', async () => {
  const first = createPreviewBoardTransport(),
    second = createPreviewBoardTransport()
  const id = crypto.randomUUID()
  const input = { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
  const saved = PensaBoardSaveResultSchema.parse(
    await first.request(`/boards/${id}`, { method: 'PUT', body: input }),
  )
  expect(saved.board.revision).toBe(1)
  expect(await first.request(`/boards/${id}`, { method: 'PUT', body: input })).toEqual(saved)
  expect(PensaBoardListSchema.parse(await first.request('/boards'))).toHaveLength(1)
  expect(await second.request('/boards')).toEqual([])
  const conflict = PensaBoardSaveResultSchema.parse(
    await first.request(`/boards/${id}`, {
      method: 'PUT',
      body: { ...input, requestId: crypto.randomUUID() },
    }),
  )
  expect(conflict.conflict).toBe(true)
  expect(await first.request(`/boards/${id}`)).toEqual(saved.board)
  await first.request(`/boards/${id}`, { method: 'DELETE' })
  expect(await first.request('/boards')).toEqual([])
  await expect(first.request('/help', { method: 'POST' })).rejects.toThrow('indisponível')
})

test('modelo editorial inicia em memória e não é alterado ao editar sua prévia', async () => {
  const id = crypto.randomUUID(),
    document = { ...emptyPensaBoard(), title: 'Modelo' }
  const transport = createPreviewBoardTransport({ id, document })
  const changed = { ...document, title: 'Rascunho temporário' }
  const saved = PensaBoardSaveResultSchema.parse(
    await transport.request(`/boards/${id}`, {
      method: 'PUT',
      body: { requestId: crypto.randomUUID(), baseRevision: 1, document: changed },
    }),
  )
  expect(saved.board.document.title).toBe('Rascunho temporário')
  expect(document.title).toBe('Modelo')
  expect(await createPreviewBoardTransport().request('/boards')).toEqual([])
})
