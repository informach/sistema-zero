'use client'

import type { CreatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import type { Ref } from 'react'
import type { PensaLessonHandle } from './types'

export type { PensaLessonHandle } from './types'

import {
  CreatorPresentationActionsProvider,
  type CreatorPresentationController,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { PensaBoardApp } from '../board/PensaBoardApp'
import type { PensaHostAdapter } from '../core/types'

export interface PensaLessonProps {
  /** Transporte autorizado pela aula; nunca o transporte dos quadros livres. */
  adapter: PensaHostAdapter
  handleRef?: Ref<PensaLessonHandle>
  onDirtyChange?(dirty: boolean): void
  boardId: string
  presentation: CreatorPedagogicalPresentation
  presentationControls?: CreatorPresentationController | null
}

/** O mesmo editor manual, sem galeria, planejador ou navegação para outro quadro. */
export function PensaLesson({
  adapter,
  boardId,
  presentation,
  handleRef,
  onDirtyChange,
  presentationControls,
}: PensaLessonProps) {
  return (
    <CreatorPresentationProvider value={presentation}>
      <CreatorPresentationActionsProvider value={presentationControls ?? null}>
        <PensaBoardApp
          key={`${adapter.viewerId ?? 'preview'}:${boardId}`}
          adapter={adapter}
          initialBoardId={boardId}
          presentation={presentation}
          aiAllowed={false}
          lesson
          lessonHandle={handleRef}
          onDirtyChange={onDirtyChange}
        />
      </CreatorPresentationActionsProvider>
    </CreatorPresentationProvider>
  )
}
