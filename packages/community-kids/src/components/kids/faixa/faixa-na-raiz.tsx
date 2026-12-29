'use client'

import { useEffect } from 'react'
import type { BandVisual } from '@/lib/band-visual'

/**
 * Marca na raiz da página a faixa da proposta visual (`data-sz-faixa-plataforma` no `<html>`), para
 * o CSS pintar no jeito da faixa as peças comuns que aparecem em qualquer tela, como o "Ouvir" do
 * member-shell (redesenho por faixa, 11/12/2026). Mora no menu, que já lê a faixa, para não fazer o
 * layout esperar a leitura.
 */
export function FaixaNaRaiz({ visual }: { visual: BandVisual | null }) {
  useEffect(() => {
    const raiz = document.documentElement
    if (visual) raiz.dataset.szFaixaPlataforma = visual
    else delete raiz.dataset.szFaixaPlataforma
    return () => {
      delete raiz.dataset.szFaixaPlataforma
    }
  }, [visual])
  return null
}
