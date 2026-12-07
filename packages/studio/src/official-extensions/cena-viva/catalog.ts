import { CENA_BELLS, CENA_DOTS, CENA_ICONS, type CenaIcon } from './icons'

/**
 * Vocabulário da Cena Viva: a fonte única de onde saem os blocos, as gavetas, a IR, o código, a
 * leitura do código (a Ponte) e a voz de "segurar para ouvir". São os 23 blocos das 6 gavetas da
 * proposta aprovada (06/12/2026), cada um nascido de um conceito que o guia lista para a faixa
 * Faísca. Todos só com figura: quantidade em bolinhas, direção em seta da tela, personagem e cena
 * em miniatura, som em figura. Nada para digitar.
 *
 * Os seis "Quando" são CHAPÉUS (`sz_frame_cv_<evento>`): o começo de um programa, com quem faz
 * no começo e os comandos encaixados embaixo. Os comandos são `sz_cv_<bloco>`; cada um vira UMA
 * chamada `eu.<método>(…)` do personagem do chapéu.
 */

export const CENA_GLOBAL = 'SZCenaViva'
export const CENA_EXTENSION_ID = 'cena-viva'
export const CENA_BLOCK_PREFIX = 'sz_cv_'
export const CENA_HAT_PREFIX = 'sz_frame_cv_'
/** A extensão do Blockly que põe a palavra ao lado da figura (faixa Explorador, `blocklyWords.ts`). */
export const CENA_WORDS_EXTENSION = 'sz_cv_palavra'
/** O tipo de conexão dos comandos: só eles se encaixam embaixo de um "Quando" e no Repetir. */
export const CENA_COMMAND_CHECK = 'CVCommand'

/** As gavetas, na ordem da paleta (cada uma com cor E ícone: o guia pede não depender da cor). */
export type CenaDrawer = 'quando' | 'mover' | 'jeito' | 'som' | 'repetir' | 'cena'

export interface CenaDrawerInfo {
  id: CenaDrawer
  /** O nome que o adulto lê (na faixa Faísca a gaveta mostra só o ícone). */
  name: string
  colour: string
  icon: string
  /** O que a voz diz ao segurar a gaveta. */
  speech: string
}

export const CENA_DRAWERS: readonly CenaDrawerInfo[] = [
  {
    id: 'quando',
    name: 'Quando',
    colour: '#e8a317',
    icon: CENA_ICONS.bandeira,
    speech: 'Quando: o começo do programa.',
  },
  {
    id: 'mover',
    name: 'Mover',
    colour: '#2f6fe0',
    icon: CENA_ICONS.direita,
    speech: 'Mover: andar, pular e ir até.',
  },
  {
    id: 'jeito',
    name: 'Jeito',
    colour: '#7b4fd6',
    icon: CENA_ICONS.feliz,
    speech: 'Jeito: cara, aparecer, tamanho, desenho e luz.',
  },
  {
    id: 'som',
    name: 'Som',
    colour: '#c93d78',
    icon: CENA_ICONS.nota,
    speech: 'Som: falar, tocar um som e tocar uma nota.',
  },
  {
    id: 'repetir',
    name: 'Repetir',
    colour: '#e0701a',
    icon: CENA_ICONS.repetir,
    speech: 'Repetir e esperar.',
  },
  {
    id: 'cena',
    name: 'Cena',
    colour: '#15935a',
    icon: CENA_ICONS.estrela,
    speech: 'Cena: estrela, mudar de cena e fim.',
  },
]

export function cenaDrawer(id: CenaDrawer): CenaDrawerInfo {
  const drawer = CENA_DRAWERS.find((entry) => entry.id === id)
  if (!drawer) throw new Error(`Gaveta da Cena Viva desconhecida: ${id}`)
  return drawer
}

/** Uma escolha de um menu com figura. */
export interface CenaOption {
  value: string
  /** O que a voz diz e o que a palavra (faixa Explorador) mostra. */
  label: string
  src: string
}

/**
 * Como cada parte do bloco aparece:
 * - `icon`: só a figura do bloco, sem escolha;
 * - `select`: menu com figura, de opções fixas;
 * - `actor`: quem (as miniaturas do elenco, `field_actor_picker`);
 * - `scene`: uma cena (as miniaturas dos cenários);
 * - `recording`: uma fala gravada pela criança.
 */
export type CenaPartKind = 'icon' | 'select' | 'actor' | 'scene' | 'recording'

export interface CenaPart {
  kind: CenaPartKind
  /** Nome do campo (ausente só no `icon`). */
  name?: string
  icon?: CenaIcon
  options?: readonly CenaOption[]
  /** Escolhas que viram número no código (as quantidades). */
  numeric?: boolean
  /** Tamanho da figura em px (escala 1). */
  size?: number
}

export interface CenaBlockEntry {
  /** O evento (chapéu) ou o método do personagem (comando). */
  method: string
  /** Sufixo do tipo: `sz_frame_cv_<block>` (chapéu) ou `sz_cv_<block>` (comando). */
  block: string
  drawer: CenaDrawer
  /** "Quando…": o começo de um programa, com quem faz no primeiro campo (`QUEM`). */
  hat?: boolean
  /** O Repetir: abraça outros comandos (`FAZER`). */
  body?: boolean
  /** O Fim: nada encaixa embaixo. */
  end?: boolean
  parts: readonly CenaPart[]
  /** A palavra que acompanha a figura na faixa Explorador (quando não depende da escolha). */
  word: string
  /** O que o bloco faz, em uma frase (dica e voz de "segurar para ouvir"). */
  tooltip: string
}

const option = (value: string, label: string, src: string): CenaOption => ({ value, label, src })

const dotsOptions = (labels: readonly string[], start = 1): CenaOption[] =>
  labels.map((label, index) => {
    const count = (index + start) as 1 | 2 | 3 | 4
    return option(String(count), label, CENA_DOTS[count])
  })

export const CENA_DIRECTIONS: readonly CenaOption[] = [
  option('direita', 'para a direita', CENA_ICONS.direita),
  option('esquerda', 'para a esquerda', CENA_ICONS.esquerda),
  option('cima', 'para cima', CENA_ICONS.cima),
  option('baixo', 'para baixo', CENA_ICONS.baixo),
]
const STEPS = dotsOptions(['uma casa', 'duas casas', 'três casas', 'quatro casas'])
const STARS = dotsOptions(['uma estrela', 'duas estrelas', 'três estrelas'])
const FACES: readonly CenaOption[] = [
  option('feliz', 'feliz', CENA_ICONS.feliz),
  option('triste', 'triste', CENA_ICONS.triste),
  option('bravo', 'bravo', CENA_ICONS.bravo),
  option('surpreso', 'surpreso', CENA_ICONS.surpreso),
]
const SHOW: readonly CenaOption[] = [
  option('aparecer', 'aparecer', CENA_ICONS.aparecer),
  option('sumir', 'sumir', CENA_ICONS.sumir),
]
const SIZE: readonly CenaOption[] = [
  option('crescer', 'crescer', CENA_ICONS.crescer),
  option('diminuir', 'diminuir', CENA_ICONS.diminuir),
]
const DRAWINGS: readonly CenaOption[] = [
  option('1', 'desenho um', CENA_ICONS.desenho1),
  option('2', 'desenho dois', CENA_ICONS.desenho2),
]
const LIGHT: readonly CenaOption[] = [
  option('acender', 'acender', CENA_ICONS.luzAcesa),
  option('apagar', 'apagar', CENA_ICONS.luzApagada),
]
const SOUNDS: readonly CenaOption[] = [
  option('palma', 'palma', CENA_ICONS.palma),
  option('sino', 'sino', CENA_ICONS.sino),
  option('bicho', 'bicho', CENA_ICONS.bicho),
]
const NOTES: readonly CenaOption[] = [
  option('do', 'dó', CENA_BELLS.do),
  option('mi', 'mi', CENA_BELLS.mi),
  option('sol', 'sol', CENA_BELLS.sol),
]
const TIMES: readonly CenaOption[] = [
  ...dotsOptions(['duas vezes', 'três vezes', 'quatro vezes'], 2),
  option('sempre', 'sempre', CENA_ICONS.sempre),
]
const WAIT = dotsOptions(['um pouco', 'mais', 'bastante'])

const who: CenaPart = { kind: 'actor', name: 'QUEM', size: 44 }
const icon = (name: CenaIcon, size = 52): CenaPart => ({ kind: 'icon', icon: name, size })
const select = (name: string, options: readonly CenaOption[], numeric = false): CenaPart => ({
  kind: 'select',
  name,
  options,
  numeric,
  size: options === STEPS || options === STARS || options === WAIT || options === TIMES ? 40 : 48,
})

/** O vocabulário inteiro, na ordem das gavetas. */
export const CENA_BLOCKS: readonly CenaBlockEntry[] = [
  // ── Quando (chapéus) ──────────────────────────────────────────────
  {
    method: 'comecar',
    block: 'comecar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('bandeira')],
    word: 'começar',
    tooltip: 'Quando a bandeira é tocada, o personagem faz o que está embaixo.',
  },
  {
    method: 'tocar',
    block: 'tocar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('toque')],
    word: 'tocar',
    tooltip: 'Quando você toca no personagem, no palco.',
  },
  {
    method: 'encostar',
    block: 'encostar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('encostar'), { kind: 'actor', name: 'EM', size: 44 }],
    word: 'encostar',
    tooltip: 'Quando um personagem encosta no outro.',
  },
  {
    method: 'juntar',
    block: 'juntar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('estrela'), select('N', STARS, true)],
    word: 'juntar',
    tooltip: 'Quando o placar chega a uma, duas ou três estrelas.',
  },
  {
    method: 'acender',
    block: 'acender',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('luzAcesa')],
    word: 'acender',
    tooltip: 'Quando a luz acende.',
  },
  {
    method: 'cena',
    block: 'cena',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('cena'), { kind: 'scene', name: 'CENA', size: 44 }],
    word: 'cena',
    tooltip: 'Quando aquela cena começa.',
  },
  // ── Mover ─────────────────────────────────────────────────────────
  {
    method: 'andar',
    block: 'andar',
    drawer: 'mover',
    parts: [select('SETA', CENA_DIRECTIONS), select('CASAS', STEPS, true)],
    word: 'andar',
    tooltip: 'Anda uma a quatro casas na direção da seta.',
  },
  {
    method: 'pular',
    block: 'pular',
    drawer: 'mover',
    parts: [icon('pular', 48)],
    word: 'pular',
    tooltip: 'Pula e volta ao chão.',
  },
  {
    method: 'irAte',
    block: 'ir_ate',
    drawer: 'mover',
    parts: [icon('alvo', 48), { kind: 'actor', name: 'ATE', size: 44 }],
    word: 'ir até',
    tooltip: 'Vai até outro personagem ou objeto.',
  },
  {
    method: 'voltar',
    block: 'voltar',
    drawer: 'mover',
    parts: [icon('casa', 48)],
    word: 'voltar',
    tooltip: 'Volta para a casa onde começou.',
  },
  // ── Jeito ─────────────────────────────────────────────────────────
  {
    method: 'cara',
    block: 'cara',
    drawer: 'jeito',
    parts: [select('CARA', FACES)],
    word: 'cara',
    tooltip: 'Troca a cara do personagem: feliz, triste, bravo ou surpreso.',
  },
  {
    method: 'mostrar',
    block: 'mostrar',
    drawer: 'jeito',
    parts: [select('MODO', SHOW)],
    word: 'aparecer',
    tooltip: 'Mostra ou esconde o personagem.',
  },
  {
    method: 'tamanho',
    block: 'tamanho',
    drawer: 'jeito',
    parts: [select('TAM', SIZE)],
    word: 'tamanho',
    tooltip: 'Faz o personagem crescer ou diminuir.',
  },
  {
    method: 'desenho',
    block: 'desenho',
    drawer: 'jeito',
    parts: [select('QUADRO', DRAWINGS, true)],
    word: 'desenho',
    tooltip: 'Troca entre os dois desenhos do personagem.',
  },
  {
    method: 'luz',
    block: 'luz',
    drawer: 'jeito',
    parts: [select('LUZ', LIGHT)],
    word: 'luz',
    tooltip: 'Acende ou apaga a luz.',
  },
  // ── Som ───────────────────────────────────────────────────────────
  {
    method: 'falar',
    block: 'falar',
    drawer: 'som',
    parts: [icon('fala', 48), { kind: 'recording', name: 'GRAV', size: 40 }],
    word: 'falar',
    tooltip: 'Toca uma fala que você gravou.',
  },
  {
    method: 'som',
    block: 'som',
    drawer: 'som',
    parts: [icon('alto', 48), select('SOM', SOUNDS)],
    word: 'som',
    tooltip: 'Toca um som: palma, sino ou bicho.',
  },
  {
    method: 'nota',
    block: 'nota',
    drawer: 'som',
    parts: [icon('nota', 48), select('NOTA', NOTES)],
    word: 'nota',
    tooltip: 'Toca uma nota. Sinos em sequência fazem música.',
  },
  // ── Repetir ───────────────────────────────────────────────────────
  {
    method: 'repetir',
    block: 'repetir',
    drawer: 'repetir',
    body: true,
    parts: [icon('repetir', 48), select('VEZES', TIMES, true)],
    word: 'repetir',
    tooltip: 'Repete o que está dentro: duas, três, quatro vezes ou sempre.',
  },
  {
    method: 'esperar',
    block: 'esperar',
    drawer: 'repetir',
    parts: [icon('esperar', 48), select('T', WAIT, true)],
    word: 'esperar',
    tooltip: 'Espera um pouco antes do próximo bloco.',
  },
  // ── Cena ──────────────────────────────────────────────────────────
  {
    method: 'estrela',
    block: 'estrela',
    drawer: 'cena',
    parts: [icon('estrela', 48)],
    word: 'estrela',
    tooltip: 'Acende uma estrela no placar.',
  },
  {
    method: 'mudarCena',
    block: 'mudar_cena',
    drawer: 'cena',
    parts: [icon('cena', 48), { kind: 'scene', name: 'CENA', size: 44 }],
    word: 'cena',
    tooltip: 'Troca o cenário e começa a próxima parte.',
  },
  {
    method: 'fim',
    block: 'fim',
    drawer: 'cena',
    end: true,
    parts: [icon('fim', 48)],
    word: 'fim',
    tooltip: 'Termina com comemoração. Nada encaixa embaixo.',
  },
]

export function cenaBlockType(entry: CenaBlockEntry): string {
  return `${entry.hat ? CENA_HAT_PREFIX : CENA_BLOCK_PREFIX}${entry.block}`
}

const BY_TYPE = new Map(CENA_BLOCKS.map((entry) => [cenaBlockType(entry), entry]))
const HAT_BY_EVENT = new Map(CENA_BLOCKS.filter((e) => e.hat).map((e) => [e.method, e]))
const COMMAND_BY_METHOD = new Map(CENA_BLOCKS.filter((e) => !e.hat).map((e) => [e.method, e]))

export function cenaEntryOfBlock(type: string): CenaBlockEntry | undefined {
  return BY_TYPE.get(type)
}
export function cenaHat(event: string): CenaBlockEntry | undefined {
  return HAT_BY_EVENT.get(event)
}
export function cenaCommand(method: string): CenaBlockEntry | undefined {
  return COMMAND_BY_METHOD.get(method)
}

/** Os tipos dos chapéus, na ordem da gaveta Quando. */
export const CENA_HAT_TYPES: readonly string[] = CENA_BLOCKS.filter((e) => e.hat).map(cenaBlockType)

/** As partes com campo, na ordem do bloco (os argumentos do evento ou do método). */
export function cenaFieldParts(entry: CenaBlockEntry): readonly (CenaPart & { name: string })[] {
  return entry.parts.filter((part): part is CenaPart & { name: string } => Boolean(part.name))
}

/** Os argumentos de um chapéu além de quem faz (ex.: `EM`, `N`, `CENA`). */
export function cenaHatArgParts(entry: CenaBlockEntry): readonly (CenaPart & { name: string })[] {
  return cenaFieldParts(entry).filter((part) => part.name !== 'QUEM')
}

/** Um nome de ator, cena ou gravação: um desenho do projeto ou uma arte pronta. */
export function isCenaName(value: unknown): value is string {
  return typeof value === 'string' && /^(?:pronta:)?[a-z0-9][a-z0-9-]{0,47}$/.test(value)
}

/** Uma fala gravada pela criança é um som do projeto chamado `fala-<n>` (o gravador do C5). */
export const CENA_RECORDING_NAME = /^fala-(\d{1,3})$/

/**
 * O argumento cabe na parte? (a escolha está no menu, ou é um nome bem formado; uma gravação é
 * sempre `fala-<n>`, então a opção "gravar uma fala" nunca entra por código)
 */
export function cenaArgFits(part: CenaPart, value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (part.kind === 'select') return Boolean(part.options?.some((o) => o.value === value))
  if (part.kind === 'recording') return CENA_RECORDING_NAME.test(value)
  return isCenaName(value)
}

/** Os argumentos, um por campo, cabem no bloco? */
export function cenaArgsFit(parts: readonly CenaPart[], args: readonly unknown[]): boolean {
  return (
    args.length === parts.length && parts.every((part, index) => cenaArgFits(part, args[index]))
  )
}

/** O texto que a voz diz para um bloco com as escolhas de agora (`segurar para ouvir`). */
export function cenaSpeech(
  entry: CenaBlockEntry,
  values: Readonly<Record<string, string>>,
): string {
  const chosen = cenaFieldParts(entry)
    .filter((part) => part.kind === 'select')
    .map((part) => part.options?.find((o) => o.value === values[part.name])?.label)
    .filter((label): label is string => Boolean(label))
  const word = entry.word.charAt(0).toUpperCase() + entry.word.slice(1)
  return chosen.length > 0 ? `${word}, ${chosen.join(', ')}.` : entry.tooltip
}
