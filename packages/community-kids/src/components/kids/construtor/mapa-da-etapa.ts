import { financeLibrary, financeSize } from './financeira-progress'
import { isConstructorLibrary } from './matematica/niveis'

/**
 * A etapa biblioteca de uma trilha tem mapa do Construtor em diante? São os mapas da página
 * Bibliotecas: os 25 a 35 jogos de Matemática e as 44 a 48 missões de Educação financeira. O mapa só
 * abre com a biblioteca inteira, então a conferência aqui é a mesma de lá.
 */
export function temMapaDoConstrutorEmDiante(
  atividades: readonly { id: string; title: string }[],
): boolean {
  const financeira = financeLibrary(atividades)
  if (financeira)
    return (
      atividades.length === financeSize(financeira) &&
      new Set(atividades.map((atividade) => atividade.title)).size === atividades.length
    )
  return isConstructorLibrary(atividades.map(({ id, title }) => ({ activityId: id, title })))
}
