import {
  FAISCA_THREE_ORDERS,
  type FaiscaGridCell,
  faiscaDominoKey,
  faiscaDominoTileable,
  faiscaFramePlacements,
  faiscaNetFoldsCube,
} from './avancado-geometria'
import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  type FaiscaGamePlay,
  faiscaCreatedBlockIssue,
  faiscaGameGoal,
  faiscaGameUsesFound,
  faiscaGameWays,
  faiscaHouseClueHolds,
  faiscaPathsOfLength,
  faiscaTracePath,
} from './schemas'
import { faiscaHouseClueSpeech, faiscaHousePlaceSpeech, faiscaNumberWord } from './speech'

/**
 * Os modos do Avançado que valem para vários brinquedos: inventar jeitos diferentes (`criar`) e
 * achar todos (`todos`). Público e sem solução: a tela usa estas contas para responder na hora
 * (“Esse já tem!”, “Chegou com 6.”) e o servidor as usa de novo para conferir.
 */
export type FaiscaWayCheck =
  | Readonly<{ ok: true; key: string }>
  | Readonly<{ ok: false; feedback: string; marks?: readonly string[] }>

const yes = (key: string): FaiscaWayCheck => ({ ok: true, key })
const no = (feedback: string, marks?: string[]): FaiscaWayCheck => ({
  ok: false,
  feedback,
  ...(marks?.length ? { marks } : {}),
})

/**
 * Este jeito vale? Para as rodadas que guardam jogadas inteiras em `found` (`faiscaGameUsesFound`):
 * o elevador, o colar e as cadeiras inventados, a caixa montada, os dominós e os caminhos de
 * exatamente N setas. `found` são os jeitos já guardados: repetido não vale (“Esse já tem!”).
 */
export function faiscaWayCheck(
  config: FaiscaGameConfig,
  play: FaiscaGamePlay,
  found: readonly FaiscaGamePlay[] = [],
): FaiscaWayCheck {
  const check = wayOf(config, play)
  if (!check.ok) return check
  const index = found.findIndex((item) => {
    const other = wayOf(config, item)
    return other.ok && other.key === check.key
  })
  if (index >= 0) return no(repeatedFeedback(config), [`achado-${index}`])
  return check
}

function repeatedFeedback(config: FaiscaGameConfig): string {
  switch (config.mechanic) {
    case 'colar':
      return 'Esse já tem! Faça outro colar.'
    case 'sorteio':
      return 'Essa caixa já tem! Mude alguma coisa.'
    case 'dominos':
      return 'Esse jeito já tem! Cubra de outro jeito.'
    case 'casas':
      return config.mode === 'cadeiras'
        ? 'Esse jeito já tem! Troque as crianças de cadeira.'
        : 'Esse jeito já tem! Troque os bichos de casa.'
    case 'caminho':
      return 'Esse já tem! Faça outro caminho.'
    default:
      return 'Esse já tem! Faça de outro jeito.'
  }
}

function wayOf(config: FaiscaGameConfig, play: FaiscaGamePlay): FaiscaWayCheck {
  if (config.mechanic === 'barquinho' && play.mechanic === 'barquinho') {
    const deltas = play.deltas ?? []
    const zero = deltas.indexOf(0)
    if (zero >= 0) return no('Mude alguma coisa em cada andar!', [`andar-${zero + 1}`])
    const capacity = config.capacity ?? 8
    let people = config.start
    for (const [index, change] of deltas.entries()) {
      people += change
      if (people < 0) return no('Não tem mais ninguém para sair!', [`andar-${index + 1}`])
      if (people > capacity)
        return no(`Cheio! Cabem ${faiscaNumberWord(capacity)} no elevador.`, [`andar-${index + 1}`])
    }
    if (people !== config.target)
      return no(`Chegou com ${people}. Precisa chegar com ${config.target}.`, ['chegada'])
    return yes(deltas.join(','))
  }
  if (config.mechanic === 'colar' && play.mechanic === 'colar') {
    const issue = faiscaCreatedBlockIssue(config, play.filled)
    if (!issue) return yes(play.filled.join(','))
    const at = config.create ? (config.create.position - 1) % config.beads.length : 0
    return no(issue, issue.includes('ª conta') ? [`conta-${at}`] : [])
  }
  if (config.mechanic === 'sorteio' && play.mechanic === 'sorteio' && config.build) {
    const box = play.box ?? []
    const { may, never } = config.build
    if (!box.length) return no('A caixa está vazia. Ponha coisas dentro!')
    const name = CHANCE_NAMES[never] ?? never
    if (box.includes(never))
      return no(`Com ${name} dentro, pode sair ${name}! Tire ${CHANCE_PLURALS[never] ?? name}.`)
    const mayName = CHANCE_NAMES[may] ?? may
    if (!box.includes(may)) return no(`Sem ${mayName}, não tem como sair ${mayName}.`)
    if (box.every((item) => item === may))
      return no(
        `Só ${mayName}: assim sai com certeza, e aqui é só “pode ser”. Ponha outra coisa junto.`,
      )
    const counts = config.bag.map((kind) => box.filter((item) => item === kind).length)
    return yes(counts.join(','))
  }
  if (config.mechanic === 'dominos' && play.mechanic === 'dominos') {
    const covered = new Set(play.pieces.flatMap(([a, b]) => [`${a[0]},${a[1]}`, `${b[0]},${b[1]}`]))
    const holes = config.cells.map(([x, y]) => `${x},${y}`).filter((item) => !covered.has(item))
    if (holes.length)
      return no(
        holes.length === 1
          ? 'Ainda tem uma casa sem dominó. Olhe a que pisca.'
          : 'Ainda tem casa sem dominó. Olhe as que piscam.',
        holes.map((item) => `casa-${item}`),
      )
    const key = play.pieces
      .map(([a, b]) => faiscaDominoKey(a as FaiscaGridCell, b as FaiscaGridCell))
      .sort()
      .join(';')
    return yes(key)
  }
  if (config.mechanic === 'casas' && play.mechanic === 'casas') {
    if (play.slotOf.some((slot) => slot === null))
      return no(
        config.mode === 'cadeiras' ? 'Ainda tem criança sem cadeira.' : 'Ainda tem bicho sem casa.',
      )
    const bad = config.clues.findIndex(
      (clue) => faiscaHouseClueHolds(config, clue, play.slotOf) === false,
    )
    const clue = config.clues[bad]
    if (clue) {
      // “A pista ficou vermelha: o gato está na casa azul.” (onde ele está, que a pista não deixa)
      const index = config.items.indexOf(clue.item)
      const slot = play.slotOf[index]
      const place =
        slot != null && clue.rule !== 'antes'
          ? faiscaHousePlaceSpeech(clue.item, slot, config.mode)
          : faiscaHouseClueSpeech(clue, config.mode)
      return no(`A pista ficou vermelha: ${place}`, [`pista-${bad}`])
    }
    return yes(play.slotOf.join(','))
  }
  if (config.mechanic === 'caminho' && play.mechanic === 'caminho') {
    const length = config.length ?? 0
    const n = play.commands.length
    const word = faiscaNumberWord(length, true)
    if (n < length) return no(`Faltam setas. Use ${word}.`)
    if (n > length) return no(`Use só ${word} setas.`)
    const trace = faiscaTracePath(config, play.commands)
    if (trace.blockedAt !== null)
      return no(`Ops! Bateu no passo ${trace.blockedAt + 1}. Troque essa seta.`, [
        `passo-${trace.blockedAt}`,
      ])
    if (!trace.reached) return no('Parou longe da casa. Siga as setas com o dedo.')
    return yes(play.commands.join(','))
  }
  return no('Esse jogo não guarda jeitos.')
}

const CHANCE_PLURALS: Record<string, string> = {
  estrela: 'as estrelas',
  lua: 'as luas',
  coracao: 'os corações',
  azul: 'as azuis',
  vermelho: 'as vermelhas',
}

const CHANCE_NAMES: Record<string, string> = {
  estrela: 'estrela',
  lua: 'lua',
  coracao: 'coração',
  azul: 'azul',
  vermelho: 'vermelha',
}

/** Quantos jeitos diferentes e certos já estão guardados em `found`. */
export function faiscaFoundCount(config: FaiscaGameConfig, state: ActivityFaiscaGameState): number {
  if (!faiscaGameUsesFound(config)) return 0
  const keys = new Set<string>()
  for (const item of state.found ?? []) {
    const check = wayOf(config, item)
    if (check.ok) keys.add(check.key)
  }
  return keys.size
}

/**
 * Achar todos: quantas respostas há ao todo (a tela mostra os lugares vazios da fileira de
 * achados) e quantas a criança já tem. `null` fora do achar todos.
 */
export function faiscaAllCount(config: FaiscaGameConfig): number | null {
  // No cartão, o brinquedo de testar é o mesmo jogo: conta igual.
  const goal = faiscaGameGoal(
    config.card ? ({ ...config, card: undefined } as FaiscaGameConfig) : config,
  )
  if (goal === 'criar') return faiscaGameWays(config)
  if (goal !== 'todos') return null
  switch (config.mechanic) {
    case 'caminho':
      return faiscaPathsOfLength(config).length
    case 'molduras':
      return faiscaFramePlacements(config.columns, config.rows, config.frames).length
    case 'combinacoes':
      return config.rows.length * config.columns.length - config.rows.length
    case 'fotos':
      return FAISCA_THREE_ORDERS.length - config.album.length
    case 'tocaaqui':
      return (config.people * (config.people - 1)) / 2
    case 'moldes':
      return config.nets.filter((net) => faiscaNetFoldsCube(net as FaiscaGridCell[])).length
    case 'noites':
      return faiscaNeighborDays(config).length
    default:
      return null
  }
}

/** Quantos achados certos a criança já tem (nos jogos de achar todos e de criar). */
export function faiscaFoundSoFar(config: FaiscaGameConfig, state: ActivityFaiscaGameState): number {
  if (faiscaGameUsesFound(config)) return faiscaFoundCount(config, state)
  const play = state.play
  switch (play.mechanic) {
    case 'molduras':
      return play.found.length
    case 'combinacoes':
      return play.photos.filter(([row, column]) => row !== column).length
    case 'fotos':
      return play.orders.length
    case 'tocaaqui':
      return play.pairs.length
    case 'moldes':
      return config.mechanic === 'moldes'
        ? play.marked.filter((index) => {
            const net = config.nets[index]
            return net ? faiscaNetFoldsCube(net as FaiscaGridCell[]) : false
          }).length
        : 0
    case 'noites':
      return config.mechanic === 'noites'
        ? play.marked.filter((day) => faiscaNeighborDays(config).includes(day)).length
        : 0
    default:
      return 0
  }
}

/** Os dias vizinhos do dia marcado, na faixa (a praia: o dia antes e o dia depois do sábado). */
export function faiscaNeighborDays(config: Extract<FaiscaGameConfig, { mechanic: 'noites' }>) {
  return [config.today - 1, config.today + 1].filter((day) => day >= 0 && day < config.days.length)
}

/** As molduras que ainda faltam (para a dica da segunda vez). */
export function faiscaMissingFrames(
  config: Extract<FaiscaGameConfig, { mechanic: 'molduras' }>,
  found: readonly Readonly<{ x: number; y: number; w: number; h: number }>[],
) {
  const have = new Set(found.map((rect) => `${rect.x},${rect.y},${rect.w},${rect.h}`))
  return faiscaFramePlacements(config.columns, config.rows, config.frames).filter(
    (rect) => !have.has(`${rect.x},${rect.y},${rect.w},${rect.h}`),
  )
}

/** A figura dá para cobrir com dominós? (reexportada para a tela) */
export const faiscaFigureTileable = (cells: readonly (readonly [number, number])[]) =>
  faiscaDominoTileable(cells as FaiscaGridCell[])
