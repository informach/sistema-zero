import type { LucideIcon } from 'lucide-react'
import type { ComponentType, CSSProperties, ElementType, ReactNode } from 'react'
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

/**
 * O que a peça desenha de verdade (`como`, ou a etiqueta de sempre). Onde o app tem o
 * react-three-fiber, `ElementType` inclui as etiquetas 3D e as props comuns viram `never`; por isso
 * a etiqueta escolhida passa por aqui antes do JSX.
 */
export function etiqueta(como: ElementType | undefined, sempre: 'a' | 'button' | 'div') {
  return (como ?? sempre) as ComponentType<{
    className?: string
    style?: CSSProperties
    children?: ReactNode
    [propriedade: string]: unknown
  }>
}
