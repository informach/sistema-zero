import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { CorDeFuncao } from './regua'

export type Icone = LucideIcon

/** Pinta uma peça com uma cor com função. Nenhuma tela escreve a cor à mão. */
export function tinta(cor: CorDeFuncao): CSSProperties {
  return {
    '--kz-cor': `var(--kz-${cor})`,
    '--kz-degrau': `var(--kz-${cor}-degrau)`,
    '--kz-tinta': cor === 'amarelo' ? 'var(--sz-ink)' : '#fff',
  } as CSSProperties
}
