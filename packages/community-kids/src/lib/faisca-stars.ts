/**
 * As estrelas da Faísca (proposta visual de 11/12/2026). Não existem nos dados: são uma forma de
 * MOSTRAR o progresso que já existe, sem campo novo no servidor e sem pontuação. Três estrelas por
 * curso e por aula, acesas pelos fatos que a plataforma já guarda.
 */
export const ESTRELAS_POR_CURSO = 3

/** Estrelas de um curso: a parte de 3 das aulas concluídas; o curso concluído acende as 3. */
export function estrelasDoCurso(concluidas: number, total: number): number {
  if (!Number.isFinite(concluidas) || !Number.isFinite(total) || total <= 0) return 0
  if (concluidas >= total) return ESTRELAS_POR_CURSO
  return Math.max(0, Math.floor((ESTRELAS_POR_CURSO * concluidas) / total))
}

/**
 * Estrelas da aula: a 1ª quando a primeira parte é concluída, a 2ª quando o objetivo do projeto é
 * cumprido e a 3ª quando a aula é concluída. Cada uma é um fato que a aula já confirma.
 */
export function estrelasDaAula({
  primeiraParteConcluida,
  objetivoCumprido,
  aulaConcluida,
}: {
  primeiraParteConcluida: boolean
  objetivoCumprido: boolean
  aulaConcluida: boolean
}): number {
  if (aulaConcluida) return ESTRELAS_POR_CURSO
  return (primeiraParteConcluida ? 1 : 0) + (objetivoCumprido ? 1 : 0)
}

/** O total que o Meu espaço mostra: a soma das estrelas de cada curso. */
export function estrelasAcesas(cursos: readonly { concluidas: number; total: number }[]): number {
  return cursos.reduce((soma, curso) => soma + estrelasDoCurso(curso.concluidas, curso.total), 0)
}
