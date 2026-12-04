import Link from 'next/link'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export type JourneySwitchChild = { id: string; name: string }

/** O endereço da Jornada acompanhada: a do adulto sem parâmetro, a da criança com `?acompanhar=`. */
export function journeyHref(childId?: string): string {
  return childId
    ? `${FAMILIA_ROUTES.jornada}?acompanhar=${encodeURIComponent(childId)}`
    : FAMILIA_ROUTES.jornada
}

/**
 * "Minha Jornada | Acompanhar o Theo" (proposta Família, tela "Criar jogos"): alterna entre a
 * Jornada do próprio adulto e a de cada filho. São links (o endereço guarda a escolha e o voltar
 * funciona). Sem filho na família, nada aparece.
 */
export function JourneySwitch({
  kids,
  current,
}: {
  kids: readonly JourneySwitchChild[]
  current: string | null
}) {
  if (kids.length === 0) return null
  const options = [
    { key: null, label: 'Minha Jornada', href: journeyHref() },
    ...kids.map((kid) => ({
      key: kid.id,
      label: `Acompanhar ${kid.name}`,
      href: journeyHref(kid.id),
    })),
  ]
  return (
    <nav aria-label="De quem é a Jornada" className="max-w-full overflow-x-auto">
      <ul className="m-0 flex w-max list-none gap-1 rounded-full border border-border bg-card p-1">
        {options.map((option) => {
          const active = option.key === current
          return (
            <li key={option.key ?? 'minha'}>
              <Link
                href={option.href}
                prefetch={false}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 font-bold no-underline transition-colors',
                  active
                    ? 'bg-(--sz-familia-dark) text-(--sz-familia-dark-ink)'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                {option.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
