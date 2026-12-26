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
