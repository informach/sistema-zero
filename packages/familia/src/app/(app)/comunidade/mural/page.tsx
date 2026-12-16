import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { pythonRemixCapabilities } from '@sistemazero/member-shell/lib/studio-python-remix'
import { MessageCircle, Plus, Trophy } from 'lucide-react'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { SpaceViewClient } from '@/components/familia/community/space-view-client'
import { ComunidadeTabs } from '@/components/familia/comunidade-tabs'
import {
  FamilyShowcase,
  MuralAudienceSwitch,
  readMuralAudience,
} from '@/components/familia/criar/family-showcase'
import {
  FamilyMuralSessionBoundary,
  FamilyShowcaseFeed,
} from '@/components/familia/criar/family-showcase-feed'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readFamilyShowcase } from '@/lib/family-showcase'
import { muralVisitor } from '@/lib/mural-visitor'
import { getCreativeToolsState } from '@/server/creative-tools'
import { kidsBaseUrl } from '@/server/kids-url'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

const filterClass = (active: boolean) =>
  cn(
    'inline-flex min-h-[2.4rem] items-center gap-2 rounded-full px-4 font-bold text-[0.9rem] no-underline transition-colors',
    active
      ? 'bg-primary text-primary-foreground'
      : 'border-2 border-border bg-card text-foreground hover:bg-muted',
  )

export default async function AdultShowcasePage({
  searchParams,
}: {
  searchParams: Promise<{ desafio?: string; ordem?: string; aba?: string }>
}) {
  const audience = readMuralAudience((await searchParams).aba)
  if (audience === 'familia') return <FamilyMuralPage />
  const [session, state, query, challengeResult, python, space] = await Promise.all([
    getSession(),
    getCreativeToolsState(),
    searchParams,
    shell.members.getChallengeReadonly().catch(() => null),
    shell.members
      .studioFreeOptionsReadonly()
      .then((response) => (response.status === 200 ? pythonRemixCapabilities(response.body) : []))
      .catch(() => []),
    // Visitante (20/10/2026): o hub devolve `canInteract: false` para a chave de visitante do
    // Mural, que deixa ver e jogar mas recusa publicar, comentar e reagir.
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
  ])
  // Só esconde o "Publicar" quando o hub DIZ que é visitante: com o hub fora, a página segue como
  // sempre foi e quem decide no clique é o próprio hub (403).
  const locked = space?.status === 200 && space.body?.locked === true
  const visitor = muralVisitor(space)
  const challenge =
    challengeResult?.status === 200 && challengeResult.body?.audience === 'adult'
      ? challengeResult.body.challenge
      : null
  const challengeKey = query.desafio === '1' ? (challenge?.key ?? null) : null
  const sort = query.ordem === 'plays' ? 'plays' : 'recent'
  const studioReady = state.kind === 'ready' && state.studioAvailable
  return (
    <>
      <PageBand
        tone="comunidade"
        icon={MessageCircle}
        kicker="Mural dos Criadores"
        title="Comunidade"
        lead={
          locked
            ? 'Confira o acesso ao Mural de adultos.'
            : visitor
              ? 'Jogos prontos da comunidade. Jogue no navegador.'
              : 'Jogos prontos da comunidade. Jogue no navegador, comente e faça a sua versão no Estúdio.'
        }
        actions={
          // Publicar é pelo Compartilhar do Estúdio; sem ele liberado, o Criar explica o porquê.
          // O visitante não publica: o recado da lista (`ReadOnlyNote`) já leva à continuidade.
          locked || visitor ? undefined : (
            <Link
              href={studioReady ? '/estudio' : FAMILIA_ROUTES.criar}
              prefetch={false}
              className="sz-btn"
            >
              <Plus aria-hidden />
              Publicar um jogo meu
            </Link>
          )
        }
      >
        <ComunidadeTabs current="mural" />
        <MuralAudienceSwitch current="adultos" />
        <nav aria-label="Filtros do Mural" className="mt-2 flex flex-wrap items-center gap-2">
          <Link
            href={FAMILIA_ROUTES.mural}
            prefetch={false}
            aria-current={!challengeKey && sort === 'recent' ? 'page' : undefined}
            className={filterClass(!challengeKey && sort === 'recent')}
          >
            Novidades
          </Link>
          <Link
            href={`${FAMILIA_ROUTES.mural}?ordem=plays`}
            prefetch={false}
            aria-current={!challengeKey && sort === 'plays' ? 'page' : undefined}
            className={filterClass(!challengeKey && sort === 'plays')}
          >
            Mais jogados
          </Link>
          {challenge ? (
            <Link
              href={`${FAMILIA_ROUTES.mural}?desafio=1`}
              prefetch={false}
              aria-current={challengeKey ? 'page' : undefined}
              className={filterClass(Boolean(challengeKey))}
            >
              <Trophy aria-hidden className="size-[1.1rem]" />
              Tema: {challenge.title}
            </Link>
          ) : null}
          <Link
            href="/desafios"
            prefetch={false}
            className="sz-link ml-1 inline-flex min-h-[2.4rem] items-center text-[0.9rem]"
          >
            Ver o Tema do mês
          </Link>
        </nav>
      </PageBand>
      <PageBody className="gap-8 pt-9">
        <SpaceViewClient
          key={`${session?.id}:${sort}:${challengeKey ?? 'all'}`}
          showcaseFilter={{ sort, challengeKey }}
          slug={CREATOR_SHOWCASE_SLUGS.adult}
          viewerId={session?.id ?? ''}
          showcase
          remixCapability={
            state.kind === 'ready' && state.studioAvailable
              ? {
                  pro: state.tier.pro,
                  javascript: state.showJavaScriptCreation,
                  allowedExtensions: state.tier.allowedExtensions,
                  python,
                }
              : null
          }
        />
      </PageBody>
    </>
  )
}

/**
 * "Da minha família" (proposta Família, tela "Criar jogos: Mural"): só leitura, pelo Hub, que pede
 * ao Auth quem é da família agora. Os jogos já publicados não mudam de visibilidade: a aba só
 * junta os da família num lugar que os outros pais não veem.
 */
async function FamilyMuralPage() {
  const parent = parentSessionOf(await getSession())
  const regular = parent?.carrier === 'regular' ? parent : null
  const response = regular ? await shell.hub.familyShowcaseReadonly().catch(() => null) : null
  const state = readFamilyShowcase(response)
  return (
    <>
      {regular ? <FamilyMuralSessionBoundary /> : null}
      <PageBand
        tone="comunidade"
        icon={MessageCircle}
        kicker="Mural dos Criadores"
        title="Comunidade"
        lead="As criações da sua família reunidas num só lugar."
      >
        <ComunidadeTabs current="mural" />
        <MuralAudienceSwitch current="familia" />
      </PageBand>
      <PageBody className="gap-8 pt-9">
        {regular ? (
          <FamilyShowcaseFeed
            initialState={state}
            viewerId={regular.userId}
            sessionId={regular.sessionId}
            kidsBase={kidsBaseUrl()?.toString() ?? null}
          />
        ) : (
          <FamilyShowcase state={state} kidsBase={kidsBaseUrl()?.toString() ?? null} />
        )}
      </PageBody>
    </>
  )
}
