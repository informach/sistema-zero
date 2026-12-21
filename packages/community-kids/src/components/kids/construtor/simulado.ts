import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { lerSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Construtor (fim da trilha de Matemática, 9 e 10 anos): uma prova em modo
 * avaliação, da faixa Construtor, com TODAS as questões de escolha ou de número (o teclado da
 * tela). Abre na casca do Construtor do player de prova (o plano da prova, a bandeirinha, o
 * rabisco, a questão de número) em vez do player de atividades.
 */
export function ehSimuladoDoConstrutor(content: LearnerActivityContent): boolean {
  return (
    content.ageBand === 'construtor' &&
    content.interactionPolicy?.mode === 'assessment' &&
    lerSimulado(content) !== null
  )
}
