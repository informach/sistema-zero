import { Check, Route } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { BandChip, ItemCover, TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import {
  alsoIn,
  areaName,
  bandName,
  challengeGroups,
  itemHref,
  itemStatus,
} from '@/lib/band-tracks'
import { ageBandsReadonly, bandTrackReadonly, bandTracksReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Trilhas por faixa (U1, tela "Trilha"): as aventuras na ordem da autoria (dá para começar pela que
 * quiser), o progresso, os desafios da mesma área que vêm da faixa seguinte e as metas ("nesta
 * trilha você vai"). A trilha que não aparece para a criança é 404.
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
  const challenges = isOfficial
    ? challengeGroups(view as NonNullable<typeof view>).filter(
        (group) => group.areaSlug && group.areaSlug === track.areaSlug,
      )
    : []
  const challengeCount = challenges.reduce((sum, group) => sum + group.items.length, 0)
  const area = areaName(track.areaSlug, catalog)
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={{ href: '/trilhas', label: 'Trilhas' }}
          eyebrow={area ?? 'Trilha'}
          eyebrowIcon={Route}
          title={track.name}
          subtitle={`${track.ageBand ? `Faixa ${bandName(track.ageBand, catalog)} · ` : ''}${track.total} ${track.total === 1 ? 'aventura' : 'aventuras'}. Siga a ordem ou comece pela que quiser.`}
          actions={track.ageBand ? <BandChip band={track.ageBand} catalog={catalog} /> : undefined}
        />
      </KidsBand>
      <KidsBand tone="branco" innerClassName="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-3xl bg-(--band-lilas) p-5">
            <span className="font-extrabold">
              Você já fez {track.done} de {track.total}
            </span>
            <TrackProgressBar done={track.done} total={track.total} />
            <span className="text-sm">{percent}%</span>
          </div>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {track.items.map((item, index) => {
              const status = itemStatus(item)
              const href = itemHref(item, track.id)
              const shared = alsoIn(view, item, track.id)
              return (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-sm"
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full font-extrabold ${item.done ? 'bg-(--band-menta)' : 'bg-black/5'}`}
                  >
                    {item.done ? <Check className="size-5" /> : index + 1}
                  </span>
                  <ItemCover item={item} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-extrabold">{item.title}</span>
                    <span className="text-muted-foreground text-sm">
                      {status.line}
                      {shared.length > 0 ? ` · também está em ${shared.join(' e ')}` : ''}
                    </span>
                  </div>
                  {href ? (
                    <Link href={href} className="sz-btn-gradient sz-btn-suave shrink-0 px-5">
                      {status.action}
                    </Link>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </div>
        <aside className="flex flex-col gap-4">
          {challengeCount > 0 ? (
            <div className="flex flex-col gap-2 rounded-3xl bg-(--band-amarelo) p-5">
              <span className="font-extrabold text-sm uppercase">Desafio</span>
              <h2 className="sz-display text-xl">Quer ir além?</h2>
              <p className="m-0">
                Tem {challengeCount === 1 ? '1 desafio' : `${challengeCount} desafios`}
                {area ? ` de ${area}` : ''} que {challengeCount === 1 ? 'vem' : 'vêm'} da próxima
                faixa.
              </p>
              <Link
                href={`/trilhas/desafio?trilha=${challenges[0]?.trackId ?? ''}`}
                className="sz-btn-gradient sz-btn-suave w-fit px-5"
              >
                Ver desafios
              </Link>
            </div>
          ) : null}
          {track.goals.length > 0 ? (
            <div className="flex flex-col gap-2 rounded-3xl bg-(--band-menta) p-5">
              <h2 className="sz-display text-xl">Nesta trilha você vai</h2>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                {track.goals.map((goal) => (
                  <li key={goal}>{goal}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </KidsBand>
    </>
  )
}
