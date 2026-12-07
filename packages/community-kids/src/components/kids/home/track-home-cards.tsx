import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { Flame, Mountain, Route, Trophy } from 'lucide-react'
import Link from 'next/link'
import { TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { areaName, challengeGroups, mainTrack, nextItem, trackAction } from '@/lib/band-tracks'
import { tierInfo } from '@/lib/league-info'
import type { LeagueMeView } from '@/lib/types'

/**
 * Trilhas por faixa (U1, Início): os cartões das propostas de trilhas e de gamificação (06/12/2026)
 * no lugar do cartão da Jornada do Criador.
 */

const card = 'flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm'

/**
 * "Minha semana": a divisão e a posição na liga, a posição no ranking do mês, o fogo e o XP da
 * semana. Só para quem está no ranking (a chave dos pais, com o padrão da faixa); o fogo some
 * quando os pais escondem a sequência.
 */
export function MyWeekCard({
  league,
  monthPosition,
  streak,
}: {
  league: LeagueMeView | null
  monthPosition: number | null
  streak: { current: number; activeToday: boolean } | null
}) {
  const me = league?.entries.find((entry) => entry.isMe) ?? null
  const tier = league ? tierInfo(league.tier) : null
  return (
    <section aria-labelledby="minha-semana" className={card}>
      <h2 id="minha-semana" className="sz-display text-xl">
        Minha semana
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {league && tier ? (
          <li className="flex items-center gap-2 font-bold">
            <Trophy className="size-5" aria-hidden="true" />
            Liga {tier.labelPt} · {league.myPosition}º lugar
          </li>
        ) : null}
        {monthPosition ? (
          <li className="flex items-center gap-2 font-bold">
            <Trophy className="size-5 opacity-60" aria-hidden="true" />
            {monthPosition}º no ranking do mês
          </li>
        ) : null}
        {streak ? (
          <li className="flex items-center gap-2">
            <Flame className="size-5 text-orange-500" aria-hidden="true" />
            <span>
              <b>{streak.current === 1 ? '1 dia' : `${streak.current} dias`}</b>
              {streak.activeToday
                ? ' · Fogo de hoje garantido. Continue assim!'
                : ' · Crie hoje para manter o fogo.'}
            </span>
          </li>
        ) : null}
        {me ? <li className="font-bold">{me.weeklyXp} XP na semana</li> : null}
      </ul>
      <Link href="/ranking" className="sz-btn-gradient sz-btn-suave w-fit px-5">
        Ver o placar
      </Link>
    </section>
  )
}

/** "Sua trilha agora": a trilha principal, o progresso e o que completar dá. */
export function CurrentTrackCard({
  view,
  catalog,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
}) {
  const track = mainTrack(view)
  if (!track) return null
  const next = nextItem(track)
  return (
    <section aria-labelledby="sua-trilha" className={card}>
      <span className="flex items-center gap-2 font-extrabold text-muted-foreground text-xs uppercase tracking-wide">
        <Route className="size-4" aria-hidden="true" />
        Sua trilha agora
      </span>
      <h2 id="sua-trilha" className="sz-display text-xl">
        {areaName(track.areaSlug, catalog) ?? track.name}
      </h2>
      <TrackProgressBar done={track.done} total={track.total} />
      <p className="m-0 text-sm">
        <b>
          {track.done} de {track.total}
        </b>
        {next ? ` · agora: ${next.title}` : ''} · completar dá 100 XP, 60 moedas e um selo
      </p>
      <Link href={`/trilhas/${track.id}`} className="sz-btn-gradient sz-btn-suave w-fit px-5">
        {trackAction(track)}
      </Link>
    </section>
  )
}

/** "Quer ir além?": os desafios que vêm da faixa seguinte valem em dobro. */
export function ChallengeInviteCard({ view }: { view: LearnerTracksView }) {
  const pending = challengeGroups(view)
    .flatMap((group) => group.items)
    .filter((item) => !item.done).length
  if (pending === 0) return null
  return (
    <section aria-labelledby="ir-alem" className={`${card} bg-(--band-amarelo)`}>
      <span className="flex items-center gap-2 font-extrabold text-xs uppercase tracking-wide">
        <Mountain className="size-4" aria-hidden="true" />
        Desafio
      </span>
      <h2 id="ir-alem" className="sz-display text-xl">
        Quer ir além?
      </h2>
      <p className="m-0">
        {pending === 1 ? '1 desafio esperando' : `${pending} desafios esperando`}. Feito como
        desafio, o item vale XP e moedas em dobro.
      </p>
      <Link href="/trilhas/desafio" className="sz-btn-gradient sz-btn-suave w-fit px-5">
        Ver desafios
      </Link>
    </section>
  )
}

/** "Minhas trilhas": as trilhas da faixa com o progresso de cada uma. */
export function MyTracksList({ view }: { view: LearnerTracksView }) {
  if (view.official.length === 0) return null
  return (
    <section aria-labelledby="minhas-trilhas" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="minhas-trilhas" className="sz-display text-2xl">
          Minhas trilhas
        </h2>
        <Link href="/trilhas" className="sz-btn-gradient sz-btn-inverso h-10 px-5 text-sm">
          Ver todas as trilhas
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {view.official.map((track) => (
          <li key={track.id}>
            <Link
              href={`/trilhas/${track.id}`}
              className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm hover:bg-white/80"
            >
              <span className="font-extrabold">{track.name}</span>
              <TrackProgressBar done={track.done} total={track.total} />
              <span className="text-muted-foreground text-sm">
                {track.done} de {track.total}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
