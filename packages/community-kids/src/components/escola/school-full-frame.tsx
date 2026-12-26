import type { ReactNode } from 'react'
import { PortaDoKids } from '../kids/entrada/porta'

/**
 * Lote K (K1 e K6): a tela cheia do tablet da escola, sem menu, no fundo da entrada da plataforma: a
 * marca, a etiqueta do tablet ("Tablet da escola · Escola Ipê Amarelo · Tablet 07") e o cartão.
 */
export function SchoolFullFrame({
  institutionName,
  deviceLabel,
  children,
}: {
  institutionName: string | null
  deviceLabel: string | null
  children: ReactNode
}) {
  const tag = ['Tablet da escola', institutionName, deviceLabel].filter(Boolean).join(' · ')
  return (
    <PortaDoKids inicio={null}>
      <p className="kz-texto text-center text-balance">{tag}</p>
      {children}
    </PortaDoKids>
  )
}
