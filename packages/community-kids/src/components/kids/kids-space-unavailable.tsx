'use client'

import { RefreshCw } from 'lucide-react'
import type { BandVisual } from '@/lib/band-visual'
import { FaiscaPedacoNaoVeio } from './faisca/faisca-estados'

/**
 * O mural não veio e não há tela própria para isso: um botão de verdade no lugar do "Tente de
 * novo." solto; na Faísca, o cartão com o Zappy (estados da Faísca, 16/12/2026).
 */
export function KidsSpaceUnavailable({
  visual,
  onRetry,
}: {
  visual: BandVisual | null
  onRetry: () => void
}) {
  if (visual === 'faisca')
    return <FaiscaPedacoNaoVeio titulo="O mural não veio agora." tentarDeNovo={onRetry} ouvir />
  return (
    <div role="status" className="flex flex-col items-start gap-3 px-4 py-8">
      <p className="font-bold">O mural não abriu agora.</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-foreground"
      >
        <RefreshCw className="size-4" aria-hidden /> Tentar de novo
      </button>
    </div>
  )
}
