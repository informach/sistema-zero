import { Route } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  BandChip,
  LooseItem,
  TrackCard,
  TrackProgressBar,
} from '@/components/kids/band-tracks/track-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import {
  areaName,
  bandName,
  challengeGroups,
  mainTrack,
  nextItem,
  trackAction,
  trackProgressLine,
} from '@/lib/band-tracks'
import { ageBandsReadonly, bandTracksReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U1, tela "Trilhas"): a trilha principal da faixa, as outras trilhas dela, os
 * desafios que vêm da faixa seguinte, o que é para todas as idades e as trilhas das faixas
 * anteriores ("para relembrar"). O que aparece é decidido no Members.
 */
export default async function TrilhasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const [view, catalog] = await Promise.all([bandTracksReadonly(), ageBandsReadonly()])
  if (!view) throw new Error('Não foi possível abrir as trilhas agora. Tente de novo.')
  const band = view.band.band
  const main = mainTrack(view)
  const others = view.official.filter((track) => track.id !== main?.id)
  const challenges = challengeGroups(view)
  const next = main ? nextItem(main) : null
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          eyebrow="Trilhas"
          eyebrowIcon={Route}
          title="Trilhas"
          subtitle={
            band
              ? `Você está na faixa ${bandName(band, catalog)}. Escolha uma trilha e vá no seu ritmo.`
              : 'Escolha uma trilha e vá no seu ritmo.'
          }
          actions={band ? <BandChip band={band} catalog={catalog} /> : undefined}
        />
      </KidsBand>

      {main ? (
        <KidsBand tone="lilas" innerClassName="flex flex-col gap-3">
          <span className="font-extrabold text-sm uppercase">
            {areaName(main.areaSlug, catalog) ?? 'Sua trilha'} · Sua trilha principal
          </span>
          <h2 className="sz-display text-3xl">{main.name}</h2>
          <p className="m-0 max-w-2xl">
            {main.objective} {main.total} {main.total === 1 ? 'aventura' : 'aventuras'}.
          </p>
          <TrackProgressBar done={main.done} total={main.total} />
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold">{trackProgressLine(main)}</span>
            <Link href={`/trilhas/${main.id}`} className="sz-btn-gradient px-6">
              {next && main.done > 0 ? 'Continuar' : trackAction(main)}
            </Link>
          </div>
        </KidsBand>
      ) : null}

      {others.length > 0 ? (
        <KidsBand tone="branco" innerClassName="flex flex-col gap-4">
          <h2 className="sz-display text-2xl">Mais trilhas da sua faixa</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {others.map((track) => (
              <TrackCard key={track.id} track={track} catalog={catalog} />
            ))}
          </div>
        </KidsBand>
      ) : null}

      {challenges.length > 0 ? (
        <KidsBand tone="amarelo" innerClassName="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="sz-display text-2xl">Desafios para quem quer ir além</h2>
            <span className="font-extrabold text-sm">Faz quando quiser</span>
            <p className="m-0 max-w-2xl">
              Coisas um pouco mais difíceis, que vêm da próxima faixa. Pode tentar, parar e voltar
              depois.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {challenges.map((group) => (
              <article
                key={group.trackId}
                className="flex flex-col gap-2 rounded-3xl bg-white p-5 shadow-sm"
              >
                <span className="font-extrabold text-muted-foreground text-xs uppercase tracking-wide">
                  Desafio · {areaName(group.areaSlug, catalog) ?? group.trackName}
                </span>
                <p className="m-0 font-bold">
                  {group.items.length === 1 ? '1 desafio' : `${group.items.length} desafios`} ·{' '}
                  {group.items.map((item) => item.title).join(' e ')}
                </p>
                <Link
                  href={`/trilhas/desafio?trilha=${group.trackId}`}
                  className="sz-btn-gradient sz-btn-suave w-fit px-5"
                >
                  {group.items.length === 1 ? 'Ver desafio' : 'Ver desafios'}
                </Link>
              </article>
            ))}
          </div>
        </KidsBand>
      ) : null}

      {view.free.length > 0 || view.allAges.length > 0 ? (
        <KidsBand tone="menta" innerClassName="flex flex-col gap-4">
          <h2 className="sz-display text-2xl">Para todas as idades</h2>
          {view.free.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {view.free.map((track) => (
                <TrackCard key={track.id} track={track} catalog={catalog} />
              ))}
            </div>
          ) : null}
          {view.allAges.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {view.allAges.map((item) => (
                <LooseItem key={item.id} item={item} />
              ))}
            </div>
          ) : null}
        </KidsBand>
      ) : null}

      {view.review.length > 0 ? (
        <KidsBand tone="ceu" innerClassName="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="sz-display text-2xl">Para relembrar</h2>
            <p className="m-0">Trilhas das faixas anteriores. Abertas para rever quando quiser.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {view.review.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                catalog={catalog}
                eyebrow={track.ageBand ? bandName(track.ageBand, catalog) : undefined}
              />
            ))}
          </div>
        </KidsBand>
      ) : null}

      {!band ? (
        <KidsBand tone="branco">
          <p role="status" className="m-0 rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
            Para ver as trilhas da sua idade, peça para um adulto da sua família colocar a sua data
            de nascimento no seu perfil.
          </p>
        </KidsBand>
      ) : null}
    </>
  )
}
