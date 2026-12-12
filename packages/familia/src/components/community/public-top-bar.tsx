import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import type { ReactNode } from 'react'

/**
 * A barra clara das páginas públicas (proposta Família, 03/12/2026: a mesma barra do topo do
 * celular): a logo para fundo claro e, à direita, a ação da página (Entrar, Ir para o início). Serve a quem está ou não logado: a ajuda
 * para entrar, a validação do certificado e as telas de recado (404 e erro).
 */
export function PublicTopBar({
  href,
  label = 'Sistema Zero Família',
  children,
}: {
  /** Para onde a logo leva; sem ele, a logo não é link (a validação do certificado). */
  href?: string
  label?: string
  /** A ação à direita (opcional). */
  children?: ReactNode
}) {
  return (
    <header className="border-border border-b bg-card text-foreground">
      <div className="sz-page flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3">
        {href ? (
          <Link
            href={href}
            aria-label={label}
            className="rounded-md focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            <SystemLogo system="familia" surface="claro" label={label} className="w-32 sm:w-40" />
          </Link>
        ) : (
          <SystemLogo system="familia" surface="claro" label={label} className="w-32 sm:w-40" />
        )}
        {children}
      </div>
    </header>
  )
}
