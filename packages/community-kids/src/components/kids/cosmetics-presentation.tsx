'use client'

import {
  type CosmeticsPresentation,
  CosmeticsPresentationProvider,
} from '@sistemazero/member-shell/components/cosmetics/presentation'
import type { PropsWithChildren } from 'react'
import { KidsAvatar } from './kids-avatar'
import { KidsMascot } from './mascot'

const presentation: CosmeticsPresentation = {
  Avatar: KidsAvatar,
  Mascot: KidsMascot,
}
export function KidsCosmetics({ children }: PropsWithChildren) {
  return (
    <CosmeticsPresentationProvider value={presentation}>{children}</CosmeticsPresentationProvider>
  )
}
