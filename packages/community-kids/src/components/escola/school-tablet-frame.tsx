'use client'

import { Tablet } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { nicknameInitial } from '@/lib/school-tablet'
import { KidsLogo } from '../kids/kids-logo'
import { type NavItem, navItemsForSession, schoolTabletNavActive } from '../kids/nav'

export interface SchoolTabletFrameProps {
  nickname: string
  /** A turma (das atividades); `null` quando não carregou. */
  className: string | null
  institutionName: string | null
  /** Os números do menu: as atividades abertas e os recados novos da professora. */
  counts: { activities: number; unread: number }
  /** Trilhas por faixa (U3): o Ranking da turma no menu (a escola ligou e o aluno aparece nele). */
  rankingShown?: boolean
  children: ReactNode
}

const ITEM =
  'flex h-12 shrink-0 items-center gap-3.5 rounded-[0.75rem] px-3.5 font-semibold text-base transition-colors'

function Count({ value, label }: { value: number; label: string }) {
  if (value <= 0) return null
  return (
    <span className="ml-auto rounded-full bg-(--sz-kids-amarelo) px-2 py-0.5 font-bold text-(--sz-kids-navy) text-sm">
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  )
}

function Item({ item, active, count }: { item: NavItem; active: boolean; count?: ReactNode }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      prefetch={false}
      aria-current={active ? 'page' : undefined}
      className={cn(ITEM, active ? 'kids-marca' : 'hover:bg-(--menu-vidro) hover:text-white')}
    >
      <Icon
        className={cn('size-5 shrink-0', !active && 'text-(--menu-icone)')}
        strokeWidth={1.75}
        aria-hidden
      />
      {item.label}
      {count}
    </Link>
  )
}

/**
 * Lote K (K2): a moldura do Kids no tablet da escola. O menu escuro do Kids, com só o que a escola
 * oferece no tablet (`navItemsForSession('school')`): Início, Atividades, Mural da escola e, ligado, o
 * Ranking da turma em cima;
 * Recados e Sair embaixo; o aluno (o apelido e a turma) no pé. No celular em pé, o mesmo menu vira
 * uma faixa no topo.
 */
export function SchoolTabletFrame({
  nickname,
  className,
  institutionName,
  counts,
  rankingShown = false,
  children,
}: SchoolTabletFrameProps) {
  const pathname = usePathname() ?? '/escola'
  const { items, footer } = navItemsForSession('school', { rankingShown })
  const countOf = (href: string) =>
    href === '/escola/atividades' ? (
      <Count value={counts.activities} label="atividades para fazer" />
    ) : href === '/escola/recados' ? (
      <Count value={counts.unread} label="recados novos" />
    ) : null
  return (
    <div className="flex min-h-screen bg-(--band-ceu)">
      <aside
        className="kids-menu sticky top-0 hidden h-screen w-(--kids-menu-width) shrink-0 flex-col border-(--menu-2) border-r bg-(--menu) px-5 text-(--menu-texto) md:flex"
        aria-label="Menu do tablet da escola"
      >
        <div className="mt-6 flex h-10 shrink-0 items-center px-2">
          <KidsLogo fundo="escuro" />
        </div>
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-(--menu-vidro) px-3.5 py-3">
          <Tablet className="size-5 shrink-0 text-(--menu-icone)" aria-hidden />
          <div className="min-w-0">
            <p className="font-bold text-white">Tablet da escola</p>
            {institutionName ? (
              <p className="truncate text-(--menu-icone) text-sm">{institutionName}</p>
            ) : null}
          </div>
        </div>
        <nav aria-label="Menu" className="mt-6 flex flex-1 flex-col gap-1.5">
          {items.map((item) => (
            <Item
              key={item.href}
              item={item}
              active={schoolTabletNavActive(pathname, item.href)}
              count={countOf(item.href)}
            />
          ))}
        </nav>
        <div className="flex shrink-0 flex-col gap-3 pt-4 pb-7">
          <nav aria-label="Recados e saída" className="flex flex-col gap-1.5">
            {footer.map((item) => (
              <Item
                key={item.href}
                item={item}
                active={schoolTabletNavActive(pathname, item.href)}
                count={countOf(item.href)}
              />
            ))}
          </nav>
          <div className="flex items-center gap-3 rounded-2xl bg-(--menu-vidro) px-3.5 py-3">
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--sz-kids-amarelo) font-bold text-(--sz-kids-navy) text-lg"
            >
              {nicknameInitial(nickname)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold text-white">{nickname}</p>
              {className ? (
                <p className="truncate text-(--menu-icone) text-sm">{className}</p>
              ) : null}
            </div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="kids-menu bg-(--menu) px-4 py-3 text-(--menu-texto) md:hidden">
          <div className="flex items-center justify-between gap-3">
            <KidsLogo fundo="escuro" />
            <span className="truncate font-semibold text-sm">
              {`Tablet da escola · ${nickname}`}
            </span>
          </div>
          <nav aria-label="Menu do tablet" className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {[...items, ...footer].map((item) => {
              const active = schoolTabletNavActive(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 shrink-0 items-center rounded-full px-4 font-semibold text-sm',
                    active ? 'kids-marca' : 'bg-(--menu-vidro)',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </header>
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
