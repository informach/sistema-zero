import { creatorBandVisual } from '@sistemazero/core/creator-tools/band-visual'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { useLessonPlayer } from '../lesson-player-context'

/** Como a atividade de criar se veste: no Kids, com as peças do design system e a faixa da criança. */
export function useFaixaDaAtividade() {
  const kids = usePecasDoKids()
  const faixa = useLessonPlayer()?.creatorBand
  const visual = creatorBandVisual(faixa)
  return {
    kids,
    faixa,
    faisca: visual === 'faisca',
    explorador: visual === 'explorador',
    /** Quem ainda está aprendendo a ler: Faísca e Explorador. */
    primeiras: visual === 'faisca' || visual === 'explorador',
  }
}
