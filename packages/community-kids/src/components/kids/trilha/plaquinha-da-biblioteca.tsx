import { bandTrackLibraryProgress, type LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { Desenho } from '@sistemazero/member-shell/components/kids'
import { LibraryBig } from 'lucide-react'

/** Na etapa que é uma biblioteca: quantas atividades ela tem e, no meio dela, quantas já foram. */
export function PlaquinhaDaBiblioteca({ item }: { item: LearnerTrackItemView }) {
  if (item.kind !== 'library' || !item.library) return null
  return (
    <span className="kz-etapa-biblioteca">
      <Desenho icone={LibraryBig} />
      {bandTrackLibraryProgress(item.library.done, item.library.total)}
    </span>
  )
}
