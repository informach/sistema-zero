import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { type MuralOrigin, muralOrigins } from '@sistemazero/member-shell/components/mural-origin'
import type { StudioRemixCapability } from '@sistemazero/member-shell/lib/studio-tier'
import { Plus, Trophy } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { PageBody } from '@/components/community/page'
import { BOTAO_DA_PARTE, CabecalhoComunidade } from '@/components/familia/comunidade-tabs'
import { JogosDosAdultos, MuralAudienceSwitch } from '@/components/familia/criar/family-showcase'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { HubRead } from '@/lib/home-data'
import type { HubThreadView } from '@/lib/types'
import { SpaceViewClient } from './space-view-client'

/**
 * As telas do Mural da Comunidade (Mesa da família, lote 5, prancha Mural), montadas pela página
 * (`comunidade/mural/page.tsx`) e pela prova (`tests/mesa-comunidade-browser.mjs`).
 */

const LEAD =
  'Jogue uma criação, conte o que descobriu ou faça a sua versão no Estúdio quando o jogo permitir. Para publicar um jogo seu, use Compartilhar no Estúdio.'

/** O cabeçalho com "Publicar um jogo meu" (pelo Compartilhar do Estúdio; sem ele, o Criar explica). */
export function CabecalhoDoMural({
  locked,
  visitor,
  studioReady,
}: {
  locked: boolean
  visitor: boolean
  studioReady: boolean
}) {
  return (
    <CabecalhoComunidade
      atual="mural"
      kicker="Mural dos Criadores"
      lead={
        locked
          ? 'Confira o acesso ao Mural de adultos.'
          : visitor
            ? 'Descubra os jogos publicados por adultos e pela equipe. Jogue no navegador.'
            : studioReady
              ? LEAD
              : 'Jogue no navegador e conte ao autor o que mais chamou sua atenção.'
      }
      actions={
        // O visitante não publica: o recado da lista (`ReadOnlyNote`) já leva à continuidade.
        locked || visitor || !studioReady ? undefined : (
          <Link href={FAMILIA_ROUTES.estudio} prefetch={false} className={BOTAO_DA_PARTE}>
            <Plus aria-hidden />
            Publicar um jogo meu
          </Link>
        )
      }
    />
  )
}

/** "Ver o Tema do mês": o link discreto ao lado dos filtros. */
function VerOTema() {
  return (
    <Link
      href={FAMILIA_ROUTES.temaDoMes}
      prefetch={false}
      className="-my-3 ml-1 inline-block py-3 font-bold text-(--parte-comunidade) text-[0.9375rem]"
    >
      Ver o Tema do mês
    </Link>
  )
}

/**
 * "De adultos": o seletor, Novidades, Mais jogados e o tema do mês, e a grade do Mural adulto
 * (`SpaceViewClient`, lida no navegador, com a conversa de cada jogo no lugar da grade).
 */
export function MuralDosAdultos({
  viewerId,
  origin = 'all',
  sort,
  challenge,
  challengeKey,
  capability,
}: {
  viewerId: string
  origin?: MuralOrigin
  sort: 'recent' | 'plays'
  challenge: { key: string; title: string } | null
  challengeKey: string | null
  capability: StudioRemixCapability | null
}) {
  function gamesHref(next: MuralOrigin, order: string, theme: boolean) {
    const query = new URLSearchParams()
    if (order === 'plays') query.set('ordem', 'plays')
    if (theme) query.set('desafio', '1')
    if (next !== 'all') query.set('autoria', next)
    return query.size ? `${FAMILIA_ROUTES.mural}?${query}` : FAMILIA_ROUTES.mural
  }
  return (
    <PageBody className="gap-6 pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MuralAudienceSwitch current="adultos" />
        <nav aria-label="Filtros do Mural" className="flex flex-wrap items-center gap-2">
          <Link
            href={gamesHref(origin, 'recent', false)}
            prefetch={false}
            scroll={false}
            aria-current={!challengeKey && sort === 'recent' ? 'page' : undefined}
            className="sz-filtro min-h-11 text-[0.85rem]"
          >
            Novidades
          </Link>
          <Link
            href={gamesHref(origin, 'plays', false)}
            prefetch={false}
            scroll={false}
            aria-current={!challengeKey && sort === 'plays' ? 'page' : undefined}
            className="sz-filtro min-h-11 text-[0.85rem]"
          >
            Mais jogados
          </Link>
          {challenge ? (
            <Link
              href={gamesHref(origin, 'recent', true)}
              prefetch={false}
              scroll={false}
              aria-current={challengeKey ? 'page' : undefined}
              className="sz-filtro min-h-11 text-[0.85rem]"
            >
              <Trophy aria-hidden />
              Tema: {challenge.title}
            </Link>
          ) : null}
          <VerOTema />
        </nav>
      </div>
      <nav aria-label="Autoria dos jogos" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[0.85rem] font-semibold text-muted-foreground max-sm:sr-only">
          Quem criou
        </span>
        {muralOrigins.map(({ value, label }) => (
          <Link
            key={value}
            prefetch={false}
            scroll={false}
            className="sz-filtro min-h-11 text-[0.85rem] max-sm:px-3"
            aria-current={origin === value ? 'page' : undefined}
            href={gamesHref(value, sort, Boolean(challengeKey))}
          >
            {label}
          </Link>
        ))}
      </nav>
      <SpaceViewClient
        key={`${viewerId}:${origin}:${sort}:${challengeKey ?? 'all'}`}
        showcaseFilter={{ sort, challengeKey, ...(origin !== 'all' ? { origin } : {}) }}
        slug={CREATOR_SHOWCASE_SLUGS.adult}
        viewerId={viewerId}
        showcase
        remixCapability={capability}
      />
    </PageBody>
  )
}

/**
 * "Da minha família": o seletor, os jogos da casa (`children`: o feed com o filtro por pessoa e o
 * aviso das autorizações) e "De adultos da comunidade" embaixo.
 */
export function MuralDaCasa({
  adultos,
  children,
}: {
  adultos: HubRead<readonly HubThreadView[]>
  children: ReactNode
}) {
  return (
    <PageBody className="gap-8 pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MuralAudienceSwitch current="familia" />
        <VerOTema />
      </div>
      {children}
      <JogosDosAdultos adultos={adultos} />
    </PageBody>
  )
}
