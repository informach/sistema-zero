import type { PensaBoardDocument, PensaBoardNode } from '@sistemazero/core/pensa'
import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { strokePath } from '../faisca/FaiscaArt'
import { AdIcon } from './icons'
import {
  ADULT_CARD_KINDS,
  ADULT_CARD_WIDTH,
  ADULT_FIRST_QUESTIONS,
  ADULT_MAIN_CARD_WIDTH,
  ADULT_QUESTION_PLACES,
  type AdultCardKind,
  type AdultQuestion,
  adultCardKind,
  questionKind,
  questionNode,
} from './model'

/**
 * A mesa do quadro do Família (canvas "Quadro", "Exemplo" e "Lista"): os cartões, os grupos e as
 * ligações. Um cartão sem nó (`node: null`) é só da tela: a pergunta que ainda não tem resposta
 * ou o "+ Cartão" ainda sem texto. Ele vira cartão de verdade no primeiro texto, com a MESMA
 * chave (o foco fica no campo).
 */
export interface DeskCard {
  key: string
  node: PensaBoardNode | null
  /** A pergunta que o cartão responde (a do lugar, ou a Decisão e a Dúvida). */
  question: AdultQuestion | null
  kind: AdultCardKind
  x: number
  y: number
  width: number
}

export interface DeskOptions {
  /** As perguntas de apoio aparecem como cartões vazios (Personagem, Desafio, Como vencer). */
  supportQuestions: boolean
  /** Perguntas que a pessoa pediu ("Criar cartão" no painel). */
  shown: ReadonlySet<AdultQuestion>
  /** O "+ Cartão" ainda sem texto. */
  draft: { x: number; y: number } | null
  /** A chave de um cartão que nasceu de um rascunho (o foco não sai do campo). */
  aliases: ReadonlyMap<string, string>
}

const QUESTION_ORDER: AdultQuestion[] = [
  'ideia',
  'personagem',
  'desafio',
  'vencer',
  'cenario',
  'movimento',
  'erro',
  'decisao',
  'duvida',
]

/** A pergunta que um nó responde (o primeiro da Decisão e da Dúvida). */
function nodeQuestion(doc: PensaBoardDocument, node: PensaBoardNode): AdultQuestion | null {
  if (node.slot && node.slot !== 'anotacao') return node.slot
  if (node.role === 'decision' && questionNode(doc, 'decisao')?.id === node.id) return 'decisao'
  if (node.role === 'question' && questionNode(doc, 'duvida')?.id === node.id) return 'duvida'
  return null
}

export function cardWidth(question: AdultQuestion | null) {
  return question === 'ideia' ? ADULT_MAIN_CARD_WIDTH : ADULT_CARD_WIDTH
}

/** A chave estável do cartão de um nó. */
export function nodeKey(
  doc: PensaBoardDocument,
  node: PensaBoardNode,
  aliases: ReadonlyMap<string, string>,
) {
  const question = nodeQuestion(doc, node)
  if (question) return `q:${question}`
  return aliases.get(node.id) ?? node.id
}

/** Os cartões da mesa: os nós (menos os grupos) e os que ainda são só da tela. */
export function deskCards(doc: PensaBoardDocument, options: DeskOptions): DeskCard[] {
  const cards: DeskCard[] = []
  for (const node of doc.nodes) {
    if (node.kind === 'group') continue
    const question = nodeQuestion(doc, node)
    cards.push({
      key: nodeKey(doc, node, options.aliases),
      node,
      question,
      kind: adultCardKind(node),
      x: node.x,
      y: node.y,
      width: cardWidth(question),
    })
  }
  const wanted = new Set<AdultQuestion>(['ideia', ...options.shown])
  if (options.supportQuestions) for (const question of ADULT_FIRST_QUESTIONS) wanted.add(question)
  for (const question of QUESTION_ORDER) {
    if (!wanted.has(question) || questionNode(doc, question)) continue
    const place = ADULT_QUESTION_PLACES[question]
    cards.push({
      key: `q:${question}`,
      node: null,
      question,
      kind: questionKind(question),
      x: place.x,
      y: place.y,
      width: cardWidth(question),
    })
  }
  if (options.draft)
    cards.push({
      key: 'draft',
      node: null,
      question: null,
      kind: 'ano',
      x: options.draft.x,
      y: options.draft.y,
      width: ADULT_CARD_WIDTH,
    })
  return cards
}

/** O nome do cartão ("Personagem", "Anotação"…). */
export function cardName(card: Pick<DeskCard, 'kind'>) {
  return ADULT_CARD_KINDS[card.kind].name
}

const FALLBACK_HEIGHT = 140
const GROUP_PAD = 16
const GROUP_LABEL = 44

interface Box {
  x: number
  y: number
  width: number
  height: number
}

function groupBox(group: PensaBoardNode, members: Box[]): Box {
  if (!members.length) return { x: group.x, y: group.y, width: 320, height: 96 }
  const left = Math.min(...members.map((box) => box.x)) - GROUP_PAD
  const top = Math.min(...members.map((box) => box.y)) - GROUP_PAD - GROUP_LABEL
  const right = Math.max(...members.map((box) => box.x + box.width)) + GROUP_PAD
  const bottom = Math.max(...members.map((box) => box.y + box.height)) + GROUP_PAD
  return { x: left, y: top, width: right - left, height: bottom - top }
}

export interface DeskProps {
  doc: PensaBoardDocument
  cards: DeskCard[]
  zoom: number
  readOnly: boolean
  selectedKey: string | null
  largeText: boolean
  supportQuestions: boolean
  emptyHint: boolean
  onSelect(key: string | null): void
  onWrite(card: DeskCard, text: string): void
  onMove(id: string, dx: number, dy: number, kind: 'text' | 'now'): void
  onMenu(card: DeskCard, anchor: HTMLElement): void
  registerField(key: string, element: HTMLTextAreaElement | null): void
  registerCard(key: string, element: HTMLElement | null): void
}

interface Drag {
  key: string
  id: string
  startX: number
  startY: number
  dx: number
  dy: number
  pointer: number
}

/** A mesa com zoom: um palco do tamanho dos cartões, escalado dentro de uma caixa do tamanho certo. */
export function AdultDesk(props: DeskProps) {
  const { doc, cards, zoom } = props
  const heights = useRef(new Map<string, number>())
  const stage = useRef<HTMLDivElement>(null)
  const [, setMeasured] = useState(0)
  const [drag, setDrag] = useState<Drag | null>(null)

  // As alturas de verdade (para as ligações e os grupos); sem medida, uma altura padrão.
  useLayoutEffect(() => {
    const root = stage.current
    if (!root) return
    let changed = false
    for (const element of root.querySelectorAll<HTMLElement>('[data-card-key]')) {
      const key = element.dataset.cardKey ?? ''
      const height = element.offsetHeight || FALLBACK_HEIGHT
      if (heights.current.get(key) !== height) {
        heights.current.set(key, height)
        changed = true
      }
    }
    if (changed) setMeasured((value) => value + 1)
  })

  const offset = (card: DeskCard) => {
    if (!drag || !card.node) return { x: 0, y: 0 }
    if (card.key === drag.key || card.node.groupId === drag.id) return { x: drag.dx, y: drag.dy }
    return { x: 0, y: 0 }
  }
  const boxOf = (card: DeskCard): Box => {
    const shift = offset(card)
    return {
      x: card.x + shift.x,
      y: card.y + shift.y,
      width: card.width,
      height: heights.current.get(card.key) ?? FALLBACK_HEIGHT,
    }
  }
  const byId = new Map(cards.flatMap((card) => (card.node ? [[card.node.id, card] as const] : [])))
  const groups = doc.nodes
    .filter((node) => node.kind === 'group')
    .map((group) => {
      const members = cards.filter((card) => card.node?.groupId === group.id).map(boxOf)
      const box = groupBox(group, members)
      const moving = drag?.id === group.id
      return {
        group,
        box: moving ? { ...box, x: box.x + drag.dx, y: box.y + drag.dy } : box,
        empty: !members.length,
      }
    })
  const all = [...cards.map(boxOf), ...groups.map((item) => item.box)]
  const width = Math.max(1260, ...all.map((box) => box.x + box.width + 40))
  const hintTop = Math.max(...cards.map((card) => boxOf(card).y + boxOf(card).height), 460) + 24
  const height = Math.max(560, ...all.map((box) => box.y + box.height + 40), hintTop + 60)

  function startDrag(event: PointerEvent, key: string, id: string) {
    if (props.readOnly || event.button !== 0) return
    if ((event.target as HTMLElement).closest('button')) return
    event.preventDefault()
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
    setDrag({
      key,
      id,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      dy: 0,
      pointer: event.pointerId,
    })
    props.onSelect(key)
  }
  function moveDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return
    setDrag({
      ...drag,
      dx: Math.round((event.clientX - drag.startX) / zoom),
      dy: Math.round((event.clientY - drag.startY) / zoom),
    })
  }
  function endDrag(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return
    if (drag.dx || drag.dy) props.onMove(drag.id, drag.dx, drag.dy, 'now')
    setDrag(null)
  }
  const dragHandlers = (key: string, id: string) => ({
    onPointerDown: (event: PointerEvent) => startDrag(event, key, id),
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: () => setDrag(null),
  })

  return (
    <div className="pz-ad-zoom" style={{ width: width * zoom, height: height * zoom }}>
      <div
        ref={stage}
        className="pz-ad-stage"
        style={{ width, height, transform: zoom === 1 ? undefined : `scale(${zoom})` }}
      >
        {groups.map(({ group, box, empty }) => (
          <section
            key={group.id}
            className="pz-ad-group"
            aria-label={`Grupo ${group.text}`}
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
            data-empty={empty || undefined}
          >
            <div className="pz-ad-group-h" {...dragHandlers(group.id, group.id)}>
              {props.readOnly ? null : (
                <span className="pz-ad-grip" title="Arraste pelo título">
                  <AdIcon name="grip" size={16} />
                </span>
              )}
              <span>
                Grupo · <b>{group.text}</b>
              </span>
            </div>
          </section>
        ))}
        <svg className="pz-ad-wires" width={width} height={height} aria-hidden="true">
          {doc.links.map((link) => {
            const from = byId.get(link.from)
            const to = byId.get(link.to)
            if (!from || !to) return null
            const a = boxOf(from)
            const b = boxOf(to)
            const below = b.y > a.y + a.height
            const above = a.y > b.y + b.height
            const ax = a.x + a.width / 2
            const bx = b.x + b.width / 2
            if (below || above) {
              const ay = below ? a.y + a.height : a.y
              const by = below ? b.y : b.y + b.height
              const mid = (ay + by) / 2
              return (
                <path key={link.id} d={`M${ax} ${ay} C${ax} ${mid} ${bx} ${mid} ${bx} ${by}`} />
              )
            }
            const right = b.x > a.x
            const ay = a.y + a.height / 2
            const by = b.y + b.height / 2
            const sx = right ? a.x + a.width : a.x
            const ex = right ? b.x : b.x + b.width
            const mid = (sx + ex) / 2
            return <path key={link.id} d={`M${sx} ${ay} C${mid} ${ay} ${mid} ${by} ${ex} ${by}`} />
          })}
        </svg>
        {cards.map((card) => {
          const box = boxOf(card)
          return (
            <AdultCard
              key={card.key}
              card={card}
              doc={doc}
              style={{ left: box.x, top: box.y, width: card.width }}
              selected={props.selectedKey === card.key}
              dragging={drag?.key === card.key}
              readOnly={props.readOnly}
              largeText={props.largeText}
              supportQuestions={props.supportQuestions}
              headerHandlers={card.node ? dragHandlers(card.key, card.node.id) : undefined}
              onSelect={() => props.onSelect(card.key)}
              onWrite={(text) => props.onWrite(card, text)}
              onMove={(dx, dy) => card.node && props.onMove(card.node.id, dx, dy, 'text')}
              onMenu={(anchor) => props.onMenu(card, anchor)}
              registerField={(element) => props.registerField(card.key, element)}
              registerCard={(element) => props.registerCard(card.key, element)}
            />
          )
        })}
        {props.emptyHint ? (
          <p className="pz-ad-hint" style={{ top: hintTop }}>
            Comece pela ideia principal. Responda às outras perguntas se quiser, em qualquer ordem.
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** O texto de apoio de um cartão (só da tela; nunca é guardado). */
export function cardPlaceholder(card: DeskCard, supportQuestions: boolean) {
  if (card.question === 'ideia') return ADULT_CARD_KINDS.main.question
  if (!supportQuestions) return 'Escreva aqui'
  if (card.node?.kind === 'image' || card.node?.kind === 'drawing')
    return 'Escreva uma legenda, se quiser'
  return ADULT_CARD_KINDS[card.kind].question
}

/** O campo cresce com o texto (sem barra de rolagem dentro do cartão). */
function grow(element: HTMLTextAreaElement | null) {
  if (!element) return
  element.style.height = 'auto'
  if (element.scrollHeight) element.style.height = `${element.scrollHeight}px`
}

export function AdultCard({
  card,
  style,
  selected,
  dragging,
  readOnly,
  largeText,
  supportQuestions,
  headerHandlers,
  onSelect,
  onWrite,
  onMove,
  onMenu,
  registerField,
  registerCard,
}: {
  card: DeskCard
  doc: PensaBoardDocument
  style?: CSSProperties
  selected: boolean
  dragging?: boolean
  readOnly: boolean
  largeText: boolean
  supportQuestions: boolean
  headerHandlers?: HTMLAttributes<HTMLDivElement>
  onSelect(): void
  onWrite(text: string): void
  onMove?(dx: number, dy: number): void
  onMenu(anchor: HTMLElement): void
  registerField(element: HTMLTextAreaElement | null): void
  registerCard(element: HTMLElement | null): void
}) {
  const info = ADULT_CARD_KINDS[card.kind]
  const name = card.key === 'draft' ? 'Cartão novo' : info.name
  const field = useRef<HTMLTextAreaElement | null>(null)
  const node = card.node
  const text = node?.text ?? ''
  const fieldId = `pz-ad-f-${card.key.replace(/[^a-z0-9-]/gi, '')}`
  // biome-ignore lint/correctness/useExhaustiveDependencies: o tamanho segue o texto e a letra.
  useLayoutEffect(() => grow(field.current), [text, largeText])

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter') {
      event.preventDefault()
      field.current?.focus()
      return
    }
    if (!onMove || !node || readOnly) return
    const step = event.shiftKey ? 40 : 8
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    onMove(move[0], move[1])
  }

  return (
    <article
      ref={registerCard}
      data-card-key={card.key}
      data-kind={card.kind}
      className={`pz-ad-nt${card.question === 'ideia' ? ' pz-ad-nt--main' : ''}${node ? '' : ' is-virtual'}${selected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}`}
      style={style}
      aria-label={name}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: o cartão é escolhido e movido pelo teclado.
      tabIndex={0}
      onFocus={(event) => {
        if (event.target === event.currentTarget || !selected) onSelect()
      }}
      onKeyDown={keyDown}
    >
      <div className="pz-ad-nt-h" {...headerHandlers}>
        <span className="pz-ad-ki">
          <AdIcon name={info.icon} size={18} />
        </span>
        <b>{name}</b>
        {node && !readOnly ? (
          <span className="pz-ad-grip" title="Arraste pelo título">
            <AdIcon name="grip" size={16} />
          </span>
        ) : null}
        {node ? (
          <button
            type="button"
            className="pz-ad-mn"
            aria-label={`Opções de ${name}`}
            aria-haspopup="menu"
            onClick={(event) => onMenu(event.currentTarget)}
          >
            <AdIcon name="dots" size={20} />
          </button>
        ) : null}
      </div>
      {node?.kind === 'drawing' ? (
        <svg
          className="pz-ad-drawing"
          viewBox="0 0 640 400"
          role="img"
          aria-label="Desenho do quadro"
        >
          {node.strokes.map((stroke, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: os traços não mudam de lugar.
            <path key={index} d={strokePath(stroke)} />
          ))}
        </svg>
      ) : null}
      {node?.kind === 'image' && node.image ? (
        <img className="pz-ad-image" src={node.image} alt="Imagem do quadro" />
      ) : null}
      <label className="pz-sr-only" htmlFor={fieldId}>
        {name}
      </label>
      {readOnly ? (
        <p className={text ? 'pz-ad-text' : 'pz-ad-text is-empty'} id={fieldId}>
          {text || (node ? '' : cardPlaceholder(card, supportQuestions))}
        </p>
      ) : (
        <textarea
          ref={(element) => {
            field.current = element
            registerField(element)
          }}
          id={fieldId}
          className="pz-ad-text"
          rows={card.question === 'ideia' ? 3 : 2}
          tabIndex={-1}
          maxLength={4000}
          value={text}
          placeholder={cardPlaceholder(card, supportQuestions)}
          onFocus={onSelect}
          onChange={(event) => {
            grow(event.currentTarget)
            onWrite(event.currentTarget.value)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            event.currentTarget.closest<HTMLElement>('[data-card-key]')?.focus()
          }}
        />
      )}
      {node && (node.labels.length || node.reference) ? (
        <div className="pz-ad-meta">
          {node.labels.map((label) => (
            <span key={label} className="pz-ad-chip">
              <AdIcon name="tag" size={14} />
              {label}
            </span>
          ))}
          {node.reference ? (
            <a className="pz-ad-chip" href={node.reference} target="_blank" rel="noreferrer">
              <AdIcon name="link" size={14} />
              {referenceHost(node.reference)}
            </a>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export function referenceHost(reference: string) {
  try {
    return new URL(reference).host
  } catch {
    return reference
  }
}

/** "Lista": os mesmos cartões, um embaixo do outro. A ordem da lista não move nada no quadro. */
export function AdultList({
  doc,
  cards,
  readOnly,
  selectedKey,
  largeText,
  supportQuestions,
  onSelect,
  onWrite,
  onReorder,
  onMenu,
  registerField,
  registerCard,
}: {
  doc: PensaBoardDocument
  cards: DeskCard[]
  readOnly: boolean
  selectedKey: string | null
  largeText: boolean
  supportQuestions: boolean
  onSelect(key: string): void
  onWrite(card: DeskCard, text: string): void
  onReorder(id: string, direction: -1 | 1): void
  onMenu(card: DeskCard, anchor: HTMLElement): void
  registerField(key: string, element: HTMLTextAreaElement | null): void
  registerCard(key: string, element: HTMLElement | null): void
}) {
  const real = cards.filter((card) => card.node)
  const virtual = cards.filter((card) => !card.node)
  const ordered = [
    ...virtual.filter((card) => card.question === 'ideia'),
    ...real,
    ...virtual.filter((card) => card.question !== 'ideia'),
  ]
  const count = real.length
  return (
    <div className="pz-ad-list">
      <p className="pz-ad-list-note">
        {count === 0
          ? 'Os mesmos cartões do quadro, um embaixo do outro.'
          : `${count === 1 ? '1 cartão' : `${count} cartões`} · a ordem da lista não muda o lugar deles no quadro.`}
      </p>
      <ol>
        {ordered.map((card) => {
          const index = card.node ? real.indexOf(card) : -1
          const name = cardName(card)
          return (
            <li key={card.key} className="pz-ad-list-row">
              <AdultCard
                card={card}
                doc={doc}
                selected={selectedKey === card.key}
                readOnly={readOnly}
                largeText={largeText}
                supportQuestions={supportQuestions}
                onSelect={() => onSelect(card.key)}
                onWrite={(text) => onWrite(card, text)}
                onMenu={(anchor) => onMenu(card, anchor)}
                registerField={(element) => registerField(card.key, element)}
                registerCard={(element) => registerCard(card.key, element)}
              />
              {card.node && !readOnly ? (
                <div className="pz-ad-list-move">
                  <button
                    type="button"
                    className="pz-ad-tb"
                    aria-label={`Subir ${name}`}
                    disabled={index <= 0}
                    onClick={() => card.node && onReorder(card.node.id, -1)}
                  >
                    <AdIcon name="up" size={18} />
                  </button>
                  <button
                    type="button"
                    className="pz-ad-tb"
                    aria-label={`Descer ${name}`}
                    disabled={index >= real.length - 1}
                    onClick={() => card.node && onReorder(card.node.id, 1)}
                  >
                    <AdIcon name="down" size={18} />
                  </button>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
