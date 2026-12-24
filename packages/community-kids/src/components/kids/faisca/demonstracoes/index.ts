import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { DEMONSTRACOES_DO_EXPLORADOR } from './explorador'
import { DEMONSTRACOES_DA_FAISCA } from './faisca'
import type { RoteiroDaDemonstracao, RoteirosPorMecanica } from './tipos'

export type { PassoDaDemonstracao, RoteiroDaDemonstracao } from './tipos'

const TODAS: RoteirosPorMecanica = { ...DEMONSTRACOES_DA_FAISCA, ...DEMONSTRACOES_DO_EXPLORADOR }

/** O roteiro da mãozinha para a primeira rodada de um jogo (`null`: o jogo tem demonstração própria). */
export function roteiroDaDemonstracao(config: FaiscaGameConfig): RoteiroDaDemonstracao | null {
  const fazer = TODAS[config.mechanic] as
    | ((config: FaiscaGameConfig) => RoteiroDaDemonstracao)
    | undefined
  return fazer?.(semCartao(config)) ?? null
}

/** O cartão A–E é da rodada; na demonstração vale só o brinquedo. */
function semCartao(config: FaiscaGameConfig): FaiscaGameConfig {
  if (!('card' in config)) return config
  const { card: _card, ...resto } = config
  return resto as FaiscaGameConfig
}

/** O que a demonstração diz, para o "Ouvir" da abertura. */
export function falasDaDemonstracao(config: FaiscaGameConfig): readonly string[] {
  return roteiroDaDemonstracao(config)?.passos.map((passo) => passo.fala) ?? []
}
