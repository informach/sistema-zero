'use client'

import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { PensaBoardApp } from '../board/PensaBoardApp'
import type { PensaHostAdapter } from '../core/types'

export interface PensaLessonProps {
  /** Transporte autorizado pela aula; nunca o transporte dos quadros livres. */
  adapter: PensaHostAdapter
  boardId: string
  presentation: CreatorPedagogicalPresentation
}

/** O mesmo editor manual, sem galeria, planejador ou navegação para outro quadro. */
export function PensaLesson({ adapter, boardId, presentation }: PensaLessonProps) {
  return (
    <CreatorPresentationProvider value={presentation}>
      <PensaBoardApp
        key={`${adapter.viewerId ?? 'preview'}:${boardId}`}
        adapter={adapter}
        initialBoardId={boardId}
        presentation={presentation}
        aiAllowed={false}
        lesson
      />
    </CreatorPresentationProvider>
  )
}
