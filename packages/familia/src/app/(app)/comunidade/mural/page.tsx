import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { parentSessionOf } from '@sistemazero/member-shell/lib/parent-session'
import { pythonRemixCapabilities } from '@sistemazero/member-shell/lib/studio-python-remix'
import type { StudioRemixCapability } from '@sistemazero/member-shell/lib/studio-tier'
import {
  CabecalhoDoMural,
  MuralDaCasa,
  MuralDosAdultos,
} from '@/components/familia/community/mural-telas'
import {
  AvisoDoMural,
  FamilyShowcase,
  readMuralAudience,
} from '@/components/familia/criar/family-showcase'
import {
  FamilyMuralSessionBoundary,
  FamilyShowcaseFeed,
} from '@/components/familia/criar/family-showcase-feed'
import { readFamilyShowcase } from '@/lib/family-showcase'
import { muralVisitor } from '@/lib/mural-visitor'
import { readMuralDaFamilia } from '@/server/comunidade'
import { getCreativeToolsState } from '@/server/creative-tools'
import { kidsBaseUrl } from '@/server/kids-url'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Mural · Comunidade' }

/** O que o Estúdio deixa a pessoa remixar (o "Fazer a minha versão"); `null` sem o Estúdio. */
async function lerRemix() {
  const [state, python, space] = await Promise.all([
    getCreativeToolsState(),
    shell.members
      .studioFreeOptionsReadonly()
      .then((response) => (response.status === 200 ? pythonRemixCapabilities(response.body) : []))
      .catch(() => []),
    // Visitante (20/10/2026): o hub devolve `canInteract: false` para a chave de visitante do
    // Mural, que deixa ver e jogar mas recusa publicar, comentar e reagir.
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
  ])
  const studioReady = state.kind === 'ready' && state.studioAvailable
  const capability: StudioRemixCapability | null =
    state.kind === 'ready' && state.studioAvailable
      ? {
          pro: state.tier.pro,
          javascript: state.showJavaScriptCreation,
          allowedExtensions: state.tier.allowedExtensions,
          python,
        }
      : null
  return {
    capability,
    studioReady,
    // Só esconde o "Publicar" quando o hub DIZ que é visitante ou fechado: com o hub fora, a
    // página segue como sempre foi e quem decide no clique é o próprio hub (403).
    locked: space?.status === 200 && space.body?.locked === true,
    visitor: muralVisitor(space),
  }
}

/**
 * O Mural da Comunidade (Mesa da família, lote 5, prancha Mural): "De adultos | Da minha família".
 * Nos adultos, Novidades, Mais jogados e o tema do mês sobre a grade do Mural; na família
 * (`?aba=familia`), os jogos da casa com o filtro por pessoa (`?pessoa=`), o aviso das
 * autorizações com o pedido esperando e "De adultos da comunidade" embaixo.
 */
export default async function AdultShowcasePage({
  searchParams,
}: {
  searchParams: Promise<{
    autoria?: string
    desafio?: string
    ordem?: string
    aba?: string
    pessoa?: string
  }>
}) {
  const query = await searchParams
  const audience = readMuralAudience(query.aba)
  const [session, remix] = await Promise.all([getSession(), lerRemix()])
  const header = (
    <CabecalhoDoMural
      locked={remix.locked}
      visitor={remix.visitor}
      studioReady={remix.studioReady}
    />
  )
  if (audience === 'familia')
    return (
      <>
        {header}
        <FamilyMural
          viewerId={session?.id ?? null}
          pessoa={typeof query.pessoa === 'string' ? query.pessoa : null}
          capability={remix.locked || remix.visitor ? null : remix.capability}
        />
      </>
    )
  const challengeResult = await shell.members.getChallengeReadonly().catch(() => null)
  const challenge =
    challengeResult?.status === 200 && challengeResult.body?.audience === 'adult'
      ? challengeResult.body.challenge
      : null
  return (
    <>
      {header}
      <MuralDosAdultos
        origin={query.autoria === 'team' || query.autoria === 'community' ? query.autoria : 'all'}
        viewerId={session?.id ?? ''}
        sort={query.ordem === 'plays' ? 'plays' : 'recent'}
        challenge={challenge ? { key: challenge.key, title: challenge.title } : null}
        challengeKey={query.desafio === '1' ? (challenge?.key ?? null) : null}
        capability={remix.capability}
      />
    </>
  )
}

/**
 * "Da minha família": só leitura, pelo Hub, que pede ao Auth quem é da família agora. Os jogos já
 * publicados não mudam de visibilidade: a aba só junta os da família num lugar que as outras
 * famílias não veem.
 */
async function FamilyMural({
  viewerId,
  pessoa,
  capability,
}: {
  viewerId: string | null
  pessoa: string | null
  capability: StudioRemixCapability | null
}) {
  const parent = parentSessionOf(await getSession())
  const regular = parent?.carrier === 'regular' ? parent : null
  const [response, extras] = await Promise.all([
    regular ? shell.hub.familyShowcaseReadonly().catch(() => null) : null,
    readMuralDaFamilia(viewerId),
  ])
  const state = readFamilyShowcase(response)
  const kidsBase = kidsBaseUrl()?.toString() ?? null
  const rodape = <AvisoDoMural pedidos={extras.pedidos} />
  return (
    <>
      {regular ? <FamilyMuralSessionBoundary /> : null}
      <MuralDaCasa adultos={extras.adultos}>
        {regular ? (
          <FamilyShowcaseFeed
            initialState={state}
            viewerId={regular.userId}
            sessionId={regular.sessionId}
            kidsBase={kidsBase}
            criancas={extras.criancas}
            pessoa={pessoa}
            remix={{ viewerId: regular.userId, capability }}
            rodape={rodape}
          />
        ) : (
          <FamilyShowcase
            state={state}
            kidsBase={kidsBase}
            criancas={extras.criancas}
            pessoa={pessoa}
            rodape={rodape}
          />
        )}
      </MuralDaCasa>
    </>
  )
}
