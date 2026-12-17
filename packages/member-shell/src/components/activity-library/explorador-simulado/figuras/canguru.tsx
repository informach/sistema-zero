import type { ReactNode } from 'react'
import type { Valores } from './formas'

/** Os desenhos que só esta prova usa (os da 1ª fase servem a todas). */
export const DESENHOS_CANGURU: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {}
