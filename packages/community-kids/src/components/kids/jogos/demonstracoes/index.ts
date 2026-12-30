import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { roteiroDoComputador } from './computador'
import { DEMONSTRACOES_DO_CONSTRUTOR } from './construtor'
import { DEMONSTRACOES_DO_EXPLORADOR } from './explorador'
import { DEMONSTRACOES_DA_FAISCA } from './faisca'
import { type RoteiroDaDemonstracao, type RoteirosPorMecanica, toca } from './tipos'

export type { PassoDaDemonstracao, RoteiroDaDemonstracao } from './tipos'

const TODAS: RoteirosPorMecanica = {
  ...DEMONSTRACOES_DA_FAISCA,
  ...DEMONSTRACOES_DO_EXPLORADOR,
  ...DEMONSTRACOES_DO_CONSTRUTOR,
}

/** O roteiro da mãozinha para a primeira rodada de um jogo (`null`: o jogo tem demonstração própria). */
export function roteiroDaDemonstracao(config: FaiscaGameConfig): RoteiroDaDemonstracao | null {
  if (config.mechanic === 'simulador') return roteiroDoComputador(config)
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

/** Na rodada, Ver como permite pausar e rever cada operação. A abertura segue curta. */
export function roteiroNaRodada(entrada: FaiscaGameConfig): RoteiroDaDemonstracao | null {
  if (entrada.mechanic === 'simulador') return null
  const config = semCartao(entrada)
  if (
    config.mechanic === 'pesos' &&
    config.stage === 'objeto' &&
    config.hidden === 'saco' &&
    config.count === 2
  )
    return {
      // A demonstração usa outros pesos e não resolve a rodada do aluno.
      exemplo: { ...config, leftCubes: 3, rightCubes: 7 },
      passos: [
        toca(
          'Tirar dos dois lados',
          'Tiro um cubo de cada lado. Os dois pratos continuam na mesma altura.',
        ),
        toca(
          'Tirar dos dois lados',
          'Olhe: tiro um cubo de cada lado, ao mesmo tempo. A balança continua reta.',
        ),
        toca(
          'Tirar dos dois lados',
          'Tiro mais um de cada lado. Agora só ficaram os sacos na esquerda.',
        ),
        toca(/^Saco 1 aberto/, 'Vou repartir os cubos que sobraram entre os dois sacos iguais.'),
      ],
    }
  return roteiroDaDemonstracao(config)
}
