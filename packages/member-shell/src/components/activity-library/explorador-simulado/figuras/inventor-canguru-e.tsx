import type { ReactNode } from 'react'
import type { Valores } from './formas'

/** Os desenhos da prova do Inventor (Canguru E), numa área de 520 × 300. */
export const DESENHOS_INVENTOR_CANGURU_E: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {}
