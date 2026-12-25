import { Play, Star } from 'lucide-react'
import type { Icone } from './tipos'

/** Só estes dois são cheios. O resto é traço, sem preenchimento (regra de acabamento 1). */
const CHEIOS: readonly Icone[] = [Play, Star]

/** O desenho das peças: traço de 2,6 e sem preenchimento. O tamanho vem da peça que o contém. */
export function Desenho({ icone: Icone, traco = 2.6 }: { icone: Icone; traco?: number }) {
  return (
    <Icone
      aria-hidden
      strokeWidth={traco}
      fill={CHEIOS.includes(Icone) ? 'currentColor' : 'none'}
    />
  )
}
