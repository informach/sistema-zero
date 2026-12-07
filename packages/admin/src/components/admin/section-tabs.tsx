'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { DEFAULT_PLATFORM } from '@/lib/platform'
import {
  CAIXA_TABS,
  COMUNIDADE_TABS,
  CURSOS_TABS,
  FAIXAS_TABS,
  FAMILIAS_TABS,
  JORNADA_TABS,
  OFERTAS_TABS,
  ORIGEM_TABS,
  POLITICAS_TABS,
  type SectionTab,
  TRANSICAO_TABS,
  VENDAS_TABS,
  visibleTabs,
} from './nav'
import { usePlatformOptional } from './platform-provider'
import { useSessionRole } from './session-role'

/**
 * As abas de um item do menu (Vendas, Ofertas e preços, Famílias…): links de verdade, com a
 * aba da rota atual marcada. A aba casa a rota exata ou um caminho abaixo dela; a aba mais
 * longa que também casa vence (/admin/membros/ranking acende "Nível e XP", não "Alunos").
 * Abas restritas a um papel ou a uma comunidade só aparecem para quem pode e no filtro certo.
 */
export function SectionTabs({ tabs, label }: { tabs: readonly SectionTab[]; label: string }) {
  const pathname = usePathname() ?? ''
  const role = useSessionRole() ?? ''
  const platform = usePlatformOptional() ?? DEFAULT_PLATFORM
  const shown = visibleTabs(tabs, role, platform)
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const current = shown
    .filter((tab) => matches(tab.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
  if (shown.length < 2) return null
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-1 border-b border-border">
      {shown.map((tab) => {
        const active = tab.href === current
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-[3px] px-3.5 py-2.5 text-[15px] font-bold transition-colors',
              active
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}

export function CaixaTabs() {
  return <SectionTabs tabs={CAIXA_TABS} label="Caixa" />
}

export function FamiliasTabs() {
  return <SectionTabs tabs={FAMILIAS_TABS} label="Famílias" />
}

export function CursosTabs() {
  return <SectionTabs tabs={CURSOS_TABS} label="Cursos e trilhas" />
}

export function FaixasTabs() {
  return <SectionTabs tabs={FAIXAS_TABS} label="Faixas e trilhas" />
}

export function JornadaTabs() {
  return <SectionTabs tabs={JORNADA_TABS} label="Jornada" />
}

export function ComunidadeTabs() {
  return <SectionTabs tabs={COMUNIDADE_TABS} label="Comunidade" />
}

export function PaymentsTabs() {
  return <SectionTabs tabs={VENDAS_TABS} label="Vendas" />
}

export function CatalogTabs() {
  return <SectionTabs tabs={OFERTAS_TABS} label="Ofertas e preços" />
}

export function OrigemTabs() {
  return <SectionTabs tabs={ORIGEM_TABS} label="Origem das vendas" />
}

export function PoliticasTabs() {
  return <SectionTabs tabs={POLITICAS_TABS} label="Políticas" />
}

export function TransicaoTabs() {
  return <SectionTabs tabs={TRANSICAO_TABS} label="Transição" />
}
