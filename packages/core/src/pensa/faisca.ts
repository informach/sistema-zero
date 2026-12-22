/**
 * A Faísca do Pensa (canvas "Pensa Faísca", 15/12/2026), o que o quadro e o Estúdio dividem:
 * as ações (ícone + verbo, com o bloco da Cena Viva que faz cada uma) e a leitura da história de
 * um quadro de cinco lugares, que a ponte leva para o Estúdio ("Minha ideia" ao lado dos blocos).
 *
 * O quadro guarda os papéis nas etiquetas (`labels`): o lugar é um `group` com `faisca:<lugar>` e
 * a coisa do lugar é o nó com o `groupId` dele (`figura:<id>`, `acao:<id>`, um desenho ou só o
 * balão). A leitura completa, com as regras de "cabe ou não cabe", é a do Pensa
 * (`board/faisca/model.ts`); aqui só o que a ponte precisa: figuras, imagens e ações, sem o texto
 * escrito pela criança (o balão não sai do quadro).
 */
import { type CenaReadyKind, cenaReadyArtById } from '../cena-art'
import type { CenaIcon } from '../cena-art/icons'
import type { PensaBoardDocument } from './board'
import { PensaBoardImageSchema } from './board-image'

export {
  FAISCA_DESCRIBED_ACTOR_ART,
  FAISCA_SKETCH_INK,
  FAISCA_SKETCH_SPRITE_SIZE,
  faiscaPintaSketchId,
  faiscaSketchPaths,
  faiscaSketchSprite,
  isFaiscaPintaSketchId,
  strokePath,
} from './faisca-sketch'

/** As gavetas da Cena Viva na Faísca: a mesma cor do bloco no Estúdio. */
export const FAISCA_DRAWERS = {
  mover: { name: 'Mover', colour: '#2f6fe0' },
  jeito: { name: 'Jeito', colour: '#7b4fd6' },
  som: { name: 'Som', colour: '#c93d78' },
  cena: { name: 'Cena', colour: '#15935a' },
} as const
export type FaiscaDrawer = keyof typeof FAISCA_DRAWERS

export interface FaiscaAction {
  id: string
  label: string
  /** "pula": "O sapo pula." */
  verb: string
  /** "pulando": "o sapo pulando" (o nome do item). */
  gerund: string
  drawer: FaiscaDrawer
  /** O bloco da Cena Viva que faz a ação (`CENA_BLOCKS[].block`). */
  block: string
  /** A figura do bloco (`CENA_ICONS`). */
  icon: CenaIcon
}

export const FAISCA_ACTIONS: readonly FaiscaAction[] = [
  {
    id: 'pular',
    label: 'Pular',
    verb: 'pula',
    gerund: 'pulando',
    drawer: 'mover',
    block: 'pular',
    icon: 'pular',
  },
  {
    id: 'andar',
    label: 'Andar',
    verb: 'anda',
    gerund: 'andando',
    drawer: 'mover',
    block: 'andar',
    icon: 'direita',
  },
  {
    id: 'encontrar',
    label: 'Ir até',
    verb: 'vai até um amigo',
    gerund: 'indo até um amigo',
    drawer: 'mover',
    block: 'ir_ate',
    icon: 'alvo',
  },
  {
    id: 'feliz',
    label: 'Ficar feliz',
    verb: 'fica feliz',
    gerund: 'feliz',
    drawer: 'jeito',
    block: 'cara',
    icon: 'feliz',
  },
  {
    id: 'triste',
    label: 'Ficar triste',
    verb: 'fica triste',
    gerund: 'triste',
    drawer: 'jeito',
    block: 'cara',
    icon: 'triste',
  },
  {
    id: 'crescer',
    label: 'Crescer',
    verb: 'cresce',
    gerund: 'crescendo',
    drawer: 'jeito',
    block: 'tamanho',
    icon: 'crescer',
  },
  {
    id: 'sumir',
    label: 'Sumir',
    verb: 'some',
    gerund: 'sumindo',
    drawer: 'jeito',
    block: 'mostrar',
    icon: 'sumir',
  },
  {
    id: 'aparecer',
    label: 'Aparecer',
    verb: 'aparece',
    gerund: 'aparecendo',
    drawer: 'jeito',
    block: 'mostrar',
    icon: 'aparecer',
  },
  {
    id: 'som',
    label: 'Fazer som',
    verb: 'faz um som',
    gerund: 'fazendo um som',
    drawer: 'som',
    block: 'som',
    icon: 'nota',
  },
  {
    id: 'estrela',
    label: 'Ganhar estrela',
    verb: 'ganha uma estrela',
    gerund: 'ganhando uma estrela',
    drawer: 'cena',
    block: 'estrela',
    icon: 'estrela',
  },
  {
    id: 'cena',
    label: 'Mudar cena',
    verb: 'muda de cena',
    gerund: 'mudando de cena',
    drawer: 'cena',
    block: 'mudar_cena',
    icon: 'cena',
  },
]

const ACTION_BY_ID = new Map(FAISCA_ACTIONS.map((action) => [action.id, action]))
export function faiscaAction(id: string | null): FaiscaAction | null {
  return id ? (ACTION_BY_ID.get(id) ?? null) : null
}

/** As figuras prontas que pedem "a" ("a lagoa", "a estrela"); as outras pedem "o". */
const FEMININE_FIGURES = new Set(['estrela', 'lampada', 'praia', 'floresta', 'noite', 'lagoa'])
export function faiscaFigureArticle(id: string): 'o' | 'a' {
  return FEMININE_FIGURES.has(id) ? 'a' : 'o'
}

// ── O nome que nasce da história (galeria da Faísca, decisão 3, 19/12/2026) ─────────────────

/** O nome da ideia antes de ter figura pronta em Quem e Onde. */
export const FAISCA_DEFAULT_TITLE = 'Minha ideia'

/** Onde a história acontece, do jeito que a frase diz: "de noite"; os outros com "na"/"no". */
const PLACE_PREPOSITION: Readonly<Record<string, string>> = { noite: 'de' }

function placePhrase(id: string, label: string): string {
  return `${PLACE_PREPOSITION[id] ?? `n${faiscaFigureArticle(id)}`} ${label}`
}

/**
 * O nome da ideia pelas figuras prontas de Quem e Onde: "O gato na praia", "O sapo", "Uma ideia de
 * noite". Sem figura pronta (desenho, vazio): "Minha ideia". Só palavras da plataforma: o nome
 * escrito pela criança nunca entra aqui.
 */
export function faiscaStoryTitle(
  summary: Pick<PensaFaiscaSummary, 'quem' | 'onde'> | null | undefined,
): string {
  const who = summary?.quem ? cenaReadyArtById(summary.quem) : undefined
  const place = summary?.onde ? cenaReadyArtById(summary.onde) : undefined
  const subject =
    who && who.kind === 'character' ? `${faiscaFigureArticle(who.id)} ${who.label}` : null
  const where = place && place.kind === 'scene' ? placePhrase(place.id, place.label) : null
  const title = subject
    ? where
      ? `${subject} ${where}`
      : subject
    : where
      ? `uma ideia ${where}`
      : null
  return title
    ? `${title.charAt(0).toLocaleUpperCase('pt-BR')}${title.slice(1)}`
    : FAISCA_DEFAULT_TITLE
}

/**
 * O nome ainda é o automático (o de fábrica ou o que a história de antes daria): só então ele
 * acompanha a história. O nome que alguém escreveu (o adulto, no Família) fica.
 */
export function faiscaTitleIsAuto(
  title: string,
  previous: Pick<PensaFaiscaSummary, 'quem' | 'onde'> | null | undefined,
): boolean {
  return title === FAISCA_DEFAULT_TITLE || title === faiscaStoryTitle(previous)
}

/**
 * O id do projeto da ideia no Estúdio: estável por quadro, para "Fazer no Estúdio" abrir o MESMO
 * projeto da segunda vez. `ideia-` (e não `pensa-`): `pensa-<32 hex>` é o jogo de um plano de
 * missões, que o host trata de outro jeito (galeria própria, equipe, checkpoints).
 */
export function pensaIdeaProjectId(boardId: string): string {
  const hex = boardId.replace(/-/g, '').toLowerCase()
  if (!/^[0-9a-f]{32}$/.test(hex)) throw new Error('Quadro do Pensa inválido')
  return `ideia-${hex}`
}

/** Inverte o id determinístico ao reabrir pela galeria, sem depender do endereço do Pensa. */
export function pensaIdeaBoardId(projectId: string): string | null {
  const match = /^ideia-([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/.exec(
    projectId,
  )
  return match ? match.slice(1).join('-') : null
}

// ── A história da ponte ──────────────────────────────────────────────────────────────────────

export const PENSA_FAISCA_STEPS = ['primeiro', 'depois', 'final'] as const
export type PensaFaiscaStepId = (typeof PENSA_FAISCA_STEPS)[number]

export interface PensaFaiscaStoryStep {
  lugar: PensaFaiscaStepId
  /** O id da ação (`FAISCA_ACTIONS`), ou `null` (figura, desenho, balão ou vazio). */
  acao: string | null
  /** O id de uma figura pronta posta no passo (`figura:<id>`), ou `null`. */
  figura: string | null
}

/** Figuras, traços do personagem, imagens e ações. O texto dos balões fica no quadro. */
export interface PensaFaiscaStory {
  titulo: string
  /** A figura de Quem? (`pronta:<id>` na Cena Viva), ou `null`. */
  quem: string | null
  /** O cenário de Onde?, ou `null`. */
  onde: string | null
  /** Cópias do quadro. Não dependem de acesso à biblioteca de outro perfil. */
  imagens?: Partial<Record<'quem' | 'onde', string>>
  /** Traços editáveis do personagem, sem a folha branca do quadro. */
  tracosQuem?: PensaBoardDocument['nodes'][number]['strokes']
  /** O personagem foi contado no balão. O texto da criança fica no quadro. */
  quemContado?: true
  /** O rascunho de cenário fica no quadro. */
  rascunhoOnde?: true
  /** Referência local de Quem. A imagem do quadro é a referência visual para conferir a origem. */
  personagemPintaId?: string
  passos: PensaFaiscaStoryStep[]
}

const FIGURE = 'figura:'
const ACTION = 'acao:'
const labelAfter = (labels: readonly string[], prefix: string) => {
  const found = labels.find((label) => label.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

/** Os cinco lugares do quadro da Faísca, na ordem da tela. */
export const PENSA_FAISCA_SLOTS = ['quem', 'onde', ...PENSA_FAISCA_STEPS] as const
export type PensaFaiscaSlotId = (typeof PENSA_FAISCA_SLOTS)[number]

const isFaiscaSlot = (value: string): value is PensaFaiscaSlotId =>
  (PENSA_FAISCA_SLOTS as readonly string[]).includes(value)

/** O lugar de cada grupo `faisca:<lugar>`, ou `null` sem os cinco ou com um lugar repetido. */
function faiscaSlotGroups(doc: PensaBoardDocument): Map<string, PensaFaiscaSlotId> | null {
  const slotOf = new Map<string, PensaFaiscaSlotId>()
  const seen = new Set<string>()
  for (const node of doc.nodes) {
    if (node.kind !== 'group') continue
    const slot = labelAfter(node.labels, 'faisca:')
    if (!slot) continue
    if (seen.has(slot)) return null
    seen.add(slot)
    if (isFaiscaSlot(slot)) slotOf.set(node.id, slot)
  }
  return PENSA_FAISCA_SLOTS.every((slot) => seen.has(slot)) ? slotOf : null
}

/**
 * O resumo de um quadro da Faísca para a galeria "Minhas ideias": os lugares que já têm alguma
 * coisa (na ordem da tela) e a figura pronta de Quem? e de Onde? (a capa do cartão). `null` quando
 * o quadro não tem os cinco lugares. O Members guarda ao salvar (como a miniatura), e a galeria lê
 * daqui sem abrir o documento. Só ids da arte pronta da plataforma: nada escrito pela criança.
 */
export interface PensaFaiscaSummary {
  filled: PensaFaiscaSlotId[]
  /** A figura pronta de Quem? (um personagem da arte pronta), ou `null`. */
  quem: string | null
  /** O cenário pronto de Onde?, ou `null`. */
  onde: string | null
}

function readyFigure(id: string | null, kind: CenaReadyKind): string | null {
  const art = id ? cenaReadyArtById(id) : undefined
  return art && art.kind === kind ? art.id : null
}

export function pensaFaiscaSummary(doc: PensaBoardDocument): PensaFaiscaSummary | null {
  const slotOf = faiscaSlotGroups(doc)
  if (!slotOf) return null
  const filled = new Set<PensaFaiscaSlotId>()
  for (const node of doc.nodes) {
    const slot = node.kind === 'group' || !node.groupId ? undefined : slotOf.get(node.groupId)
    if (slot) filled.add(slot)
  }
  const story = readPensaFaiscaStory(doc)
  return {
    filled: PENSA_FAISCA_SLOTS.filter((slot) => filled.has(slot)),
    quem: readyFigure(story?.quem ?? null, 'character'),
    onde: readyFigure(story?.onde ?? null, 'scene'),
  }
}

/**
 * A história de um quadro da Faísca, ou `null` quando o quadro não tem os cinco lugares. Lugar
 * repetido ou coisa que não se reconhece vira vazio: a ponte nunca inventa.
 */
export function readPensaFaiscaStory(doc: PensaBoardDocument): PensaFaiscaStory | null {
  const slotOf = faiscaSlotGroups(doc)
  if (!slotOf) return null
  const imagens: NonNullable<PensaFaiscaStory['imagens']> = {}
  let tracosQuem: PensaFaiscaStory['tracosQuem']
  let quemContado = false
  let rascunhoOnde = false
  let personagemPintaId: string | null = null
  const items = new Map<string, { figura: string | null; acao: string | null }>()
  for (const node of doc.nodes) {
    const slot = node.kind === 'group' || !node.groupId ? undefined : slotOf.get(node.groupId)
    if (!slot || items.has(slot)) continue
    if (node.kind === 'drawing' && slot === 'quem' && node.strokes.length) tracosQuem = node.strokes
    if (node.kind === 'drawing' && slot === 'onde') rascunhoOnde = true
    if (node.kind === 'image' && (slot === 'quem' || slot === 'onde')) {
      const image = PensaBoardImageSchema.safeParse(node.image)
      if (image.success) {
        imagens[slot] = image.data
        if (slot === 'quem' && node.labels.length === 1)
          personagemPintaId = labelAfter(node.labels, 'pinta:')
      }
    }
    const acao = node.kind === 'text' ? labelAfter(node.labels, ACTION) : null
    const figura = node.kind === 'text' ? labelAfter(node.labels, FIGURE) : null
    if (slot === 'quem' && node.kind === 'text' && !figura && node.text.trim()) quemContado = true
    items.set(slot, {
      figura,
      acao: acao && faiscaAction(acao) ? acao : null,
    })
  }
  return {
    titulo: doc.title,
    ...(personagemPintaId ? { personagemPintaId } : {}),
    ...(imagens.quem || imagens.onde ? { imagens } : {}),
    ...(tracosQuem ? { tracosQuem } : {}),
    ...(quemContado ? { quemContado: true } : {}),
    ...(rascunhoOnde ? { rascunhoOnde: true } : {}),
    quem: items.get('quem')?.figura ?? null,
    onde: items.get('onde')?.figura ?? null,
    passos: PENSA_FAISCA_STEPS.map((lugar) => ({
      lugar,
      acao: items.get(lugar)?.acao ?? null,
      figura: items.get(lugar)?.figura ?? null,
    })),
  }
}
