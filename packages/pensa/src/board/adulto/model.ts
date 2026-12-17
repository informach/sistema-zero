import {
  PENSA_BOARD_PLAN_LIMITS,
  type PensaBoardDocument,
  type PensaBoardMission,
  type PensaBoardNode,
  type PensaBoardSlot,
  pensaBoardNode,
} from '@sistemazero/core/pensa'

/**
 * O quadro do Pensa do Família (canvas "Pensa do Família · proposta", 17/12/2026). Funções
 * puras sobre o documento de sempre: os lugares das perguntas (`slot`), a sugestão de título, o
 * que entra no plano e o exemplo. Nada aqui grava; o `usePensaBoard` guarda o documento.
 */

/** O tipo do cartão que a tela desenha (ícone, nome e cor vêm daqui). */
export type AdultCardKind =
  | 'main'
  | 'per'
  | 'des'
  | 'ven'
  | 'cen'
  | 'mov'
  | 'dec'
  | 'duv'
  | 'ano'
  | 'err'

export type AdultCardIcon =
  | 'bulb'
  | 'user'
  | 'mount'
  | 'flag'
  | 'tree'
  | 'move'
  | 'scale'
  | 'help'
  | 'note'
  | 'alert'

export interface AdultCardKindInfo {
  icon: AdultCardIcon
  name: string
  color: string
  background: string
  /** A pergunta do cartão ("Quem o jogador controla?"), também o texto de apoio do campo. */
  question: string
}

export const ADULT_CARD_KINDS: Record<AdultCardKind, AdultCardKindInfo> = {
  main: {
    icon: 'bulb',
    name: 'Ideia principal',
    color: '#8A4B00',
    background: '#FDEBD3',
    question: 'Quero criar um jogo em que…',
  },
  per: {
    icon: 'user',
    name: 'Personagem',
    color: '#5A32B5',
    background: '#ECE5FB',
    question: 'Quem o jogador controla?',
  },
  des: {
    icon: 'mount',
    name: 'Desafio',
    color: '#B42F27',
    background: '#FBE4E2',
    question: 'O que dificulta o caminho?',
  },
  ven: {
    icon: 'flag',
    name: 'Como vencer',
    color: '#0B7A54',
    background: '#DCF0E4',
    question: 'Como o jogador vence?',
  },
  cen: {
    icon: 'tree',
    name: 'Cenário',
    color: '#0A5F67',
    background: '#DDF0F1',
    question: 'Onde o jogo acontece?',
  },
  mov: {
    icon: 'move',
    name: 'Movimento',
    color: '#1546C2',
    background: '#E3EBFE',
    question: 'Como o personagem se move?',
  },
  dec: {
    icon: 'scale',
    name: 'Decisão',
    color: '#012C73',
    background: '#E3E9F7',
    question: 'O que você já decidiu, e por quê?',
  },
  duv: {
    icon: 'help',
    name: 'Dúvida',
    color: '#0062D6',
    background: '#E6F0FF',
    question: 'O que você ainda não sabe?',
  },
  ano: {
    icon: 'note',
    name: 'Anotação',
    color: '#47526B',
    background: '#E3EAF4',
    question: 'Escreva o que quiser guardar.',
  },
  err: {
    icon: 'alert',
    name: 'Erro',
    color: '#A64B00',
    background: '#FCE9D7',
    question: 'O que acontece quando o jogador erra?',
  },
}

/** As três perguntas que aparecem junto da ideia principal num quadro novo. */
export const ADULT_FIRST_QUESTIONS = ['personagem', 'desafio', 'vencer'] as const
/** As perguntas "para acrescentar, se quiser" do painel Perguntas, na ordem do canvas. */
export const ADULT_MORE_QUESTIONS = ['cenario', 'movimento', 'erro', 'decisao', 'duvida'] as const
export type AdultQuestion =
  | 'ideia'
  | (typeof ADULT_FIRST_QUESTIONS)[number]
  | (typeof ADULT_MORE_QUESTIONS)[number]

const SLOT_KIND: Record<PensaBoardSlot, AdultCardKind> = {
  ideia: 'main',
  personagem: 'per',
  desafio: 'des',
  vencer: 'ven',
  cenario: 'cen',
  movimento: 'mov',
  erro: 'err',
  anotacao: 'ano',
}

/** O tipo do cartão: o lugar manda; sem lugar, a Decisão e a Dúvida pelo `role`; o resto é anotação. */
export function adultCardKind(node: PensaBoardNode): AdultCardKind {
  if (node.slot) return SLOT_KIND[node.slot]
  if (node.role === 'decision') return 'dec'
  if (node.role === 'question') return 'duv'
  return 'ano'
}

/** Onde cada pergunta nasce no quadro (coordenadas do documento, 0 a 4000). */
export const ADULT_QUESTION_PLACES: Record<AdultQuestion | 'anotacao', { x: number; y: number }> = {
  ideia: { x: 340, y: 40 },
  personagem: { x: 40, y: 320 },
  desafio: { x: 445, y: 320 },
  vencer: { x: 850, y: 320 },
  cenario: { x: 40, y: 520 },
  movimento: { x: 445, y: 520 },
  erro: { x: 850, y: 520 },
  decisao: { x: 40, y: 720 },
  duvida: { x: 445, y: 720 },
  anotacao: { x: 850, y: 720 },
}

/** O primeiro lugar perto do pedido que não cai em cima de outro cartão. */
export function freeSpot(doc: PensaBoardDocument, x: number, y: number) {
  let spot = { x, y }
  for (let tries = 0; tries < 60; tries += 1) {
    const taken = doc.nodes.some(
      (node) => Math.abs(node.x - spot.x) < 24 && Math.abs(node.y - spot.y) < 24,
    )
    if (!taken) return spot
    spot = { x: Math.min(4000, spot.x + 32), y: Math.min(4000, spot.y + 32) }
  }
  return spot
}

/** O cartão que responde à pergunta (Decisão e Dúvida: o primeiro com esse `role`). */
export function questionNode(doc: PensaBoardDocument, question: AdultQuestion) {
  if (question === 'decisao')
    return doc.nodes.find((node) => !node.slot && node.role === 'decision') ?? null
  if (question === 'duvida')
    return doc.nodes.find((node) => !node.slot && node.role === 'question') ?? null
  return doc.nodes.find((node) => node.slot === question) ?? null
}

export function questionKind(question: AdultQuestion | 'anotacao'): AdultCardKind {
  if (question === 'decisao') return 'dec'
  if (question === 'duvida') return 'duv'
  return SLOT_KIND[question]
}

/** Um cartão novo da pergunta, no lugar dela (ou perto). Texto vazio: a tela abre a edição. */
export function newQuestionNode(
  doc: PensaBoardDocument,
  question: AdultQuestion | 'anotacao',
  text = '',
): PensaBoardNode {
  const place = freeSpot(doc, ADULT_QUESTION_PLACES[question].x, ADULT_QUESTION_PLACES[question].y)
  const node = { ...pensaBoardNode('text', place.x, place.y), text }
  if (question === 'decisao') return { ...node, role: 'decision' }
  if (question === 'duvida') return { ...node, role: 'question' }
  return { ...node, slot: question }
}

/** O cartão sem nada além do texto: pode sumir quando o texto some. */
function bare(doc: PensaBoardDocument, node: PensaBoardNode) {
  return (
    node.image === null &&
    node.reference === null &&
    node.labels.length === 0 &&
    node.groupId === null &&
    !doc.links.some((link) => link.from === node.id || link.to === node.id)
  )
}

/**
 * Escreve a resposta de uma pergunta. Sem cartão e com texto, nasce o cartão; com o texto
 * apagado, o cartão some se não tem mais nada (ligação, etiqueta, imagem, referência, grupo).
 * O texto vai como foi escrito (o espaço do fim é de quem ainda está digitando).
 */
export function writeQuestion(
  doc: PensaBoardDocument,
  question: AdultQuestion,
  text: string,
): PensaBoardDocument {
  const node = questionNode(doc, question)
  if (!node) {
    if (!text.trim()) return doc
    return { ...doc, nodes: [...doc.nodes, newQuestionNode(doc, question, text)] }
  }
  return writeNode(doc, node.id, text)
}

/** Escreve num cartão; apagar todo o texto de um cartão "nu" o tira do quadro. */
export function writeNode(doc: PensaBoardDocument, id: string, text: string): PensaBoardDocument {
  const node = doc.nodes.find((item) => item.id === id)
  if (!node) return doc
  if (!text.trim() && node.kind === 'text' && bare(doc, node))
    return { ...doc, nodes: doc.nodes.filter((item) => item.id !== id) }
  if (node.text === text) return doc
  return { ...doc, nodes: doc.nodes.map((item) => (item.id === id ? { ...item, text } : item)) }
}

/** Tira um cartão e as ligações dele; os cartões do grupo apagado ficam soltos. */
export function removeNode(doc: PensaBoardDocument, id: string): PensaBoardDocument {
  return {
    ...doc,
    nodes: doc.nodes
      .filter((node) => node.id !== id)
      .map((node) => (node.groupId === id ? { ...node, groupId: null } : node)),
    links: doc.links.filter((link) => link.from !== id && link.to !== id),
  }
}

/** Duplica um cartão ao lado. A cópia de um cartão de pergunta vira anotação (uma pergunta, um cartão). */
export function duplicateNode(doc: PensaBoardDocument, id: string): PensaBoardDocument {
  const node = doc.nodes.find((item) => item.id === id)
  if (!node || node.kind === 'group' || doc.nodes.length >= 100) return doc
  const place = freeSpot(doc, node.x + 32, node.y + 32)
  const { slot, ...rest } = node
  const copy: PensaBoardNode = {
    ...rest,
    id: crypto.randomUUID(),
    ...place,
    ...(slot ? { slot: 'anotacao' as const } : {}),
  }
  return { ...doc, nodes: [...doc.nodes, copy] }
}

export const ADULT_BOARD_TITLE = 'Minha ideia'

/** O quadro de uma ideia nova: vazio. As perguntas são só da tela até ganharem texto. */
export function adultStarterBoard(): PensaBoardDocument {
  return { version: 1, title: ADULT_BOARD_TITLE, nodes: [], links: [] }
}

const OPENING =
  /^\s*(?:eu\s+)?quero\s+(?:criar|fazer)\s+um\s+jogo\s+(?:em\s+que|onde|de|sobre)(?:\s+|$)/i

/**
 * O título sugerido pela ideia principal: sem o começo "Quero criar um jogo em que", as quatro
 * primeiras palavras, com a primeira letra maiúscula e sem pontuação no fim. `null` sem texto.
 */
export function suggestedTitle(text: string): string | null {
  const words = text.replace(OPENING, '').trim().split(/\s+/).filter(Boolean).slice(0, 4)
  if (!words.length) return null
  const title = words
    .join(' ')
    .replace(/[\s.,;:!?…"'()\-–]+$/u, '')
    .slice(0, 120)
  if (!title) return null
  return title.charAt(0).toLocaleUpperCase('pt-BR') + title.slice(1)
}

/** Tem texto que serve para montar um plano: a ideia principal ou qualquer cartão de texto. */
export function hasUsefulText(doc: PensaBoardDocument) {
  return doc.nodes.some((node) => node.kind !== 'group' && node.text.trim().length > 0)
}

/** Os cartões que podem entrar no plano: os de texto e imagem com texto, na ordem das perguntas. */
export function planCandidates(doc: PensaBoardDocument) {
  const order: AdultCardKind[] = [
    'main',
    'per',
    'des',
    'ven',
    'cen',
    'mov',
    'err',
    'dec',
    'duv',
    'ano',
  ]
  return doc.nodes
    .filter((node) => (node.kind === 'text' || node.kind === 'image') && node.text.trim())
    .map((node) => ({ node, kind: adultCardKind(node) }))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
}

/** "Escrever as missões eu mesmo": uma missão por cartão escolhido, com o texto dele. */
export function manualMissions(doc: PensaBoardDocument, nodeIds: readonly string[]) {
  const missions: PensaBoardMission[] = []
  for (const id of nodeIds) {
    const node = doc.nodes.find((item) => item.id === id)
    const text = node?.text.trim().replace(/\s+/g, ' ')
    if (!node || !text) continue
    missions.push({
      id: crypto.randomUUID(),
      text: text.slice(0, PENSA_BOARD_PLAN_LIMITS.missionChars),
      from: [node.id],
      later: false,
      doneAt: null,
    })
    if (missions.length >= PENSA_BOARD_PLAN_LIMITS.missions) break
  }
  return missions
}

/** "Como foi?": a nota do plano entra no quadro como uma Anotação. */
export function addAnnotation(doc: PensaBoardDocument, text: string): PensaBoardDocument {
  const clean = text.trim()
  if (!clean || doc.nodes.length >= 100) return doc
  return { ...doc, nodes: [...doc.nodes, newQuestionNode(doc, 'anotacao', clean.slice(0, 4000))] }
}

/** O quadro de antes da mudança: tem cartões e nenhum responde a uma pergunta. */
export function isPreChangeBoard(doc: PensaBoardDocument) {
  return doc.nodes.length > 0 && !doc.nodes.some((node) => node.slot)
}

/** O exemplo "Corrida até o mar", aberto como uma cópia de quem pediu. */
export function adultExampleBoard(): PensaBoardDocument {
  const card = (question: AdultQuestion, x: number, y: number, text: string) => ({
    ...newQuestionNode(adultStarterBoard(), question, text),
    x,
    y,
  })
  const ideia = card(
    'ideia',
    340,
    40,
    'Uma tartaruguinha precisa chegar ao mar sem esbarrar nos caranguejos.',
  )
  const personagem = card(
    'personagem',
    40,
    320,
    'A tartaruguinha anda pela areia com as setas do teclado.',
  )
  const desafio = card(
    'desafio',
    445,
    320,
    'Os caranguejos atravessam a praia de um lado para o outro.',
  )
  const vencer = card('vencer', 850, 320, 'Chegar à água sem tocar nos caranguejos.')
  const decisao = card(
    'decisao',
    40,
    520,
    'A tartaruga anda só para cima e para os lados. Por quê: fica fácil de jogar no celular, com quatro botões. Ficou de fora: pular por cima dos caranguejos.',
  )
  const duvida = {
    ...card('duvida', 695, 520, 'Os caranguejos ficam mais rápidos com o tempo?'),
    labels: ['Testar depois', 'Velocidade'],
  }
  const link = (from: { id: string }, to: { id: string }) => ({
    id: crypto.randomUUID(),
    from: from.id,
    to: to.id,
    label: '',
  })
  return {
    version: 1,
    title: 'Corrida até o mar',
    nodes: [ideia, personagem, desafio, vencer, decisao, duvida],
    links: [
      link(ideia, personagem),
      link(ideia, desafio),
      link(ideia, vencer),
      link(personagem, decisao),
      link(desafio, duvida),
    ],
  }
}

/** A largura de um cartão no quadro (a ideia principal é mais larga). */
export const ADULT_CARD_WIDTH = 370
export const ADULT_MAIN_CARD_WIDTH = 500

/** O título sugerido pela ideia principal de agora (`null` sem texto). */
export function titleSuggestion(doc: PensaBoardDocument) {
  return suggestedTitle(questionNode(doc, 'ideia')?.text ?? '')
}

/**
 * O título ainda acompanha a ideia: é o de partida ou é a sugestão do texto de agora. Um título
 * escrito à mão fica até a pessoa escolher "Usar sugestão".
 */
export function titleFollowsIdea(doc: PensaBoardDocument) {
  return doc.title === ADULT_BOARD_TITLE || doc.title === titleSuggestion(doc)
}

/** Escreve a ideia principal; o título que acompanha a ideia muda junto. */
export function writeIdea(doc: PensaBoardDocument, text: string): PensaBoardDocument {
  const follows = titleFollowsIdea(doc)
  const next = writeQuestion(doc, 'ideia', text)
  if (!follows) return next
  return { ...next, title: suggestedTitle(text) ?? ADULT_BOARD_TITLE }
}

/** Escreve num cartão que existe; o da ideia principal passa pelo `writeIdea`. */
export function writeCard(doc: PensaBoardDocument, id: string, text: string) {
  const node = doc.nodes.find((item) => item.id === id)
  if (node?.slot === 'ideia') return writeIdea(doc, text)
  return writeNode(doc, id, text)
}

/** Um cartão de Anotação no lugar pedido (o "+ Cartão"), com o texto já escrito. */
export function addCard(
  doc: PensaBoardDocument,
  x: number,
  y: number,
  text: string,
): { doc: PensaBoardDocument; id: string } | null {
  if (!text.trim() || doc.nodes.length >= 100) return null
  const place = freeSpot(doc, Math.round(x), Math.round(y))
  const node: PensaBoardNode = {
    ...pensaBoardNode('text', place.x, place.y),
    text,
    slot: 'anotacao',
  }
  return { doc: { ...doc, nodes: [...doc.nodes, node] }, id: node.id }
}

/** Onde cai o próximo cartão novo: embaixo de tudo, na primeira coluna livre. */
export function nextCardSpot(doc: PensaBoardDocument) {
  const bottom = doc.nodes.reduce((max, node) => Math.max(max, node.y), 320)
  return freeSpot(doc, 40, Math.min(4000, bottom + 200))
}

const FLOW_TOP = 920
const FLOW_STEP_X = 405
const FLOW_STEP_Y = 200

/**
 * "Ver tudo e alinhar os cartões": as perguntas voltam aos lugares delas e o resto segue em
 * fileiras embaixo, os de um grupo juntos. Ligações, grupos e textos não mudam.
 */
export function realign(doc: PensaBoardDocument): PensaBoardDocument {
  const placed = new Map<string, { x: number; y: number }>()
  const questions: AdultQuestion[] = ['ideia', ...ADULT_FIRST_QUESTIONS, ...ADULT_MORE_QUESTIONS]
  for (const question of questions) {
    const node = questionNode(doc, question)
    if (node && node.kind !== 'group') placed.set(node.id, ADULT_QUESTION_PLACES[question])
  }
  const groups = doc.nodes.filter((node) => node.kind === 'group')
  const loose = doc.nodes.filter((node) => node.kind !== 'group' && !placed.has(node.id))
  const ordered = [
    ...loose.filter((node) => node.groupId === null),
    ...groups.flatMap((group) => loose.filter((node) => node.groupId === group.id)),
    ...loose.filter((node) => node.groupId !== null && !groups.some((g) => g.id === node.groupId)),
  ]
  ordered.forEach((node, index) => {
    placed.set(node.id, {
      x: 40 + (index % 3) * FLOW_STEP_X,
      y: Math.min(4000, FLOW_TOP + Math.floor(index / 3) * FLOW_STEP_Y),
    })
  })
  return {
    ...doc,
    nodes: doc.nodes.map((node) => {
      const spot = placed.get(node.id)
      return spot ? { ...node, ...spot } : node
    }),
  }
}

/** Move um cartão (não um grupo) para cima ou para baixo na ordem da Lista. */
export function moveInList(
  doc: PensaBoardDocument,
  id: string,
  direction: -1 | 1,
): PensaBoardDocument {
  const cards = doc.nodes.filter((node) => node.kind !== 'group')
  const from = cards.findIndex((node) => node.id === id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= cards.length) return doc
  const reordered = [...cards]
  const [moved] = reordered.splice(from, 1)
  if (!moved) return doc
  reordered.splice(to, 0, moved)
  let next = 0
  return {
    ...doc,
    nodes: doc.nodes.map((node) => {
      if (node.kind === 'group') return node
      const item = reordered[next]
      next += 1
      return item ?? node
    }),
  }
}

/** Move um cartão (e, sendo um grupo, os cartões dele) por um deslocamento, dentro do quadro. */
export function moveCard(
  doc: PensaBoardDocument,
  id: string,
  dx: number,
  dy: number,
): PensaBoardDocument {
  const target = doc.nodes.find((node) => node.id === id)
  if (!target || (dx === 0 && dy === 0)) return doc
  const moves = (node: PensaBoardNode) =>
    node.id === id || (target.kind === 'group' && node.groupId === id)
  const clamp = (value: number) => Math.max(0, Math.min(4000, Math.round(value)))
  return {
    ...doc,
    nodes: doc.nodes.map((node) =>
      moves(node) ? { ...node, x: clamp(node.x + dx), y: clamp(node.y + dy) } : node,
    ),
  }
}

/** Liga dois cartões (uma ligação só por par, sem ligar um cartão a ele mesmo). */
export function linkCards(doc: PensaBoardDocument, from: string, to: string): PensaBoardDocument {
  if (from === to || doc.links.length >= 200) return doc
  const exists = doc.links.some(
    (link) => (link.from === from && link.to === to) || (link.from === to && link.to === from),
  )
  if (exists || !doc.nodes.some((n) => n.id === from) || !doc.nodes.some((n) => n.id === to))
    return doc
  return { ...doc, links: [...doc.links, { id: crypto.randomUUID(), from, to, label: '' }] }
}

export function unlink(doc: PensaBoardDocument, linkId: string): PensaBoardDocument {
  return { ...doc, links: doc.links.filter((link) => link.id !== linkId) }
}

/** Põe o cartão num grupo que existe ou num grupo novo com o nome dado (`null` tira do grupo). */
export function setCardGroup(
  doc: PensaBoardDocument,
  id: string,
  group: { id: string } | { name: string } | null,
): PensaBoardDocument {
  const node = doc.nodes.find((item) => item.id === id)
  if (!node || node.kind === 'group') return doc
  if (group === null)
    return { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, groupId: null } : n)) }
  if ('id' in group) {
    if (!doc.nodes.some((n) => n.id === group.id && n.kind === 'group')) return doc
    return { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, groupId: group.id } : n)) }
  }
  const name = group.name.trim().slice(0, 120)
  if (!name || doc.nodes.length >= 100) return doc
  const box: PensaBoardNode = { ...pensaBoardNode('group', node.x, node.y), text: name }
  return {
    ...doc,
    nodes: [...doc.nodes.map((n) => (n.id === id ? { ...n, groupId: box.id } : n)), box],
  }
}

/** As etiquetas do cartão (até 8, de 1 a 60 caracteres, sem repetir). */
export function setCardLabels(
  doc: PensaBoardDocument,
  id: string,
  labels: readonly string[],
): PensaBoardDocument {
  const clean: string[] = []
  for (const label of labels) {
    const text = label.trim().slice(0, 60)
    if (
      text &&
      !clean.some((item) => item.toLocaleLowerCase('pt-BR') === text.toLocaleLowerCase('pt-BR'))
    )
      clean.push(text)
  }
  return {
    ...doc,
    nodes: doc.nodes.map((n) => (n.id === id ? { ...n, labels: clean.slice(0, 8) } : n)),
  }
}

/** A referência do cartão: um link https, ou `null` para tirar. Link torto = `null` (recusado). */
export function referenceLink(value: string): string | null {
  const text = value.trim()
  if (!text) return null
  try {
    const url = new URL(text)
    return url.protocol === 'https:' && text.length <= 2000 ? url.toString() : null
  } catch {
    return null
  }
}

export function setCardReference(
  doc: PensaBoardDocument,
  id: string,
  reference: string | null,
): PensaBoardDocument {
  return { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, reference } : n)) }
}

/** Um cartão novo com desenho ou imagem, no lugar livre de baixo. */
export function addMedia(
  doc: PensaBoardDocument,
  media: { strokes: { x: number; y: number }[][] } | { image: string },
): { doc: PensaBoardDocument; id: string } | null {
  if (doc.nodes.length >= 100) return null
  const spot = nextCardSpot(doc)
  const node: PensaBoardNode =
    'image' in media
      ? { ...pensaBoardNode('image', spot.x, spot.y), image: media.image, slot: 'anotacao' }
      : { ...pensaBoardNode('drawing', spot.x, spot.y), strokes: media.strokes }
  return { doc: { ...doc, nodes: [...doc.nodes, node] }, id: node.id }
}
