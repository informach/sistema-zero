import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  faixaDoSimulado,
  lerSimulado,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Visionário (fim da trilha de Matemática, 15 a 17 anos): uma prova em modo
 * avaliação, da faixa Visionário, com TODAS as questões de escolha, de número ou os itens
 * explicados da 2ª fase. Abre na casca do Arquiteto no modo Visionário (a folha de consulta, a
 * estimativa, pular com motivo, o plano do dia, o que o adulto vê e o Investigue) em vez do player
 * de atividades.
 *
 * O simulado final de Computação da faixa usa a mesma casca, com os textos dele.
 */
export function ehSimuladoDoVisionario(content: LearnerActivityContent): boolean {
  return (
    content.interactionPolicy?.mode === 'assessment' &&
    faixaDoSimulado(content) === 'visionario' &&
    lerSimulado(content) !== null
  )
}
