import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import type { EditorFrameInfo, EditorFrameToolKey } from '@sistemazero/ui/editor-frame'
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useDialogFocus } from '../../components/dialogFocus'
import { strokePath } from '../faisca/FaiscaArt'
import { FAISCA_DRAW_MAX_POINTS, FAISCA_DRAW_MAX_STROKES, simplifyStroke } from '../faisca/model'
import { cardName, type DeskCard } from './AdultDesk'
import { AdIcon, type AdIconName } from './icons'
import {
  ADULT_CARD_KINDS,
  ADULT_FIRST_QUESTIONS,
  ADULT_MORE_QUESTIONS,
  type AdultQuestion,
  adultCardKind,
  linkCards,
  questionKind,
  questionNode,
  referenceLink,
  setCardGroup,
  setCardLabels,
  setCardReference,
  unlink,
} from './model'

/** As teclas de um menu: setas, Home e End andam; Esc fecha e devolve o foco; Tab fecha. */
export function menuKeys(event: KeyboardEvent<HTMLElement>, onClose: (focus: boolean) => void) {
  const entries = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not(:disabled),[role="menuitemcheckbox"]:not(:disabled)',
    ),
  )
  const index = entries.indexOf(document.activeElement as HTMLElement)
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    onClose(true)
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    entries[(index + step + entries.length) % entries.length]?.focus()
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    ;(event.key === 'Home' ? entries[0] : entries.at(-1))?.focus()
  } else if (event.key === 'Tab') onClose(false)
}

/** Fecha o menu ao tocar fora dele. */
export function useOutside(
  open: boolean,
  refs: RefObject<HTMLElement | null>[],
  onClose: () => void,
) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    function outside(event: globalThis.PointerEvent) {
      const target = event.target as Node
      if (!refs.some((ref) => ref.current?.contains(target))) close.current()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, refs])
}

/** Uma janela do quadro (foco preso, Esc fecha, o foco volta a quem abriu). */
export function AdDialog({
  title,
  onClose,
  busy = false,
  children,
  wide = false,
  returnFocusTo,
  initialFocus,
  className,
}: {
  title: string
  onClose(): void
  busy?: boolean
  children: ReactNode
  wide?: boolean
  returnFocusTo?: RefObject<HTMLElement | null>
  /** O campo que recebe o foco ao abrir (sem ele, a própria janela). */
  initialFocus?: RefObject<HTMLElement | null>
  className?: string
}) {
  const card = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogFocus({ open: true, cardRef: card, busy, onClose, returnFocusTo, initialFocus })
  return (
    <div className="pz-ad-veil">
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pz-ad-dialog${wide ? ' is-wide' : ''}${className ? ` ${className}` : ''}`}
      >
        <div className="pz-ad-dialog-h">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="pz-ad-x"
            aria-label="Fechar"
            disabled={busy}
            onClick={onClose}
          >
            <AdIcon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export type CardAction =
  | 'edit'
  | 'labels'
  | 'reference'
  | 'links'
  | 'groups'
  | 'move'
  | 'duplicate'
  | 'remove'

const CARD_ACTIONS: { action: CardAction; icon: AdIconName; label: string; hint?: string }[] = [
  { action: 'edit', icon: 'pencil', label: 'Editar o texto', hint: 'Enter' },
  { action: 'labels', icon: 'tag', label: 'Etiquetas' },
  { action: 'reference', icon: 'link', label: 'Referência' },
  { action: 'links', icon: 'org', label: 'Ligar a outro cartão' },
  { action: 'groups', icon: 'folder', label: 'Pôr num grupo' },
  { action: 'move', icon: 'move', label: 'Mover com o teclado', hint: 'M' },
  { action: 'duplicate', icon: 'copy', label: 'Duplicar' },
]

/** O "…" do cartão (canvas "Organizar"). */
export function CardMenu({
  card,
  position,
  readOnly,
  onAction,
  onClose,
}: {
  card: DeskCard
  position: { left: number; top: number }
  readOnly: boolean
  onAction(action: CardAction): void
  onClose(focus: boolean): void
}) {
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus()
  }, [])
  useOutside(true, [menu], () => onClose(false))
  return (
    <div
      ref={menu}
      role="menu"
      aria-label={`Opções de ${cardName(card)}`}
      className="pz-ad-menu"
      style={position}
      onKeyDown={(event) => {
        if (event.key.toLowerCase() === 'm' && !readOnly) {
          event.preventDefault()
          onAction('move')
          return
        }
        menuKeys(event, onClose)
      }}
    >
      {CARD_ACTIONS.map((item) => (
        <button
          key={item.action}
          type="button"
          role="menuitem"
          disabled={readOnly && item.action !== 'edit'}
          onClick={() => onAction(item.action)}
        >
          <AdIcon name={item.icon} size={18} />
          <span>{item.label}</span>
          {item.hint ? <kbd>{item.hint}</kbd> : null}
        </button>
      ))}
      <hr className="pz-ad-menu-sep" />
      <button
        type="button"
        role="menuitem"
        className="is-danger"
        disabled={readOnly}
        onClick={() => onAction('remove')}
      >
        <AdIcon name="trash" size={18} />
        <span>Apagar</span>
      </button>
    </div>
  )
}

/** "Perguntas para desenvolver a ideia" (canvas "Perguntas"). */
export function QuestionsPanel({
  doc,
  readOnly,
  onGo,
  onCreate,
  onClose,
}: {
  doc: PensaBoardDocument
  readOnly: boolean
  onGo(question: AdultQuestion): void
  onCreate(question: AdultQuestion): void
  onClose(): void
}) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('h2')?.focus()
  }, [])
  const row = (question: AdultQuestion, onBoard: boolean) => {
    const kind = questionKind(question)
    const info = ADULT_CARD_KINDS[kind]
    const node = questionNode(doc, question)
    const answered = Boolean(node?.text.trim())
    let action: ReactNode
    if (answered)
      action = (
        <>
          <span className="pz-ad-tag is-ok">
            <AdIcon name="check" size={14} />
            Respondida
          </span>
          <button type="button" className="pz-ad-link" onClick={() => onGo(question)}>
            Ir para o cartão
          </button>
        </>
      )
    else if (onBoard || node)
      action = (
        <>
          <span className="pz-ad-tag">No quadro, sem texto</span>
          <button
            type="button"
            className="pz-ad-link"
            disabled={readOnly}
            onClick={() => onGo(question)}
          >
            Responder
          </button>
        </>
      )
    else
      action = (
        <button
          type="button"
          className="pz-ad-btn is-small"
          disabled={readOnly}
          onClick={() => onCreate(question)}
        >
          <AdIcon name="plus" size={16} />
          Criar cartão
        </button>
      )
    return (
      <li key={question} className="pz-ad-q" data-kind={kind}>
        <span className="pz-ad-ki">
          <AdIcon name={info.icon} size={18} />
        </span>
        <span className="pz-ad-q-text">
          <b>{info.question}</b>
          <span>{info.name}</span>
        </span>
        <span className="pz-ad-q-act">{action}</span>
      </li>
    )
  }
  return (
    <section ref={panel} className="pz-ad-panel" aria-labelledby="pz-ad-questions">
      <div className="pz-ad-panel-h">
        <h2 id="pz-ad-questions" tabIndex={-1}>
          Perguntas para desenvolver a ideia
        </h2>
        <button
          type="button"
          className="pz-ad-x"
          aria-label="Fechar as perguntas"
          onClick={onClose}
        >
          <AdIcon name="x" size={18} />
        </button>
      </div>
      <p className="pz-ad-muted">
        Responda as que ajudam. Cada pergunta leva ao cartão dela ou cria o que falta.
      </p>
      <span className="pz-ad-kicker">No quadro</span>
      <ul className="pz-ad-qs">{ADULT_FIRST_QUESTIONS.map((question) => row(question, true))}</ul>
      <span className="pz-ad-kicker">Para acrescentar, se quiser</span>
      <ul className="pz-ad-qs">{ADULT_MORE_QUESTIONS.map((question) => row(question, false))}</ul>
      <div className="pz-ad-tip">
        <AdIcon name="bulb" size={20} />
        <p>
          <b>Travou?</b> Pense num jogo ou brincadeira de que você gostava. O que dava vontade de
          continuar? Anote num cartão; isso também é ideia.
        </p>
      </div>
    </section>
  )
}

export type OrganizeTab = 'labels' | 'reference' | 'links' | 'groups'

const TABS: { tab: OrganizeTab; label: string; icon: AdIconName }[] = [
  { tab: 'labels', label: 'Etiquetas', icon: 'tag' },
  { tab: 'reference', label: 'Referência', icon: 'link' },
  { tab: 'links', label: 'Ligações', icon: 'org' },
  { tab: 'groups', label: 'Grupos', icon: 'folder' },
]

function nodeName(node: PensaBoardNode) {
  const name = ADULT_CARD_KINDS[adultCardKind(node)].name
  const text = node.text.trim()
  return text ? `${name}: ${text.length > 40 ? `${text.slice(0, 40)}…` : text}` : name
}

/** "Organizar cartão" (canvas "Organizar"): etiquetas, referência, ligações e grupos. */
export function OrganizePanel({
  doc,
  nodeId,
  tab,
  readOnly,
  onTab,
  onPick,
  edit,
  onClose,
}: {
  doc: PensaBoardDocument
  nodeId: string | null
  tab: OrganizeTab
  readOnly: boolean
  onTab(tab: OrganizeTab): void
  onPick(id: string): void
  edit(fn: (doc: PensaBoardDocument) => PensaBoardDocument): void
  onClose(): void
}) {
  const cards = doc.nodes.filter((node) => node.kind !== 'group')
  const node = cards.find((item) => item.id === nodeId) ?? cards[0] ?? null
  const [label, setLabel] = useState('')
  const [link, setLink] = useState(node?.reference ?? '')
  const [linkError, setLinkError] = useState('')
  const [group, setGroup] = useState('')
  const panel = useRef<HTMLElement>(null)
  const nodeIdNow = node?.id
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao trocar de cartão.
  useEffect(() => {
    setLink(cards.find((item) => item.id === nodeIdNow)?.reference ?? '')
    setLinkError('')
  }, [nodeIdNow])
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('h2')?.focus()
  }, [])
  const groups = doc.nodes.filter((item) => item.kind === 'group')
  const linked = node
    ? doc.links.filter((item) => item.from === node.id || item.to === node.id)
    : []
  const summary = node
    ? [
        node.labels.length
          ? `${node.labels.length} etiqueta${node.labels.length > 1 ? 's' : ''}`
          : null,
        node.reference ? '1 referência' : null,
        linked.length ? `${linked.length} ligaç${linked.length > 1 ? 'ões' : 'ão'}` : null,
        node.groupId
          ? `no grupo ${groups.find((item) => item.id === node.groupId)?.text ?? ''}`
          : null,
      ].filter(Boolean)
    : []
  return (
    <aside ref={panel} className="pz-ad-side" aria-labelledby="pz-ad-organize">
      <div className="pz-ad-panel-h">
        <h2 id="pz-ad-organize" tabIndex={-1}>
          Organizar cartão
        </h2>
        <button type="button" className="pz-ad-x" aria-label="Fechar a lateral" onClick={onClose}>
          <AdIcon name="x" size={18} />
        </button>
      </div>
      {!node ? (
        <p className="pz-ad-muted">Escreva num cartão para organizar.</p>
      ) : (
        <>
          <label className="pz-ad-field">
            <span>Cartão</span>
            <select value={node.id} onChange={(event) => onPick(event.target.value)}>
              {cards.map((item) => (
                <option key={item.id} value={item.id}>
                  {nodeName(item)}
                </option>
              ))}
            </select>
          </label>
          {/* biome-ignore lint/a11y/useSemanticElements: grupo de botões, sem formulário. */}
          <div className="pz-ad-chips" role="group" aria-label="O que organizar">
            {TABS.map((item) => (
              <button
                key={item.tab}
                type="button"
                className={`pz-ad-chip-btn${tab === item.tab ? ' is-on' : ''}`}
                aria-pressed={tab === item.tab}
                onClick={() => onTab(item.tab)}
              >
                <AdIcon name={item.icon} size={16} />
                {item.label}
              </button>
            ))}
          </div>
          {tab === 'labels' ? (
            <div className="pz-ad-side-body">
              <form
                className="pz-ad-inline"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!label.trim()) return
                  edit((doc) => setCardLabels(doc, node.id, [...node.labels, label]))
                  setLabel('')
                }}
              >
                <label className="pz-ad-field">
                  <span>Nova etiqueta</span>
                  <input
                    value={label}
                    maxLength={60}
                    disabled={readOnly || node.labels.length >= 8}
                    onChange={(event) => setLabel(event.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className="pz-ad-btn"
                  disabled={readOnly || !label.trim() || node.labels.length >= 8}
                >
                  Pôr etiqueta
                </button>
              </form>
              {node.labels.length ? (
                <ul className="pz-ad-pills">
                  {node.labels.map((item) => (
                    <li key={item}>
                      <span>{item}</span>
                      <button
                        type="button"
                        aria-label={`Tirar a etiqueta ${item}`}
                        disabled={readOnly}
                        onClick={() =>
                          edit((doc) =>
                            setCardLabels(
                              doc,
                              node.id,
                              node.labels.filter((value) => value !== item),
                            ),
                          )
                        }
                      >
                        <AdIcon name="x" size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pz-ad-muted">Sem etiquetas. Até 8 por cartão.</p>
              )}
            </div>
          ) : null}
          {tab === 'reference' ? (
            <form
              className="pz-ad-side-body"
              onSubmit={(event) => {
                event.preventDefault()
                if (!link.trim()) {
                  edit((doc) => setCardReference(doc, node.id, null))
                  setLinkError('')
                  return
                }
                const value = referenceLink(link)
                if (!value) {
                  setLinkError('Use um link que comece com https://')
                  return
                }
                setLinkError('')
                edit((doc) => setCardReference(doc, node.id, value))
              }}
            >
              <label className="pz-ad-field">
                <span>Link ou imagem</span>
                <input
                  type="url"
                  inputMode="url"
                  value={link}
                  placeholder="https://"
                  disabled={readOnly}
                  aria-invalid={linkError ? true : undefined}
                  aria-describedby={linkError ? 'pz-ad-link-error' : undefined}
                  onChange={(event) => setLink(event.target.value)}
                />
              </label>
              {linkError ? (
                <p id="pz-ad-link-error" className="pz-ad-error-text" role="alert">
                  {linkError}
                </p>
              ) : null}
              <p className="pz-ad-muted">
                A referência fica no quadro e não entra no plano. Serve para você voltar e conferir.
              </p>
              <div className="pz-ad-row">
                <button type="submit" className="pz-ad-btn" disabled={readOnly}>
                  Guardar a referência
                </button>
                {node.reference ? (
                  <button
                    type="button"
                    className="pz-ad-link"
                    disabled={readOnly}
                    onClick={() => {
                      setLink('')
                      edit((doc) => setCardReference(doc, node.id, null))
                    }}
                  >
                    Tirar
                  </button>
                ) : null}
              </div>
            </form>
          ) : null}
          {tab === 'links' ? (
            <div className="pz-ad-side-body">
              <p className="pz-ad-muted">Marque os cartões que têm a ver com este.</p>
              <ul className="pz-ad-checks">
                {cards
                  .filter((item) => item.id !== node.id)
                  .map((item) => {
                    const existing = doc.links.find(
                      (value) =>
                        (value.from === node.id && value.to === item.id) ||
                        (value.to === node.id && value.from === item.id),
                    )
                    return (
                      <li key={item.id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={Boolean(existing)}
                            disabled={readOnly}
                            onChange={() =>
                              edit((doc) =>
                                existing
                                  ? unlink(doc, existing.id)
                                  : linkCards(doc, node.id, item.id),
                              )
                            }
                          />
                          <span>{nodeName(item)}</span>
                        </label>
                      </li>
                    )
                  })}
              </ul>
            </div>
          ) : null}
          {tab === 'groups' ? (
            <div className="pz-ad-side-body">
              {groups.length ? (
                <fieldset className="pz-ad-checks">
                  <legend className="pz-sr-only">Grupo do cartão</legend>
                  <label>
                    <input
                      type="radio"
                      name="pz-ad-group"
                      checked={node.groupId === null}
                      disabled={readOnly}
                      onChange={() => edit((doc) => setCardGroup(doc, node.id, null))}
                    />
                    <span>Fora de grupo</span>
                  </label>
                  {groups.map((item) => (
                    <label key={item.id}>
                      <input
                        type="radio"
                        name="pz-ad-group"
                        checked={node.groupId === item.id}
                        disabled={readOnly}
                        onChange={() => edit((doc) => setCardGroup(doc, node.id, { id: item.id }))}
                      />
                      <span>{item.text}</span>
                    </label>
                  ))}
                </fieldset>
              ) : null}
              <form
                className="pz-ad-inline"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (!group.trim()) return
                  edit((doc) => setCardGroup(doc, node.id, { name: group }))
                  setGroup('')
                }}
              >
                <label className="pz-ad-field">
                  <span>Grupo novo</span>
                  <input
                    value={group}
                    maxLength={120}
                    placeholder="Regras do jogo"
                    disabled={readOnly}
                    onChange={(event) => setGroup(event.target.value)}
                  />
                </label>
                <button type="submit" className="pz-ad-btn" disabled={readOnly || !group.trim()}>
                  Criar e pôr
                </button>
              </form>
            </div>
          ) : null}
          <div className="pz-ad-side-sum">
            <span className="pz-ad-kicker">Neste cartão</span>
            <p>{summary.length ? summary.join(' · ') : 'Nada organizado ainda.'}</p>
          </div>
          <button type="button" className="pz-ad-btn is-primary" onClick={onClose}>
            Concluir
          </button>
        </>
      )}
    </aside>
  )
}

type Point = { x: number; y: number }

/** "Desenhar": a folha de desenho que vira um cartão do quadro. */
export function DrawDialog({
  onDone,
  onClose,
}: {
  onDone(strokes: Point[][]): void
  onClose(): void
}) {
  const [strokes, setStrokes] = useState<Point[][]>([])
  const [live, setLive] = useState<Point[] | null>(null)
  const pad = useRef<SVGSVGElement>(null)
  const full = strokes.length >= FAISCA_DRAW_MAX_STROKES
  function point(event: PointerEvent): Point {
    const rect = pad.current?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return { x: 0, y: 0 }
    const scale = Math.min(rect.width / 640, rect.height / 400)
    const left = rect.left + (rect.width - 640 * scale) / 2
    const top = rect.top + (rect.height - 400 * scale) / 2
    return {
      x: Math.max(0, Math.min(640, Math.round((event.clientX - left) / scale))),
      y: Math.max(0, Math.min(400, Math.round((event.clientY - top) / scale))),
    }
  }
  function end() {
    if (live?.length)
      setStrokes((all) => [...all, simplifyStroke(live)].slice(0, FAISCA_DRAW_MAX_STROKES))
    setLive(null)
  }
  return (
    <AdDialog title="Desenhar" onClose={onClose} wide>
      <p className="pz-ad-muted">
        Desenhe com o mouse, o dedo ou a caneta. O desenho vira um cartão.
      </p>
      <svg
        ref={pad}
        className="pz-ad-pad"
        viewBox="0 0 640 400"
        role="img"
        aria-label="Folha de desenho"
        onPointerDown={(event) => {
          if (full) return
          ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
          setLive([point(event)])
        }}
        onPointerMove={(event) => {
          if (!live || live.length >= FAISCA_DRAW_MAX_POINTS * 4) return
          setLive([...live, point(event)])
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {[...strokes, ...(live ? [live] : [])].map((stroke, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem.
          <path key={index} d={strokePath(stroke)} />
        ))}
      </svg>
      {full ? <p className="pz-ad-muted">A folha está cheia. Use Pronto ou Desfazer.</p> : null}
      <div className="pz-ad-row is-end">
        <button
          type="button"
          className="pz-ad-btn"
          disabled={!strokes.length}
          onClick={() => setStrokes((all) => all.slice(0, -1))}
        >
          <AdIcon name="undo" size={18} />
          Desfazer
        </button>
        <button
          type="button"
          className="pz-ad-btn"
          disabled={!strokes.length}
          onClick={() => setStrokes([])}
        >
          Limpar
        </button>
        <button
          type="button"
          className="pz-ad-btn is-primary"
          disabled={!strokes.length}
          onClick={() => onDone(strokes)}
        >
          Pronto
        </button>
      </div>
    </AdDialog>
  )
}

/** A reserva do seletor sem o host (playground, testes); no Família vem do `chrome.frame`. */
export const FAMILIA_TOOLS: readonly FamiliaTool[] = [
  { id: 'pensa', name: 'Pensa', href: '/pensa', note: 'Ideias e planos' },
  { id: 'pinta', name: 'Pinta', href: '/pinta', note: 'Desenhos' },
  { id: 'molda', name: 'Molda', href: '/molda', note: 'Modelos 3D' },
  { id: 'estudio', name: 'Estúdio', href: '/estudio', note: 'Jogos' },
]

export interface FamiliaTool {
  id: EditorFrameToolKey
  name: string
  href: string
  note: string
}

const TOOL_ICON = {
  pensa: 'bulb',
  pinta: 'palette',
  molda: 'cube',
  estudio: 'pad',
  sonora: 'music',
  'meu-computador': 'monitor',
} as const

/** As ferramentas do seletor: as do host (fonte única do Família) ou a reserva. */
export function familiaTools(frame: EditorFrameInfo | null | undefined): readonly FamiliaTool[] {
  if (!frame?.tools.length) return FAMILIA_TOOLS
  return frame.tools.map((tool) => ({
    id: tool.key,
    name: tool.nome,
    href: tool.href,
    note: tool.descricao,
  }))
}

/** O seletor das quatro ferramentas (o nome da ferramenta no cabeçalho). */
export function ToolMenu({
  current,
  onClose,
  anchor,
  tools = FAMILIA_TOOLS,
  onNavigate,
}: {
  current: EditorFrameToolKey
  onClose(focus: boolean): void
  anchor: RefObject<HTMLElement | null>
  tools?: readonly FamiliaTool[]
  /** Clique simples num item: a navegação do host, sem recarregar. */
  onNavigate?: (href: string) => void
}) {
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [])
  useOutside(true, [menu, anchor], () => onClose(false))
  return (
    <div
      ref={menu}
      role="menu"
      aria-label="Ferramentas do Família"
      className="pz-ad-menu pz-ad-tools"
      onKeyDown={(event) => menuKeys(event, onClose)}
    >
      <span className="pz-ad-kicker">Ferramentas do Família</span>
      {tools.map((tool) => (
        <a
          key={tool.id}
          role="menuitem"
          href={tool.href}
          data-tool={tool.id}
          aria-current={tool.id === current ? 'page' : undefined}
          onClick={(event) => {
            if (tool.id === current) {
              event.preventDefault()
              onClose(true)
              return
            }
            const plain =
              event.button === 0 &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            if (onNavigate && plain) {
              event.preventDefault()
              onClose(false)
              onNavigate(tool.href)
            }
          }}
        >
          <span className="pz-ad-tile" data-tool={tool.id}>
            <AdIcon name={TOOL_ICON[tool.id]} size={20} />
          </span>
          <span className="pz-ad-tools-name">
            <b>{tool.name}</b>
            <span>{tool.note}</span>
          </span>
          {tool.id === current ? <AdIcon name="check" size={18} /> : null}
        </a>
      ))}
      <p className="pz-ad-menu-note">
        O quadro aberto fica guardado. Voltar ao Pensa reabre o mesmo quadro.
      </p>
    </div>
  )
}

export interface AdultPrefs {
  largeText: boolean
  lessMotion: boolean
  supportQuestions: boolean
}

export const DEFAULT_PREFS: AdultPrefs = {
  largeText: false,
  lessMotion: false,
  supportQuestions: true,
}

const PREF_ROWS: { key: keyof AdultPrefs; label: string }[] = [
  { key: 'largeText', label: 'Texto maior nos cartões' },
  { key: 'lessMotion', label: 'Menos movimento' },
  { key: 'supportQuestions', label: 'Perguntas de apoio nos cartões' },
]

/** "Preferências" do cabeçalho: só a tela deste aparelho. */
export function PrefsMenu({
  prefs,
  onChange,
  onClose,
  onDownload,
  anchor,
}: {
  prefs: AdultPrefs
  onChange(prefs: AdultPrefs): void
  onClose(focus: boolean): void
  /** "Baixar uma cópia deste quadro" (o arquivo que "Abrir cópia de um quadro" lê). */
  onDownload?(): void
  anchor: RefObject<HTMLElement | null>
}) {
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitemcheckbox"]')?.focus()
  }, [])
  useOutside(true, [menu, anchor], () => onClose(false))
  return (
    <div
      ref={menu}
      role="menu"
      aria-label="Preferências"
      className="pz-ad-menu pz-ad-prefs"
      onKeyDown={(event) => menuKeys(event, onClose)}
    >
      {PREF_ROWS.map((row) => (
        <button
          key={row.key}
          type="button"
          role="menuitemcheckbox"
          aria-checked={prefs[row.key]}
          onClick={() => onChange({ ...prefs, [row.key]: !prefs[row.key] })}
        >
          <span className={`pz-ad-switch${prefs[row.key] ? ' is-on' : ''}`} aria-hidden="true" />
          <span>{row.label}</span>
        </button>
      ))}
      {onDownload ? (
        <>
          <hr className="pz-ad-menu-sep" />
          <button type="button" role="menuitem" onClick={onDownload}>
            <AdIcon name="download" size={18} />
            <span>Baixar uma cópia deste quadro</span>
          </button>
        </>
      ) : null}
    </div>
  )
}

/** "Mudar o nome". */
export function RenameDialog({
  title,
  onSave,
  onClose,
}: {
  title: string
  onSave(title: string): void
  onClose(): void
}) {
  const [value, setValue] = useState(title)
  const field = useRef<HTMLInputElement>(null)
  const clean = value.trim()
  return (
    <AdDialog title="Mudar o nome" onClose={onClose} initialFocus={field}>
      <form
        className="pz-ad-side-body"
        onSubmit={(event) => {
          event.preventDefault()
          if (!clean) return
          onSave(clean.slice(0, 120))
        }}
      >
        <label className="pz-ad-field">
          <span>Nome do quadro</span>
          <input
            ref={field}
            value={value}
            maxLength={120}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="pz-ad-row is-end">
          <button type="button" className="pz-ad-btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="pz-ad-btn is-primary" disabled={!clean}>
            Guardar o nome
          </button>
        </div>
      </form>
    </AdDialog>
  )
}

/** "Ver o que mudou": o meu quadro e o guardado lado a lado. */
export function CompareDialog({
  mine,
  stored,
  onUseStored,
  onKeepCopy,
  onClose,
}: {
  mine: PensaBoardDocument
  stored: PensaBoardDocument
  onUseStored(): void
  onKeepCopy(): void
  onClose(): void
}) {
  const column = (title: string, doc: PensaBoardDocument) => {
    const cards = doc.nodes.filter((node) => node.kind !== 'group')
    return (
      <section className="pz-ad-compare-col">
        <h3>{title}</h3>
        <p className="pz-ad-muted">
          <b>{doc.title}</b> · {cards.length === 1 ? '1 cartão' : `${cards.length} cartões`}
        </p>
        <ul>
          {cards.map((node) => (
            <li key={node.id}>{nodeName(node)}</li>
          ))}
        </ul>
      </section>
    )
  }
  return (
    <AdDialog title="O que mudou" onClose={onClose} wide>
      <div className="pz-ad-compare">
        {column('O que você escreveu aqui', mine)}
        {column('A versão guardada', stored)}
      </div>
      <div className="pz-ad-row is-end">
        <button type="button" className="pz-ad-btn" onClick={onUseStored}>
          Usar a versão guardada
        </button>
        <button type="button" className="pz-ad-btn is-primary" onClick={onKeepCopy}>
          Guardar o meu como cópia
        </button>
      </div>
    </AdDialog>
  )
}
