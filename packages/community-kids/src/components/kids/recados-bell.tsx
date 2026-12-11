'use client'

import { useTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { CSSProperties } from 'react'
import { tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'

/**
 * Atalho "recados do professor": busca o contador de conversas NÃO-LIDAS (server-backed,
 * watermark no members — não é baseline em localStorage como o do Clube) e mostra o
 * número. Duas roupas do MESMO atalho, as duas sobre a âncora escura do Pen:
 *  - `pill` (rodapé do menu, telas-modelo de 11/09/2026): pílula de largura cheia em
 *    branco a 8%, e cheia na cor de ação quando a criança está nos Recados;
 *  - `bell` (top bar do celular): o círculo com o ícone, porque a tab bar de 5 abas
 *    não cabe mais um item;
 *  - `explorador` (rodapé do menu do Explorador, proposta visual de 11/12/2026): o item com o
 *    ladrilho, do tamanho dos itens do menu, e o número num selo vermelho;
 *  - `construtor`: o mesmo item, no tamanho do menu do Construtor.
 */
export function RecadosBell({
  variant = 'bell',
}: {
  variant?: 'bell' | 'pill' | 'faisca' | 'explorador' | 'construtor' | 'inventor' | 'arquiteto'
}) {
  const pathname = usePathname()
  const count = useTeacherUnread(pathname)
  const active = pathname === '/recados' || pathname.startsWith('/recados/')

  const countLabel = count > 9 ? '9+' : String(count)
  const label =
    count === 0
      ? 'Recados da equipe'
      : count === 1
        ? '1 recado novo da equipe'
        : `${count} recados novos da equipe`

  if (variant === 'arquiteto') {
    return (
      <Link
        href="/recados"
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        className="aq-menu-item"
      >
        <span className="aq-tile" style={{ '--aq-cor': '#2a3656' } as CSSProperties}>
          <Mail className="size-[1.125rem]" strokeWidth={2} aria-hidden />
        </span>
        <span className="min-w-0 flex-1 truncate">
          Recados
          {count > 0 ? (
            <span className="sr-only">{count === 1 ? ', 1 novo' : `, ${count} novos`}</span>
          ) : null}
        </span>
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="grid h-6 min-w-6 place-items-center rounded-full bg-(--sz-hot) px-1.5 font-black text-(--sz-hot-fg) text-xs"
          >
            {countLabel}
          </span>
        ) : null}
      </Link>
    )
  }

  if (
    variant === 'faisca' ||
    variant === 'explorador' ||
    variant === 'construtor' ||
    variant === 'inventor'
  ) {
    // O item do menu com o ladrilho, no tamanho de cada faixa (a Faísca sem modificador).
    const tam = tamanhoFx(variant)
    return (
      <Link
        href="/recados"
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        className={tam ? `fx-menu-item fx-menu-item--${tam}` : 'fx-menu-item'}
      >
        <span
          className={tam ? `fx-ladrilho fx-ladrilho--${tam}` : 'fx-ladrilho'}
          style={{ '--fx-cor': '#2a3656' } as CSSProperties}
        >
          <Mail
            className={tam === 'co' || tam === 'in' ? 'size-5' : tam ? 'size-6' : 'size-7'}
            strokeWidth={2.25}
            aria-hidden
          />
        </span>
        <span className="min-w-0 flex-1 truncate">
          Recados
          {count > 0 ? (
            <span className="sr-only">{count === 1 ? ', 1 novo' : `, ${count} novos`}</span>
          ) : null}
        </span>
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="grid h-7 min-w-7 place-items-center rounded-full bg-(--sz-hot) px-2 font-black text-(--sz-hot-fg) text-sm"
          >
            {countLabel}
          </span>
        ) : null}
      </Link>
    )
  }

  if (variant === 'pill') {
    return (
      <Link
        href="/recados"
        prefetch={false}
        aria-current={active ? 'page' : undefined}
        // 38px e canto de 16px, a pílula do rodapé do modelo (1440px), no claro do menu.
        className={cn(
          'flex h-[2.375rem] items-center gap-2.5 rounded-2xl px-3.5 font-semibold text-sm transition-colors',
          active
            ? 'kids-marca'
            : 'bg-(--menu-vidro) text-(--menu-texto) hover:bg-white/12 hover:text-white',
        )}
      >
        <Mail className="size-4 shrink-0" aria-hidden />
        {/* O nome falado COMEÇA pelo texto visível (WCAG 2.5.3) e o número entra
            depois, por extenso: o selo é só para os olhos. */}
        <span className="min-w-0 flex-1 truncate">
          Recados da equipe
          {count > 0 ? (
            <span className="sr-only">{count === 1 ? ', 1 novo' : `, ${count} novos`}</span>
          ) : null}
        </span>
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="grid h-5 min-w-5 place-items-center rounded-full bg-(--sz-hot) px-1.5 font-bold text-(--sz-hot-fg) text-[0.6875rem]"
          >
            {countLabel}
          </span>
        ) : null}
      </Link>
    )
  }

  return (
    <Link
      href="/recados"
      prefetch={false}
      aria-label={label}
      className="sz-topo-recados relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-(--menu-vidro) text-(--menu-texto) transition-colors hover:bg-white/12 hover:text-white"
    >
      <Mail className="size-4" aria-hidden />
      {count > 0 ? (
        <span className="-right-0.5 -top-0.5 absolute grid size-4 place-items-center rounded-full bg-primary font-bold text-[10px] text-primary-foreground">
          {countLabel}
        </span>
      ) : null}
    </Link>
  )
}
