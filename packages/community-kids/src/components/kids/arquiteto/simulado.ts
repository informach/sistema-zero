import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { lerSimulado } from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Arquiteto (fim da trilha de Matemática, 13 e 14 anos): uma prova em modo
 * avaliação, da faixa Arquiteto, com TODAS as questões de escolha, de número (o teclado da tela)
 * ou os itens explicados da 2ª fase (cada um o item c de uma questão em itens). Abre na casca do
 * Arquiteto do player de prova (o plano da prova, riscar, "Conferi por", duas voltas e o item c em
 * três partes) em vez do player de atividades.
 */
export function ehSimuladoDoArquiteto(content: LearnerActivityContent): boolean {
  return (
    content.ageBand === 'arquiteto' &&
    content.interactionPolicy?.mode === 'assessment' &&
    lerSimulado(content) !== null
  )
}
