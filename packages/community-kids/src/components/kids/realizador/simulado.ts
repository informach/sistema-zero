import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  faixaDoSimulado,
  lerSimulado,
} from '@sistemazero/member-shell/components/activity-library/explorador-simulado/modelo'

/**
 * O Simulado do Realizador (fim da trilha de Matemática, 18 anos ou mais): uma prova em modo
 * avaliação, da faixa Realizador, com TODAS as questões de escolha, de número ou os itens da
 * questão aberta. Abre na casca do Visionário um degrau acima (a calculadora, "Ler em partes", a
 * meta opcional, "Onde isso aparece" e "Quem vê o seu resumo") em vez do player de atividades.
 *
 * A família das questões (`simulado-realizador:…`) não chega ao conteúdo da pessoa: a faixa e o
 * modo bastam (as provas antigas do Realizador, cópias das das crianças, também casam e abrem na
 * casca nova).
 *
 * O simulado final de Computação da faixa usa a mesma casca, com os textos dele.
 */
export function ehSimuladoDoRealizador(content: LearnerActivityContent): boolean {
  return (
    content.interactionPolicy?.mode === 'assessment' &&
    faixaDoSimulado(content) === 'realizador' &&
    lerSimulado(content) !== null
  )
}
