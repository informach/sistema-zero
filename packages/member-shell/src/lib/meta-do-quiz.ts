import type { AgeBand } from '@sistemazero/core/age-bands'
import type { SectionPendingItem } from '@sistemazero/core/learning'
import { desde } from '@sistemazero/ui/kids'
import type { LessonBlockView, QuizBlock } from './types'

/** A nota de quem acertou `certas` de `total`, com o arredondamento do servidor (`gradeLearningQuiz`). */
const nota = (certas: number, total: number) => Math.round((certas / total) * 100)

/** Quantas perguntas é preciso acertar para a nota chegar à meta. */
export function acertosDaMeta(total: number, meta: number): number {
  for (let certas = 0; certas < total; certas++) if (nota(certas, total) >= meta) return certas
  return total
}

/** Quantas perguntas deram aquela nota. */
export function acertosDaNota(total: number, score: number): number {
  return Math.round((score / 100) * total)
}

/**
 * A meta e o resultado em respostas certas ("acertar 2"), e não em porcentagem, que até o Construtor
 * a criança ainda está aprendendo. A conta que aprova continua a mesma.
 */
export const contaPorAcertos = (faixa: AgeBand | null | undefined): boolean =>
  faixa != null && !desde(faixa, 'inventor')

/**
 * O que falta no pé da aula, com a meta do quiz em acertos. O servidor manda só a nota mínima; o número
 * de perguntas vem do quiz da parte. Com dois quizzes de tamanhos diferentes, a frase fica sem a meta.
 */
export function pendenciasEmAcertos(
  itens: readonly SectionPendingItem[],
  blocos: readonly Pick<LessonBlockView, 'kind' | 'content'>[],
): SectionPendingItem[] {
  return itens.map((item) => {
    const meta = item.kind === 'QUIZ_GATE_NOT_PASSED' && /(\d+)\s*%/.exec(item.text)?.[1]
    if (!meta) return item
    const alvos = new Set<number>()
    for (const { kind, content } of blocos) {
      if (kind !== 'quiz') continue
      const { passingScore, questions } = content as QuizBlock
      if (passingScore === Number(meta)) alvos.add(acertosDaMeta(questions.length, Number(meta)))
    }
    const [alvo] = alvos
    return { ...item, text: alvos.size === 1 ? `acertar ${alvo}` : 'Passe no quiz' }
  })
}
