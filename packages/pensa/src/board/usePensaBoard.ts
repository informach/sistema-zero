import {
  emptyPensaBoard,
  type PensaBoardCursor,
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  PensaBoardHistorySchema,
  PensaBoardListSchema,
  PensaBoardPageSchema,
  type PensaBoardSave,
  PensaBoardSaveResultSchema,
  type PensaBoardView,
  PensaBoardViewSchema,
} from '@sistemazero/core/pensa'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PensaTransport } from '../core/types'

/** One mounted identity, one serialized save. Failed attempts retain their exact request ID. */
export function usePensaBoard(
  transport: PensaTransport,
  readOnly: boolean,
  initialId?: string | null,
  singleBoard = false,
  paginated = false,
) {
  const [items, setItems] = useState<ReturnType<typeof PensaBoardListSchema.parse>>([])
  const [nextCursor, setNextCursor] = useState<PensaBoardCursor | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const pageLock = useRef(false)
  const seenPages = useRef(new Set<string>())
  const [board, setBoard] = useState<{
    id: string
    document: PensaBoardDocument
    revision: number
  } | null>(null)
  const [confirmed, setConfirmed] = useState<string | null>(null)
  const confirmedRef = useRef<string | null>(null)
  const finishing = useRef<Promise<void> | null>(null)
  const confirmDocument = useCallback((value: string | null) => {
    confirmedRef.current = value
    setConfirmed(value)
  }, [])
  const [undo, setUndo] = useState<PensaBoardDocument[]>([]),
    [redo, setRedo] = useState<PensaBoardDocument[]>([])
  const [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<PensaBoardView | null>(null)
  const pending = useRef<{ id: string; input: PensaBoardSave } | null>(null),
    active = useRef(true),
    lock = useRef(false),
    current = useRef(board)
  current.current = board
  const refresh = useCallback(async () => {
    if (singleBoard) return
    if (paginated) {
      const page = PensaBoardPageSchema.parse(await transport.request('/boards?page=1&limit=24'))
      if (active.current) {
        seenPages.current = new Set(page.nextCursor ? [JSON.stringify(page.nextCursor)] : [])
        setItems(page.items)
        setNextCursor(page.nextCursor)
      }
    } else {
      const rows = PensaBoardListSchema.parse(await transport.request('/boards'))
      if (active.current) setItems(rows)
    }
  }, [transport, singleBoard, paginated])
  async function loadMore() {
    if (!paginated || !nextCursor || pageLock.current || !active.current) return
    pageLock.current = true
    setLoadingMore(true)
    setError(null)
    try {
      const query = new URLSearchParams({
        page: '1',
        limit: '24',
        after: JSON.stringify(nextCursor),
      })
      const page = PensaBoardPageSchema.parse(await transport.request(`/boards?${query}`))
      if (!active.current) return
      if (page.nextCursor && seenPages.current.has(JSON.stringify(page.nextCursor)))
        throw Error('O acervo repetiu a posição da página.')
      if (page.nextCursor) seenPages.current.add(JSON.stringify(page.nextCursor))
      setItems((previous) => [
        ...new Map([...previous, ...page.items].map((item) => [item.id, item])).values(),
      ])
      setNextCursor(page.nextCursor)
    } catch {
      if (active.current) setError('Não foi possível carregar outros quadros. Tente novamente.')
    } finally {
      pageLock.current = false
      if (active.current) setLoadingMore(false)
    }
  }
  useEffect(() => {
    active.current = true
    let mounted = true
    void (async () => {
      try {
        await refresh()
        if (initialId) {
          const found = PensaBoardViewSchema.parse(await transport.request(`/boards/${initialId}`))
          if (mounted) {
            setBoard(found)
            confirmDocument(JSON.stringify(found.document))
          }
        }
      } catch {
        if (mounted) setError('O quadro não abriu agora. Tente novamente.')
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
      active.current = false
    }
  }, [transport, refresh, initialId, confirmDocument])
  const dirty = board !== null && JSON.stringify(board.document) !== confirmed
  useEffect(() => {
    if (!dirty) return
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty])
  const save = useCallback(async () => {
    if (lock.current) {
      await finishing.current
      if (lock.current || !active.current) return
      const latest = current.current
      return latest && JSON.stringify(latest.document) === confirmedRef.current ? latest : undefined
    }
    const selected = current.current
    if (!selected || readOnly || lock.current || conflict) return
    const attempt = pending.current ?? {
      id: selected.id,
      input: {
        requestId: crypto.randomUUID(),
        baseRevision: selected.revision,
        document: structuredClone(selected.document),
      },
    }
    pending.current = attempt
    lock.current = true
    let finish: () => void = () => {}
    finishing.current = new Promise<void>((resolve) => {
      finish = resolve
    })
    setBusy(true)
    setError(null)
    try {
      const result = PensaBoardSaveResultSchema.parse(
        await transport.request(`/boards/${attempt.id}`, { method: 'PUT', body: attempt.input }),
      )
      if (!active.current || current.current?.id !== attempt.id) return
      pending.current = null
      if (result.conflict) {
        setConflict(result.board)
        return
      }
      setBoard(result.board)
      current.current = result.board
      confirmDocument(JSON.stringify(result.board.document))
      await refresh().catch(() => {})
      return result.board
    } catch {
      if (active.current)
        setError(
          'Não foi possível confirmar a gravação. A edição continua nesta janela. Tente guardar de novo antes de sair.',
        )
    } finally {
      lock.current = false
      if (active.current) setBusy(false)
      finish()
    }
  }, [transport, readOnly, conflict, refresh, confirmDocument])
  useEffect(() => {
    if (!board || !dirty || readOnly || busy || error || conflict) return
    const timer = setTimeout(() => void save(), 700)
    return () => clearTimeout(timer)
  }, [board, dirty, readOnly, busy, error, conflict, save])
  function change(next: PensaBoardDocument) {
    if (readOnly || lock.current || pending.current || conflict || !board) return
    const checked = PensaBoardDocumentSchema.safeParse(next)
    if (!checked.success) {
      setError('Este quadro ficou grande. Reduza uma imagem ou alguns registros.')
      return
    }
    setError(null)
    setUndo((stack) => [...stack.slice(-19), board.document])
    setRedo([])
    setBoard({ ...board, document: checked.data })
  }
  async function open(id: string) {
    if (dirty || lock.current || (singleBoard && id !== initialId)) return
    setLoading(true)
    setError(null)
    try {
      const found = PensaBoardViewSchema.parse(await transport.request(`/boards/${id}`))
      if (!active.current) return
      setBoard(found)
      confirmDocument(JSON.stringify(found.document))
      setUndo([])
      setRedo([])
    } catch {
      if (active.current) setError('Não foi possível abrir este quadro.')
    } finally {
      if (active.current) setLoading(false)
    }
  }
  function create(document: PensaBoardDocument = emptyPensaBoard()) {
    if (singleBoard || readOnly || dirty || lock.current) return
    setError(null)
    setBoard({
      id: crypto.randomUUID(),
      revision: 0,
      document: PensaBoardDocumentSchema.parse(document),
    })
    confirmDocument(null)
    setUndo([])
    setRedo([])
  }
  function back() {
    if (singleBoard || dirty || lock.current) return
    setBoard(null)
    setUndo([])
    setRedo([])
    setError(null)
    void refresh().catch(() => setError('Não foi possível atualizar a lista.'))
  }
  function travel(direction: 'undo' | 'redo') {
    if (!board || readOnly || lock.current || pending.current || conflict) return
    const stack = direction === 'undo' ? undo : redo,
      doc = stack.at(-1)
    if (!doc) return
    if (direction === 'undo') {
      setUndo(stack.slice(0, -1))
      setRedo((old) => [...old, board.document])
    } else {
      setRedo(stack.slice(0, -1))
      setUndo((old) => [...old, board.document])
    }
    setBoard({ ...board, document: doc })
  }
  async function history() {
    if (!board) return []
    return PensaBoardHistorySchema.parse(await transport.request(`/boards/${board.id}/versions`))
  }
  async function version(revision: number) {
    if (!board) throw Error('Quadro ausente')
    return PensaBoardViewSchema.parse(
      await transport.request(`/boards/${board.id}/versions/${revision}`),
    )
  }
  async function remove() {
    if (singleBoard || !board || readOnly || lock.current || dirty) return
    lock.current = true
    setBusy(true)
    try {
      await transport.request(`/boards/${board.id}`, { method: 'DELETE' })
      if (active.current) {
        setBoard(null)
        await refresh()
      }
    } catch {
      if (active.current) setError('Não foi possível apagar o quadro.')
    } finally {
      lock.current = false
      if (active.current) setBusy(false)
    }
  }
  function resolveConflict(keepLocal: boolean) {
    if (!conflict || !board) return
    const doc = keepLocal ? board.document : conflict.document
    setBoard({ ...conflict, document: doc })
    confirmDocument(JSON.stringify(conflict.document))
    setConflict(null)
    setUndo([])
    setRedo([])
  }
  return {
    items,
    nextCursor,
    loadingMore,
    loadMore,
    board,
    dirty,
    busy,
    loading,
    error,
    conflict,
    canUndo: undo.length > 0,
    canRedo: redo.length > 0,
    blocked: readOnly || busy || pending.current !== null || conflict !== null,
    change,
    create,
    open,
    back,
    save,
    async flush() {
      await finishing.current
      const latest = current.current
      if (!latest || conflict) return null
      if (JSON.stringify(latest.document) === confirmedRef.current) return latest.document
      const saved = await save()
      return saved?.document ?? null
    },
    travel,
    history,
    version,
    remove,
    resolveConflict,
    refresh,
  }
}
