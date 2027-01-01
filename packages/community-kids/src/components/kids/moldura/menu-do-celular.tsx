'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import {
  BotaoDeAbertura,
  ItemDoMenu,
  Ladrilho,
  MenuAberto,
} from '@sistemazero/member-shell/components/kids'
import { useLessonTabsHeight } from '@sistemazero/member-shell/lib/use-lesson-tabs-height'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import {
  barraNavItems,
  isNavActive,
  menuPath,
  NAV_ITEMS,
  type NavWalls,
  navMatch,
  platformNavItems,
  visibleChildren,
} from '../nav'
import { ToolArt } from '../tool-art'
import { AtalhoDaAjuda, AtalhoDosRecados } from './atalhos'
import { LogoDoMenu } from './logo-do-menu'
import { type ContaDoMenu, MenuDaConta } from './menu-da-conta'
import { Numeros } from './numeros'
import { useFechaAoSumir, useMenuDaPagina } from './use-menu-da-pagina'

/**
 * Com a aula ou uma criação aberta (o menu do lado vale desde `md`, recolhido), o celular fica sem o
 * alto e sem a barra: a tela é da atividade, e a saída é o Voltar ou o Sair dela.
 */
const some = { md: 'hidden', lg: 'lg:hidden' } as const

/** O lugar do alto enquanto ele não chega do servidor. */
export function TopoChegando() {
  const { doLadoDesde } = useMenuDaPagina()
  return <div className={cn('sticky top-0 z-40 h-(--kids-topo) bg-(--menu)', some[doLadoDesde])} />
}

/** O alto do celular e do tablet em pé: a marca, os dias seguidos, a ajuda, os Recados e a conta. */
export function TopoDoCelular({ conta }: { conta: ContaDoMenu }) {
  const { faixa } = conta
  const { pathname, doLadoDesde } = useMenuDaPagina()
  return (
    <header
      data-band={faixa ?? undefined}
      className={cn('kids-menu kz-menu kz-topo', some[doLadoDesde])}
    >
      <Link href="/" aria-label="Início" prefetch={false} className="kz-topo__logo">
        <LogoDoMenu faixa={faixa} />
      </Link>
      {/* A Faísca não vê números, por desenho. No tablet eles estão no Início. */}
      {faixa === 'faisca' ? null : <Numeros dados={conta.gamification} no="topo" />}
      <AtalhoDaAjuda no="topo" pathname={pathname} faixa={faixa} />
      <AtalhoDosRecados no="topo" pathname={pathname} />
      <MenuDaConta no="topo" {...conta} />
    </header>
  )
}

/** A barra de baixo, com os mesmos lugares do menu do lado. Um grupo abre numa gaveta que sobe dela. */
export function BarraDoCelular({
  faixa = null,
  tools = null,
  arquipelagoLiberado = false,
  walls = null,
}: {
  faixa?: AgeBand | null
  tools?: FerramentaDoCriar[] | null
  arquipelagoLiberado?: boolean
  walls?: NavWalls | null
}) {
  const { pathname, doLadoDesde } = useMenuDaPagina()
  const [gaveta, setGaveta] = useState<string | null>(null)
  const fechar = useCallback(() => setGaveta(null), [])
  // O pé da aula e a reserva das páginas leem daqui a altura medida da barra.
  const barra = useRef<HTMLElement>(null)
  useLessonTabsHeight(barra)
  useFechaAoSumir(barra, gaveta !== null, fechar)
  // Na montagem a criança já pode ter pedido para abrir uma gaveta.
  const paginaAnterior = useRef(pathname)
  useEffect(() => {
    if (paginaAnterior.current !== pathname) fechar()
    paginaAnterior.current = pathname
  }, [pathname, fechar])

  const atual = menuPath(pathname, faixa)
  const itens = barraNavItems(platformNavItems(faixa, walls))
  const jogo = NAV_ITEMS.find((item) => item.href === '/arquipelago')
  if (arquipelagoLiberado && jogo) itens.splice(2, 0, jogo)
  const aberta = itens.find((item) => item.href === gaveta)
  return (
    <>
      <nav
        ref={barra}
        data-band={faixa ?? undefined}
        aria-label="Navegação principal"
        className={cn('kids-menu kz-menu kz-menu--barra', some[doLadoDesde])}
      >
        {itens.map((item) => {
          const parte = {
            icone: item.icon,
            cor: item.cor,
            atual: isNavActive(atual, item.href, navMatch(item)),
          }
          const nome = item.mobileLabel ?? item.label
          return visibleChildren(item, tools, walls).length ? (
            <ItemDoMenu
              key={item.href}
              {...parte}
              como={BotaoDeAbertura}
              aria-haspopup="dialog"
              aria-expanded={gaveta === item.href}
              onAbrir={() => setGaveta(item.href)}
            >
              {nome}
            </ItemDoMenu>
          ) : (
            <ItemDoMenu
              key={item.href}
              {...parte}
              como={ArquipelagoNavLink}
              href={item.href}
              // Na barra cabe "Jogo"; quem ouve a tela sabe o nome do lugar.
              aria-label={item.mobileLabel ? item.label : undefined}
            >
              {nome}
            </ItemDoMenu>
          )
        })}
      </nav>
      {aberta
        ? createPortal(
            <MenuAberto
              lugar="gaveta"
              figura={<Ladrilho icone={aberta.icon} cor={aberta.cor} />}
              titulo={aberta.label}
              onFechar={fechar}
            >
              {visibleChildren(aberta, tools, walls).map(({ href, label, icon, cor, tool }) => (
                <ItemDoMenu
                  key={href}
                  como={Link}
                  href={href}
                  prefetch={false}
                  onClick={fechar}
                  icone={icon}
                  cor={cor ?? aberta.cor}
                  figura={tool ? <ToolArt tool={tool} /> : undefined}
                  atual={isNavActive(atual, href)}
                >
                  {label}
                </ItemDoMenu>
              ))}
            </MenuAberto>,
            document.body,
          )
        : null}
    </>
  )
}
