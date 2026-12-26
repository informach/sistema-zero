import type { AgeBand } from '@sistemazero/core/age-bands'
import type { FinanceEdition } from './screen'

type Faixa = Exclude<AgeBand, 'faisca' | 'explorador'>
type Nivel = 'basico' | 'intermediario' | 'avancado'

/** A faixa e o nível de cada mapa, do jeito que o nome da biblioteca escreve. */
export const EDICOES = {
  basico: 'construtor-basico',
  intermediario: 'construtor-intermediario',
  avancado: 'construtor-avancado',
  inventor: 'inventor-basico',
  'inventor-intermediario': 'inventor-intermediario',
  'inventor-avancado': 'inventor-avancado',
  arquiteto: 'arquiteto-basico',
  'arquiteto-intermediario': 'arquiteto-intermediario',
  'arquiteto-avancado': 'arquiteto-avancado',
  visionario: 'visionario-basico',
  'visionario-intermediario': 'visionario-intermediario',
  'visionario-avancado': 'visionario-avancado',
  realizador: 'realizador-basico',
  'realizador-intermediario': 'realizador-intermediario',
  'realizador-avancado': 'realizador-avancado',
} as const satisfies Record<FinanceEdition, `${Faixa}-${Nivel}`>

export function ondeFica(tier: FinanceEdition = 'basico'): { faixa: Faixa; nivel: Nivel } {
  const [faixa, nivel] = EDICOES[tier].split('-') as [Faixa, Nivel]
  return { faixa, nivel }
}

/** Nas aulas gravadas ele ainda se chama caderno; na biblioteca, do Inventor em diante, é o diário. */
export const nomeDoDiario = ({ screen }: { screen?: string }) =>
  screen === 'field' ? 'caderno' : 'diário'
export const tituloDoDiario = ({ screen }: { screen?: string }) =>
  screen === 'field' ? 'Caderno' : 'Diário'

/** A quarta parada de cada trilha básica é sobre fechar o caixa ou o mês. */
export function cenaDaParada(
  tier: FinanceEdition = 'basico',
  parada: number,
  nomesDasRodadas: readonly string[],
) {
  const { faixa, nivel } = ondeFica(tier)
  if (nivel !== 'basico' || parada !== 4) return { nomesDasRodadas }
  if (faixa === 'construtor')
    return {
      lugar: 'feira',
      nomesDasRodadas: ['O caixa dos sucos', 'Outro dia de venda', 'Uma nota esquecida'],
    } as const
  if (faixa === 'inventor')
    return {
      lugar: 'festival',
      nomesDasRodadas: ['O caixa de março', 'Os ingressos do clube', 'A conta de maio'],
    } as const
  return {
    lugar: faixa === 'visionario' ? 'cinema' : 'sala',
    nomesDasRodadas: ['Fechar o mês', 'Repartir o saldo', 'Uma conta mudou'],
  } as const
}
