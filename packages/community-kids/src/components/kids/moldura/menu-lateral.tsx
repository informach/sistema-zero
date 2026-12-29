'use client'

import { ArquipelagoNavLink } from '@sistemazero/member-shell/components/arquipelago-nav-link'
import { desde, ItemDoMenu } from '@sistemazero/member-shell/components/kids'
import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import type { FerramentaDoCriar } from '@/lib/ferramentas-do-criar'
import {
  isNavActive,
  menuPath,
  NAV_ITEMS,
  type NavChild,
  type NavItem,
  type NavWalls,
  navMatch,
  openGroupFor,
  platformNavItems,
  visibleChildren,
} from '../nav'
import { AtalhoDaAjuda, AtalhoDosRecados } from './atalhos'
import { LogoDoMenu } from './logo-do-menu'
import { type ContaDoMenu, MenuDaConta } from './menu-da-conta'
import { Numeros } from './numeros'
import { useMenuDaPagina } from './use-menu-da-pagina'

const ARQUIPELAGO = NAV_ITEMS.find((item) => item.href === '/arquipelago')

function Lugar({ item, pathname }: { item: NavItem; pathname: string }) {
  return (
    <ItemDoMenu
      como={ArquipelagoNavLink}
      href={item.href}
      icone={item.icon}
      cor={item.cor}
      atual={isNavActive(pathname, item.href, navMatch(item))}
    >
      {item.label}
    </ItemDoMenu>
  )
}

/**
 * Uma parte com páginas por dentro (Criar, Comunidade, Meu espaço): o toque no nome abre a lista, e
 * a página da parte é a primeira dela. O `<details>` dá teclado e leitor de tela de graça.
 */
export function GrupoDoMenu({
  item,
  filhos,
  pathname,
  aberto,
  onMudar,
}: {
  item: NavItem
  filhos: NavChild[]
  pathname: string
  aberto: boolean
  onMudar: (aberto: boolean) => void
}) {
  return (
    <details
      open={aberto}
      // ⚠️ O navegador avisa `toggle` também quando foi o React que fechou o grupo (outro abriu).
      // Sem descartar esse eco, ele voltava como "a criança fechou" e desfazia o clique.
      onToggle={(evento) => {
        const agora = evento.currentTarget.open
        if (agora !== aberto) onMudar(agora)
      }}
      className="kz-menu__grupo"
    >
      <ItemDoMenu
        como="summary"
        icone={item.icon}
        cor={item.cor}
        lado={<ChevronDown strokeWidth={2.6} aria-hidden />}
      >
        {item.label}
      </ItemDoMenu>
      <ul className="kz-menu__dentro">
        {filhos.map(({ href, label }) => (
          <li key={href}>
            <ItemDoMenu
              como={Link}
              href={href}
              prefetch={false}
              atual={isNavActive(pathname, href)}
            >
              {label}
            </ItemDoMenu>
          </li>
        ))}
      </ul>
    </details>
  )
}

/**
 * O menu do lado, o mesmo nas sete faixas: mudam os lugares e o tamanho. Do Arquiteto em diante os
 * números da semana ficam no pé; nas outras faixas eles moram no Início.
 *
 * ⚠️ Nenhum link faz `prefetch`: todos ficam sempre à vista, toda rota vai ao gateway, e o prefetch
 * do Next disparava umas sete requisições pesadas a cada página numa réplica só (502).
 */
export function MenuLateral({
  conta,
  tools = null,
  arquipelagoLiberado = false,
  walls = null,
}: {
  conta: ContaDoMenu
  /** As ferramentas que a criança pode abrir. `null` (dado indisponível) mostra todas. */
  tools?: FerramentaDoCriar[] | null
  arquipelagoLiberado?: boolean
  /** Os murais da criança; `null` (a leitura falhou ou não há perfil) mostra o menu de sempre. */
  walls?: NavWalls | null
}) {
  const { faixa } = conta
  const { pathname, recolhido, doLadoDesde } = useMenuDaPagina(faixa === 'faisca')
  // Um grupo aberto por vez: o da página, até a criança escolher outro. Navegar volta ao da página.
  const [escolhido, setEscolhido] = useState<string | null>()
  // biome-ignore lint/correctness/useExhaustiveDependencies: só a página nova desfaz a escolha
  useEffect(() => setEscolhido(undefined), [pathname])
  const atual = menuPath(pathname, faixa)
  const aberto = openGroupFor(atual, escolhido)
  return (
    <aside
      id="kids-app-sidebar"
      data-band={faixa ?? undefined}
      // Recolhido ele fica inerte: só a opacidade deixava o Tab passear por links invisíveis.
      inert={recolhido}
      aria-hidden={recolhido}
      className={cn(
        'kids-menu kz-menu kz-lateral',
        doLadoDesde === 'lg' ? 'lg:block' : 'md:block',
        recolhido && 'kz-lateral--recolhido',
      )}
    >
      <div className="kz-lateral__miolo">
        <Link href="/" aria-label="Início" prefetch={false} className="kz-lateral__logo">
          <LogoDoMenu faixa={faixa} />
        </Link>
        <nav aria-label="Navegação principal" className="kz-menu__lista kz-lateral__lista">
          {platformNavItems(faixa, walls).map((item) => {
            const filhos = visibleChildren(item, tools, walls)
            return filhos.length ? (
              <GrupoDoMenu
                key={item.href}
                item={item}
                filhos={filhos}
                pathname={atual}
                aberto={aberto === item.href}
                onMudar={(abriu) => setEscolhido(abriu ? item.href : null)}
              />
            ) : (
              <Lugar key={item.href} item={item} pathname={atual} />
            )
          })}
        </nav>
        <div className="kz-menu__lista">
          {!faixa || desde(faixa, 'arquiteto') ? (
            <Numeros dados={conta.gamification} no="menu" />
          ) : null}
          {arquipelagoLiberado && ARQUIPELAGO ? (
            <Lugar item={ARQUIPELAGO} pathname={pathname} />
          ) : null}
          <AtalhoDaAjuda no="menu" pathname={pathname} faixa={faixa} />
          <AtalhoDosRecados no="menu" pathname={pathname} />
          <MenuDaConta no="menu" {...conta} />
        </div>
      </div>
    </aside>
  )
}
