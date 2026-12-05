import type { ReactNode } from 'react'
import { KidsLogo } from '../kids/kids-logo'

/**
 * Lote K (K1 e K6): a tela cheia do tablet da escola, sem menu: a marca do Kids e a etiqueta do
 * tablet ("Tablet da escola · Escola Ipê Amarelo · Tablet 07") no topo, e o conteúdo no meio.
 */
export function SchoolFullFrame({
  institutionName,
  deviceLabel,
  children,
  wide = false,
}: {
  institutionName: string | null
  deviceLabel: string | null
  children: ReactNode
  /** A entrada (K1) usa duas colunas; a saída (K6) é uma coluna estreita. */
  wide?: boolean
}) {
  const tag = ['Tablet da escola', institutionName, deviceLabel].filter(Boolean).join(' · ')
  return (
    <div className="flex min-h-screen flex-col bg-(--band-ceu)">
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <KidsLogo />
        <span className="rounded-full bg-(--band-menta) px-4 py-1.5 font-bold text-sm">{tag}</span>
      </header>
      <main
        className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 pt-2 pb-10 sm:px-8 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}
      >
        {children}
      </main>
    </div>
  )
}
