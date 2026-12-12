import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { cn } from '@/lib/cn'

export type PageTab<K extends string> = { key: K; href: string; label: string }

/**
 * Abas de página (as de Criar jogos e as de Aprender): cada aba é um link com endereço próprio (o
 * voltar do navegador funciona) e a atual leva `aria-current` e o sublinhado azul da ação, como nas
 * telas da proposta. Mora dentro da faixa clara do topo (`PageBand`).
 */
export function PageTabs<K extends string>({
  label,
  tabs,
  current,
}: {
  label: string
  tabs: readonly PageTab<K>[]
  current: K
}) {
  return (
    <nav aria-label={label} className="mt-3 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-border border-b">
        {tabs.map((tab) => {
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
                    ? 'text-(--menu-ativo) shadow-[inset_0_-3px_0_var(--menu-ativo)]'
                    : 'text-muted-foreground hover:text-foreground',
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
