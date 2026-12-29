import { canonicalJson } from '@sistemazero/core/creations'
import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  type PensaBoardSave,
  type PensaBoardSaveResult,
  PensaBoardSaveSchema,
  type PensaBoardView,
  PensaBoardViewSchema,
} from '@sistemazero/core/pensa'
import { LessonDraftOutdatedError } from './lesson-draft-cloud'

export interface StoredPensaLesson {
  board: PensaBoardView
  history: PensaBoardView[]
  lastRequest: { id: string; input: string } | null
}

/** Um banco por sujeito/aula/bloco. CAS e recibo local são gravados na mesma transação. */
export function createPensaLessonStore(input: {
  viewerId: string
  lessonId: string
  blockId: string
  indexedDB?: IDBFactory
  now?: () => number
}) {
  if (!input.viewerId || !input.lessonId || !input.blockId) throw Error('Contexto da aula ausente')
  const name = `sz-pensa-lesson-v1:${input.viewerId}:${input.lessonId}:${input.blockId}`
  const now = input.now ?? Date.now
  let connection: Promise<IDBDatabase> | null = null
  let detached = false
  function connect() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = (input.indexedDB ?? indexedDB).open(name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('drafts')
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close()
        resolve(request.result)
      }
      request.onerror = () => {
        connection = null
        reject(request.error)
      }
      request.onblocked = () => {
        connection = null
        reject(Error('Feche a outra janela para abrir este quadro.'))
      }
    })
  }
  function open() {
    if (detached) return connect()
    connection ??= connect()
    return connection
  }
  async function readValue<T>(key: string): Promise<T | null> {
    const database = await open()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('drafts', 'readonly')
      const request = transaction.objectStore('drafts').get(key)
      transaction.oncomplete = () => {
        if (detached) database.close()
        resolve((request.result as T | undefined) ?? null)
      }
      transaction.onabort = () => {
        if (detached) database.close()
        reject(transaction.error ?? Error('Não foi possível ler o quadro.'))
      }
    })
  }
  async function update<T>(
    key: string,
    work: (previous: unknown) => { value?: unknown; result: T },
  ): Promise<T> {
    const database = await open()
    return new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('drafts', 'readwrite')
      const store = transaction.objectStore('drafts')
      const request = store.get(key)
      let result: T
      let failure: unknown
      request.onsuccess = () => {
        try {
          const changed = work(request.result)
          result = changed.result
          if (changed.value !== undefined) store.put(changed.value, key)
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
      transaction.oncomplete = () => {
        if (detached) database.close()
        resolve(result)
      }
      transaction.onabort = () => {
        if (detached) database.close()
        reject(failure ?? transaction.error ?? Error('O quadro não foi salvo.'))
      }
    })
  }
  const read = async () => {
    const row = await readValue<StoredPensaLesson>('current')
    if (row) {
      const version: unknown = row.board?.document?.version
      if (typeof version === 'number' && version > 1) throw new LessonDraftOutdatedError()
      PensaBoardViewSchema.parse(row.board)
    }
    return row
  }
  return {
    read,
    async seed(document: PensaBoardDocument): Promise<StoredPensaLesson> {
      const checked = PensaBoardDocumentSchema.parse(document)
      return update('current', (previous) => {
        if (previous) return { result: previous as StoredPensaLesson }
        const board = {
          id: input.blockId,
          document: checked,
          revision: 1,
          updatedAt: new Date(now()).toISOString(),
        }
        const value = { board, history: [board], lastRequest: null }
        return { value, result: value }
      })
    },
    async save(command: PensaBoardSave): Promise<PensaBoardSaveResult> {
      const checked = PensaBoardSaveSchema.parse(command)
      const serialized = canonicalJson(checked)
      return update<PensaBoardSaveResult>('current', (previous) => {
        const row = previous as StoredPensaLesson | undefined
        if (!row) throw Error('Abra o quadro antes de guardar.')
        PensaBoardViewSchema.parse(row.board)
        if (row.lastRequest?.id === checked.requestId) {
          if (row.lastRequest.input !== serialized) throw Error('Pedido de gravação divergente.')
          return { result: { conflict: false, board: row.board } }
        }
        if (row.board.revision !== checked.baseRevision)
          return { result: { conflict: true, board: row.board } }
        const board: PensaBoardView = {
          id: input.blockId,
          document: checked.document,
          revision: row.board.revision + 1,
          updatedAt: new Date(Math.max(now(), Date.parse(row.board.updatedAt) + 1)).toISOString(),
        }
        const value: StoredPensaLesson = {
          board,
          history: [...row.history, board].slice(-20),
          lastRequest: { id: checked.requestId, input: serialized },
        }
        return { value, result: { conflict: false, board } }
      })
    },
    async backup(document: unknown) {
      const checked = PensaBoardDocumentSchema.parse(document)
      await update('other', () => ({ value: checked, result: undefined }))
    },
    async other(): Promise<PensaBoardDocument | null> {
      const other = await readValue<unknown>('other')
      return other ? PensaBoardDocumentSchema.parse(other) : null
    },
    async close() {
      detached = true
      ;(await connection)?.close()
      connection = null
    },
  }
}

export type PensaLessonStore = ReturnType<typeof createPensaLessonStore>
