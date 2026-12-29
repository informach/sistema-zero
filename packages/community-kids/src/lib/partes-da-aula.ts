import type { SectionProgressView } from '@sistemazero/core/learning'

/** Uma parte da aula como a pessoa vê: feita, a de agora ou depois. */
export interface ParteDaAula {
  titulo: string
  estado: 'feito' | 'agora' | 'depois'
}

/** As partes da aula a partir do progresso: as concluídas, a primeira aberta e o resto. */
export function partesDaAula(progress: SectionProgressView | null | undefined): ParteDaAula[] {
  const agora = progress?.sections.find((secao) => secao.status !== 'completed')
  return (progress?.sections ?? []).map((secao) => ({
    titulo: secao.title,
    estado: secao.status === 'completed' ? 'feito' : secao === agora ? 'agora' : 'depois',
  }))
}
