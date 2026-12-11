import type { CreativeToolId } from '@sistemazero/core/journey'
import { Blocks, Box, Lightbulb, Palette } from 'lucide-react'

/** O nome, o ícone e a cor de cada ferramenta no Arquiteto. Fora do `'use client'`: o Criar (servidor) lê. */
export const ARQ_FERRAMENTA: Record<
  CreativeToolId,
  { nome: string; Icone: typeof Blocks; cor: string }
> = {
  'estudio-completo': { nome: 'Estúdio', Icone: Blocks, cor: '#1b5cf3' },
  pinta: { nome: 'Pinta', Icone: Palette, cor: '#6d3bf5' },
  molda: { nome: 'Molda', Icone: Box, cor: '#0e7c86' },
  pensa: { nome: 'Pensa', Icone: Lightbulb, cor: '#b55a00' },
}
