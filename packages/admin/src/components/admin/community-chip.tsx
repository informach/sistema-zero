'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { BOTH_COMMUNITIES_LABEL, PLATFORM_LABELS, PLATFORMS, type Platform } from '@/lib/platform'
import { pathIsPlatformMixed, pathIsPlatformScoped } from './nav'
import { usePlatformOptional } from './platform-provider'
import { setPlatform } from './platform-store'

/** A cor de cada público no filtro: o amarelo do Zappy (Kids) e o verde-água (Família). */
const ACTIVE_CLASS: Record<Platform, string> = {
  kids: 'bg-lens-kids text-lens-kids-ink',
  adult: 'bg-lens-adult-tint text-[#05585e]',
}

/**
 * Ao lado do título, o filtro "Público" (proposta de melhoria do admin, 03/12/2026): Família e
 * Kids deixaram de ser uma chave no topo do menu e viraram filtro da própria tela. Nas telas
 * que seguem o filtro (`pathIsPlatformScoped`) ele troca a comunidade de todas as listas da
 * página; nas que mostram as duas comunidades, um selo neutro diz isso. Fora do provider (um
 * teste solto) não aparece.
 *
 * `label` é a voz da própria tela quando ela sabe mais que o endereço: uma fila que, no filtro
 * dela, passou a mostrar as duas comunidades passa `BOTH_COMMUNITIES_LABEL` e o selo fica
 * neutro, como nas telas que juntam as duas.
 */
export function CommunityChip({
  className,
  label: override,
}: {
  className?: string
  label?: string
}) {
  const pathname = usePathname()
  const platform = usePlatformOptional()
  if (!platform || !pathname) return null
  const scoped = !override && pathIsPlatformScoped(pathname)
  const mixed = !override && pathIsPlatformMixed(pathname)
  if (!scoped && !mixed) {
    return (
      <span
        className={cn(
          'inline-flex h-7 items-center whitespace-nowrap rounded-full bg-muted px-3 text-[13px] font-bold text-muted-foreground',
          className,
        )}
      >
        {override ?? BOTH_COMMUNITIES_LABEL}
      </span>
    )
  }
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-2', className)}>
      <span
        role="group"
        aria-label="Público"
        className="inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5"
      >
        {PLATFORMS.map((option) => {
          const active = option === platform
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setPlatform(option)}
              className={cn(
                'h-7 rounded-full px-3 text-[13px] font-bold transition-colors',
                active ? ACTIVE_CLASS[option] : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {PLATFORM_LABELS[option]}
            </button>
          )
        })}
      </span>
      {mixed ? (
        <span className="text-[13px] text-muted-foreground">
          O progresso do Pensa segue o público. Uso, custos e cotas são das duas comunidades.
        </span>
      ) : null}
    </span>
  )
}
