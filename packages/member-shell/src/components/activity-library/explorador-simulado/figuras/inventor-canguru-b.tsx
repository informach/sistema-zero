import type { ReactNode } from 'react'
import type { Valores } from './formas'

/** Os desenhos da prova do Inventor (Canguru B adaptado), numa área de 520 × 300. */
export const DESENHOS_INVENTOR_CANGURU_B: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {}
