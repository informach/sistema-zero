import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import type { NativeCourseCollectionView } from '@sistemazero/member-shell/lib/types'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArquitetoAprender } from '@/components/kids/arquiteto/arquiteto-aprender'
import {
  areaColor,
  BandChip,
  Cap,
  LooseItemRow,
  ReviewTrackRow,
  Thumb,
  TrackCard,
  TrackProgressBar,
} from '@/components/kids/band-tracks/track-parts'
import { CourseCard } from '@/components/kids/course-card'
import { ExploradorLadoAprender } from '@/components/kids/explorador/explorador-aprender'
import { ConstrutorTopo, ExploradorNumeros } from '@/components/kids/explorador/explorador-parts'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { FaiscaTrilha } from '@/components/kids/faisca/faisca-trilha'
import { AprenderDaFaixa } from '@/components/kids/faixa/aprender-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import {
  areaName,
  bandName,
  challengeGroups,
  mainTrack,
  trackAction,
  trackProgressLine,
} from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { rankingShownFor } from '@/lib/gamification-label'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getMissionsReadonly,
} from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U1, prancha "Trilhas da faixa"): a trilha principal da faixa, as outras trilhas
 * dela, os desafios que vêm da faixa seguinte, o que é para todas as idades e as trilhas das faixas
 * anteriores ("para relembrar"). O que aparece é decidido no Members.
 */
export default async function TrilhasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const [view, catalog, platform, collection, preferences] = await Promise.all([
    bandTracksReadonly(),
    ageBandsReadonly(),
    getKidsPlatformContext(),
    shell.gateway
      .gatewayFetchReadonly<NativeCourseCollectionView>('/members/courses', {
        timeoutMs: 1500,
        query: { audience: 'kids' },
      })
      .catch(() => null),
    getPlatformPreferences(),
  ])
  if (!view) throw new Error('Não foi possível abrir as trilhas agora. Tente de novo.')
  // A Faísca, o Explorador e o Construtor veem a trilha principal direto em caminho (propostas
  // visuais de 11/12/2026, pranchas P3). O Explorador e o Construtor trazem ainda a coluna do dia e
  // os números no topo; o Construtor, os passos de aprender da faixa no banner.
  const visual = bandVisual(platform.presentationBand)
  const faisca = visual !== null
  const construtor = jeitoDeProjeto(visual)
  // `explorador` aqui é "tem a coluna do dia": o Explorador e o Construtor.
  const explorador = visual === 'explorador' || construtor
  const arquiteto = bandTheme(platform.presentationBand) === 'arquiteto'
  const [gamification, missions, league] =
    explorador || arquiteto
      ? await Promise.all([
          getGamificationReadonly({ withRanking: true }).catch(() => null),
          explorador ? getMissionsReadonly().catch(() => null) : null,
          explorador ? getLeagueReadonly().catch(() => null) : null,
        ])
      : [null, null, null]
  const g = gamification?.status === 200 ? gamification.body : null
  const band = view.band.band
  const main = mainTrack(view)
  const others = [...view.official.filter((track) => track.id !== main?.id), ...view.free]
  const challenges = challengeGroups(view)
  const reviewBands = [...new Set(view.review.flatMap((track) => track.ageBand ?? []))]
  const courseSlugs = new Set(
    [...view.official, ...view.free, ...view.review]
      .flatMap((track) => track.items)
      .concat([...view.allAges, ...(view.challenges?.items ?? [])])
      .flatMap((item) => (item.slug ? [item.slug] : [])),
  )
  const extraCourses =
    collection?.status === 200 && collection.body?.viewMode === 'study'
      ? collection.body.courses.filter((course) => !courseSlugs.has(course.courseSlug))
      : []
  const numeros = g ? (
    <ExploradorNumeros
      dias={g.streak.current}
      moedas={g.coins?.unlimited ? null : (g.coins?.balance ?? null)}
      xp={g.xp}
      mostrarDias={parentShowsStreak(g)}
    />
  ) : null
  const guia = kidsLearningGuidance(platform.presentationBand)
  const restante = (
    <>
      {view.allAges.length > 0 || (view.review.length > 0 && !(explorador && main)) ? (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21.25rem),1fr))]">
          {view.allAges.length > 0 ? (
            <section aria-labelledby="todas-as-idades" className="kids-carta flex flex-col p-7">
              <h2 id="todas-as-idades" className="sz-display mb-2 text-[1.375rem]">
                Para todas as idades
              </h2>
              {view.allAges.map((item) => (
                <LooseItemRow key={`${item.kind}:${item.id}`} item={item} />
              ))}
            </section>
          ) : null}
          {view.review.length > 0 && !(explorador && main) ? (
            <section aria-labelledby="relembrar" className="kids-carta flex flex-col p-7">
              <h2 id="relembrar" className="sz-display text-[1.375rem]">
                Para relembrar
              </h2>
              <p className="m-0 mb-2 text-muted-foreground text-sm">
                Trilhas{' '}
                {reviewBands.length === 1 && reviewBands[0]
                  ? `da faixa ${bandName(reviewBands[0], catalog)}`
                  : 'das faixas anteriores'}
                . Abertas para rever quando quiser.
              </p>
              {view.review.map((track) => (
                <ReviewTrackRow key={track.id} track={track} catalog={catalog} />
              ))}
            </section>
          ) : null}
        </div>
      ) : null}

      {collection === null || collection.status !== 200 ? (
        <p role="status">
          Não conseguimos consultar os cursos fora das trilhas. Tente abrir Aprender novamente.
        </p>
      ) : null}
      {extraCourses.length ? (
        <section aria-labelledby="cursos-disponiveis" className="flex flex-col gap-4">
          <h2 id="cursos-disponiveis" className="sz-display text-2xl">
            Outros cursos disponíveis
          </h2>
          <p>Seus cursos continuam acessíveis mesmo quando não fazem parte de uma trilha.</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {extraCourses.map((course) => (
              <CourseCard key={course.courseSlug} course={course} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
  if (arquiteto)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
        <ArquitetoAprender
          view={view}
          catalog={catalog}
          bandName={bandName('arquiteto', catalog)}
          gamification={g ?? null}
        >
          {restante}
        </ArquitetoAprender>
      </KidsBand>
    )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      {construtor ? (
        <ConstrutorTopo titulo="Aprender" frase={guia.title} extra={numeros} />
      ) : faisca ? (
        <FaiscaCabecalho
          titulo="Aprender"
          fala={['Aprender', main ? `Sua trilha: ${main.name}.` : 'Escolha uma trilha.']}
          extra={explorador ? numeros : <FaiscaApoios />}
        />
      ) : null}
      {faisca && main ? (
        <FaiscaTrilha
          key={`${session.id}:${main.id}`}
          track={main}
          viewerId={session.id}
          initialView={preferences?.trackView}
          readOnly={isReadonlyImpersonation(session)}
          compacta={explorador}
          passos={construtor ? guia.steps : undefined}
          inventor={visual === 'inventor'}
          rotulo={
            explorador && band
              ? `${areaName(main.areaSlug, catalog) ?? 'Sua trilha'} · ${bandName(band, catalog)}`
              : 'Sua trilha'
          }
          lado={
            explorador ? (
              <ExploradorLadoAprender
                view={view}
                catalog={catalog}
                missoes={missions?.status === 200 ? (missions.body?.daily ?? []) : []}
                liga={league?.status === 200 ? league.body : null}
                rankingShown={rankingShownFor(g)}
                outras={construtor ? others : undefined}
              />
            ) : undefined
          }
        />
      ) : null}
      <header className={faisca ? 'hidden' : 'flex flex-wrap items-start justify-between gap-4'}>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="sz-display text-[2.75rem] leading-none">Aprender</h1>
          <p className="m-0 text-[1.1875rem] text-muted-foreground">
            {band
              ? `Trilhas da faixa ${bandName(band, catalog)}, com cursos e atividades. Escolha e vá no seu ritmo.`
              : 'Trilhas com cursos e atividades. Escolha e vá no seu ritmo.'}
          </p>
        </div>
        {band ? <BandChip band={band} catalog={catalog} large /> : null}
      </header>

      {!band ? (
        <p
          role="status"
          className={
            faisca ? 'fx-carta-plana p-5 font-bold' : 'm-0 rounded-2xl bg-white px-5 py-4 font-bold'
          }
        >
          Não conseguimos identificar a faixa deste perfil. As propostas já disponíveis continuam
          aqui. Você pode pedir ajuda à equipe para conferir o cadastro.
        </p>
      ) : null}

      {faisca ? null : <LearningOrientation band={platform.presentationBand} />}
      {main && !faisca ? (
        <Link
          href={`/trilhas/${main.id}`}
          className="kids-carta flex flex-wrap items-center gap-6 p-6"
        >
          <Thumb
            color={areaColor(main.areaSlug)}
            label={areaName(main.areaSlug, catalog) ?? main.name}
            className="h-[9.375rem] w-[16.25rem]"
          />
          <span className="flex min-w-0 flex-[1_1_20rem] flex-col gap-2">
            <Cap>Sua trilha principal</Cap>
            <span className="sz-display text-[1.875rem] leading-tight">{main.name}</span>
            <span className="text-muted-foreground">
              {main.objective} {main.total} {main.total === 1 ? 'aventura' : 'aventuras'}.
            </span>
            {main.done > 0 ? (
              <TrackProgressBar done={main.done} total={main.total} className="max-w-[26rem]" />
            ) : null}
            <span className="text-muted-foreground text-sm">
              {main.done > 0 ? trackProgressLine(main) : 'Veja a proposta e escolha uma etapa.'}
            </span>
          </span>
          <span className="sz-btn-gradient min-h-14 px-6 text-lg">{trackAction(main)}</span>
        </Link>
      ) : null}

      {visual ? (
        // O Aprender abaixo da trilha principal, no jeito da faixa (redesenho por faixa, 11/12/2026).
        <AprenderDaFaixa
          visual={visual}
          view={view}
          catalog={catalog}
          outras={construtor && main ? [] : main ? others : [...view.official, ...view.free]}
          semTrilhaPrincipal={!main}
          ladoMostraExtras={explorador && Boolean(main)}
          cursos={extraCourses}
          cursosFalharam={collection === null || collection.status !== 200}
        />
      ) : (
        <>
          {others.length > 0 && !(construtor && main) ? (
            <section aria-labelledby="mais-trilhas" className="flex flex-col gap-3.5">
              <h2 id="mais-trilhas" className="sz-display text-[1.375rem]">
                {main ? 'Mais trilhas da sua faixa' : 'Trilhas'}
              </h2>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,16.25rem),1fr))]">
                {others.map((track) => (
                  <TrackCard key={track.id} track={track} catalog={catalog} />
                ))}
              </div>
            </section>
          ) : null}

          {challenges.length > 0 && !(explorador && main) ? (
            <section
              aria-labelledby="desafios"
              className="flex flex-col gap-3 rounded-3xl border-2 border-[#c98c00] border-dashed bg-[#fffaf0] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="desafios" className="sz-display text-[1.375rem]">
                  Desafios para quem quer ir além
                </h2>
                <span className="rounded-full bg-(--sz-kids-amarelo) px-3 py-0.5 font-extrabold text-sm">
                  Faz quando quiser
                </span>
              </div>
              <p className="m-0 text-muted-foreground">
                Uma seleção de outra faixa para experimentar quando quiser. Pode tentar, pedir
                ajuda, parar e voltar depois.
              </p>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21.25rem),1fr))]">
                {challenges.map((group) => (
                  <Link
                    key={group.trackId}
                    href={`/trilhas/desafio?trilha=${group.trackId}`}
                    className="kids-carta flex flex-col gap-3 border-[#c98c00]! bg-[#fffaf0]! p-6"
                  >
                    <span className="font-extrabold text-[1.1875rem]">
                      Desafio · {areaName(group.areaSlug, catalog) ?? group.trackName}
                    </span>
                    <span className="text-muted-foreground text-sm">
                      {group.items.length === 1 ? '1 desafio' : `${group.items.length} desafios`} ·{' '}
                      {group.items.map((item) => item.title).join(' e ')}
                    </span>
                    <span className="kids-3d kids-3d--sol inline-flex min-h-[2.375rem] w-fit items-center rounded-full bg-(--sz-kids-amarelo) px-3.5 font-extrabold text-sm">
                      {group.items.length === 1 ? 'Ver desafio' : 'Ver desafios'}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {view.allAges.length > 0 || (view.review.length > 0 && !(explorador && main)) ? (
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,21.25rem),1fr))]">
              {view.allAges.length > 0 ? (
                <section aria-labelledby="todas-as-idades" className="kids-carta flex flex-col p-7">
                  <h2 id="todas-as-idades" className="sz-display mb-2 text-[1.375rem]">
                    Para todas as idades
                  </h2>
                  {view.allAges.map((item) => (
                    <LooseItemRow key={`${item.kind}:${item.id}`} item={item} />
                  ))}
                </section>
              ) : null}
              {view.review.length > 0 && !(explorador && main) ? (
                <section aria-labelledby="relembrar" className="kids-carta flex flex-col p-7">
                  <h2 id="relembrar" className="sz-display text-[1.375rem]">
                    Para relembrar
                  </h2>
                  <p className="m-0 mb-2 text-muted-foreground text-sm">
                    Trilhas{' '}
                    {reviewBands.length === 1 && reviewBands[0]
                      ? `da faixa ${bandName(reviewBands[0], catalog)}`
                      : 'das faixas anteriores'}
                    . Abertas para rever quando quiser.
                  </p>
                  {view.review.map((track) => (
                    <ReviewTrackRow key={track.id} track={track} catalog={catalog} />
                  ))}
                </section>
              ) : null}
            </div>
          ) : null}

          {collection === null || collection.status !== 200 ? (
            <p role="status">
              Não conseguimos consultar os cursos fora das trilhas. Tente abrir Aprender novamente.
            </p>
          ) : null}
          {extraCourses.length ? (
            <section aria-labelledby="cursos-disponiveis" className="flex flex-col gap-4">
              <h2 id="cursos-disponiveis" className="sz-display text-2xl">
                Outros cursos disponíveis
              </h2>
              <p>Seus cursos continuam acessíveis mesmo quando não fazem parte de uma trilha.</p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {extraCourses.map((course) => (
                  <CourseCard key={course.courseSlug} course={course} />
                ))}
              </div>
            </section>
          ) : null}
          <section
            aria-labelledby="explorar-atividades"
            className="kids-carta flex flex-col gap-3 p-6"
          >
            <h2 id="explorar-atividades" className="sz-display text-[1.375rem]">
              Explorar atividades
            </h2>
            <p className="m-0 text-muted-foreground">
              Abra uma biblioteca, escolha uma atividade ou retome o que já começou.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/bibliotecas" className="sz-btn-gradient min-h-11 px-5">
                Ver minhas bibliotecas
              </Link>
              <Link href="/atividades" className="sz-btn-gradient sz-btn-contorno min-h-11 px-5">
                Para fazer e continuar
              </Link>
            </div>
          </section>
        </>
      )}
    </KidsBand>
  )
}
