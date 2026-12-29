import {
  type PensaBoardDocument,
  PensaBoardDocumentSchema,
  type PensaBoardPlan,
} from '@sistemazero/core/pensa'
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { usePensaCredits } from '../../components/AiCredits'
import { HostMenuButton, usePensaHostChrome } from '../../components/hostChrome'
import type { PensaHostAdapter } from '../../core/types'
import { AdultDesk, AdultList, type DeskCard, deskCards } from './AdultDesk'
import { AdultGallery } from './AdultGallery'
import {
  type AdultPrefs,
  type CardAction,
  CardMenu,
  CompareDialog,
  DEFAULT_PREFS,
  DrawDialog,
  familiaTools,
  OrganizePanel,
  type OrganizeTab,
  PrefsMenu,
  QuestionsPanel,
  RenameDialog,
  ToolMenu,
} from './AdultPanels'
import { PlanFlow, PlanView } from './AdultPlan'
import { AdIcon, type AdIconName } from './icons'
import {
  ADULT_CARD_WIDTH,
  ADULT_MAIN_CARD_WIDTH,
  type AdultQuestion,
  addCard,
  addMedia,
  adultExampleBoard,
  duplicateNode,
  hasUsefulText,
  isPreChangeBoard,
  moveCard,
  moveInList,
  nextCardSpot,
  realign,
  removeNode,
  titleFollowsIdea,
  titleSuggestion,
  writeCard,
  writeIdea,
  writeQuestion,
} from './model'
import { type AdultSaveState, useAdultBoard } from './useAdultBoard'

export interface PensaAdultAppProps {
  adapter: PensaHostAdapter
  aiAllowed?: boolean
  initialBoardId?: string | null
  onWorkspaceChange?(open: boolean): void
}

/**
 * O Pensa do Família (17/12/2026, canvas "Pensa do Família · proposta"): o quadro da ideia, o
 * plano de jogo e "Meus planos". Só a conta adulta monta; o Kids e as aulas seguem no
 * `PensaBoardApp`. Uma pessoa, um quadro: trocar de pessoa remonta tudo.
 */
export function PensaAdultApp(props: PensaAdultAppProps) {
  return <AdultWorkspace key={props.adapter.viewerId ?? 'anon'} {...props} />
}

type Screen = 'board' | 'flow' | 'plan' | 'gallery'
type View = 'quadro' | 'lista'

const ZOOM_MIN = 0.5
const ZOOM_MAX = 1.5
const PREFS_KEY = 'sz:pensa:prefs:adulto'

function readPrefs(): AdultPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    const value = JSON.parse(raw) as Partial<AdultPrefs>
    return {
      largeText: value.largeText === true,
      lessMotion: value.lessMotion === true,
      supportQuestions: value.supportQuestions !== false,
    }
  } catch {
    return DEFAULT_PREFS
  }
}
function storeValue(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Sem armazenamento (navegação privada): só não lembra.
  }
}
function readValue(key: string) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
function roundZoom(value: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(value * 10) / 10))
}

const SAVE_TEXT: Record<AdultSaveState, { icon: AdIconName; text: string }> = {
  saved: { icon: 'cloud', text: 'Guardado na conta' },
  pending: { icon: 'clock', text: 'Alteração ainda não guardada' },
  saving: { icon: 'refresh', text: 'Guardando…' },
  failed: { icon: 'cloudoff', text: 'Não deu para guardar' },
  conflict: { icon: 'alert', text: 'Mudou em outro lugar' },
  readonly: { icon: 'lock', text: 'Só para ler' },
  virtual: { icon: 'cloud', text: 'Guarda sozinho quando você escrever' },
}

async function imageDataUrl(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8_000_000)
    throw new Error('Escolha uma imagem PNG, JPEG ou WebP de até 8 MB.')
  try {
    const bitmap = await createImageBitmap(file)
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      throw new Error()
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const url = canvas.toDataURL('image/webp', 0.72)
    if (url.length > 350_000) throw new Error()
    return url
  } catch {
    throw new Error('A imagem não abriu ou ficou grande. Tente uma imagem menor.')
  }
}

function plainClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/** "Baixar uma cópia": o quadro como `.pensa.json`, o arquivo que "Abrir cópia" lê. */
function downloadBoard(document: PensaBoardDocument) {
  const blob = new Blob([JSON.stringify(document)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement('a')
  const name =
    document.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'quadro'
  anchor.href = url
  anchor.download = `${name}.pensa.json`
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Lê o arquivo de "Abrir cópia de um quadro"; recusa o que não é quadro do Pensa. */
async function readBoardFile(file: File): Promise<PensaBoardDocument> {
  if (file.size > 2_100_000)
    throw new Error('Este arquivo ficou grande. Escolha um quadro de até 2 MB.')
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Este arquivo não é um quadro do Pensa.')
  }
  const parsed = PensaBoardDocumentSchema.safeParse(data)
  if (!parsed.success) throw new Error('Este arquivo não é um quadro do Pensa.')
  return parsed.data
}

/**
 * A barra é um `role="toolbar"`: um ponto só no Tab (o último botão usado, ou o primeiro) e as
 * setas, Home e End andam entre os botões.
 */
function rovingTabs(bar: HTMLElement | null) {
  if (!bar) return
  const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('button'))
  const enabled = buttons.filter((button) => !button.disabled)
  const current = enabled.find((button) => button.dataset.roving === 'on') ?? enabled[0] ?? null
  for (const button of buttons) {
    const on = button === current
    button.tabIndex = on ? 0 : -1
    button.dataset.roving = on ? 'on' : 'off'
  }
}

/** As setas andam entre os botões da barra (role toolbar). */
function toolbarKeys(event: KeyboardEvent<HTMLElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
  )
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
  if (index < 0) return
  event.preventDefault()
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? buttons.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
  buttons[next]?.focus()
}

function AdultWorkspace({
  adapter,
  aiAllowed = false,
  initialBoardId,
  onWorkspaceChange,
}: PensaAdultAppProps) {
  const readOnly = adapter.readOnly === true
  const viewer = adapter.viewerId ?? 'anon'
  const lastKey = `sz:pensa:ultimo:${viewer}`
  const board = useAdultBoard(adapter.transport, readOnly, initialBoardId ?? null)
  const { doc, state, boardId, saveState } = board
  const chrome = usePensaHostChrome()
  const credits = usePensaCredits(adapter.transport, undefined, doc.plan?.createdAt, 'adult')

  const [screen, setScreen] = useState<Screen>('board')
  const [after, setAfter] = useState<{ id: string; screen: Screen } | null>(null)
  const [view, setView] = useState<View>('quadro')
  const [zoom, setZoom] = useState(1)
  const [panel, setPanel] = useState<null | 'perguntas' | 'organizar'>(null)
  const [organize, setOrganize] = useState<{ nodeId: string | null; tab: OrganizeTab }>({
    nodeId: null,
    tab: 'labels',
  })
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [menu, setMenu] = useState<{
    card: DeskCard
    left: number
    top: number
    anchor: HTMLElement
  } | null>(null)
  const [popup, setPopup] = useState<null | 'tools' | 'prefs'>(null)
  const [dialog, setDialog] = useState<null | 'draw' | 'rename' | 'compare'>(null)
  const [prefs, setPrefsState] = useState<AdultPrefs>(DEFAULT_PREFS)
  const [shown, setShown] = useState<Set<AdultQuestion>>(() => new Set())
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null)
  const [notice, setNotice] = useState('')
  const [preChangeClosed, setPreChangeClosed] = useState(false)
  const aliases = useRef(new Map<string, string>())
  const fields = useRef(new Map<string, HTMLTextAreaElement>())
  const cardEls = useRef(new Map<string, HTMLElement>())
  const [focusTarget, setFocusTarget] = useState<{ key: string; field: boolean } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const desk = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  // A barra fica com um ponto só no Tab; botões que ligam e desligam mudam o ponto a cada render.
  useLayoutEffect(() => {
    rovingTabs(bar.current)
  })
  const toolButton = useRef<HTMLButtonElement>(null)
  const prefsButton = useRef<HTMLButtonElement>(null)
  const rememberedOpened = useRef(false)

  useEffect(() => setPrefsState(readPrefs()), [])
  function setPrefs(next: AdultPrefs) {
    setPrefsState(next)
    storeValue(PREFS_KEY, JSON.stringify(next))
  }

  useEffect(() => {
    onWorkspaceChange?.(screen !== 'gallery')
  }, [screen, onWorkspaceChange])
  useEffect(() => () => onWorkspaceChange?.(false), [onWorkspaceChange])

  // O último quadro aberto volta na próxima visita (o projeto aberto sobrevive à troca de ferramenta).
  useEffect(() => {
    if (boardId) storeValue(lastKey, boardId)
  }, [boardId, lastKey])
  useEffect(() => {
    if (rememberedOpened.current || initialBoardId || state.loading) return
    rememberedOpened.current = true
    const last = readValue(lastKey)
    if (last && !boardId && state.items.some((item) => item.id === last)) board.openBoard(last)
  }, [state.loading, state.items, initialBoardId, boardId, lastKey, board])

  // Abrir pela galeria: a tela troca quando o quadro pedido chegou.
  useEffect(() => {
    if (!after || board.navigating || boardId !== after.id) return
    setScreen(after.screen)
    setAfter(null)
  }, [after, boardId, board.navigating])

  // Troca de quadro: a mesa começa limpa.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao trocar de quadro.
  useEffect(() => {
    setSelectedKey(null)
    setMenu(null)
    setDraft(null)
    setShown(new Set())
    setPanel(null)
    setPreChangeClosed(false)
    aliases.current.clear()
  }, [boardId])

  const cards = useMemo(
    () =>
      deskCards(doc, {
        supportQuestions: prefs.supportQuestions,
        shown,
        draft,
        aliases: aliases.current,
      }),
    [doc, prefs.supportQuestions, shown, draft],
  )

  /**
   * Na tela estreita a mesa abre centrada na ideia principal (ela fica no meio do quadro, fora
   * da vista de quem começa pela esquerda). Uma vez por quadro e por volta ao "Quadro".
   */
  /** No celular (menos de 560px) a tela abre na Lista: o cartão principal tem 500px. */
  useEffect(() => {
    const width = root.current?.clientWidth ?? 0
    if (width > 0 && width < 560) setView('lista')
  }, [])

  const mainX = cards.find((card) => card.question === 'ideia')
  const mainCenter = mainX ? mainX.x + mainX.width / 2 : null
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao abrir um quadro ou voltar ao Quadro.
  useEffect(() => {
    const element = desk.current
    if (screen !== 'board' || view !== 'quadro' || !element || mainCenter === null) return
    if (element.scrollWidth <= element.clientWidth) return
    element.scrollLeft = Math.max(0, mainCenter * zoom - element.clientWidth / 2)
  }, [boardId, view, screen])

  // O foco pedido (abrir uma pergunta, "+ Cartão", "Editar o texto") vai depois do render.
  useEffect(() => {
    if (!focusTarget) return
    const element = focusTarget.field
      ? (fields.current.get(focusTarget.key) ?? cardEls.current.get(focusTarget.key))
      : cardEls.current.get(focusTarget.key)
    if (!element) return
    setFocusTarget(null)
    element.scrollIntoView?.({ block: 'center', inline: 'center' })
    element.focus()
  }, [focusTarget])

  const registerField = useCallback((key: string, element: HTMLTextAreaElement | null) => {
    if (element) fields.current.set(key, element)
    else fields.current.delete(key)
  }, [])
  const registerCard = useCallback((key: string, element: HTMLElement | null) => {
    if (element) cardEls.current.set(key, element)
    else cardEls.current.delete(key)
  }, [])

  function edit(
    fn: (current: PensaBoardDocument) => PensaBoardDocument,
    kind: 'text' | 'now' = 'now',
  ) {
    board.edit(fn, kind)
  }

  function write(card: DeskCard, text: string) {
    if (readOnly) return
    if (card.node) {
      const node = card.node
      const id = node.id
      // O cartão solto que perde todo o texto sai do quadro, mas fica na tela como o rascunho
      // do "+ Cartão", no mesmo lugar e com o cursor, para quem só está reescrevendo.
      const leaves =
        !card.question && !writeCard(doc, id, text).nodes.some((item) => item.id === id)
      edit((current) => writeCard(current, id, text), 'text')
      if (leaves) {
        setDraft({ x: node.x, y: node.y })
        setFocusTarget({ key: 'draft', field: true })
      }
      return
    }
    if (!text.trim()) return
    if (card.key === 'draft') {
      const spot = draft ?? nextCardSpot(doc)
      const id = crypto.randomUUID()
      aliases.current.set(id, 'draft')
      setDraft(null)
      edit((current) => {
        const added = addCard(current, spot.x, spot.y, text)
        if (!added) return current
        return {
          ...added.doc,
          nodes: added.doc.nodes.map((node) => (node.id === added.id ? { ...node, id } : node)),
        }
      }, 'text')
      return
    }
    const question = card.question
    if (!question) return
    edit(
      (current) =>
        question === 'ideia' ? writeIdea(current, text) : writeQuestion(current, question, text),
      'text',
    )
  }

  function openMenu(card: DeskCard, anchor: HTMLElement) {
    const box = root.current?.getBoundingClientRect()
    const rect = anchor.getBoundingClientRect()
    const width = 260
    const left = Math.max(
      8,
      Math.min((box?.width ?? 0) - width - 8, rect.right - (box?.left ?? 0) - width),
    )
    setMenu({
      card,
      left,
      top: rect.bottom - (box?.top ?? 0) + (root.current?.scrollTop ?? 0) + 4,
      anchor,
    })
    setSelectedKey(card.key)
  }

  function cardAction(action: CardAction) {
    if (!menu) return
    const { card } = menu
    const id = card.node?.id ?? null
    setMenu(null)
    if (action === 'edit') return setFocusTarget({ key: card.key, field: true })
    if (action === 'move') return setFocusTarget({ key: card.key, field: false })
    if (!id) return
    if (action === 'duplicate') {
      if (doc.nodes.length >= 100) return setNotice('O quadro já tem 100 cartões.')
      return edit((current) => duplicateNode(current, id))
    }
    if (action === 'remove') {
      setSelectedKey(null)
      edit((current) => removeNode(current, id))
      return
    }
    setOrganize({ nodeId: id, tab: action })
    setPanel('organizar')
  }

  function addDraftCard() {
    if (readOnly) return
    if (!draft) {
      if (doc.nodes.length >= 100) return setNotice('O quadro já tem 100 cartões.')
      setDraft(nextCardSpot(doc))
    }
    setFocusTarget({ key: 'draft', field: true })
  }

  async function importImage(file: File) {
    try {
      const image = await imageDataUrl(file)
      let full = false
      edit((current) => {
        const added = addMedia(current, { image })
        if (!added) full = true
        return added ? added.doc : current
      })
      if (full) setNotice('O quadro já tem 100 cartões.')
      else setNotice('')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'A imagem não abriu.')
    }
  }

  function goQuestion(question: AdultQuestion) {
    setPanel(null)
    setView('quadro')
    setFocusTarget({ key: `q:${question}`, field: true })
  }
  function createQuestion(question: AdultQuestion) {
    setShown((old) => new Set(old).add(question))
    goQuestion(question)
  }

  function fitAndAlign() {
    const next = readOnly ? doc : realign(doc)
    if (!readOnly) edit(() => next)
    const right = next.nodes.reduce(
      (max, node) =>
        Math.max(max, node.x + (node.slot === 'ideia' ? ADULT_MAIN_CARD_WIDTH : ADULT_CARD_WIDTH)),
      ADULT_MAIN_CARD_WIDTH + 400,
    )
    const width = desk.current?.clientWidth ?? 0
    if (width > 0) setZoom(roundZoom(Math.floor(((width - 32) / (right + 40)) * 10) / 10))
  }

  function openFrom(id: string, target: Screen) {
    if (id === boardId) {
      setScreen(target)
      return
    }
    board.openBoard(id)
    setAfter({ id, screen: target })
  }

  async function openCopy(file: File) {
    try {
      const copy = await readBoardFile(file)
      setNotice('')
      board.openExample(copy)
      setScreen('board')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Este arquivo não é um quadro do Pensa.')
    }
  }

  async function downloadById(id: string) {
    if (id === boardId) return downloadBoard(doc)
    try {
      downloadBoard(await state.read(id))
    } catch {
      setNotice('Não deu para baixar a cópia agora. Tente de novo.')
    }
  }

  async function confirmPlan(plan: PensaBoardPlan, previousWithProgress: boolean) {
    if (previousWithProgress && boardId) {
      const kept = await state.writeById(
        boardId,
        (stored) => ({ ...stored, title: `${stored.title} (anterior)`.slice(0, 120) }),
        true,
      )
      if (!kept) {
        setNotice('Não deu para guardar o plano anterior. O plano novo não entrou. Tente de novo.')
        return
      }
    }
    edit((current) => ({ ...current, plan }))
    setNotice('')
    setScreen('plan')
  }

  const useful = hasUsefulText(doc)
  const suggestion = titleSuggestion(doc)
  const showSuggestion =
    !readOnly && !titleFollowsIdea(doc) && suggestion !== null && suggestion !== doc.title
  const save = SAVE_TEXT[saveState]
  const saveText =
    saveState === 'saved' && adapter.boardStorage === 'temporary'
      ? 'Guardado nesta prévia'
      : save.text
  const realCards = cards.filter((card) => card.node)
  const selectedNodeId = cards.find((card) => card.key === selectedKey)?.node?.id ?? null
  const preChange = !preChangeClosed && isPreChangeBoard(doc)
  const back = chrome?.back ?? null
  // A coleção e a ação principal saem da fonte única do Família quando o host manda a moldura.
  const frameTool = chrome?.frame?.tools.find((tool) => tool.key === 'pensa') ?? null

  const rootClass = `pensa-planner pensa-theme-light pz-ad${prefs.largeText ? ' is-large-text' : ''}${prefs.lessMotion ? ' is-less-motion' : ''}`

  if (screen === 'gallery')
    return (
      <div ref={root} className={rootClass} data-pz-tool="pensa">
        <AdultGallery
          items={state.items}
          loading={state.loading || after !== null}
          readOnly={readOnly}
          onBack={() => setScreen('board')}
          onNew={() => {
            board.newIdea()
            setScreen('board')
          }}
          onOpenBoard={(id) => openFrom(id, 'board')}
          onOpenPlan={(id) => openFrom(id, 'plan')}
          onMakePlan={(id) => openFrom(id, 'flow')}
          onOpenCopy={(file) => void openCopy(file)}
          onDownload={(id) => void downloadById(id)}
        />
        {notice ? (
          <p className="pz-ad-toast" role="alert">
            {notice}
          </p>
        ) : null}
      </div>
    )

  if (screen === 'flow')
    return (
      <div ref={root} className={rootClass} data-pz-tool="pensa">
        <PlanFlow
          doc={doc}
          boardId={boardId}
          revision={state.board?.revision ?? null}
          saved={saveState === 'saved'}
          transport={adapter.transport}
          aiAllowed={aiAllowed}
          credits={credits}
          readOnly={readOnly}
          onCancel={() => setScreen('board')}
          onConfirm={confirmPlan}
        />
        {notice ? (
          <p className="pz-ad-toast" role="alert">
            {notice}
          </p>
        ) : null}
      </div>
    )

  if (screen === 'plan' && doc.plan)
    return (
      <div ref={root} className={rootClass} data-pz-tool="pensa">
        <PlanView
          doc={doc}
          readOnly={readOnly}
          edit={(fn) => edit(fn)}
          onBoard={() => setScreen('board')}
          onRebuild={() => setScreen('flow')}
        />
      </div>
    )

  return (
    <div ref={root} className={rootClass} data-pz-tool="pensa">
      <header className="pz-ad-top">
        <div className="pz-ad-top-start">
          {chrome?.menu ? <HostMenuButton menu={chrome.menu} /> : null}
          {back ? (
            <a
              href={back.href}
              className="pz-ad-back"
              aria-label={back.label}
              onClick={(event) => {
                if (!plainClick(event)) return
                event.preventDefault()
                back.onNavigate()
              }}
            >
              <AdIcon name="back" size={22} />
            </a>
          ) : null}
          <div className="pz-ad-anchor">
            <button
              ref={toolButton}
              type="button"
              className="pz-ad-tool"
              aria-label="Trocar de ferramenta. Agora: Pensa"
              aria-haspopup="menu"
              aria-expanded={popup === 'tools'}
              onClick={() => setPopup(popup === 'tools' ? null : 'tools')}
            >
              <span className="pz-ad-tile" data-tool="pensa" aria-hidden="true">
                <AdIcon name="bulb" size={22} />
              </span>
              <span aria-hidden="true">Pensa</span>
              <AdIcon name="chev" size={16} />
            </button>
            {popup === 'tools' ? (
              <ToolMenu
                current="pensa"
                tools={familiaTools(chrome?.frame)}
                onNavigate={chrome?.frame?.onNavigate}
                anchor={toolButton}
                onClose={(focus) => {
                  setPopup(null)
                  if (focus) toolButton.current?.focus()
                }}
              />
            ) : null}
          </div>
          <span className="pz-ad-divider" aria-hidden="true" />
          <div className="pz-ad-titlebox">
            <h1 className="pz-ad-title">{doc.title}</h1>
            {readOnly ? null : (
              <button
                type="button"
                className="pz-ad-ib is-on-navy"
                aria-label="Mudar o nome"
                onClick={() => setDialog('rename')}
              >
                <AdIcon name="pencil" size={18} />
              </button>
            )}
            {showSuggestion ? (
              <span className="pz-ad-suggest">
                <span>
                  Sugestão: <b>{suggestion}</b>
                </span>
                <button
                  type="button"
                  className="pz-ad-util"
                  onClick={() =>
                    suggestion && edit((current) => ({ ...current, title: suggestion }))
                  }
                >
                  Usar sugestão
                </button>
              </span>
            ) : null}
          </div>
        </div>
        <div className="pz-ad-top-end">
          <span className="pz-ad-save" data-state={saveState} role="status">
            <AdIcon name={save.icon} size={18} />
            <span>{saveText}</span>
          </span>
          {saveState === 'failed' ? (
            <button type="button" className="pz-ad-util" onClick={board.retry}>
              Tentar de novo
            </button>
          ) : null}
          <button type="button" className="pz-ad-util" onClick={() => setScreen('gallery')}>
            <AdIcon name="checks" size={18} />
            <span>{frameTool?.colecao ?? 'Meus planos'}</span>
          </button>
          <div className="pz-ad-anchor">
            <button
              ref={prefsButton}
              type="button"
              className="pz-ad-ib is-on-navy"
              aria-label="Preferências"
              aria-haspopup="menu"
              aria-expanded={popup === 'prefs'}
              onClick={() => setPopup(popup === 'prefs' ? null : 'prefs')}
            >
              <AdIcon name="sliders" size={20} />
            </button>
            {popup === 'prefs' ? (
              <PrefsMenu
                prefs={prefs}
                onChange={setPrefs}
                onDownload={() => {
                  setPopup(null)
                  downloadBoard(doc)
                }}
                anchor={prefsButton}
                onClose={(focus) => {
                  setPopup(null)
                  if (focus) prefsButton.current?.focus()
                }}
              />
            ) : null}
          </div>
        </div>
      </header>

      <div
        ref={bar}
        className="pz-ad-bar"
        role="toolbar"
        aria-label="Ferramentas do quadro"
        onKeyDown={toolbarKeys}
        onFocus={(event) => {
          const target = event.target
          if (!(target instanceof HTMLButtonElement)) return
          for (const button of event.currentTarget.querySelectorAll('button'))
            button.dataset.roving = button === target ? 'on' : 'off'
          rovingTabs(event.currentTarget)
        }}
      >
        <div className="pz-ad-bar-group">
          <button
            type="button"
            className="pz-ad-tb is-primary"
            disabled={readOnly}
            onClick={addDraftCard}
          >
            <AdIcon name="plus" size={18} />
            Cartão
          </button>
          <span className="pz-ad-sep" aria-hidden="true" />
          <button
            type="button"
            className="pz-ad-tb"
            disabled={readOnly}
            onClick={() => setDialog('draw')}
          >
            <AdIcon name="draw" size={18} />
            <span className="pz-ad-tb-label">Desenhar</span>
          </button>
          <button
            type="button"
            className="pz-ad-tb"
            disabled={readOnly}
            onClick={() => fileInput.current?.click()}
          >
            <AdIcon name="image" size={18} />
            <span className="pz-ad-tb-label">Imagem</span>
          </button>
          <button
            type="button"
            className="pz-ad-tb"
            aria-pressed={panel === 'perguntas'}
            onClick={() => setPanel(panel === 'perguntas' ? null : 'perguntas')}
          >
            <AdIcon name="help" size={18} />
            <span className="pz-ad-tb-label">Perguntas</span>
          </button>
          <button
            type="button"
            className="pz-ad-tb"
            aria-pressed={panel === 'organizar'}
            disabled={!realCards.length}
            onClick={() => {
              setOrganize((old) => ({ ...old, nodeId: selectedNodeId ?? old.nodeId }))
              setPanel(panel === 'organizar' ? null : 'organizar')
            }}
          >
            <AdIcon name="org" size={18} />
            <span className="pz-ad-tb-label">Organizar</span>
          </button>
        </div>
        <div className="pz-ad-bar-group is-end">
          <button
            type="button"
            className="pz-ad-tb is-icon"
            aria-label="Desfazer"
            disabled={!board.canUndo}
            onClick={board.undo}
          >
            <AdIcon name="undo" size={18} />
          </button>
          <button
            type="button"
            className="pz-ad-tb is-icon"
            aria-label="Refazer"
            disabled={!board.canRedo}
            onClick={board.redo}
          >
            <AdIcon name="redo" size={18} />
          </button>
          <span className="pz-ad-sep" aria-hidden="true" />
          {useful ? (
            <button
              type="button"
              className="pz-ad-tb is-soft"
              disabled={readOnly || board.navigating}
              onClick={board.newIdea}
            >
              <AdIcon name="plus" size={18} />
              Nova ideia
            </button>
          ) : (
            <button
              type="button"
              className="pz-ad-tb is-soft"
              disabled={readOnly || board.navigating}
              onClick={() => board.openExample(adultExampleBoard())}
            >
              <AdIcon name="bulb" size={18} />
              Ver exemplo
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void importImage(file)
          }}
        />
      </div>

      <div className="pz-ad-banners">
        {saveState === 'conflict' ? (
          <div className="pz-ad-banner is-warn" role="alert">
            <AdIcon name="alert" size={20} />
            <p>
              Este quadro foi mudado em outra aba ou aparelho. O que você escreveu aqui continua
              guardado neste aparelho; nada foi apagado.
            </p>
            <div className="pz-ad-row">
              <button type="button" className="pz-ad-btn" onClick={() => setDialog('compare')}>
                Ver o que mudou
              </button>
              <button type="button" className="pz-ad-btn is-primary" onClick={board.keepMineAsCopy}>
                Guardar o meu como cópia
              </button>
            </div>
          </div>
        ) : null}
        {readOnly ? (
          <div className="pz-ad-banner" role="status">
            <AdIcon name="lock" size={20} />
            <p>Você pode ler este quadro, mas não mudar.</p>
          </div>
        ) : null}
        {preChange && !readOnly ? (
          <div className="pz-ad-banner" role="status">
            <AdIcon name="alert" size={20} />
            <p>Este quadro é de antes da mudança. Os cartões ficaram onde estavam.</p>
            <div className="pz-ad-row">
              <button type="button" className="pz-ad-btn" onClick={() => goQuestion('ideia')}>
                Pôr uma ideia principal
              </button>
              <button type="button" className="pz-ad-btn" onClick={() => setPreChangeClosed(true)}>
                Fechar
              </button>
            </div>
          </div>
        ) : null}
        {board.tooBig ? (
          <div className="pz-ad-banner is-warn" role="alert">
            <AdIcon name="alert" size={20} />
            <p>Este quadro ficou grande. Reduza uma imagem ou alguns registros.</p>
          </div>
        ) : null}
        {state.error && saveState !== 'failed' && saveState !== 'conflict' ? (
          <div className="pz-ad-banner is-warn" role="alert">
            <AdIcon name="alert" size={20} />
            <p>{state.error}</p>
          </div>
        ) : null}
        {notice ? (
          <div className="pz-ad-banner" role="status">
            <AdIcon name="alert" size={20} />
            <p>{notice}</p>
            <button type="button" className="pz-ad-btn" onClick={() => setNotice('')}>
              Fechar
            </button>
          </div>
        ) : null}
      </div>

      <div className="pz-ad-body">
        <div ref={desk} className={`pz-ad-desk${view === 'lista' ? ' is-list' : ''}`}>
          {view === 'quadro' ? (
            <AdultDesk
              doc={doc}
              cards={cards}
              zoom={zoom}
              readOnly={readOnly}
              selectedKey={selectedKey}
              largeText={prefs.largeText}
              supportQuestions={prefs.supportQuestions}
              emptyHint={!useful}
              onSelect={setSelectedKey}
              onWrite={write}
              onMove={(id, dx, dy, kind) => edit((current) => moveCard(current, id, dx, dy), kind)}
              onMenu={openMenu}
              registerField={registerField}
              registerCard={registerCard}
            />
          ) : (
            <AdultList
              doc={doc}
              cards={cards}
              readOnly={readOnly}
              selectedKey={selectedKey}
              largeText={prefs.largeText}
              supportQuestions={prefs.supportQuestions}
              onSelect={setSelectedKey}
              onWrite={write}
              onReorder={(id, direction) => edit((current) => moveInList(current, id, direction))}
              onMenu={openMenu}
              registerField={registerField}
              registerCard={registerCard}
            />
          )}
        </div>
        {panel === 'perguntas' ? (
          <QuestionsPanel
            doc={doc}
            readOnly={readOnly}
            onGo={goQuestion}
            onCreate={createQuestion}
            onClose={() => setPanel(null)}
          />
        ) : null}
        {panel === 'organizar' ? (
          <OrganizePanel
            doc={doc}
            nodeId={organize.nodeId}
            tab={organize.tab}
            readOnly={readOnly}
            onTab={(tab) => setOrganize((old) => ({ ...old, tab }))}
            onPick={(nodeId) => setOrganize((old) => ({ ...old, nodeId }))}
            edit={(fn) => edit(fn)}
            onClose={() => setPanel(null)}
          />
        ) : null}
      </div>

      <footer className="pz-ad-foot">
        <div className="pz-ad-foot-start">
          {/* biome-ignore lint/a11y/useSemanticElements: grupo de botões, sem formulário. */}
          <div className="pz-ad-seg" role="group" aria-label="Ver como">
            <button
              type="button"
              aria-current={view === 'quadro' ? 'true' : undefined}
              className={view === 'quadro' ? 'is-on' : undefined}
              onClick={() => setView('quadro')}
            >
              <AdIcon name="grid" size={18} />
              <span className="pz-ad-tb-label">Quadro</span>
            </button>
            <button
              type="button"
              aria-current={view === 'lista' ? 'true' : undefined}
              className={view === 'lista' ? 'is-on' : undefined}
              onClick={() => setView('lista')}
            >
              <AdIcon name="list" size={18} />
              <span className="pz-ad-tb-label">Lista</span>
            </button>
          </div>
          {view === 'quadro' ? (
            <div className="pz-ad-zoom-ctl">
              <button
                type="button"
                className="pz-ad-ib"
                aria-label="Afastar"
                disabled={zoom <= ZOOM_MIN}
                onClick={() => setZoom(roundZoom(zoom - 0.1))}
              >
                <AdIcon name="minus" size={18} />
              </button>
              <span className="pz-ad-zoom-value" aria-live="polite">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className="pz-ad-ib"
                aria-label="Aproximar"
                disabled={zoom >= ZOOM_MAX}
                onClick={() => setZoom(roundZoom(zoom + 0.1))}
              >
                <AdIcon name="plus" size={18} />
              </button>
              <button
                type="button"
                className="pz-ad-ib"
                aria-label="Ver tudo e alinhar os cartões"
                onClick={fitAndAlign}
              >
                <AdIcon name="fit" size={18} />
              </button>
            </div>
          ) : null}
        </div>
        <div className="pz-ad-foot-end">
          {!useful && !doc.plan ? (
            <span className="pz-ad-hint">Escreva a ideia principal para montar o plano.</span>
          ) : null}
          {doc.plan ? (
            <button type="button" className="pz-ad-go" onClick={() => setScreen('plan')}>
              <AdIcon name="flag" size={20} />
              Ver o plano de jogo
            </button>
          ) : (
            <button
              type="button"
              className="pz-ad-go"
              disabled={!useful || readOnly}
              onClick={() => setScreen('flow')}
            >
              <AdIcon name="flag" size={20} />
              {frameTool?.acao.nome ?? 'Montar plano de jogo'}
            </button>
          )}
        </div>
      </footer>

      {menu ? (
        <CardMenu
          card={menu.card}
          position={{ left: menu.left, top: menu.top }}
          readOnly={readOnly}
          onAction={cardAction}
          onClose={(focus) => {
            const anchor = menu.anchor
            setMenu(null)
            if (focus) anchor.focus()
          }}
        />
      ) : null}
      {dialog === 'draw' ? (
        <DrawDialog
          onClose={() => setDialog(null)}
          onDone={(strokes) => {
            setDialog(null)
            edit((current) => addMedia(current, { strokes })?.doc ?? current)
          }}
        />
      ) : null}
      {dialog === 'rename' ? (
        <RenameDialog
          title={doc.title}
          onClose={() => setDialog(null)}
          onSave={(title) => {
            setDialog(null)
            edit((current) => ({ ...current, title }))
          }}
        />
      ) : null}
      {dialog === 'compare' && state.conflict ? (
        <CompareDialog
          mine={doc}
          stored={state.conflict.document}
          onClose={() => setDialog(null)}
          onUseStored={() => {
            setDialog(null)
            board.keepStored()
          }}
          onKeepCopy={() => {
            setDialog(null)
            board.keepMineAsCopy()
          }}
        />
      ) : null}
    </div>
  )
}
