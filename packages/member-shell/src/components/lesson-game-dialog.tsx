'use client'

import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { createPortal } from 'react-dom'
import { LocalGamePlayer } from './creator/public-player'
import type { LessonGame } from './lesson-player-context'

/**
 * "Ver meu jogo" (24/12/2026): o jogo que a criança acabou de fazer, em tela cheia, por cima da festa
 * do fim da aula. O Voltar (ou o Esc) devolve a festa como estava. Carregue sob demanda: ele traz o
 * player do Estúdio.
 */
export function LessonGameDialog({ game, onClose }: { game: LessonGame; onClose: () => void }) {
  const dialog = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return createPortal(
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Meu jogo"
      className="fixed inset-0 z-[90] bg-background outline-none"
    >
      <LocalGamePlayer game={game} onBack={onClose} />
    </div>,
    document.body,
  )
}
