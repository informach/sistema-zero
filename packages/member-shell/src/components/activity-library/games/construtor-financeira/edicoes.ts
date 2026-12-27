import {
  type EdicaoDeFinancas as FinanceEdition,
  ondeFica,
} from '@sistemazero/core/activity-games/edicoes-financas'

export {
  LOCAL_DA_EDICAO as EDICOES,
  ondeFica,
} from '@sistemazero/core/activity-games/edicoes-financas'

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
