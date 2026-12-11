'use client'

import { CircleHelp } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { CSSProperties } from 'react'
import { tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { corDa } from './faisca/faisca-parts'
import { HELP_NAV } from './nav'

/**
 * O atalho para o "Como fazer" (a biblioteca de ajuda). Decisão da dona (26/09/2026): NÃO é
 * uma sexta seção nem uma sexta aba. Duas roupas do MESMO atalho, molde do `RecadosBell`:
 *  - `pill` (rodapé do menu do computador, acima dos Recados): pílula de largura cheia;
 *  - `icon` (barra de cima do celular, ao lado do sino): o círculo com a interrogação, porque
 *    a barra de abas de 5 não cabe mais um item.
 * Sem contador: ajuda não tem "novos".
 */
export function HelpShortcut({
  variant = 'icon',
  label = HELP_NAV.label,
}: {
  variant?: 'icon' | 'pill' | 'faisca' | 'explorador' | 'construtor' | 'inventor' | 'arquiteto'
  label?: string
}) {
  const pathname = usePathname()
  const active = pathname === HELP_NAV.href || pathname.startsWith(`${HELP_NAV.href}/`)

  if (
    variant === 'faisca' ||
    variant === 'explorador' ||
    variant === 'construtor' ||
    variant === 'inventor'
  ) {
    // O atalho da ajuda com o ladrilho amarelo, do tamanho dos itens do menu da faixa.
    const tam = tamanhoFx(variant)
    return (
      <Link
        href={HELP_NAV.href}
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        className={cn('fx-menu-item', tam && `fx-menu-item--${tam}`)}
      >
        <span
          className={cn('fx-ladrilho text-(--sz-ink)', tam && `fx-ladrilho--${tam}`)}
          style={corDa('ajuda')}
        >
          <CircleHelp
            className={tam === 'co' || tam === 'in' ? 'size-5' : tam ? 'size-6' : 'size-7'}
            strokeWidth={2.25}
            aria-hidden
          />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </Link>
    )
  }

  if (variant === 'arquiteto') {
    // O Arquiteto: o ladrilho pequeno amarelo, do tamanho dos itens do menu.
    return (
      <Link
        href={HELP_NAV.href}
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        className="aq-menu-item"
      >
        <span
          className="aq-tile text-(--sz-ink)"
          style={{ '--aq-cor': '#ffc02e' } as CSSProperties}
        >
          <CircleHelp className="size-[1.125rem] text-(--sz-ink)" strokeWidth={2} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </Link>
    )
  }

  if (variant === 'pill') {
    return (
      <Link
        href={HELP_NAV.href}
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex h-[2.375rem] items-center gap-2.5 rounded-2xl px-3.5 font-semibold text-sm transition-colors',
          active
            ? 'kids-marca'
            : 'bg-(--menu-vidro) text-(--menu-texto) hover:bg-white/12 hover:text-white',
        )}
      >
        <CircleHelp className="size-4 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </Link>
    )
  }

  return (
    <Link
      href={HELP_NAV.href}
      prefetch={false}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      // `sz-topo-ajuda`: nas faixas da proposta visual vira o ladrilho amarelo (`faixa-aula.css`).
      className="sz-topo-ajuda relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-(--menu-vidro) text-(--menu-texto) transition-colors hover:bg-white/12 hover:text-white"
    >
      <CircleHelp className="size-4" aria-hidden />
    </Link>
  )
}
