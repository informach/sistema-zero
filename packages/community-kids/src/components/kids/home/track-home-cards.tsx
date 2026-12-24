import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import Link from 'next/link'
import { Cap, TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { areaName, challengeGroups, mainTrack, nextItem } from '@/lib/band-tracks'
import { tierInfo } from '@/lib/league-info'
import type { LeagueMeView } from '@/lib/types'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'

/**
 * Trilhas por faixa (U1, Início): os cartões das pranchas de trilhas e de gamificação (06/12/2026)
 * no lugar do cartão da Jornada do Criador.
 */

/**
 * "Minha semana": o avatar com a cor da divisão, a liga e o ranking do mês, o fogo e o XP da
 * semana. Só para quem está no ranking (a chave dos pais, com o padrão da faixa); o fogo some
 * quando os pais escondem a sequência.
 */
export function MyWeekCard({
  league,
  monthPosition,
  streak,
  name,
  photoUrl,
}: {
  league: LeagueMeView | null
  monthPosition: number | null
  streak: { current: number; activeToday: boolean } | null
  name: string | null
  photoUrl: string | null
}) {
  const me = league?.entries.find((entry) => entry.isMe) ?? null
  const tier = league ? tierInfo(league.tier) : null
  return (
    <section
      aria-labelledby="minha-semana"
      className="kids-carta flex flex-wrap items-center gap-5 p-6"
    >
      <span
        aria-hidden="true"
        className="grid size-[4.25rem] shrink-0 place-items-center overflow-hidden rounded-full border-4 bg-(--sz-kids-amarelo) font-extrabold text-2xl"
        style={{ borderColor: tier?.color ?? 'transparent' }}
      >
        {photoUrl ? (
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          (name ?? '?').slice(0, 1).toUpperCase()
        )}
      </span>
      <div className="flex min-w-0 flex-[1_1_18rem] flex-col gap-2">
        <h2 id="minha-semana" className="m-0">
          <Cap>Minha semana</Cap>
        </h2>
        <div className="flex flex-wrap gap-2">
          {league && tier ? (
            <span className="rounded-full bg-[#fff3c4] px-3 py-0.5 font-extrabold text-[#7a4b00] text-sm">
              Liga {tier.labelPt} · {league.myPosition}º lugar
            </span>
          ) : null}
          {monthPosition ? (
            <span className="rounded-full bg-[#eef2f8] px-3 py-0.5 font-extrabold text-sm">
              {monthPosition}º no ranking do mês
            </span>
          ) : null}
        </div>
        {streak ? (
          <span className="text-muted-foreground text-sm">
            {streak.activeToday
              ? 'Fogo de hoje garantido. Continue assim!'
              : 'Crie hoje para manter o fogo aceso.'}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {streak ? (
          <span className="rounded-full bg-[#fff3c4] px-3 py-0.5 font-extrabold text-[#7a4b00] text-sm">
            {streak.current === 1 ? '1 dia' : `${streak.current} dias`}
          </span>
        ) : null}
        {me ? (
          <span className="rounded-full bg-[#e6eeff] px-3 py-0.5 font-extrabold text-[#1b4fd6] text-sm">
            {me.weeklyXp} XP na semana
          </span>
        ) : null}
        <Link
          prefetch={false}
          href="/ranking"
          className="sz-btn-gradient sz-btn-contorno h-10 px-4 text-sm"
        >
          Ver o placar
        </Link>
      </div>
    </section>
  )
}

/** "Sua trilha agora": a trilha principal, o progresso e o que completar dá. */
export function CurrentTrackCard({
  view,
  catalog,
  withReward,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  /**
   * "completar dá 100 XP, moedas e um selo" (com a gamificação à mostra). As moedas não levam número:
   * passam pelo teto diário, e a trilha já completa não paga de novo (a frase some).
   */
  withReward: boolean
}) {
  const track = mainTrack(view)
  if (!track) return null
  const next = nextItem(track)
  return (
    <Link
      prefetch={false}
      href={`/trilhas/${track.id}`}
      className="kids-carta flex flex-col gap-3 p-6"
    >
      <Cap>Sua trilha agora</Cap>
      <span className="sz-display text-xl">{areaName(track.areaSlug, catalog) ?? track.name}</span>
      <TrackProgressBar done={track.done} total={track.total} />
      <span className="text-muted-foreground text-sm">
        {track.done} de {track.total}
        {withReward && track.done < track.total
          ? ` · completar dá ${XP_SOURCE_VALUES.trilha} XP, moedas e um selo`
          : next
            ? ` · agora: ${next.title}`
            : ''}
      </span>
    </Link>
  )
}

/** "Quer ir além?": os desafios que vêm da faixa seguinte valem em dobro. */
export function ChallengeInviteCard({ view }: { view: LearnerTracksView }) {
  const pending = challengeGroups(view)
    .flatMap((group) => group.items)
    .filter((item) => !item.done).length
  if (pending === 0) return null
  return (
    <Link
      prefetch={false}
      href="/trilhas/desafio"
      className="kids-carta flex flex-col items-start gap-3 border-[#c98c00]! bg-[#fffaf0]! p-6"
    >
      <span className="rounded-full bg-(--sz-kids-amarelo) px-3 py-0.5 font-extrabold text-sm">
        Desafio
      </span>
      <span className="sz-display text-xl">Quer ir além?</span>
      <span className="text-sm">
        {pending === 1 ? '1 desafio esperando' : `${pending} desafios esperando`}. Feito como
        desafio, o item vale o XP em dobro e mais moedas.
      </span>
    </Link>
  )
}

/** "Minhas trilhas": as trilhas da faixa com o progresso de cada uma. */
export function MyTracksList({ view }: { view: LearnerTracksView }) {
  if (view.official.length === 0) return null
  return (
    <section aria-labelledby="minhas-trilhas" className="kids-carta flex flex-col gap-4 p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="minhas-trilhas" className="sz-display text-[1.375rem]">
          Minhas trilhas
        </h2>
        <Link prefetch={false} href="/trilhas" className="font-extrabold text-(--sz-primary)">
          Ver todas as trilhas
        </Link>
      </div>
      <ul className="m-0 grid list-none gap-4 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
        {view.official.map((track) => (
          <li key={track.id}>
            <Link
              prefetch={false}
              href={`/trilhas/${track.id}`}
              className="flex flex-col gap-3 rounded-[18px] bg-[#f3f6fb] p-5 hover:bg-[#e9eef6]"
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
