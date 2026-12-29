import {
  CENA_BELLS,
  CENA_DOTS,
  CENA_ICONS,
  CENA_SIGNAL_ICONS,
  CENA_STAR_COUNTS,
  type CenaIcon,
} from './icons'
import {
  CENA_CONDITION_IDS,
  CENA_SIGNAL_IDS,
  type CenaCondition,
  type CenaSignal,
} from './stateVocabulary'

/**
 * Vocabulário da Cena Viva: a fonte única de onde saem os blocos, as gavetas, a IR, o código, a
 * leitura do código (a Ponte) e a voz de "segurar para ouvir". Os 23 blocos originais permanecem
 * nas 6 gavetas; os incrementos de decisão, contagem e sinais são blocos novos, sem mudar os
 * anteriores. Todos só com figura: quantidade em marcas, direção em seta da tela, personagem e cena
 * em miniatura, som em figura. Nada para digitar.
 *
 * Os "Quando" são CHAPÉUS (`sz_frame_cv_<evento>`): o começo de um programa, com quem faz
 * no começo e os comandos encaixados embaixo. Os comandos são `sz_cv_<bloco>`; cada um vira UMA
 * chamada `eu.<método>(…)` do personagem do chapéu.
 */

export const CENA_GLOBAL = 'SZCenaViva'
export const CENA_EXTENSION_ID = 'cena-viva'
export const CENA_BLOCK_PREFIX = 'sz_cv_'
export const CENA_HAT_PREFIX = 'sz_frame_cv_'
/** A extensão do Blockly que põe a palavra ao lado da figura (faixa Explorador, `blocklyWords.ts`). */
export const CENA_WORDS_EXTENSION = 'sz_cv_palavra'
/** O encaixe dos comandos: embaixo de um "Quando" e nos corpos de decisão/repetição. */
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
    // Um pouco mais quente que o amarelo de antes (#e8a317): a palavra branca lê melhor (canvas
    // "Cena Viva: blocos e palco redesenhados", 15/12/2026).
    colour: '#e0960a',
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
    speech: 'Jeito: cara, aparecer, tamanho, desenho, virar e luz.',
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
    name: 'Repetir e decidir',
    colour: '#e0701a',
    icon: CENA_ICONS.repetir,
    speech: 'Repetir, esperar e decidir se faz o que está dentro.',
  },
  {
    id: 'cena',
    name: 'Cena',
    colour: '#15935a',
    icon: CENA_ICONS.estrela,
    speech: 'Cena: contar estrelas, enviar um sinal, mudar de cena e fim.',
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
  /** Uma decisão ou repetição: abraça outros comandos (`FAZER`). */
  body?: boolean
  /** O Fim: nada encaixa embaixo. */
  end?: boolean
  parts: readonly CenaPart[]
  /** A palavra que a voz diz ("Andar, para a direita, duas casas."). */
  word: string
  /**
   * A palavra que o bloco MOSTRA ao lado da figura (Faísca e Explorador, canvas de 15/12/2026):
   * com maiúscula, curta, como "Ganhar estrela". `\n` quebra em duas linhas ("Trocar pose").
   */
  label: string
  /** O que o bloco faz, em uma frase (dica e voz de "segurar para ouvir"). */
  tooltip: string
}

const option = (value: string, label: string, src: string): CenaOption => ({ value, label, src })

const dotsOptions = (labels: readonly string[], start = 1): CenaOption[] =>
  labels.map((label, index) => {
    const count = (index + start) as 1 | 2 | 3 | 4 | 5
    return option(String(count), label, CENA_DOTS[count])
  })

export const CENA_DIRECTIONS: readonly CenaOption[] = [
  option('direita', 'para a direita', CENA_ICONS.direita),
  option('esquerda', 'para a esquerda', CENA_ICONS.esquerda),
  option('cima', 'para cima', CENA_ICONS.cima),
  option('baixo', 'para baixo', CENA_ICONS.baixo),
]
// Na mesa, cima/baixo continuam sendo os passos antigos no chão (−Z/+Z).
// As setas seguem a projeção da câmera, com a altura separada à direita.
function tableArrow(degrees: number, vertical = false) {
  const floor = vertical ? '<path d="M10 42h28"/>' : ''
  return (
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><g fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path transform="rotate(${degrees} 24 22)" d="M24 37V7m-12 12L24 7l12 12"/>${floor}</g></svg>`,
    )
  )
}
export const CENA_TABLE_DIRECTIONS = [
  option('direita', 'direita', tableArrow(117)),
  option('esquerda', 'esquerda', tableArrow(-63)),
  option('cima', 'trás', tableArrow(63)),
  option('baixo', 'frente', tableArrow(-117)),
  option('subir', 'subir', tableArrow(0, true)),
  option('descer', 'descer', tableArrow(180, true)),
]
// Até 5: a largura do palco são 5 passos (pedido dela, 16/12/2026).
const STEPS = dotsOptions(['uma casa', 'duas casas', 'três casas', 'quatro casas', 'cinco casas'])
const STARS = dotsOptions(['uma estrela', 'duas estrelas', 'três estrelas'])
const STAR_LABELS = ['nenhuma estrela', 'uma estrela', 'duas estrelas', 'três estrelas'] as const
const STAR_AMOUNTS: readonly CenaOption[] = STAR_LABELS.map((label, count) =>
  option(String(count), label, CENA_STAR_COUNTS[count as 0 | 1 | 2 | 3]),
)
const STAR_CHANGES = STAR_AMOUNTS.slice(1)

const CONDITION_OPTIONS: Readonly<Record<CenaCondition, readonly [string, string]>> = {
  'luz-acesa': ['a luz está acesa', CENA_ICONS.luzAcesa],
  'luz-apagada': ['a luz está apagada', CENA_ICONS.luzApagada],
  'estrelas-0': ['o placar está sem estrelas', CENA_STAR_COUNTS[0]],
  'estrelas-1': ['o placar tem exatamente uma estrela', CENA_STAR_COUNTS[1]],
  'estrelas-2': ['o placar tem exatamente duas estrelas', CENA_STAR_COUNTS[2]],
  'estrelas-3': ['o placar tem exatamente três estrelas', CENA_STAR_COUNTS[3]],
}

/** Perguntas sobre estados existentes: nenhuma expressão ou combinação livre. */
export const CENA_CONDITIONS: readonly CenaOption[] = CENA_CONDITION_IDS.map((id) =>
  option(id, ...CONDITION_OPTIONS[id]),
)

const SIGNAL_LABELS: Readonly<Record<CenaSignal, string>> = {
  sol: 'sol',
  lua: 'lua',
  coracao: 'coração',
}
export const CENA_SIGNALS: readonly CenaOption[] = CENA_SIGNAL_IDS.map((id) =>
  option(id, SIGNAL_LABELS[id], CENA_SIGNAL_ICONS[id]),
)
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
    label: 'Começar',
    tooltip: 'Quando a bandeira é tocada, o personagem faz o que está embaixo.',
  },
  {
    method: 'tocar',
    block: 'tocar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('toque')],
    word: 'tocar',
    label: 'Ao tocar',
    tooltip: 'Quando você toca no personagem, no palco.',
  },
  {
    method: 'encostar',
    block: 'encostar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('encostar'), { kind: 'actor', name: 'EM', size: 44 }],
    word: 'encostar',
    label: 'Encostar',
    tooltip: 'Quando um personagem encosta no outro.',
  },
  {
    method: 'juntar',
    block: 'juntar',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('estrela'), select('N', STARS, true)],
    word: 'juntar',
    label: 'Juntar',
    tooltip: 'Quando um acréscimo faz o placar chegar à quantidade escolhida de estrelas.',
  },
  {
    method: 'acender',
    block: 'acender',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('luzAcesa')],
    word: 'acender',
    label: 'Ao acender',
    tooltip: 'Quando a luz acende.',
  },
  {
    method: 'cena',
    block: 'cena',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('cena'), { kind: 'scene', name: 'CENA', size: 44 }],
    word: 'cena',
    label: 'Na cena',
    tooltip: 'Quando aquela cena começa.',
  },
  {
    method: 'sinal',
    block: 'sinal',
    drawer: 'quando',
    hat: true,
    parts: [who, icon('receberSinal', 48), select('SINAL', CENA_SIGNALS)],
    word: 'receber sinal',
    label: 'Receber',
    tooltip: 'Quando chega o sinal escolhido, o personagem faz os blocos de baixo.',
  },
  // ── Mover ─────────────────────────────────────────────────────────
  {
    method: 'andar',
    block: 'andar',
    drawer: 'mover',
    parts: [icon('pegadas', 48), select('SETA', CENA_DIRECTIONS), select('CASAS', STEPS, true)],
    word: 'andar',
    label: 'Andar',
    tooltip: 'Anda de uma a cinco casas na direção da seta.',
  },
  {
    method: 'pular',
    block: 'pular',
    drawer: 'mover',
    parts: [icon('pular', 48)],
    word: 'pular',
    label: 'Pular',
    tooltip: 'Pula e volta ao chão.',
  },
  {
    method: 'irAte',
    block: 'ir_ate',
    drawer: 'mover',
    parts: [icon('alvo', 48), { kind: 'actor', name: 'ATE', size: 44 }],
    word: 'ir até',
    label: 'Ir até',
    tooltip: 'Vai até outro personagem ou objeto.',
  },
  {
    method: 'voltar',
    block: 'voltar',
    drawer: 'mover',
    parts: [icon('casa', 48)],
    word: 'voltar',
    label: 'Voltar ao começo',
    tooltip: 'Volta para a casa onde começou.',
  },
  // ── Jeito ─────────────────────────────────────────────────────────
  {
    method: 'cara',
    block: 'cara',
    drawer: 'jeito',
    parts: [select('CARA', FACES)],
    word: 'cara',
    label: 'Carinha',
    tooltip: 'Troca a cara do personagem: feliz, triste, bravo ou surpreso.',
  },
  {
    method: 'mostrar',
    block: 'mostrar',
    drawer: 'jeito',
    parts: [select('MODO', SHOW)],
    word: 'aparecer',
    label: 'Aparecer',
    tooltip: 'Mostra ou esconde o personagem.',
  },
  {
    method: 'tamanho',
    block: 'tamanho',
    drawer: 'jeito',
    parts: [select('TAM', SIZE)],
    word: 'tamanho',
    label: 'Crescer',
    tooltip: 'Faz o personagem crescer ou diminuir.',
  },
  {
    method: 'desenho',
    block: 'desenho',
    drawer: 'jeito',
    parts: [icon('poses', 48), select('QUADRO', DRAWINGS, true)],
    word: 'desenho',
    label: 'Trocar\npose',
    tooltip: 'Troca entre os dois desenhos do personagem.',
  },
  {
    method: 'virar',
    block: 'virar',
    drawer: 'jeito',
    parts: [icon('virar', 48)],
    word: 'virar',
    label: 'Virar',
    tooltip: 'Vira o personagem para o outro lado.',
  },
  {
    method: 'luz',
    block: 'luz',
    drawer: 'jeito',
    parts: [select('LUZ', LIGHT)],
    word: 'luz',
    label: 'Acender',
    tooltip: 'Acende ou apaga a luz.',
  },
  // ── Som ───────────────────────────────────────────────────────────
  {
    method: 'falar',
    block: 'falar',
    drawer: 'som',
    parts: [icon('fala', 48), { kind: 'recording', name: 'GRAV', size: 40 }],
    word: 'falar',
    label: 'Falar',
    tooltip: 'Toca uma fala que você gravou.',
  },
  {
    method: 'som',
    block: 'som',
    drawer: 'som',
    parts: [icon('alto', 48), select('SOM', SOUNDS)],
    word: 'som',
    label: 'Som',
    tooltip: 'Toca um som: palma, sino ou bicho.',
  },
  {
    method: 'nota',
    block: 'nota',
    drawer: 'som',
    parts: [icon('nota', 48), select('NOTA', NOTES)],
    word: 'nota',
    label: 'Tocar',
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
    label: 'Repetir',
    tooltip: 'Repete o que está dentro: duas, três, quatro vezes ou sempre.',
  },
  {
    method: 'esperar',
    block: 'esperar',
    drawer: 'repetir',
    parts: [icon('esperar', 48), select('T', WAIT, true)],
    word: 'esperar',
    label: 'Esperar',
    tooltip: 'Espera um pouco antes do próximo bloco.',
  },
  {
    method: 'se',
    block: 'se',
    drawer: 'repetir',
    body: true,
    parts: [icon('se', 48), select('COND', CENA_CONDITIONS)],
    word: 'se',
    label: 'Se',
    tooltip: 'Olha a luz ou o placar agora. Se estiver como a figura, faz os blocos de dentro.',
  },
  {
    method: 'repetirAte',
    block: 'repetir_ate',
    drawer: 'repetir',
    body: true,
    parts: [icon('repetirAte', 48), select('COND', CENA_CONDITIONS)],
    word: 'repetir até',
    label: 'Repetir até',
    tooltip:
      'Repete até a luz ou o placar ficar como a figura. Se já estiver assim, segue sem repetir.',
  },
  // ── Cena ──────────────────────────────────────────────────────────
  {
    method: 'estrela',
    block: 'estrela',
    drawer: 'cena',
    parts: [icon('estrela', 48)],
    word: 'estrela',
    label: 'Ganhar estrela',
    tooltip: 'Acende uma estrela no placar.',
  },
  {
    method: 'iniciarEstrelas',
    block: 'iniciar_estrelas',
    drawer: 'cena',
    parts: [icon('iniciarEstrelas', 48), select('N', STAR_AMOUNTS, true)],
    word: 'começar com',
    label: 'Começar com',
    tooltip: 'Escolhe com quantas estrelas o placar começa e guarda esse começo.',
  },
  {
    method: 'acrescentarEstrelas',
    block: 'acrescentar_estrelas',
    drawer: 'cena',
    parts: [icon('acrescentarEstrelas', 48), select('N', STAR_CHANGES, true)],
    word: 'acrescentar',
    label: 'Mais estrelas',
    tooltip: 'Acrescenta as estrelas escolhidas ao placar, até completar as três.',
  },
  {
    method: 'retirarEstrelas',
    block: 'retirar_estrelas',
    drawer: 'cena',
    parts: [icon('retirarEstrelas', 48), select('N', STAR_CHANGES, true)],
    word: 'retirar',
    label: 'Menos estrelas',
    tooltip: 'Retira as estrelas escolhidas do placar. O placar pode ficar vazio.',
  },
  {
    method: 'reiniciarEstrelas',
    block: 'reiniciar_estrelas',
    drawer: 'cena',
    parts: [icon('reiniciarEstrelas', 48)],
    word: 'voltar ao começo',
    label: 'Estrelas do começo',
    tooltip:
      'Volta à quantidade inicial de estrelas. Sem um começo escolhido, volta ao placar vazio.',
  },
  {
    method: 'enviarSinal',
    block: 'enviar_sinal',
    drawer: 'cena',
    parts: [icon('enviarSinal', 48), select('SINAL', CENA_SIGNALS)],
    word: 'enviar sinal',
    label: 'Enviar',
    tooltip: 'Envia o sinal escolhido. Reagem os personagens com um Quando que recebe esse sinal.',
  },
  {
    method: 'mudarCena',
    block: 'mudar_cena',
    drawer: 'cena',
    parts: [icon('cena', 48), { kind: 'scene', name: 'CENA', size: 44 }],
    word: 'cena',
    label: 'Mudar cena',
    tooltip: 'Troca o cenário e começa a próxima parte.',
  },
  {
    method: 'fim',
    block: 'fim',
    drawer: 'cena',
    end: true,
    parts: [icon('fim', 48)],
    word: 'fim',
    label: 'Fim',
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

const ACTOR_FIELDS = new Set(
  CENA_BLOCKS.flatMap((entry) =>
    cenaFieldParts(entry)
      .filter((part) => part.kind === 'actor')
      .map((part) => part.name),
  ),
)

export function isCenaActorField(name: string): boolean {
  return ACTOR_FIELDS.has(name)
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
  if (part.name === 'QUADRO') return /^[1-4]$/.test(value)
  if (part.name === 'SETA') return CENA_TABLE_DIRECTIONS.some((o) => o.value === value)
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
  table = false,
): string {
  const chosen = cenaFieldParts(entry)
    .filter((part) => part.kind === 'select')
    .map(
      (part) =>
        (table && part.name === 'SETA' ? CENA_TABLE_DIRECTIONS : part.options)?.find(
          (o) => o.value === values[part.name],
        )?.label,
    )
    .filter((label): label is string => Boolean(label))
  const choice = chosen[0]
  if (entry.method === 'se' && choice)
    return `Se ${choice.replace(' está ', ' estiver ').replace(' tem ', ' tiver ')}, faz os blocos de dentro.`
  if (entry.method === 'repetirAte' && choice)
    return `Repete os blocos de dentro até que ${choice.replace(' está ', ' esteja ').replace(' tem ', ' tenha ')}. Se já estiver assim, segue sem repetir.`
  if (entry.method === 'iniciarEstrelas' && choice)
    return `Começa o placar com ${choice} e guarda esse começo.`
  if (entry.method === 'acrescentarEstrelas' && choice) return `Acrescenta ${choice} ao placar.`
  if (entry.method === 'retirarEstrelas' && choice) return `Retira ${choice} do placar.`
  if (entry.method === 'sinal' && choice)
    return `Quando receber o sinal de ${choice}, faz os blocos de baixo.`
  if (entry.method === 'enviarSinal' && choice) return `Envia o sinal de ${choice}.`
  const word = entry.word.charAt(0).toUpperCase() + entry.word.slice(1)
  return chosen.length > 0 ? `${word}, ${chosen.join(', ')}.` : entry.tooltip
}
