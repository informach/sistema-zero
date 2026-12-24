'use client'

import type { ReactNode } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { usePlatformBand } from '../../platform-supports'

/** Troca o esqueleto de uma página pela espera do Explorador: o `loading.tsx` não sabe a faixa. */
export function SoNoExplorador({ sim, children }: { sim: ReactNode; children: ReactNode }) {
  return bandVisual(usePlatformBand()) === 'explorador' ? sim : children
}
