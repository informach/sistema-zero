import { type PensaBoardDocument, PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PensaTransport } from '../../core/types'
import { usePensaBoard } from '../usePensaBoard'
import { ADULT_BOARD_TITLE, adultStarterBoard } from './model'

/** Os quatro estados do salvar (mais os da conta: só leitura, conflito e o quadro ainda virtual). */
export type AdultSaveState =
  | 'saved'
  | 'pending'
  | 'saving'
  | 'failed'
  | 'conflict'
  | 'readonly'
  | 'virtual'

const SAVE_FAILED = 'Não foi possível confirmar a gravação'
const TEXT_PAUSE_MS = 400

type Intent =
  | { kind: 'new' }
  | { kind: 'open'; id: string }
  | { kind: 'example'; doc: PensaBoardDocument }
  | { kind: 'copy'; doc: PensaBoardDocument }

/**
 * O quadro do Família por cima do `usePensaBoard` (17/12/2026). O `change` de lá recusa edição
 * enquanto uma gravação está no ar (e no conflito), o que perderia letras digitadas. Aqui a tela
 * edita um rascunho LOCAL, que vai ao `usePensaBoard` quando ele aceita: nada que a pessoa
 * escreveu se perde por causa do salvar.
 *
 * - O quadro novo é virtual (as perguntas só da tela) até ganhar o primeiro texto: aí nasce
 *   (`create`) já com ele.
 * - Abrir, voltar, desfazer, a versão guardada e o conflito resolvido trocam o rascunho pelo
 *   quadro de lá (`resync`); o resto é edição local.
 * - Desfazer com letras ainda não entregues volta à última entrega; sem elas, o desfazer de lá.
 */
export function useAdultBoard(
  transport: PensaTransport,
  readOnly: boolean,
  initialId?: string | null,
) {
  const state = usePensaBoard(transport, readOnly, initialId ?? null)
  const remote = state.board?.document ?? null
  const remoteJson = useMemo(() => (remote ? JSON.stringify(remote) : null), [remote])
  const boardId = state.board?.id ?? null
  const stateRef = useRef(state)
  stateRef.current = state
  const pushedOver = useRef<string | null>(null)
  const [local, setLocal] = useState<PensaBoardDocument>(() => remote ?? adultStarterBoard())
  const [pending, setPending] = useState<null | 'text' | 'now'>(null)
  const [tooBig, setTooBig] = useState(false)
  const [intent, setIntent] = useState<Intent | null>(null)
  const [toCreate, setToCreate] = useState<PensaBoardDocument | null>(null)
  const localRef = useRef(local)
  localRef.current = local
  const resync = useRef(false)
  const createdHere = useRef(false)
  const lastId = useRef<string | null>(boardId)

  /** Uma mudança vinda de lá (abrir, voltar, desfazer, versão, conflito) vira o rascunho. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: `remote` acompanha `remoteJson`.
  useLayoutEffect(() => {
    const idChanged = lastId.current !== boardId
    lastId.current = boardId
    if (idChanged && createdHere.current) {
      createdHere.current = false
      return
    }
    if (!idChanged && !resync.current) return
    resync.current = false
    setLocal(remote ?? adultStarterBoard())
    setPending(null)
    setTooBig(false)
    // `remote` acompanha `remoteJson`; só a troca de quadro ou o pedido de ressincronia contam.
  }, [boardId, remoteJson])

  const localJson = useMemo(() => JSON.stringify(local), [local])
  const unsent = boardId ? localJson !== remoteJson : hasContent(local)

  /** Entrega o rascunho ao `usePensaBoard` quando ele aceita. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: a pausa recomeça a cada letra (`local`) e quando o salvar libera (`state.blocked`).
  useEffect(() => {
    if (!pending || readOnly) return
    const run = () => {
      const doc = localRef.current
      const parsed = PensaBoardDocumentSchema.safeParse(doc)
      if (!parsed.success) {
        setTooBig(true)
        return
      }
      setTooBig(false)
      if (!boardId) {
        if (!hasContent(parsed.data)) {
          setPending(null)
          return
        }
        createdHere.current = true
        stateRef.current.create(parsed.data)
        setPending(null)
        return
      }
      const board = stateRef.current
      if (board.blocked) return
      if (JSON.stringify(parsed.data) !== remoteJson) {
        pushedOver.current = remoteJson
        board.change(parsed.data)
      }
      setPending(null)
    }
    if (pending === 'now') {
      run()
      return
    }
    const timer = setTimeout(run, TEXT_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [pending, local, readOnly, boardId, remoteJson, state.blocked])

  /**
   * O rascunho que ficou à frente sem estar na fila (o conflito resolvido com "o meu", a gravação
   * que falhou e voltou): entrega de novo. Uma entrega por versão de lá, para nunca girar.
   */
  useEffect(() => {
    if (pending || !unsent || !boardId || state.blocked || readOnly) return
    if (pushedOver.current === remoteJson) return
    setPending('now')
  }, [pending, unsent, boardId, state.blocked, readOnly, remoteJson])

  useEffect(() => {
    if (!unsent || readOnly) return
    const prevent = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [unsent, readOnly])

  const edit = useCallback(
    (fn: (doc: PensaBoardDocument) => PensaBoardDocument, kind: 'text' | 'now' = 'now') => {
      if (readOnly) return
      setLocal((doc) => fn(doc))
      setPending((old) => (old === 'now' ? 'now' : kind))
    },
    [readOnly],
  )

  /** Navegações que precisam do quadro guardado antes (Nova ideia, abrir outro, exemplo, cópia). */
  const settled = !pending && !unsent && !state.dirty && !state.busy && !state.conflict
  useEffect(() => {
    if (!intent) return
    const board = stateRef.current
    if (intent.kind === 'copy') {
      if (board.conflict || board.busy || board.dirty) return
      setIntent(null)
      resync.current = true
      board.back()
      setToCreate(intent.doc)
      return
    }
    if (!settled) return
    setIntent(null)
    if (intent.kind === 'new') {
      if (!boardId) {
        setLocal(adultStarterBoard())
        return
      }
      resync.current = true
      board.back()
    } else if (intent.kind === 'open') {
      resync.current = true
      void board.open(intent.id)
    } else {
      if (boardId) {
        resync.current = true
        board.back()
      }
      setToCreate(intent.doc)
    }
  }, [intent, settled, boardId])

  /** Cria um quadro pronto depois que a tela voltou ao virtual. */
  useEffect(() => {
    if (!toCreate || boardId || state.dirty || state.busy) return
    const doc = toCreate
    setToCreate(null)
    resync.current = true
    stateRef.current.create(doc)
  }, [toCreate, boardId, state.dirty, state.busy])

  const saveState: AdultSaveState = readOnly
    ? 'readonly'
    : state.conflict
      ? 'conflict'
      : state.error?.startsWith(SAVE_FAILED)
        ? 'failed'
        : state.busy
          ? 'saving'
          : unsent || pending || state.dirty
            ? 'pending'
            : !boardId
              ? 'virtual'
              : 'saved'

  return {
    state,
    doc: local,
    boardId,
    saveState,
    tooBig,
    edit,
    canUndo: !readOnly && (unsent || state.canUndo),
    canRedo: !readOnly && !unsent && state.canRedo,
    undo() {
      if (readOnly) return
      if (unsent) {
        setLocal(remote ?? adultStarterBoard())
        setPending(null)
        return
      }
      resync.current = true
      state.travel('undo')
    },
    redo() {
      if (readOnly || unsent) return
      resync.current = true
      state.travel('redo')
    },
    retry() {
      if (readOnly) return
      void state.save()
    },
    newIdea() {
      setIntent({ kind: 'new' })
    },
    openBoard(id: string) {
      if (id === boardId) return
      setIntent({ kind: 'open', id })
    },
    openExample(doc: PensaBoardDocument) {
      setIntent({ kind: 'example', doc })
    },
    /** "Usar a versão guardada": o rascunho vira o quadro de lá. */
    keepStored() {
      resync.current = true
      state.resolveConflict(false)
    },
    /** "Guardar o meu como cópia": o de lá fica; o meu vira um quadro novo. */
    keepMineAsCopy() {
      const mine = localRef.current
      const title = `${mine.title} (cópia)`.slice(0, 120)
      resync.current = true
      state.resolveConflict(false)
      setIntent({ kind: 'copy', doc: { ...mine, title } })
    },
    /** Uma versão guardada volta como uma gravação nova (o mesmo `change` de sempre). */
    restore(doc: PensaBoardDocument) {
      edit(() => doc)
    },
    navigating: intent !== null || toCreate !== null,
  }
}

function hasContent(doc: PensaBoardDocument) {
  return doc.nodes.length > 0 || doc.title !== ADULT_BOARD_TITLE || doc.plan !== undefined
}

export type AdultBoard = ReturnType<typeof useAdultBoard>
