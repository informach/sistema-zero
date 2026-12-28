'use client'

import { FocusModeProvider as SharedFocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import type { ReactNode } from 'react'
import { useFaixa } from './moldura/faixa'

export {
  SidebarFallback,
  useFocusMode,
} from '@sistemazero/member-shell/components/creator/focus-mode'

export function FocusModeProvider({
  viewerId,
  children,
}: {
  viewerId: string | null
  children: ReactNode
}) {
  const faixa = useFaixa()
  return (
    <SharedFocusModeProvider viewerId={viewerId} collapseGallery={faixa === 'faisca'}>
      {children}
    </SharedFocusModeProvider>
  )
}
