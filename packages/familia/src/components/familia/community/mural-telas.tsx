import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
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
  'Jogos publicados por adultos da comunidade e pela sua família. Jogue, comente e faça a sua versão no Estúdio.'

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
            ? 'Jogos prontos da comunidade e da sua família. Jogue no navegador.'
            : LEAD
      }
      actions={
        // O visitante não publica: o recado da lista (`ReadOnlyNote`) já leva à continuidade.
        locked || visitor ? undefined : (
          <Link
            href={studioReady ? FAMILIA_ROUTES.estudio : FAMILIA_ROUTES.criar}
            prefetch={false}
            className={BOTAO_DA_PARTE}
          >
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
  sort,
  challenge,
  challengeKey,
  capability,
}: {
  viewerId: string
  sort: 'recent' | 'plays'
  challenge: { key: string; title: string } | null
  challengeKey: string | null
  capability: StudioRemixCapability | null
}) {
  return (
    <PageBody className="gap-6 pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MuralAudienceSwitch current="adultos" />
        <nav aria-label="Filtros do Mural" className="flex flex-wrap items-center gap-2">
          <Link
            href={FAMILIA_ROUTES.mural}
            prefetch={false}
            scroll={false}
            aria-current={!challengeKey && sort === 'recent' ? 'page' : undefined}
            className="sz-filtro min-h-11 text-[0.85rem]"
          >
            Novidades
          </Link>
          <Link
            href={`${FAMILIA_ROUTES.mural}?ordem=plays`}
            prefetch={false}
            scroll={false}
            aria-current={!challengeKey && sort === 'plays' ? 'page' : undefined}
            className="sz-filtro min-h-11 text-[0.85rem]"
          >
            Mais jogados
          </Link>
          {challenge ? (
            <Link
              href={`${FAMILIA_ROUTES.mural}?desafio=1`}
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
      <SpaceViewClient
        key={`${viewerId}:${sort}:${challengeKey ?? 'all'}`}
        showcaseFilter={{ sort, challengeKey }}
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
