import {
  emptyPensaBoard,
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  PensaBoardHistorySchema,
  PensaBoardListSchema,
  type PensaBoardSave,
  PensaBoardSaveResultSchema,
  type PensaBoardView,
  PensaBoardViewSchema,
} from '@sistemazero/core/pensa'
import { watchCreationGallery } from '@sistemazero/ui/kids/galeria/caixa'
import { nomeLivre } from '@sistemazero/ui/kids/galeria/nomes'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PensaApiError, type PensaTransport } from '../core/types'
import { guardarNaAba, lerDaAba, tirarDaAba } from './rascunho-da-aba'

/** Voltou do quadro e a lista não veio de novo: a que está na tela continua valendo. */
export const LISTA_PARADA = 'Não foi possível atualizar a lista.'

/** One mounted identity, one serialized save. Failed attempts retain their exact request ID. */
export function usePensaBoard(
  transport: PensaTransport,
  readOnly: boolean,
  initialId?: string | null,
  singleBoard = false,
  /**
   * A capa feita no aparelho (galeria da Faísca, 19/12/2026): calculada antes da primeira
   * tentativa de cada gravação e enviada junto (a repetição leva a MESMA). `null` = sem capa.
   */
  coverFor?: (document: PensaBoardDocument) => Promise<string | null>,
  retryWhenOnline = false,
  viewerId?: string,
) {
  const [items, setItems] = useState<ReturnType<typeof PensaBoardListSchema.parse>>([])
  const [board, setBoard] = useState<{
    id: string
    document: PensaBoardDocument
    revision: number
  } | null>(null)
  const [offlineSave, setOfflineSave] = useState(false)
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
  /** A lista já veio pelo menos uma vez. */
  const [listed, setListed] = useState(false)
  /** O endereço pedia um quadro que não existe mais. */
  const [missing, setMissing] = useState(false)
  const copyAttempt = useRef<{ id: string; input: PensaBoardSave } | null>(null)
  const [conflict, setConflict] = useState<PensaBoardView | null>(null)
  const pending = useRef<{ id: string; input: PensaBoardSave; covered?: boolean } | null>(null),
    active = useRef(true),
    lock = useRef(false),
    current = useRef(board)
  current.current = board
  const dono = retryWhenOnline && !readOnly && !singleBoard ? viewerId : undefined
  const [naAba, marcarNaAba] = useState(false)
  const receber = useCallback(
    (found: PensaBoardView) => {
      const confirmado = JSON.stringify(found.document)
      confirmDocument(confirmado)
      const salvo = dono ? lerDaAba(dono, found.id) : null
      if (salvo && JSON.stringify(salvo.document) !== confirmado) {
        setBoard({ ...found, document: salvo.document })
        if (salvo.baseRevision !== found.revision) {
          setConflict(found)
          return
        }
        pending.current = { id: found.id, input: salvo, covered: true }
        marcarNaAba(true)
        setOfflineSave(true)
        setError('A edição desta aba ainda não foi confirmada.')
        return
      }
      if (salvo && dono) tirarDaAba(dono, found.id)
      setBoard(found)
    },
    [dono, confirmDocument],
  )
  const listRequest = useRef(0)
  const refresh = useCallback(async () => {
    if (singleBoard) return
    const request = ++listRequest.current
    const rows = PensaBoardListSchema.parse(await transport.request('/boards'))
    if (!active.current || request !== listRequest.current) return
    setItems((previous) => (JSON.stringify(previous) === JSON.stringify(rows) ? previous : rows))
    setError((previous) => (previous === LISTA_PARADA ? null : previous))
    setListed(true)
  }, [transport, singleBoard])
  useEffect(() => {
    if (singleBoard || readOnly || board || busy || loading || !listed) return
    return watchCreationGallery(async () => {
      if (!lock.current && !current.current) await refresh()
    })
  }, [board, busy, listed, loading, readOnly, refresh, singleBoard])
  useEffect(() => {
    active.current = true
    let mounted = true
    void (async () => {
      try {
        await refresh()
        if (initialId) {
          const found = PensaBoardViewSchema.parse(await transport.request(`/boards/${initialId}`))
          if (mounted) {
            receber(found)
          }
        }
      } catch (cause) {
        if (!mounted) return
        setMissing(cause instanceof PensaApiError && cause.status === 404)
        setError('O quadro não abriu agora. Tente novamente.')
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
      active.current = false
    }
  }, [transport, refresh, initialId, receber])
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
    const attempt: NonNullable<typeof pending.current> = pending.current ?? {
      id: selected.id,
      input: {
        requestId: crypto.randomUUID(),
        baseRevision: selected.revision,
        document: structuredClone(selected.document),
      },
    }
    setOfflineSave(false)
    pending.current = attempt
    lock.current = true
    let finish: () => void = () => {}
    finishing.current = new Promise<void>((resolve) => {
      finish = resolve
    })
    setBusy(true)
    setError(null)
    try {
      if (coverFor && !attempt.covered) {
        attempt.covered = true
        const cover = await coverFor(attempt.input.document).catch(() => null)
        if (cover) attempt.input.cover = cover
      }
      const result = PensaBoardSaveResultSchema.parse(
        await transport.request(`/boards/${attempt.id}`, { method: 'PUT', body: attempt.input }),
      )
      if (!active.current || current.current?.id !== attempt.id) return
      pending.current = null
      marcarNaAba(false)
      if (result.conflict) {
        if (dono && attempt.input.baseRevision > 0) guardarNaAba(dono, attempt.id, attempt.input)
        setConflict(result.board)
        return
      }
      if (dono) tirarDaAba(dono, attempt.id)
      setBoard(result.board)
      current.current = result.board
      confirmDocument(JSON.stringify(result.board.document))
      await refresh().catch(() => {})
      return result.board
    } catch {
      if (active.current) {
        const offline = retryWhenOnline && navigator.onLine === false
        if (offline && dono && attempt.input.baseRevision > 0)
          marcarNaAba(guardarNaAba(dono, attempt.id, attempt.input))
        setOfflineSave(offline)
        setError(
          'Não foi possível confirmar a gravação. A edição continua nesta janela. Tente guardar de novo antes de sair.',
        )
      }
    } finally {
      lock.current = false
      if (active.current) setBusy(false)
      finish()
    }
  }, [transport, readOnly, conflict, refresh, confirmDocument, coverFor, retryWhenOnline, dono])
  const waitingForNetwork =
    offlineSave && retryWhenOnline && !!error && dirty && !readOnly && !conflict
  useEffect(() => {
    if (!waitingForNetwork) return
    // Repete o mesmo pedido e a mesma revisão. Um conflito ainda exige a escolha do autor.
    const retry = () => {
      if (active.current && pending.current && pending.current.id === current.current?.id)
        void save()
    }
    window.addEventListener('online', retry)
    if (navigator.onLine) retry()
    return () => window.removeEventListener('online', retry)
  }, [waitingForNetwork, save])
  useEffect(() => {
    if (!board || !dirty || readOnly || busy || error || conflict) return
    const timer = setTimeout(() => void save(), 700)
    return () => clearTimeout(timer)
  }, [board, dirty, readOnly, busy, error, conflict, save])
  function change(next: PensaBoardDocument) {
    if (readOnly || lock.current || pending.current || conflict || !board) return false
    const checked = PensaBoardDocumentSchema.safeParse(next)
    if (!checked.success) {
      setError('Este quadro ficou grande. Reduza uma imagem ou alguns registros.')
      return false
    }
    setError(null)
    setUndo((stack) => [...stack.slice(-19), board.document])
    setRedo([])
    setBoard({ ...board, document: checked.data })
    return true
  }
  async function open(id: string) {
    if (dirty || lock.current || (singleBoard && id !== initialId)) return
    setLoading(true)
    setError(null)
    try {
      const found = PensaBoardViewSchema.parse(await transport.request(`/boards/${id}`))
      if (!active.current) return
      receber(found)
      setUndo([])
      setRedo([])
    } catch {
      if (active.current) setError('Não foi possível abrir este quadro.')
    } finally {
      if (active.current) setLoading(false)
    }
  }
  /**
   * Um quadro novo. Com `rascunho` (a "Nova ideia" da Faísca, 19/12/2026) o documento de partida
   * fica como já confirmado: só vai à conta na primeira mudança, e quem sai sem mexer não deixa
   * uma ideia vazia (o teto é de 100).
   */
  function create(
    document: PensaBoardDocument = emptyPensaBoard(),
    opcoes: { rascunho?: boolean } = {},
  ) {
    if (singleBoard || readOnly || dirty || lock.current) return
    setError(null)
    const parsed = PensaBoardDocumentSchema.parse(document)
    setBoard({
      id: crypto.randomUUID(),
      revision: 0,
      document: parsed,
    })
    confirmDocument(opcoes.rascunho ? JSON.stringify(parsed) : null)
    setUndo([])
    setRedo([])
  }
  /**
   * Uma ideia nova que só abre depois de guardada (a galeria mostra a espera e o que fazer quando
   * não deu). `false` = não foi criada, e nada mudou na tela.
   */
  async function createSaved(document: PensaBoardDocument): Promise<boolean> {
    if (singleBoard || readOnly || dirty || lock.current) return false
    lock.current = true
    try {
      const result = PensaBoardSaveResultSchema.parse(
        await transport.request(`/boards/${crypto.randomUUID()}`, {
          method: 'PUT',
          body: {
            requestId: crypto.randomUUID(),
            baseRevision: 0,
            document: PensaBoardDocumentSchema.parse(document),
          },
        }),
      )
      if (!active.current) return true
      if (result.conflict) return false
      setError(null)
      setBoard(result.board)
      confirmDocument(JSON.stringify(result.board.document))
      setUndo([])
      setRedo([])
      return true
    } catch {
      return false
    } finally {
      lock.current = false
    }
  }
  function back() {
    if (singleBoard || dirty || lock.current) return
    setBoard(null)
    setUndo([])
    setRedo([])
    setError(null)
    void refresh().catch(() => setError(LISTA_PARADA))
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
  /**
   * Apaga um quadro da galeria sem abri-lo (o apagar com Desfazer da Faísca: a galeria esconde o
   * cartão e só chama isto quando o tempo de desfazer passa). Não usa a trava do quadro aberto: é
   * outro quadro.
   */
  async function removeById(id: string) {
    if (singleBoard || readOnly) return false
    try {
      await transport.request(`/boards/${id}`, { method: 'DELETE' })
      if (active.current) await refresh().catch(() => {})
      return true
    } catch {
      if (active.current) setError('Não foi possível apagar o quadro.')
      return false
    }
  }
  /** Lê um quadro sem abri-lo (baixar uma cópia pela galeria). */
  async function read(id: string) {
    return PensaBoardViewSchema.parse(await transport.request(`/boards/${id}`)).document
  }
  /**
   * Grava um quadro que não está aberto (o "⋯" da galeria da Faísca: mudar o nome e fazer uma
   * cópia). Lê a revisão de agora e grava por cima dela; quadro novo = id novo e revisão 0. Uma
   * gravação que encontra outra mais nova não passa por cima (`false`).
   */
  async function writeById(
    id: string,
    edit: (document: PensaBoardDocument) => PensaBoardDocument,
    /** `true` (ou o id novo) = grava como outro quadro. */
    fresh: boolean | string = false,
  ): Promise<boolean> {
    if (singleBoard || readOnly) return false
    try {
      const source = PensaBoardViewSchema.parse(await transport.request(`/boards/${id}`))
      const document = PensaBoardDocumentSchema.parse(edit(source.document))
      const result = PensaBoardSaveResultSchema.parse(
        await transport.request(
          `/boards/${typeof fresh === 'string' ? fresh : fresh ? crypto.randomUUID() : id}`,
          {
            method: 'PUT',
            body: {
              requestId: crypto.randomUUID(),
              baseRevision: fresh ? 0 : source.revision,
              document,
            },
          },
        ),
      )
      if (active.current) await refresh().catch(() => {})
      return !result.conflict
    } catch {
      return false
    }
  }
  /** Só para quadros livres. A cópia da edição local nunca escreve no quadro do outro aparelho.
   * Se a resposta se perder, repetir o mesmo pedido evita criar uma terceira versão. */
  async function keepBoth() {
    if (!board || !conflict || singleBoard || readOnly || lock.current) return false
    lock.current = true
    setBusy(true)
    try {
      if (!copyAttempt.current) {
        const name = board.document.title
          .slice(0, 102)
          .replace(/[\uD800-\uDBFF]$/, '')
          .trimEnd()
        const title = nomeLivre(
          `${name} (cópia)`,
          [...items.map((item) => item.title), conflict.document.title],
          120,
        )
        const document = PensaBoardDocumentSchema.parse({ ...board.document, title })
        const cover = await coverFor?.(document).catch(() => null)
        if (!active.current) return false
        copyAttempt.current = {
          id: crypto.randomUUID(),
          input: {
            requestId: crypto.randomUUID(),
            baseRevision: 0,
            document,
            ...(cover ? { cover } : {}),
          },
        }
      }
      const { id, input } = copyAttempt.current
      const result = PensaBoardSaveResultSchema.parse(
        await transport.request(`/boards/${id}`, { method: 'PUT', body: input }),
      )
      if (
        !active.current ||
        result.conflict ||
        result.board.id !== id ||
        current.current?.id !== board.id
      )
        return false
      if (dono) tirarDaAba(dono, board.id)
      copyAttempt.current = null
      setBoard(result.board)
      current.current = result.board
      confirmDocument(JSON.stringify(result.board.document))
      setConflict(null)
      setUndo([])
      setRedo([])
      setError(null)
      await refresh().catch(() => {})
      return true
    } catch {
      return false
    } finally {
      lock.current = false
      if (active.current) setBusy(false)
    }
  }
  function resolveConflict(keepLocal: boolean) {
    if (!conflict || !board || lock.current) return
    copyAttempt.current = null
    if (dono && !keepLocal) tirarDaAba(dono, board.id)
    const doc = keepLocal ? board.document : conflict.document
    setBoard({ ...conflict, document: doc })
    confirmDocument(JSON.stringify(conflict.document))
    setConflict(null)
    setUndo([])
    setRedo([])
  }
  async function flushBoard() {
    await finishing.current
    const latest = current.current
    if (!latest || conflict) return null
    if (JSON.stringify(latest.document) === confirmedRef.current) return latest
    return (await save()) ?? null
  }
  return {
    items,
    board,
    dirty,
    busy,
    loading,
    error,
    conflict,
    waitingForNetwork,
    guardedInTab: waitingForNetwork && naAba,
    canUndo: undo.length > 0,
    canRedo: redo.length > 0,
    blocked: readOnly || busy || pending.current !== null || conflict !== null,
    change,
    create,
    createSaved,
    listed,
    missing,
    clearError: () => setError(null),
    forgetMissing() {
      setMissing(false)
      setError(null)
    },
    open,
    back,
    save,
    flushBoard,
    async flush() {
      return (await flushBoard())?.document ?? null
    },
    travel,
    history,
    version,
    remove,
    removeById,
    read,
    writeById,
    resolveConflict,
    keepBoth,
    refresh,
  }
}
