import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { Check } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArqFaixa } from '@/components/kids/arquiteto/arquiteto-parts'
import { ArquitetoTrilha } from '@/components/kids/arquiteto/arquiteto-trilha'
import { KidsBackButton } from '@/components/kids/back-button'
import { TrackExplorer } from '@/components/kids/band-tracks/track-explorer'
import { BandChip, TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { ExploradorRecado, ExploradorTopo } from '@/components/kids/explorador/pagina'
import { FaiscaApoios } from '@/components/kids/faisca/faisca-apoios'
import { corDa, FaiscaBotao } from '@/components/kids/faisca/faisca-parts'
import { FaiscaTrilha } from '@/components/kids/faisca/faisca-trilha'
import { KidsBand } from '@/components/kids/kids-band'
import { LearningOrientation } from '@/components/kids/learning-orientation'
import { backToSection } from '@/components/kids/nav'
import { areaName, bandName, challengeGroups, nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto, jeitoPequeno } from '@/lib/band-visual'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'
import { ageBandsReadonly, bandTrackReadonly, bandTracksReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Trilhas por faixa (U1, prancha "Trilha"): as aventuras na ordem da autoria (dá para começar pela que
 * quiser), o progresso, as metas ("nesta trilha você vai") e o convite aos desafios da mesma área que
 * vêm da faixa seguinte. A trilha que não aparece para a criança é 404.
 */
export default async function TrilhaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const [track, view, catalog, platform, preferences] = await Promise.all([
    bandTrackReadonly(id),
    bandTracksReadonly(),
    ageBandsReadonly(),
    getKidsPlatformContext(),
    getPlatformPreferences(),
  ])
  if (track === 'not-found') notFound()
  if (!track) throw new Error('Não foi possível abrir a trilha agora. Tente de novo.')
  const back = backToSection(`/trilhas/${id}`)
  const voltar = back && <KidsBackButton {...back} showLabel />
  const percent = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0
  const isOfficial = view?.official.some((item) => item.id === track.id) ?? false
  const challenges =
    view && isOfficial
      ? challengeGroups(view).filter(
          (group) => group.areaSlug !== null && group.areaSlug === track.areaSlug,
        )
      : []
  const challengeCount = challenges.reduce((sum, group) => sum + group.items.length, 0)
  const area = areaName(track.areaSlug, catalog)
  const visual = bandVisual(platform.presentationBand)
  // O Explorador e o Construtor usam a trilha compacta (nós menores, nome ao lado).
  const compacta = visual === 'explorador' || jeitoDeProjeto(visual)
  if (bandTheme(platform.presentationBand) === 'arquiteto')
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
        <ArquitetoTrilha
          key={`${session.id}:${track.id}`}
          track={track}
          viewerId={session.id}
          initialView={preferences?.trackView}
          readOnly={isReadonlyImpersonation(session)}
          cabecalho={
            <div className="flex flex-col gap-2">
              {voltar}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="sz-display text-[2.375rem] leading-tight">{track.name}</h1>
                {track.ageBand ? (
                  <ArqFaixa band={track.ageBand} nome={bandName(track.ageBand, catalog)} />
                ) : null}
              </div>
              {track.objective ? (
                <p className="font-bold text-(--sz-ink-muted) text-[1.0625rem]">
                  {track.objective}
                </p>
              ) : null}
            </div>
          }
          progresso={
            <div className="aq-carta flex flex-wrap items-center gap-5 px-5 py-4">
              <div className="aq-kpi">
                <b>
                  {track.done} de {track.total}
                </b>
                <span>
                  {track.items.every((item) => item.kind === 'course') ? 'cursos' : 'itens'}
                </span>
              </div>
              <span className="aq-barra min-w-40" aria-hidden>
                <i style={{ width: `${Math.max(3, percent)}%` }} />
              </span>
              {track.done < track.total ? (
                <div className="aq-kpi items-end">
                  <b>+{XP_SOURCE_VALUES.trilha} XP</b>
                  <span>ao completar</span>
                </div>
              ) : (
                <div className="aq-kpi items-end">
                  <b className="text-[#0b7a3e]">Completa</b>
                  <span>trilha feita</span>
                </div>
              )}
            </div>
          }
          lado={
            <>
              {track.goals.length > 0 ? (
                <section aria-labelledby="aq-metas" className="aq-carta flex flex-col gap-3 p-5">
                  <h2 id="aq-metas" className="sz-display text-[1.3125rem]">
                    Nesta trilha você vai
                  </h2>
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">
                    {track.goals.map((goal) => {
                      const ponto = goal.indexOf('. ')
                      return (
                        <li key={goal} className="flex gap-2.5 font-bold text-[0.9375rem]">
                          <Check
                            className="mt-0.5 size-4 shrink-0 text-[#0b7a3e]"
                            strokeWidth={3}
                            aria-hidden
                          />
                          {ponto > 0 ? (
                            <span>
                              <b className="font-black">{goal.slice(0, ponto + 1)}</b>
                              <span className="text-(--sz-ink-muted)">{goal.slice(ponto + 1)}</span>
                            </span>
                          ) : (
                            <span>{goal}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ) : null}
              {challengeCount > 0 ? (
                <section aria-labelledby="aq-ir-alem" className="aq-carta flex flex-col gap-3 p-5">
                  <h2 id="aq-ir-alem" className="sz-display text-[1.3125rem]">
                    Quer ir além?
                  </h2>
                  <p className="font-bold text-[0.9375rem]">
                    {challenges
                      .flatMap((group) => group.items)
                      .slice(0, 2)
                      .map((item) => item.title)
                      .join(' · ')}
                  </p>
                  <Link
                    href={`/trilhas/desafio?trilha=${challenges[0]?.trackId ?? ''}`}
                    prefetch={false}
                    className="aq-botao aq-botao--branco"
                  >
                    {challengeCount === 1 ? 'Ver o desafio' : 'Ver os desafios'}
                  </Link>
                </section>
              ) : null}
            </>
          }
        />
      </KidsBand>
    )
  if (visual === 'explorador' && !track.items.length)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        <ExploradorTopo
          titulo={nomeCurtoDaTrilha(track.name)}
          fala={[track.name]}
          voltar={{ href: '/trilhas', rotulo: 'Voltar para Aprender' }}
        />
        <ExploradorRecado
          id="trilha-vazia"
          pose="sleeping"
          titulo="Esta trilha ainda está ficando pronta."
          texto="Enquanto isso, tem outras para você explorar."
        >
          <FaiscaBotao href="/trilhas" amarelo className="fx-botao--ex">
            Ver as trilhas
          </FaiscaBotao>
          <FaiscaBotao href="/criar" branco className="fx-botao--ex text-(--sz-ink)!">
            Criar do meu jeito
          </FaiscaBotao>
        </ExploradorRecado>
      </KidsBand>
    )
  if (visual)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        {/* O nome da trilha mora só no cartão de baixo (o título da página); aqui, voltar e Apoios. */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-4">
          {voltar}
          {jeitoPequeno(visual) ? <FaiscaApoios compactoNoCelular /> : null}
        </div>
        <FaiscaTrilha
          key={`${session.id}:${track.id}`}
          track={track}
          viewerId={session.id}
          initialView={preferences?.trackView}
          readOnly={isReadonlyImpersonation(session)}
          compacta={compacta}
          passos={jeitoDeProjeto(visual) ? kidsLearningGuidance(visual).steps : undefined}
          inventor={visual === 'inventor'}
          rotulo={
            compacta && track.ageBand
              ? `${area ?? 'Trilha'} · ${bandName(track.ageBand, catalog)}`
              : 'Sua trilha'
          }
        />
        {track.goals.length > 0 ? (
          // "Nesta trilha você vai", no jeito da faixa: o que a criança aprende, com o check.
          <section
            aria-labelledby="trilha-objetivos"
            className="fx-carta-plana flex flex-col gap-3 p-5 md:p-6"
          >
            <h2
              id="trilha-objetivos"
              className={visual === 'faisca' ? 'sz-display text-3xl' : 'sz-display text-2xl'}
            >
              Nesta trilha você vai
            </h2>
            <ul className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-2">
              {track.goals.map((goal) => (
                <li key={goal} className="flex items-start gap-3 font-bold text-lg">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-[#2fbf71] text-white"
                  >
                    <Check className="size-5" strokeWidth={3} />
                  </span>
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {challengeCount > 0 ? (
          <Link
            href={`/trilhas/desafio?trilha=${challenges[0]?.trackId ?? ''}`}
            prefetch={false}
            className="fx-bloco flex-row! items-center gap-5 p-6 text-(--sz-ink)!"
            style={corDa('ajuda')}
          >
            <span className="sz-display flex-1 text-3xl">Quer ir além? Tem desafio!</span>
            <span className="fx-botao fx-botao--branco min-h-14 px-6 text-lg text-(--sz-ink)">
              Ver desafios
            </span>
          </Link>
        ) : null}
      </KidsBand>
    )
  // Marco C (C5, pranchas VI-3 e RE-3): o Visionário e o Realizador têm o topo das páginas da faixa
  // (voltar ao Aprender, o nome e o objetivo), o andamento em "etapas concluídas" e, sem o selo
  // da faixa nem o "Como aprender" (que mora no Aprender), as etapas logo abaixo.
  const tema = bandTheme(platform.presentationBand)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      {tema ? (
        <header className="flex flex-col gap-2">
          {voltar}
          <h1 className="sz-display text-[2.375rem] leading-tight">{track.name}</h1>
          {track.objective ? (
            <p className="m-0 font-bold text-(--sz-ink-muted) text-[1.0625rem]">
              {track.objective}
            </p>
          ) : null}
        </header>
      ) : (
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            {voltar}
            <h1 className="sz-display text-[2.5rem] leading-none">{track.name}</h1>
            <p className="m-0 text-[1.1875rem] text-muted-foreground">
              {track.ageBand ? `Faixa ${bandName(track.ageBand, catalog)} · ` : ''}
              {track.total} {track.total === 1 ? 'aventura' : 'aventuras'}. Siga a ordem ou comece
              pela que quiser.
            </p>
          </div>
          {track.ageBand ? <BandChip band={track.ageBand} catalog={catalog} large /> : null}
        </header>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {tema ? (
            <div className="kids-carta flex flex-wrap items-center gap-5 p-5">
              <div className="flex flex-col">
                <b className="font-black text-2xl">
                  {track.done} de {track.total}
                </b>
                <span className="font-bold text-(--sz-ink-muted) text-sm">
                  {track.total === 1 ? 'etapa concluída' : 'etapas concluídas'}
                </span>
              </div>
              <TrackProgressBar done={track.done} total={track.total} className="min-w-40 flex-1" />
            </div>
          ) : (
            <div className="kids-carta flex flex-col gap-3 p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="font-extrabold text-lg">
                  {track.done > 0
                    ? `Você já fez ${track.done} de ${track.total}`
                    : 'Seu percurso está disponível'}
                </span>
                {track.done > 0 ? (
                  <span className="font-extrabold text-[#0b7a3e]">{percent}%</span>
                ) : null}
              </div>
              {track.done > 0 ? <TrackProgressBar done={track.done} total={track.total} /> : null}
            </div>
          )}
          {tema ? null : <LearningOrientation band={platform.presentationBand} />}
          <TrackExplorer
            key={`${session.id}:${track.id}`}
            viewerId={session.id}
            track={track}
            band={platform.presentationBand}
            curricularBand={view?.band.band ?? null}
            initialView={preferences?.trackView}
            readOnly={isReadonlyImpersonation(session)}
          />
          {challengeCount > 0 ? (
            <div className="kids-carta flex flex-wrap items-center gap-4 border-[#c98c00]! bg-[#fffaf0]! p-6">
              <span className="rounded-full bg-(--sz-kids-amarelo) px-3 py-0.5 font-extrabold text-sm">
                Desafio
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="sz-display text-xl">Quer ir além?</span>
                <span className="text-muted-foreground text-sm">
                  Tem {challengeCount === 1 ? '1 desafio' : `${challengeCount} desafios`}
                  {area ? ` de ${area}` : ''} que {challengeCount === 1 ? 'vem' : 'vêm'} da próxima
                  faixa.
                </span>
              </span>
              <Link
                href={`/trilhas/desafio?trilha=${challenges[0]?.trackId ?? ''}`}
                className="kids-3d kids-3d--sol inline-flex min-h-12 items-center rounded-full bg-(--sz-kids-amarelo) px-5 font-extrabold"
              >
                Ver desafios
              </Link>
            </div>
          ) : null}
        </div>
        {track.goals.length > 0 ? (
          <aside className="kids-carta flex flex-col gap-3 p-7">
            <h2 className="sz-display text-xl">Nesta trilha você vai</h2>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {track.goals.map((goal) => (
                <li key={goal} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </KidsBand>
  )
}
