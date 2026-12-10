import { Check } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { BandChip, Thumb, TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { PedagogicalDifficultyBadges } from '@/components/kids/pedagogical-difficulty-badges'
import {
  alsoIn,
  areaName,
  bandName,
  challengeGroups,
  itemHref,
  itemStatus,
  nextItem,
} from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { ageBandsReadonly, bandTrackReadonly, bandTracksReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** As cores das capas dos itens sem imagem, na ordem (as das pranchas). */
const ITEM_COLORS = ['#0b7a3e', '#0e7c86', '#6b3fd1', '#d97a00', '#1b5cf3']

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
  const [track, view, catalog] = await Promise.all([
    bandTrackReadonly(id),
    bandTracksReadonly(),
    ageBandsReadonly(),
  ])
  if (track === 'not-found') notFound()
  if (!track) throw new Error('Não foi possível abrir a trilha agora. Tente de novo.')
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
  const current = nextItem(track)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Link href="/trilhas" className="font-bold text-muted-foreground text-sm">
            ‹ Aprender
          </Link>
          <h1 className="sz-display text-[2.5rem] leading-none">{track.name}</h1>
          <p className="m-0 text-[1.1875rem] text-muted-foreground">
            {track.ageBand ? `Faixa ${bandName(track.ageBand, catalog)} · ` : ''}
            {track.total} {track.total === 1 ? 'aventura' : 'aventuras'}. Siga a ordem ou comece
            pela que quiser.
          </p>
        </div>
        {track.ageBand ? <BandChip band={track.ageBand} catalog={catalog} large /> : null}
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="kids-carta flex flex-col gap-3 p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="font-extrabold text-lg">
                Você já fez {track.done} de {track.total}
              </span>
              <span className="font-extrabold text-[#0b7a3e]">{percent}%</span>
            </div>
            <TrackProgressBar done={track.done} total={track.total} />
          </div>
          <ol className="kids-carta m-0 flex list-none flex-col px-7 py-4">
            {track.items.map((item, index) => {
              const status = itemStatus(item)
              const href = itemHref(item, fromTrack(track.id))
              const shared = alsoIn(view, item, track.id)
              const isCurrent = current?.id === item.id && current.kind === item.kind
              const extra =
                item.subtitle ?? (shared.length > 0 ? `também está em ${shared.join(' e ')}` : null)
              const inProgress =
                !item.done &&
                item.lessons !== null &&
                item.lessons.done > 0 &&
                item.lessons.total > 0
              return (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex min-w-0 flex-wrap items-center gap-4 border-[#e3e9f2] border-t py-4 first:border-t-0 sm:flex-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className={`grid size-8 shrink-0 place-items-center rounded-full font-extrabold text-sm ${
                      item.done
                        ? 'bg-[#0b7a3e] text-white'
                        : isCurrent
                          ? 'bg-[#1b5cf3] text-white'
                          : 'bg-black/5'
                    }`}
                  >
                    {item.done ? <Check className="size-5" /> : index + 1}
                  </span>
                  <Thumb
                    color={ITEM_COLORS[index % ITEM_COLORS.length] ?? '#1b5cf3'}
                    label={item.title}
                    imageUrl={item.coverImageUrl}
                    className="h-[5.5rem] w-[9.375rem]"
                    small
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-extrabold">{item.title}</span>
                    <PedagogicalDifficultyBadges
                      classifications={item.pedagogicalClassifications}
                      ageBand={view?.band.band}
                    />
                    <span className="text-muted-foreground text-sm">
                      {status.line}
                      {extra ? ` · ${extra}` : ''}
                    </span>
                    {inProgress && item.lessons ? (
                      <span className="block h-2 w-full max-w-60 overflow-hidden rounded-full bg-[#e3e9f2]">
                        <span
                          className="block h-full rounded-full bg-(--sz-kids-amarelo)"
                          style={{
                            width: `${Math.round((item.lessons.done / item.lessons.total) * 100)}%`,
                          }}
                        />
                      </span>
                    ) : null}
                  </span>
                  {href ? (
                    <Link
                      href={href}
                      // Na lista de links do leitor de tela, "Começar" sozinho repetiria; vai com o nome do item.
                      aria-label={`${status.action}: ${item.title}`}
                      className={`sz-btn-gradient shrink-0 px-4 ${isCurrent ? '' : 'sz-btn-contorno'}`}
                    >
                      {status.action}
                    </Link>
                  ) : null}
                </li>
              )
            })}
          </ol>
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
