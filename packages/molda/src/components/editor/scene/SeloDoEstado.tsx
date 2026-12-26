import { Selo } from '@sistemazero/ui/kids'
import { Check, CircleHelp, RefreshCw, X } from 'lucide-react'
import type { JSX, ReactNode } from 'react'

/** O tipo e o desenho do selo de cada estado: a conferência, a hipótese, o crédito e o marco. */
const ESTADO = {
  conferido: { tipo: 'feito', icone: Check },
  confirmou: { tipo: 'feito', icone: Check },
  passou: { tipo: 'feito', icone: Check },
  hipotese: { tipo: 'novo', icone: CircleHelp },
  aberta: { tipo: 'novo', icone: CircleHelp },
  mudou: { tipo: 'novo', icone: RefreshCw },
  naoConfirmou: { tipo: 'neutro', icone: X },
  naoPassou: { tipo: 'neutro', icone: X },
  mim: { tipo: 'feito', icone: undefined },
  reuso: { tipo: 'agora', icone: undefined },
  ajuda: { tipo: 'novo', icone: undefined },
} as const

/** Em que pé está uma conferência, uma hipótese ou um crédito do modelo. */
export function SeloDoEstado({
  estado,
  children,
}: {
  estado?: string
  children: ReactNode
}): JSX.Element {
  const jeito = estado && estado in ESTADO ? ESTADO[estado as keyof typeof ESTADO] : undefined
  return (
    <Selo tipo={jeito?.tipo} icone={jeito?.icone}>
      {children}
    </Selo>
  )
}
