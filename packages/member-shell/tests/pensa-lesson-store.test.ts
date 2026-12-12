import { expect, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { IDBFactory } from 'fake-indexeddb'
import { createPensaLessonStore } from '../src/lib/pensa-lesson-store'

test('duas abas usam CAS e a repetição conserva a mesma revisão', async () => {
  const options = {
    viewerId: 'aluno',
    lessonId: 'aula',
    blockId: crypto.randomUUID(),
    indexedDB: new IDBFactory(),
    now: () => 1000,
  }
  const first = createPensaLessonStore(options),
    second = createPensaLessonStore(options)
  const initial = await first.seed(emptyPensaBoard())
  const command = {
    requestId: crypto.randomUUID(),
    baseRevision: initial.board.revision,
    document: { ...emptyPensaBoard(), title: 'Minha ideia mudou' },
  }
  const written = await first.save(command)
  expect(written.conflict).toBe(false)
  expect(await second.save(command)).toEqual(written)
  const conflict = await second.save({
    ...command,
    requestId: crypto.randomUUID(),
    document: { ...command.document, title: 'Outra ideia' },
  })
  expect(conflict).toEqual({ conflict: true, board: written.board })
  expect((await first.read())?.board.document.title).toBe(command.document.title)
  expect(Date.parse(written.board.updatedAt)).toBeGreaterThan(Date.parse(initial.board.updatedAt))
  expect((await first.seed(emptyPensaBoard())).board).toEqual(written.board)
  await first.close()
  await second.close()
})

test('o mesmo bloco em outro aluno ou outra aula não compartilha o rascunho', async () => {
  const options = {
    viewerId: 'aluno-a',
    lessonId: 'aula-a',
    blockId: crypto.randomUUID(),
    indexedDB: new IDBFactory(),
  }
  const first = createPensaLessonStore(options)
  const second = createPensaLessonStore({ ...options, viewerId: 'aluno-b' })
  const otherLesson = createPensaLessonStore({ ...options, lessonId: 'aula-b' })
  await first.seed(emptyPensaBoard())
  await first.backup({ ...emptyPensaBoard(), title: 'Uma versão preservada' })
  expect(await second.read()).toBeNull()
  expect(await second.other()).toBeNull()
  expect(await otherLesson.read()).toBeNull()
  expect((await first.other())?.title).toBe('Uma versão preservada')
  await first.close()
  await second.close()
  await otherLesson.close()
})

test('pedido divergente e documento inválido não substituem a versão salva', async () => {
  const store = createPensaLessonStore({
    viewerId: 'a',
    lessonId: 'b',
    blockId: crypto.randomUUID(),
    indexedDB: new IDBFactory(),
  })
  await store.seed(emptyPensaBoard())
  const command = { requestId: crypto.randomUUID(), baseRevision: 1, document: emptyPensaBoard() }
  await store.save(command)
  await expect(
    store.save({ ...command, document: { ...command.document, title: 'Divergente' } }),
  ).rejects.toThrow()
  await expect(
    store.save({
      ...command,
      requestId: crypto.randomUUID(),
      document: { ...command.document, title: '' },
    }),
  ).rejects.toThrow()
  expect((await store.read())?.board.document.title).toBe('Minha ideia')
  await store.close()
})
