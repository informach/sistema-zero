import type { ActivityFaiscaGameState, FaiscaGameConfig } from './schemas'

/**
 * Quando o jogo da Faísca responde, igual aos canvas: a maioria responde no próprio toque que
 * decide (a carta, a figura do vagão, a peça solta no buraco, o último monstrinho riscado); os
 * jogos de montar e arrumar têm o botão Conferir. Público e sem a solução: diz só QUANDO conferir.
 */
export function faiscaGameHasCheckButton(config: FaiscaGameConfig): boolean {
  if (config.card) return false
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
      return true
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
  if (config.card) return picked(before.choice, after.choice)
  const was = before.play
  const now = after.play
  if (was.mechanic !== now.mechanic) return false
  switch (now.mechanic) {
    case 'ninhos':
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
      const left = config.monsters.length - now.crossed.length
      return (
        (now.crossed.length > was.crossed.length && left <= 1) || picked(was.useless, now.useless)
      )
    }
    case 'sorteio': {
      if (was.mechanic !== 'sorteio' || config.mechanic !== 'sorteio') return false
      const answered = now.answers.some((value, index) => picked(was.answers[index], value))
      const lastDraw =
        config.draws > 0 &&
        now.draws.length === config.draws &&
        was.draws.length === config.draws - 1
      return answered || lastDraw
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
