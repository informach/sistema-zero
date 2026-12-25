import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  faixaDoSimulado,
  lerSimulado,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Inventor (fim da trilha de Matemática, 11 e 12 anos): uma prova em modo
 * avaliação, da faixa Inventor, com TODAS as questões de escolha, de número (o teclado da tela) ou
 * os itens explicados da 2ª fase (cada um o item c de uma questão em itens). Abre na casca do
 * Inventor do player de prova ("Conferi" e "Vou verificar", o relógio escondido, o plano com o
 * ritmo e a questão em itens) em vez do player de atividades.
 *
 * O simulado final de Computação da faixa usa a mesma casca, com os textos dele.
 */
export function ehSimuladoDoInventor(content: LearnerActivityContent): boolean {
  return (
    content.interactionPolicy?.mode === 'assessment' &&
    faixaDoSimulado(content) === 'inventor' &&
    lerSimulado(content) !== null
  )
}
