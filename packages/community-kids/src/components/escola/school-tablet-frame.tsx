'use client'

import {
  Contagem,
  ItemDoMenu,
  Ladrilho,
  QuadradoDoMenu,
} from '@sistemazero/member-shell/components/kids'
import { useLessonTabsHeight } from '@sistemazero/member-shell/lib/use-lesson-tabs-height'
import { Tablet } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useRef } from 'react'
import { cn } from '@/lib/cn'
import { KidsAvatar } from '../kids/kids-avatar'
import { KidsBand } from '../kids/kids-band'
import { LogoDoMenu } from '../kids/moldura/logo-do-menu'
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

/** O número que aparece no lugar e como o leitor de tela diz: "Atividades, 2 para fazer". */
type Conta = { quantos: number; fala: string }

function Marca({ className }: { className: string }) {
  return (
    <Link href="/escola" aria-label="Início" prefetch={false} className={className}>
      <LogoDoMenu faixa={null} />
    </Link>
  )
}

/** A barra de baixo do tablet em pé e do celular, com os lugares do menu. */
function Barra({ itens, pathname }: { itens: NavItem[]; pathname: string }) {
  // As páginas reservam a altura medida daqui.
  const barra = useRef<HTMLElement>(null)
  useLessonTabsHeight(barra)
  return (
    <nav
      ref={barra}
      aria-label="Menu do tablet"
      className="kids-menu kz-menu kz-menu--barra lg:hidden"
    >
      {itens.map((item) => (
        <ItemDoMenu
          key={item.href}
          como={Link}
          href={item.href}
          prefetch={false}
          icone={item.icon}
          cor={item.cor}
          atual={schoolTabletNavActive(pathname, item.href)}
          aria-label={item.mobileLabel ? item.label : undefined}
        >
          {item.mobileLabel ?? item.label}
        </ItemDoMenu>
      ))}
    </nav>
  )
}

/**
 * Lote K (K2): a moldura do Kids no tablet da escola, com as peças do menu da plataforma e só o que a
 * escola oferece no tablet (`navItemsForSession('school')`): Início, Atividades, Mural da escola e,
 * ligado, o Ranking da turma; Recados e Sair embaixo; o aluno (o apelido e a turma) no pé. No tablet
 * em pé e no celular, os lugares descem para a barra, e o alto fica com o aluno, os Recados e o Sair.
 * A aula não tem barra: o pé dela ocupa esse lugar, e o "Voltar para a atividade" leva de volta.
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
  const naAula = pathname.startsWith('/escola/aula/')
  const { items, footer } = navItemsForSession('school', { rankingShown })
  const { activities, unread } = counts
  const contas: Record<string, Conta> = {
    '/escola/atividades': { quantos: activities, fala: `, ${activities} para fazer` },
    '/escola/recados': {
      quantos: unread,
      fala: unread === 1 ? ', 1 novo' : `, ${unread} novos`,
    },
  }
  const contaDe = (href: string) => {
    const conta = contas[href]
    return conta && conta.quantos > 0 ? conta : null
  }
  const linha = (item: NavItem) => {
    const conta = contaDe(item.href)
    return (
      <ItemDoMenu
        key={item.href}
        como={Link}
        href={item.href}
        prefetch={false}
        icone={item.icon}
        cor={item.cor}
        atual={schoolTabletNavActive(pathname, item.href)}
        lado={conta ? <Contagem quantos={conta.quantos} /> : null}
      >
        {item.label}
        {conta ? <span className="sr-only">{conta.fala}</span> : null}
      </ItemDoMenu>
    )
  }
  return (
    <div className="kids-shell-row flex min-h-dvh">
      <aside
        aria-label="Menu do tablet da escola"
        className="kids-menu kz-menu kz-lateral lg:block"
      >
        <div className="kz-lateral__miolo">
          <Marca className="kz-lateral__logo" />
          <div className="kz-menu__topo">
            <Ladrilho icone={Tablet} />
            <div>
              <b>Tablet da escola</b>
              {institutionName ? <p>{institutionName}</p> : null}
            </div>
          </div>
          <nav aria-label="Menu" className="kz-menu__lista kz-lateral__lista">
            {items.map(linha)}
          </nav>
          <nav aria-label="Recados e saída" className="kz-menu__lista">
            {footer.map(linha)}
          </nav>
          <hr className="kz-menu__risco" />
          <div className="kz-menu__topo">
            <span aria-hidden>
              <KidsAvatar name={nickname} />
            </span>
            <div>
              <b>{nickname}</b>
              {className ? <p>{className}</p> : null}
            </div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="kids-menu kz-menu kz-topo lg:hidden">
          <Marca className="kz-topo__logo" />
          <b className="min-w-0 truncate">{nickname}</b>
          {footer.map((item) => {
            const conta = contaDe(item.href)
            return (
              <QuadradoDoMenu
                key={item.href}
                como={Link}
                href={item.href}
                prefetch={false}
                icone={item.icon}
                cor={item.cor}
                rotulo={`${item.label}${conta?.fala ?? ''}`}
                quantos={conta?.quantos}
              />
            )
          })}
        </header>
        <main
          className={cn(
            'flex flex-1 flex-col',
            naAula ? '[--kids-barra:0px] [--sz-lesson-tabs-height:0px]' : 'pb-(--kids-barra)',
          )}
        >
          <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
            {children}
          </KidsBand>
        </main>
        {naAula ? null : <Barra itens={items} pathname={pathname} />}
      </div>
    </div>
  )
}
