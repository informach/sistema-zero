import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  computacaoDoExplorador,
  lerSimulado,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Explorador (fim da trilha de Matemática, 7 e 8 anos): uma prova em modo avaliação,
 * da faixa Explorador, com TODAS as questões de escolha. Abre na tela própria (abertura, trechos com
 * pausa, revisar, resultado e correção) em vez do player de atividades. O simulado final de
 * Computação do Explorador usa a mesma tela (24/12/2026).
 */
export function ehSimuladoDoExplorador(content: LearnerActivityContent): boolean {
  if (content.interactionPolicy?.mode !== 'assessment') return false
  if (content.ageBand !== 'explorador' && !computacaoDoExplorador(content)) return false
  // A casca do Explorador só tem a questão de escolha (a de número é do Construtor).
  return lerSimulado(content)?.questoes.every((questao) => questao.tipo === 'escolha') ?? false
}
