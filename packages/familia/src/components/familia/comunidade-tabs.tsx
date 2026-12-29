import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageBand } from '@/components/community/page'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

const ABA =
  'sz-aba inline-flex min-h-11 max-sm:px-1 max-sm:justify-center items-center aria-[current=page]:border-(--parte) aria-[current=page]:text-(--parte)'

/** O botão principal da parte (a cor da Comunidade, como o "Nova conversa" da prancha). */
export const BOTAO_DA_PARTE =
  'sz-btn bg-(--parte-comunidade) text-(--pen-cartao) hover:bg-[color-mix(in_oklab,var(--parte-comunidade)_86%,black)] hover:text-(--pen-cartao)'

export type ComunidadeTab = 'conversas' | 'mural' | 'tema' | 'ranking'

const TABS: readonly { key: Exclude<ComunidadeTab, 'ranking'>; href: string; label: string }[] = [
  { key: 'conversas', href: FAMILIA_ROUTES.comunidade, label: 'Conversas' },
  { key: 'mural', href: FAMILIA_ROUTES.mural, label: 'Mural' },
  { key: 'tema', href: FAMILIA_ROUTES.temaDoMes, label: 'Tema do mês' },
]

/**
 * As abas da Comunidade (Mesa da família, lote 5, 16/12/2026, pranchas Comunidade, Mural e Tema do
 * mês): Conversas, Mural e Tema do mês, e à direita o Ranking como um link discreto ("se quiser
 * participar"): o guia 18+ não pede competição nem exposição pública. A aba atual fica na cor da
 * parte. Na prancha elas moram DENTRO da caixa tingida, encostadas no pé: use `CabecalhoComunidade`
 * (abaixo), que as põe lá; soltas (filhas do `PageBand`), ficam logo abaixo da caixa.
 */
export function ComunidadeTabs({
  current,
  className,
}: {
  current?: ComunidadeTab
  className?: string
}) {
  return (
    <nav aria-label="Partes da comunidade" className={cn('relative overflow-x-auto', className)}>
      <ul className="sz-abas m-0 min-w-max list-none flex-nowrap border-b-0 p-0 max-sm:min-w-0 max-sm:flex-wrap max-sm:gap-x-3 max-sm:gap-y-0">
        {TABS.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              prefetch={false}
              aria-current={tab.key === current ? 'page' : undefined}
              className={ABA}
            >
              {tab.label}
            </Link>
          </li>
        ))}
        <li className="ml-auto pl-4 max-sm:ml-0 max-sm:pl-0">
          <Link
            href={FAMILIA_ROUTES.ranking}
            prefetch={false}
            aria-current={current === 'ranking' ? 'page' : undefined}
            className={cn(ABA, 'font-bold')}
          >
            Ranking, se quiser participar
          </Link>
        </li>
      </ul>
    </nav>
  )
}

/**
 * O topo das páginas da Comunidade (Conversas, Mural, Tema do mês e o ranking): o cabeçalho tingido
 * de verde-mar com as abas dentro da caixa, encostadas no pé dela, como nas pranchas.
 */
export function CabecalhoComunidade({
  atual,
  kicker,
  title = 'Comunidade',
  lead,
  actions,
  icon,
}: {
  atual?: ComunidadeTab
  kicker?: ReactNode
  title?: ReactNode
  lead?: ReactNode
  actions?: ReactNode
  icon?: LucideIcon
}) {
  return (
    <PageBand
      tone="comunidade"
      icon={icon}
      kicker={kicker}
      title={title}
      lead={lead}
      actions={actions}
      below={
        // `contain: inline-size`: a fileira de abas rola dentro da caixa, sem alargar a faixa.
        <ComunidadeTabs current={atual} className="-mx-1 -mb-[1.45rem] [contain:inline-size]" />
      }
    />
  )
}
