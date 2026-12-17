import type { ReactNode } from 'react'
import type { Valores } from './formas'

/** Os desenhos da prova do Construtor (fase2), numa área de 520 × 300. */
export const DESENHOS_CONSTRUTOR_FASE2: Readonly<
  Record<string, (props: Readonly<{ v: Valores }>) => ReactNode>
> = {}
