import Link from 'next/link'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export type CriarTab = 'jornada' | 'ferramentas' | 'mural'

const TABS: readonly { key: CriarTab; href: string; label: string }[] = [
  { key: 'jornada', href: FAMILIA_ROUTES.jornada, label: 'Jornada' },
  { key: 'ferramentas', href: FAMILIA_ROUTES.ferramentas, label: 'Ferramentas' },
  { key: 'mural', href: FAMILIA_ROUTES.mural, label: 'Mural' },
]

/**
 * As três abas de Criar jogos (proposta Família, tela "Criar jogos: Jornada do adulto"): Jornada,
 * Ferramentas e Mural. São links de página (cada aba tem endereço próprio e o voltar do navegador
 * funciona); a atual leva `aria-current`. Mora dentro da faixa do topo de cada uma das três páginas.
 */
export function CriarTabs({ current }: { current: CriarTab }) {
  return (
    <nav aria-label="Criar jogos" className="mt-3 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-(--linha-escura) border-b">
        {TABS.map((tab) => {
          const active = tab.key === current
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                prefetch={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-12 items-center px-4 font-bold no-underline transition-colors',
                  active
                    ? 'text-(--texto-claro) shadow-[inset_0_-3px_0_var(--cta)]'
                    : 'text-(--legenda-clara) hover:text-(--texto-claro)',
                )}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
