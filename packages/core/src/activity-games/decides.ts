import {
  type FaiscaGridCell,
  faiscaFreeDominoCells,
  faiscaNetFoldsCube,
} from './avancado-geometria'
import { faiscaAllCount, faiscaFoundCount, faiscaNeighborDays } from './avancado-modos'
import {
  type ActivityFaiscaGameState,
  exploradorLogica,
  type FaiscaGameConfig,
  faiscaGameGoal,
  faiscaGameUsesFound,
  isExploradorGame,
} from './schemas'

/**
 * Quando o jogo da Faísca responde, igual aos canvas: a maioria responde no próprio toque que
 * decide (a carta, a figura do vagão, a peça solta no buraco, o último monstrinho riscado); os
 * jogos de montar e arrumar têm o botão Conferir. Público e sem a solução: diz só QUANDO conferir.
 */
export function faiscaGameHasCheckButton(config: FaiscaGameConfig): boolean {
  if (
    config.mechanic === 'fin_realizador' ||
    config.mechanic === 'fin_visionario' ||
    config.mechanic === 'fin_arquiteto' ||
    config.mechanic === 'fin_inventor' ||
    config.mechanic === 'fin_construtor' ||
    config.mechanic === 'vila' ||
    config.mechanic === 'planejamento' ||
    config.mechanic === 'decisoes'
  )
    return true
  if (config.card) return false
  if (isExploradorGame(config)) return exploradorLogica(config).hasCheckButton(config)
  // Criar e achar todos têm os seus botões (Guardar e Achei todos).
  if (faiscaGameGoal(config)) return false
  switch (config.mechanic) {
    case 'ninhos':
      return config.theme === 'filhotes'
    case 'colar':
      return !config.train
    case 'medir':
      return Boolean(config.fill)
    case 'balanca':
    case 'montagem':
    case 'sequencia':
    case 'espelho':
    case 'casas':
    case 'combinacoes':
    case 'malha':
    case 'potes':
      return true
    case 'cubos3d':
      return Boolean(config.view)
    default:
      return false
  }
}

const picked = <T>(before: T | null | undefined, after: T | null | undefined) =>
  after !== null && after !== undefined && after !== before

/**
 * A mudança que decide a rodada e já confere. Botões que decidem (Voar!, Pronto!, Mostrar, o fim
 * da viagem) avisam por conta própria; aqui fica o que se vê na jogada.
 */
export function faiscaGameDecides(
  config: FaiscaGameConfig,
  before: ActivityFaiscaGameState,
  after: ActivityFaiscaGameState,
): boolean {
  if (config.mechanic === 'planejamento' || config.mechanic === 'decisoes') return false
  if (config.card) return picked(before.choice, after.choice)
  const was = before.play
  const now = after.play
  if (was.mechanic !== now.mechanic) return false
  if (isExploradorGame(config)) return exploradorLogica(config).decides?.(config, was, now) ?? false
  // Avançado: “Achei todos” confere sempre; criar confere quando guardou os jeitos pedidos.
  if ((after.done ?? 0) > (before.done ?? 0)) return true
  if (faiscaGameUsesFound(config)) {
    const need = faiscaAllCount(config) ?? 1
    return (
      (after.found?.length ?? 0) > (before.found?.length ?? 0) &&
      faiscaFoundCount(config, after) >= need
    )
  }
  const total = faiscaAllCount(config)
  switch (now.mechanic) {
    case 'filas':
      return (
        was.mechanic === 'filas' &&
        config.mechanic === 'filas' &&
        now.pairs.length > was.pairs.length &&
        now.pairs.length >= Math.min(config.top, config.bottom)
      )
    case 'molduras':
      return (
        was.mechanic === 'molduras' &&
        now.found.length > was.found.length &&
        now.found.length >= (total ?? 0)
      )
    case 'fotos':
      return (
        was.mechanic === 'fotos' &&
        now.orders.length > was.orders.length &&
        now.orders.length >= (total ?? 0)
      )
    case 'tocaaqui':
      return (
        was.mechanic === 'tocaaqui' &&
        now.pairs.length > was.pairs.length &&
        now.pairs.length >= (total ?? 0)
      )
    case 'dominos': {
      if (was.mechanic !== 'dominos' || config.mechanic !== 'dominos') return false
      if (now.none && !was.none) return true
      // Acabou o lugar para dominó: cobriu tudo, ou sobrou casa solta.
      return (
        now.pieces.length > was.pieces.length &&
        faiscaFreeDominoCells(
          config.cells as FaiscaGridCell[],
          now.pieces as unknown as (readonly [FaiscaGridCell, FaiscaGridCell])[],
        ).length === 0
      )
    }
    case 'regua':
      return was.mechanic === 'regua' && picked(was.answer, now.answer)
    case 'contorno':
      return was.mechanic === 'contorno' && picked(was.pick, now.pick)
    case 'noites': {
      if (was.mechanic !== 'noites' || config.mechanic !== 'noites') return false
      if (config.ask !== 'vizinhos') return picked(was.answer, now.answer)
      // Dia errado ou os dois achados; o primeiro certo (“Esse serve!”) a tela responde sozinha.
      const right = faiscaNeighborDays(config)
      const added = now.marked.filter((day) => !was.marked.includes(day))
      return (
        added.some((day) => !right.includes(day)) ||
        (added.length > 0 && right.every((day) => now.marked.includes(day)))
      )
    }
    case 'moldes': {
      if (was.mechanic !== 'moldes' || config.mechanic !== 'moldes') return false
      const folds = config.nets.map((net) => faiscaNetFoldsCube(net as FaiscaGridCell[]))
      const added = now.marked.filter((index) => !was.marked.includes(index))
      return (
        added.some((index) => !folds[index]) ||
        (added.length > 0 && folds.every((fold, index) => !fold || now.marked.includes(index)))
      )
    }
    case 'ninhos':
      if (was.mechanic !== 'ninhos') return false
      // Carrinhos: confere quando todos sentaram (e a cada troca com todos sentados).
      if (config.mechanic === 'ninhos' && config.question === 'minimo')
        return (
          now.nestOf.every((nest) => nest !== null) &&
          now.nestOf.some((nest, index) => nest !== was.nestOf[index])
        )
      return picked(was.answer, now.answer)
    case 'cubos3d':
    case 'roda':
      return was.mechanic === now.mechanic && picked(was.answer, now.answer)
    case 'colar':
      if (was.mechanic !== 'colar') return false
      return picked(was.flag, now.flag) || picked(was.cutAfter, now.cutAfter)
    case 'encaixe':
      return was.mechanic === 'encaixe' && picked(was.hole, now.hole)
    case 'medir':
      if (was.mechanic !== 'medir') return false
      return (
        picked(was.bigger, now.bigger) ||
        picked(was.difference, now.difference) ||
        picked(was.count, now.count)
      )
    case 'pistas': {
      if (was.mechanic !== 'pistas' || config.mechanic !== 'pistas') return false
      if (config.choose) return picked(was.pick, now.pick)
      const left = config.monsters.length - now.crossed.length
      return (
        (now.crossed.length > was.crossed.length && left <= 1) || picked(was.useless, now.useless)
      )
    }
    case 'sorteio': {
      if (was.mechanic !== 'sorteio' || config.mechanic !== 'sorteio') return false
      if (config.worst) return picked(was.answer, now.answer)
      const answered = now.answers.some((value, index) => picked(was.answers[index], value))
      const lastDraw =
        config.draws > 0 &&
        now.draws.length === config.draws &&
        was.draws.length === config.draws - 1
      return answered || lastDraw
    }
    case 'mercado':
      return was.mechanic === 'mercado' && picked(was.answer, now.answer)
    case 'mochila':
      // A mochila encheu (ou trocou uma coisa com ela cheia).
      return (
        was.mechanic === 'mochila' &&
        config.mechanic === 'mochila' &&
        now.bag.length === config.slots &&
        now.bag.some((item) => !was.bag.includes(item))
      )
    case 'cofrinho': {
      if (was.mechanic !== 'cofrinho' || config.mechanic !== 'cofrinho') return false
      if (config.ask) return picked(was.answer, now.answer)
      const comprou = now.days.includes(config.target) && !was.days.includes(config.target)
      const acabou = now.days.length === config.income.length && was.days.length < now.days.length
      return comprou || acabou
    }
    case 'desenho':
      return (
        was.mechanic === 'desenho' &&
        (picked(was.remainder, now.remainder) || picked(was.more, now.more))
      )
    default:
      return false
  }
}
