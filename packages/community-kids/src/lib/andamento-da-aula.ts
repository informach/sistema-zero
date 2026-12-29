import type { SectionProgressView } from '@sistemazero/core/learning'
import type { EstadoDaParte } from '@sistemazero/member-shell/components/kids'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { estrelasDaAula } from './faisca-stars'
import type { PosicaoNaAula } from './lesson-progress'

/** Um pedaço por parte na barra do alto. A de agora é a que está na tela, mesmo já feita. */
export function estadosDasPartes(
  partes: readonly { id: string }[] | undefined,
  progress: SectionProgressView | undefined,
  posicao: PosicaoNaAula | null,
): EstadoDaParte[] {
  const agora = posicao?.index ?? 0
  return (partes ?? []).map(({ id }, index) =>
    index === agora
      ? 'agora'
      : progress?.sections.find((parte) => parte.id === id)?.status === 'completed'
        ? 'feito'
        : 'depois',
  )
}

/** Quanto da aula já foi feito, de 0 a 100. A parte de agora conta pela metade. */
export function partesFeitas(
  progress: SectionProgressView | undefined,
  posicao: PosicaoNaAula | null,
  concluida = false,
): number {
  if (concluida) return 100
  const partes = progress?.sections ?? []
  const total = partes.length || posicao?.total || 1
  const feitas = partes.filter((parte) => parte.status === 'completed').length
  const agora = posicao ? Math.min(posicao.index + 0.5, total) : 0
  return Math.round((Math.max(feitas, agora) / total) * 100)
}

/** As três estrelas da Faísca, pelos fatos que a aula já confirma. */
export function estrelasDestaAula({
  progress,
  resposta,
  concluida,
}: {
  progress?: SectionProgressView
  resposta: ProjectCheckOutcome | null
  concluida: boolean
}): number {
  const partes = progress?.sections ?? []
  return estrelasDaAula({
    primeiraParteConcluida: partes[0]?.status === 'completed',
    objetivoCumprido:
      resposta?.passed === true || (partes.length > 1 && partes.at(-1)?.status === 'completed'),
    aulaConcluida: concluida,
  })
}
