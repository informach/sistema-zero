/**
 * O quadro da Faísca (proposta "Pensa Faísca", canvas aprovado em 15/12/2026): cinco lugares
 * fixos (Quem?, Onde?, Primeiro, Depois e No final), uma coisa em cada lugar. Módulo PURO: lê e
 * escreve o documento de sempre do quadro (`PensaBoardDocument`), sem schema novo nem migration.
 *
 * Como o documento guarda (os papéis ficam nas etiquetas, `labels`):
 * - o lugar é um `group` com a etiqueta `faisca:<lugar>` e o título no texto;
 * - a coisa do lugar é o único nó com `groupId` do lugar:
 *   - figura pronta: `text` com `figura:<id>` (o id de `@sistemazero/core/cena-art`);
 *   - ação: `text` com `acao:<id>` (o personagem é o de Quem?, lido na hora);
 *   - desenho: `drawing` com os traços;
 *   - desenho do Pinta ("Minhas criações"): `image` com a miniatura (WebP) e `pinta:<id>`;
 *   - só o balão: `text` sem etiqueta.
 *   O texto do nó é o balão ("O sapo pula na folha").
 *
 * Quadro que não cabe nisso (um lugar com duas coisas, um nó fora dos lugares) abre no quadro
 * livre de sempre: nada do que a criança fez some.
 */

import { CENA_READY_ART, cenaReadyArtById, svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import {
  faiscaAction,
  faiscaFigureArticle,
  PENSA_FAISCA_SLOTS,
  type PensaBoardDocument,
  type PensaBoardNode,
  pensaBoardNode,
} from '@sistemazero/core/pensa'
import { isFaiscaPintaSketchId } from '@sistemazero/core/pensa/faisca'
import type { PensaPintaSketchOrigin } from '../../core/types'
import { quadroDoGrupo } from '../explorador/nomesDosQuadros'

export const FAISCA_SLOT_IDS = PENSA_FAISCA_SLOTS
export type FaiscaSlotId = (typeof FAISCA_SLOT_IDS)[number]
export type FaiscaSlotKind = 'char' | 'place' | 'step'

export interface FaiscaSlotInfo {
  id: FaiscaSlotId
  label: string
  /** A pergunta do lugar (o Zappy pergunta e a voz lê). */
  ask: string
  kind: FaiscaSlotKind
  /** O título da escolha de figura. */
  pick: string
  sample: string
  /** O número do passo (1, 2 e 3); `null` em Quem e Onde. */
  num: number | null
  x: number
  y: number
}

export const FAISCA_SLOTS: readonly FaiscaSlotInfo[] = [
  {
    id: 'quem',
    label: 'Quem?',
    ask: 'Quem vai brincar?',
    kind: 'char',
    pick: 'Escolha quem vai brincar',
    sample: 'Um sapo bem pulador',
    num: null,
    x: 40,
    y: 40,
  },
  {
    id: 'onde',
    label: 'Onde?',
    ask: 'Onde fica a brincadeira?',
    kind: 'place',
    pick: 'Escolha o lugar',
    sample: 'Uma lagoa cheia de flores',
    num: null,
    x: 520,
    y: 40,
  },
  {
    id: 'primeiro',
    label: 'Primeiro',
    ask: 'O que acontece primeiro?',
    kind: 'step',
    pick: 'O que aparece primeiro?',
    sample: 'O sapo pula na folha',
    num: 1,
    x: 40,
    y: 360,
  },
  {
    id: 'depois',
    label: 'Depois',
    ask: 'E depois, o que acontece?',
    kind: 'step',
    pick: 'O que aparece depois?',
    sample: 'Ele encontra um peixe amigo',
    num: 2,
    x: 320,
    y: 360,
  },
  {
    id: 'final',
    label: 'No final',
    ask: 'Como termina?',
    kind: 'step',
    pick: 'Como termina?',
    sample: 'Os dois brincam até a noite chegar',
    num: 3,
    x: 600,
    y: 360,
  },
]

export const FAISCA_SLOT: Readonly<Record<FaiscaSlotId, FaiscaSlotInfo>> = Object.fromEntries(
  FAISCA_SLOTS.map((slot) => [slot.id, slot]),
) as Record<FaiscaSlotId, FaiscaSlotInfo>

/** O texto do balão cabe numa frase curta de criança. */
export const FAISCA_CAPTION_MAX = 120

// ── Figuras ──────────────────────────────────────────────────────────────────────────────────

export interface FaiscaFigure {
  id: string
  name: string
  /** O artigo ("o sapo", "a lagoa"): a frase da história e a voz. */
  article: 'o' | 'a'
  kind: 'char' | 'place'
  svg: string
}

// A ordem da prancha: os bichos primeiro, depois as coisas.
const CHAR_ORDER = [
  'sapo',
  'gato',
  'cachorro',
  'passaro',
  'peixe',
  'robo',
  'foguete',
  'estrela',
  'lampada',
]
const PLACE_ORDER = ['lagoa', 'praia', 'floresta', 'noite']

function figureOf(id: string): FaiscaFigure | null {
  const art = cenaReadyArtById(id)
  if (!art) return null
  return {
    id: art.id,
    name: art.label,
    article: faiscaFigureArticle(art.id),
    kind: art.kind === 'scene' ? 'place' : 'char',
    svg: art.svg,
  }
}

function ordered(order: readonly string[], kind: 'character' | 'scene'): FaiscaFigure[] {
  const ids = [
    ...order,
    ...CENA_READY_ART.filter((art) => art.kind === kind && !order.includes(art.id)).map(
      (a) => a.id,
    ),
  ]
  return ids.flatMap((id) => {
    const figure = figureOf(id)
    return figure ? [figure] : []
  })
}

export const FAISCA_CHARACTERS: readonly FaiscaFigure[] = ordered(CHAR_ORDER, 'character')
export const FAISCA_PLACES: readonly FaiscaFigure[] = ordered(PLACE_ORDER, 'scene')

export function faiscaFigure(id: string | null): FaiscaFigure | null {
  return id ? figureOf(id) : null
}

// ── Ações ────────────────────────────────────────────────────────────────────────────────────
// O catálogo mora no core (`@sistemazero/core/pensa`, `faisca.ts`): o Estúdio lê as mesmas ações
// na ponte da ideia ("Minha ideia" ao lado dos blocos).
export {
  FAISCA_ACTIONS,
  FAISCA_DRAWERS,
  type FaiscaAction,
  type FaiscaDrawer,
  faiscaAction,
} from '@sistemazero/core/pensa'

// ── O documento ──────────────────────────────────────────────────────────────────────────────

export type FaiscaPoint = { x: number; y: number }

export interface FaiscaItem {
  nodeId: string
  figure: string | null
  action: string | null
  strokes: FaiscaPoint[][] | null
  /** O desenho do Pinta (data URL), em "Minhas criações". */
  image: string | null
  caption: string
}

export interface FaiscaBoardView {
  groups: Record<FaiscaSlotId, string>
  items: Record<FaiscaSlotId, FaiscaItem | null>
}

/** Caprichar pode reabrir o desenho que voltou deste quadro. */
export function faiscaPolishOrigin(
  doc: PensaBoardDocument,
  view: FaiscaBoardView,
  boardId: string,
): PensaPintaSketchOrigin | null {
  const who = view.items.quem
  if (!who) return null
  if (who.strokes?.length) return { nodeId: who.nodeId, art: JSON.stringify(who.strokes) }
  const node = who.image && doc.nodes.find((node) => node.id === who.nodeId)
  const source = node && labelValue(node, PINTA_PREFIX)
  if (who.image && source && isFaiscaPintaSketchId(boardId, source)) {
    return { nodeId: who.nodeId, art: who.image }
  }
  return null
}

const SLOT_LABEL = (id: FaiscaSlotId) => `faisca:${id}`
const FIGURE_PREFIX = 'figura:'
const ACTION_PREFIX = 'acao:'
const PINTA_PREFIX = 'pinta:'
/** As etiquetas do schema têm até 60 caracteres. */
const LABEL_MAX = 60

function labelValue(node: PensaBoardNode, prefix: string): string | null {
  const label = node.labels.find((value) => value.startsWith(prefix))
  return label ? label.slice(prefix.length) : null
}

// Depois de mudar de faixa, o quadro pode ter mais de uma ideia no mesmo
// lugar. Só o catálogo fornece imagens, nunca uma URL escrita numa etiqueta.
export function freeBoardArt(doc: PensaBoardDocument) {
  const art = new Map<string, { name: string; url: string; label: string }>()
  const groups = new Set(
    doc.nodes
      .filter(
        (n) =>
          n.kind === 'group' &&
          (FAISCA_SLOT_IDS.some((id) => n.labels.includes(SLOT_LABEL(id))) ||
            // Os três quadros do Explorador: a história pronta já traz quem e onde.
            quadroDoGrupo(n.text) !== null),
      )
      .map((n) => n.id),
  )
  for (const node of doc.nodes) {
    if (node.kind !== 'text' || !node.groupId || !groups.has(node.groupId)) continue
    const figure = faiscaFigure(labelValue(node, FIGURE_PREFIX))
    if (figure) {
      art.set(node.id, {
        name: figure.name,
        url: svgDataUrl(figure.svg),
        label: FIGURE_PREFIX + figure.id,
      })
      continue
    }
    const action = faiscaAction(labelValue(node, ACTION_PREFIX))
    if (action)
      art.set(node.id, {
        name: action.label,
        url: CENA_ICONS[action.icon],
        label: ACTION_PREFIX + action.id,
      })
  }
  return art
}

// O quadro livre pode ter sido editado em outra faixa. Trocar uma figura recria o nó,
// portanto só abrimos a tela simplificada quando ela entende tudo o que foi salvo.
function hasFreeContent(node: PensaBoardNode): boolean {
  return (
    node.role !== 'idea' ||
    node.reference !== null ||
    node.resolved !== undefined ||
    node.slot !== undefined ||
    node.text.length > FAISCA_CAPTION_MAX
  )
}

function itemOf(node: PensaBoardNode): FaiscaItem | null {
  if (node.labels.length > 1) return null
  if (node.kind === 'drawing' && node.labels.length) return null
  if (node.kind === 'drawing')
    return {
      nodeId: node.id,
      figure: null,
      action: null,
      strokes: node.strokes,
      image: null,
      caption: node.text,
    }
  if (node.kind === 'image') {
    // Só a origem pode vir na etiqueta: uma imagem com figura ou ação não é da Faísca.
    if (node.labels.some((label) => !label.startsWith(PINTA_PREFIX))) return null
    return {
      nodeId: node.id,
      figure: null,
      action: null,
      strokes: null,
      image: node.image,
      caption: node.text,
    }
  }
  if (node.kind !== 'text') return null
  const figure = labelValue(node, FIGURE_PREFIX)
  const action = labelValue(node, ACTION_PREFIX)
  if (node.labels.length && !figure && !action) return null
  if (figure && !faiscaFigure(figure)) return null
  if (action && !faiscaAction(action)) return null
  return { nodeId: node.id, figure, action, strokes: null, image: null, caption: node.text }
}

/**
 * Os cinco lugares do quadro, ou `null` quando o quadro não cabe neles (abre no quadro livre).
 */
export function faiscaSlots(doc: PensaBoardDocument): FaiscaBoardView | null {
  if (doc.plan || doc.links.length || doc.nodes.some(hasFreeContent)) return null
  const groups = {} as Record<FaiscaSlotId, string>
  for (const slot of FAISCA_SLOTS) {
    const found = doc.nodes.filter(
      (node) => node.kind === 'group' && node.labels.includes(SLOT_LABEL(slot.id)),
    )
    if (
      found.length !== 1 ||
      !found[0] ||
      found[0].labels.length !== 1 ||
      found[0].text !== slot.label
    )
      return null
    groups[slot.id] = found[0].id
  }
  const slotOfGroup = new Map(FAISCA_SLOTS.map((slot) => [groups[slot.id], slot.id]))
  const items = Object.fromEntries(FAISCA_SLOTS.map((slot) => [slot.id, null])) as Record<
    FaiscaSlotId,
    FaiscaItem | null
  >
  for (const node of doc.nodes) {
    if (node.kind === 'group') {
      if (!slotOfGroup.has(node.id)) return null
      continue
    }
    const slot = node.groupId ? slotOfGroup.get(node.groupId) : undefined
    if (!slot || items[slot]) return null
    const item = itemOf(node)
    if (!item) return null
    // Figura de cenário só em Onde; personagem fora de Onde.
    const figure = faiscaFigure(item.figure)
    if (figure && (figure.kind === 'place') !== (slot === 'onde')) return null
    if (item.action && FAISCA_SLOT[slot].kind !== 'step') return null
    items[slot] = item
  }
  return { groups, items }
}

/** O quadro novo da Faísca: os cinco lugares vazios. */
export function faiscaEmptyBoard(title = 'Minha ideia'): PensaBoardDocument {
  return {
    version: 1,
    title,
    nodes: FAISCA_SLOTS.map((slot) => ({
      ...pensaBoardNode('group', slot.x, slot.y),
      text: slot.label,
      labels: [SLOT_LABEL(slot.id)],
    })),
    links: [],
  }
}

const OLD_STEPS = ['Primeiro', 'Depois', 'No final']

/**
 * O quadro inicial ANTERIOR da Faísca (grupos Quem?, Onde? e O que acontece?, com os textos
 * Primeiro, Depois e No final ligados) vira os cinco lugares, levando o que a criança pôs em Quem?
 * e Onde? (uma coisa em cada). Quadro com qualquer outra coisa fica como está (quadro livre).
 * Só em memória: grava quando a criança mudar algo.
 */
export function upgradeFaiscaBoard(doc: PensaBoardDocument): PensaBoardDocument {
  if (doc.plan || doc.nodes.some((node) => hasFreeContent(node) || node.labels.length)) return doc
  const groups = doc.nodes.filter((node) => node.kind === 'group')
  const byText = (text: string) => groups.filter((node) => node.text === text)
  const [quem] = byText('Quem?')
  const [onde] = byText('Onde?')
  const [acontece] = byText('O que acontece?')
  if (groups.length !== 3 || !quem || !onde || !acontece) return doc
  const children = (id: string) => doc.nodes.filter((node) => node.groupId === id)
  const steps = children(acontece.id)
  if (
    steps.length !== OLD_STEPS.length ||
    steps.some((node, i) => node.kind !== 'text' || node.text !== OLD_STEPS[i])
  )
    return doc
  // Há modelos antigos sem setas e com as duas setas em sequência. Uma ligação
  // editada, mesmo entre os passos originais, faz parte da criação da criança.
  if (
    doc.links.length &&
    (doc.links.length !== steps.length - 1 ||
      steps
        .slice(1)
        .some(
          (step, i) =>
            !doc.links.some(
              (link) => link.from === steps[i]?.id && link.to === step.id && link.label === '',
            ),
        ))
  )
    return doc
  const keep = [...children(quem.id), ...children(onde.id)]
  const loose = doc.nodes.filter((node) => node.kind !== 'group' && !node.groupId)
  if (loose.length || children(quem.id).length > 1 || children(onde.id).length > 1) return doc
  if (keep.some((node) => node.kind !== 'text' && node.kind !== 'drawing')) return doc
  let next = faiscaEmptyBoard(doc.title)
  const view = faiscaSlots(next)
  if (!view) return doc
  for (const [slot, group] of [
    ['quem', quem],
    ['onde', onde],
  ] as const) {
    const [node] = children(group.id)
    if (!node) continue
    next = {
      ...next,
      nodes: [
        ...next.nodes,
        {
          ...node,
          labels: [],
          groupId: view.groups[slot],
          x: FAISCA_SLOT[slot].x + 20,
          y: FAISCA_SLOT[slot].y + 40,
        },
      ],
    }
  }
  return next
}

export type FaiscaItemInput = {
  figure?: string | null
  action?: string | null
  strokes?: FaiscaPoint[][] | null
  /** O desenho do Pinta (data URL PNG, JPEG ou WebP) e o id dele na biblioteca. */
  image?: string | null
  source?: string | null
  caption?: string
}

/** Põe (ou troca) a coisa de um lugar. O balão da coisa trocada fica, a não ser que venha outro. */
export function setFaiscaItem(
  doc: PensaBoardDocument,
  view: FaiscaBoardView,
  slot: FaiscaSlotId,
  input: FaiscaItemInput,
): { doc: PensaBoardDocument; nodeId: string } {
  const current = view.items[slot]
  const info = FAISCA_SLOT[slot]
  const caption = (input.caption ?? current?.caption ?? '').slice(0, FAISCA_CAPTION_MAX)
  const image = input.image ?? null
  const source = image && input.source ? `${PINTA_PREFIX}${input.source}` : null
  const labels = image
    ? source && source.length <= LABEL_MAX
      ? [source]
      : []
    : [
        ...(input.figure ? [`${FIGURE_PREFIX}${input.figure}`] : []),
        ...(input.action ? [`${ACTION_PREFIX}${input.action}`] : []),
      ]
  const kind = image ? 'image' : input.strokes ? 'drawing' : 'text'
  const base = pensaBoardNode(kind, info.x + 20, info.y + 40)
  const node: PensaBoardNode = {
    ...base,
    id: current?.nodeId ?? base.id,
    text: caption,
    labels,
    strokes: image ? [] : (input.strokes ?? []),
    image,
    groupId: view.groups[slot],
  }
  let nodes = current
    ? doc.nodes.map((existing) => (existing.id === current.nodeId ? node : existing))
    : [...doc.nodes, node]
  if (slot === 'quem') nodes = followWho(nodes, view, current, itemOf(node))
  return { doc: { ...doc, nodes }, nodeId: node.id }
}

export function setFaiscaCaption(
  doc: PensaBoardDocument,
  view: FaiscaBoardView,
  slot: FaiscaSlotId,
  caption: string,
): PensaBoardDocument {
  const text = caption.trim().slice(0, FAISCA_CAPTION_MAX)
  const current = view.items[slot]
  if (current) {
    // Um balão sem figura, ação nem desenho que fica vazio some (o lugar volta a ficar vazio).
    if (!text && !current.figure && !current.action && !current.strokes && !current.image)
      return clearFaiscaSlot(doc, view, slot)
    return {
      ...doc,
      nodes: doc.nodes.map((node) => (node.id === current.nodeId ? { ...node, text } : node)),
    }
  }
  if (!text) return doc
  return setFaiscaItem(doc, view, slot, { caption: text }).doc
}

/**
 * Quem mudou: o balão que a ação montou ("O gato pula") acompanha ("O sapo pula"). O balão
 * escrito pela criança fica como está.
 */
function followWho(
  nodes: PensaBoardNode[],
  view: FaiscaBoardView,
  before: FaiscaItem | null,
  after: FaiscaItem | null,
): PensaBoardNode[] {
  const captions = new Map<string, string>()
  for (const info of FAISCA_SLOTS) {
    const item = view.items[info.id]
    if (
      info.kind === 'step' &&
      item?.action &&
      item.caption === faiscaActionCaption(item.action, before)
    )
      captions.set(item.nodeId, faiscaActionCaption(item.action, after))
  }
  if (!captions.size) return nodes
  return nodes.map((node) => {
    const text = captions.get(node.id)
    return text === undefined ? node : { ...node, text }
  })
}

export function clearFaiscaSlot(
  doc: PensaBoardDocument,
  view: FaiscaBoardView,
  slot: FaiscaSlotId,
): PensaBoardDocument {
  const current = view.items[slot]
  if (!current) return doc
  const nodes = doc.nodes.filter((node) => node.id !== current.nodeId)
  return {
    ...doc,
    nodes: slot === 'quem' ? followWho(nodes, view, current, null) : nodes,
    links: doc.links.filter((link) => link.from !== current.nodeId && link.to !== current.nodeId),
  }
}

// ── As frases ────────────────────────────────────────────────────────────────────────────────

function capFirst(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}

/** "o sapo", "o desenho" ou "alguém". */
export function faiscaWhoName(who: FaiscaItem | null): string {
  if (!who) return 'alguém'
  const figure = faiscaFigure(who.figure)
  if (figure) return `${figure.article} ${figure.name}`
  return who.strokes || who.image ? 'o desenho' : 'alguém'
}

/** O nome da coisa do lugar ("o sapo", "o sapo pulando", "o desenho"). */
export function faiscaItemName(item: FaiscaItem | null, who: FaiscaItem | null): string {
  if (!item) return ''
  const action = faiscaAction(item.action)
  if (action) return `${faiscaWhoName(who)} ${action.gerund}`
  const figure = faiscaFigure(item.figure)
  if (figure) return `${figure.article} ${figure.name}`
  return item.strokes || item.image ? 'o desenho' : 'a ideia'
}

/** O lugar tem figura (pronta, ação, desenho ou desenho do Pinta), além do balão? */
export function faiscaItemHasArt(item: FaiscaItem | null): boolean {
  return Boolean(item && (item.figure || item.action || item.strokes || item.image))
}

/** O balão que a ação já traz ("O sapo pula"). */
export function faiscaActionCaption(actionId: string, who: FaiscaItem | null): string {
  const action = faiscaAction(actionId)
  return action ? `${capFirst(faiscaWhoName(who))} ${action.verb}` : ''
}

/**
 * O balão foi escrito pela criança (ou por um adulto)? Só o texto que a plataforma monta (vazio ou
 * a frase da ação) é da plataforma: a voz do Zappy pode ler. O resto é `textoLivre`, lido pela voz
 * do aparelho e nunca mandado a um serviço de voz.
 */
export function faiscaCaptionIsFree(item: FaiscaItem | null, who: FaiscaItem | null): boolean {
  if (!item?.caption) return false
  return !(item.action && item.caption === faiscaActionCaption(item.action, who))
}

/** A pergunta da escolha de ação ("O que o sapo faz primeiro?"). */
export function faiscaActionsTitle(slot: FaiscaSlotId, who: FaiscaItem | null): string {
  if (!who) return FAISCA_SLOT[slot].ask
  const name = faiscaWhoName(who)
  if (slot === 'primeiro') return `O que ${name} faz primeiro?`
  if (slot === 'depois') return `E depois, o que ${name} faz?`
  return `No final, o que ${name} faz?`
}

/** O lugar vazio que o Zappy pergunta agora (a ordem dos lugares), ou `null` com tudo pronto. */
export function faiscaNextSlot(view: FaiscaBoardView): FaiscaSlotInfo | null {
  return FAISCA_SLOTS.find((slot) => !view.items[slot.id]) ?? null
}

export interface FaiscaStoryPage {
  /** "Começo", "Primeiro", "Depois" e "No final". */
  label: string
  slots: FaiscaSlotId[]
  /** O que a plataforma diz (a voz do Zappy pode ler). */
  text: string
  /** O balão escrito pela criança, à parte (voz do aparelho). */
  freeText: string | null
}

/** As páginas de "Ver minha história": o começo (Quem e Onde) e os três passos. */
export function faiscaStory(view: FaiscaBoardView): FaiscaStoryPage[] {
  const quem = view.items.quem
  const onde = view.items.onde
  const start = quem
    ? `Esta é a história d${faiscaItemName(quem, null)}${onde ? `, n${faiscaItemName(onde, null)}` : ''}.`
    : 'Esta é a minha história.'
  const pages: FaiscaStoryPage[] = [
    {
      label: 'Começo',
      slots: ['quem', 'onde'],
      text: start,
      freeText:
        [quem, onde]
          .map((item) => item?.caption ?? '')
          .filter(Boolean)
          .join('. ') || null,
    },
  ]
  for (const slot of FAISCA_SLOTS.filter((info) => info.kind === 'step')) {
    const item = view.items[slot.id]
    const free = faiscaCaptionIsFree(item, quem)
    const said = item && !free && item.caption ? item.caption : faiscaItemName(item, quem)
    pages.push({
      label: slot.label,
      slots: [slot.id],
      text: item ? `${slot.label}: ${said}.` : `${slot.label}: ainda vazio.`,
      freeText: free ? (item?.caption ?? null) : null,
    })
  }
  return pages
}

// ── Desenho ──────────────────────────────────────────────────────────────────────────────────

/** Os tetos do schema do quadro: 2000 pontos por traço e 50 traços. */
export const FAISCA_DRAW_MAX_STROKES = 50
export const FAISCA_DRAW_MAX_POINTS = 2000

function distanceToSegment(p: FaiscaPoint, a: FaiscaPoint, b: FaiscaPoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  if (!length) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Ramer-Douglas-Peucker: o traço com menos pontos e o mesmo desenho (iterativo, sem recursão). */
export function simplifyStroke(points: readonly FaiscaPoint[], tolerance = 1.2): FaiscaPoint[] {
  if (points.length <= 2) return points.map((p) => ({ x: p.x, y: p.y }))
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: Array<[number, number]> = [[0, points.length - 1]]
  while (stack.length) {
    const [start, end] = stack.pop() as [number, number]
    let far = -1
    let farDistance = tolerance
    const a = points[start] as FaiscaPoint
    const b = points[end] as FaiscaPoint
    for (let i = start + 1; i < end; i++) {
      const d = distanceToSegment(points[i] as FaiscaPoint, a, b)
      if (d > farDistance) {
        far = i
        farDistance = d
      }
    }
    if (far >= 0) {
      keep[far] = 1
      stack.push([start, far], [far, end])
    }
  }
  const out = points
    .filter((_, i) => keep[i])
    .map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }))
  // Ainda acima do teto (um rabisco enorme): fica um ponto a cada tantos.
  if (out.length <= FAISCA_DRAW_MAX_POINTS) return out
  const step = Math.ceil(out.length / FAISCA_DRAW_MAX_POINTS)
  return out
    .filter((_, i) => i % step === 0 || i === out.length - 1)
    .slice(0, FAISCA_DRAW_MAX_POINTS)
}
