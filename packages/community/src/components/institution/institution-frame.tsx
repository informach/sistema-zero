'use client'

import {
  AREA_TEXTS,
  type AreaMenuItem,
  areaMenuFor,
  areaVisitText,
  type InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'
import { ArrowLeftRight, Baby, ClipboardList, Home, Menu, Ticket, Users, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  areaHref,
  areaInitials,
  areaRoleLabel,
  areaStatusText,
  INSTITUTION_AREA_PATH,
} from '@/lib/institution-area'

/** A largura do menu lateral (a mesma do menu do aluno, `COMMUNITY_SIDEBAR_WIDTH`). */
const MENU_WIDTH = '14.4rem'

const ICONS: Readonly<Record<AreaMenuItem['id'], typeof Home>> = {
  inicio: Home,
  criancas: Baby,
  profissionais: Users,
  vagas: Ticket,
  planos: ClipboardList,
}

/** O item acende na própria página e nas sub-rotas; o Início, só exato. */
export function isAreaItemActive(base: string, item: AreaMenuItem, pathname: string): boolean {
  const href = `${base}${item.path}`
  if (item.path === '') return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

function itemClass(active: boolean) {
  return cn(
    'flex min-h-[calc(2.8*var(--sz-community-rem,1rem))] items-center gap-3.5 rounded-[calc(0.7*var(--sz-community-rem,1rem))] px-3.5 font-bold text-[calc(0.95*var(--sz-community-rem,1rem))] no-underline transition-colors',
    active
      ? 'bg-(--carta) text-(--texto-claro) shadow-[inset_4px_0_0_var(--cta)]'
      : 'text-(--texto-claro-2) hover:bg-(--carta) hover:text-(--texto-claro)',
  )
}

function AreaItems({
  space,
  pathname,
  onNavigate,
}: {
  space: InstitutionSpaceSummaryView
  pathname: string
  onNavigate?: () => void
}) {
  const base = areaHref(space.id)
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {areaMenuFor(space.role).map((item) => {
        const Icon = ICONS[item.id]
        const active = isAreaItemActive(base, item, pathname)
        return (
          <li key={item.id}>
            <Link
              href={`${base}${item.path}`}
              prefetch={false}
              aria-current={active ? 'page' : undefined}
              onClick={onNavigate}
              className={itemClass(active)}
            >
              <Icon className="size-6 shrink-0" aria-hidden />
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** As iniciais e o nome da instituição no alto do menu, com "Trocar de instituição". */
function AreaBrand({
  space,
  canSwitch,
}: {
  space: InstitutionSpaceSummaryView
  canSwitch: boolean
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 px-2">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-[0.7rem] bg-(--cta) font-extrabold text-(--cta-tinta)"
        >
          {areaInitials(space.name)}
        </span>
        <span className="min-w-0 font-extrabold text-(--texto-claro) leading-tight [font-family:var(--font-display)]">
          {space.name}
        </span>
      </div>
      {canSwitch ? (
        <Link
          href={INSTITUTION_AREA_PATH}
          prefetch={false}
          className="inline-flex items-center gap-2 self-start font-bold text-(--texto-claro-2) text-[0.9rem] hover:text-(--texto-claro)"
        >
          <ArrowLeftRight className="size-4" aria-hidden />
          {AREA_TEXTS.switchInstitution}
        </Link>
      ) : null}
    </div>
  )
}

/** O cartão da pessoa (nome e papel) e o caminho de volta à Comunidade, no pé do menu. */
function AreaPerson({ space }: { space: InstitutionSpaceSummaryView }) {
  return (
    <div className="flex flex-col gap-3 border-(--linha-escura) border-t pt-4">
      <div className="flex flex-col px-2">
        {space.viewerName ? (
          <span className="font-bold text-(--texto-claro)">{space.viewerName}</span>
        ) : null}
        <span className="text-(--legenda-clara) text-[0.9rem]">{areaRoleLabel(space.role)}</span>
      </div>
      <Link href="/" prefetch={false} className={itemClass(false)}>
        <Home className="size-6 shrink-0" aria-hidden />
        {AREA_TEXTS.communityLink}
      </Link>
    </div>
  )
}

/** A faixa da visita da equipe e a da situação da instituição (12.2). */
export function AreaBanners({ space }: { space: InstitutionSpaceSummaryView }) {
  const status = areaStatusText(space.status)
  if (!space.visit && !status) return null
  return (
    <div className="flex flex-col">
      {space.visit ? (
        <p
          data-area-banner="visita"
          className="m-0 bg-(--aviso-tint) px-6 py-3 font-bold text-(--aviso-texto)"
        >
          {areaVisitText(space.name, space.visit)}
        </p>
      ) : null}
      {status ? (
        <p data-area-banner="situacao" className="m-0 bg-muted px-6 py-3 font-bold text-foreground">
          {status}
        </p>
      ) : null}
    </div>
  )
}

/**
 * A moldura da área das instituições (lote 19, seção 3.2), no visual do "Estúdio à noite": do `lg`
 * para cima, o menu escuro com a marca da instituição no alto, só os itens do papel
 * (`areaMenuFor`) e, no pé, quem vê e a volta à Comunidade; abaixo do `lg`, a barra do topo com o
 * nome e o botão "Menu", que abre os mesmos itens. As faixas da visita e da situação ficam no alto
 * do conteúdo. Desktop primeiro; tablet basta.
 */
export function InstitutionFrame({
  space,
  canSwitch,
  children,
}: {
  space: InstitutionSpaceSummaryView
  /** Com mais de uma área, "Trocar de instituição" leva à escolha. */
  canSwitch: boolean
  children: ReactNode
}) {
  const pathname = usePathname() ?? ''
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const trigger = useRef<HTMLButtonElement>(null)

  // Trocar de página fecha o painel do celular.
  // biome-ignore lint/correctness/useExhaustiveDependencies: o efeito reage SÓ à troca de rota.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div
      data-institution-area={space.id}
      style={{ '--sz-menu-width': MENU_WIDTH } as CSSProperties}
      className="sz-app flex min-h-screen flex-col bg-background"
    >
      <header className="sz-palco sticky top-0 z-40 border-(--linha-escura) border-b bg-(--topo) bg-none lg:hidden">
        <div className="flex min-h-[calc(3.4*var(--sz-community-rem,1rem))] items-center justify-between gap-3 px-4">
          <span className="min-w-0 truncate font-extrabold text-(--texto-claro) [font-family:var(--font-display)]">
            {space.name}
          </span>
          <button
            ref={trigger}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-[calc(2.4*var(--sz-community-rem,1rem))] items-center gap-2 rounded-[calc(0.6*var(--sz-community-rem,1rem))] bg-(--carta) px-3 font-bold text-(--texto-claro)"
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            {AREA_TEXTS.menu}
          </button>
        </div>
        {open ? (
          <nav
            id={panelId}
            aria-label={space.name}
            className="flex flex-col gap-3 border-(--linha-escura) border-t px-3 pt-3 pb-4"
          >
            <AreaItems space={space} pathname={pathname} onNavigate={() => setOpen(false)} />
            {canSwitch ? (
              <Link href={INSTITUTION_AREA_PATH} prefetch={false} className={itemClass(false)}>
                <ArrowLeftRight className="size-6 shrink-0" aria-hidden />
                {AREA_TEXTS.switchInstitution}
              </Link>
            ) : null}
            <AreaPerson space={space} />
          </nav>
        ) : null}
      </header>
      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            'sticky top-0 z-30 hidden h-dvh w-(--sz-menu-width) shrink-0 lg:block',
            'sz-community-chrome sz-community-menu',
          )}
        >
          <div className="sz-palco flex h-full w-(--sz-menu-width) flex-col gap-1 border-(--linha-escura) border-r bg-(--topo) bg-none px-3 py-5">
            <AreaBrand space={space} canSwitch={canSwitch} />
            <nav aria-label={space.name} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <AreaItems space={space} pathname={pathname} />
            </nav>
            <AreaPerson space={space} />
          </div>
        </aside>
        <main id="conteudo" className="min-w-0 flex-1">
          <AreaBanners space={space} />
          {children}
        </main>
      </div>
    </div>
  )
}
