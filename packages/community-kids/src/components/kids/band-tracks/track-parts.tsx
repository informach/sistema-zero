import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import Link from 'next/link'
import {
  areaName,
  bandColor,
  bandName,
  itemHref,
  trackAction,
  trackProgressLine,
} from '@/lib/band-tracks'

/** O selo da faixa, na cor dela (fundo escuro, texto branco). */
export function BandChip({
  band,
  catalog,
  prefix = 'Faixa',
}: {
  band: AgeBand
  catalog: AgeBandsCatalog | null
  prefix?: string
}) {
  return (
    <span
      className="inline-flex w-fit items-center rounded-full px-3 py-1 font-extrabold text-sm text-white"
      style={{ backgroundColor: bandColor(band, catalog) }}
    >
      {prefix ? `${prefix} ` : ''}
      {bandName(band, catalog)}
    </span>
  )
}

/** A capa do item (a do curso) ou um quadro com a inicial, do mesmo tamanho. */
export function ItemCover({
  item,
  className = 'size-16',
}: {
  item: Pick<LearnerTrackItemView, 'coverImageUrl' | 'title'>
  className?: string
}) {
  return item.coverImageUrl ? (
    <img
      src={item.coverImageUrl}
      alt=""
      className={`${className} shrink-0 rounded-2xl object-cover`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${className} flex shrink-0 items-center justify-center rounded-2xl bg-(--band-lilas) font-extrabold text-xl`}
    >
      {item.title.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** A barra do progresso de uma trilha (feitos de total). */
export function TrackProgressBar({ done, total }: { done: number; total: number }) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-label={`${done} de ${total}`}
      className="h-2.5 w-full overflow-hidden rounded-full bg-black/10"
    >
      <div className="h-full rounded-full bg-(--sz-primary)" style={{ width: `${percent}%` }} />
    </div>
  )
}

/** O cartão de uma trilha na lista: área, nome, objetivo, progresso e o botão. */
export function TrackCard({
  track,
  catalog,
  eyebrow,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
  eyebrow?: string
}) {
  const area = areaName(track.areaSlug, catalog)
  const action = trackAction(track)
  return (
    <article className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm">
      {eyebrow || area ? (
        <span className="font-extrabold text-muted-foreground text-xs uppercase tracking-wide">
          {eyebrow ?? area}
        </span>
      ) : null}
      <h3 className="sz-display text-xl">{track.name}</h3>
      <p className="m-0 text-muted-foreground text-sm">{track.objective}</p>
      <TrackProgressBar done={track.done} total={track.total} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-bold text-sm">{trackProgressLine(track)}</span>
        <Link href={`/trilhas/${track.id}`} className="sz-btn-gradient sz-btn-suave px-5">
          {action}
        </Link>
      </div>
    </article>
  )
}

/** Um item solto (para todas as idades): capa, nome, tipo e o link. */
export function LooseItem({ item }: { item: LearnerTrackItemView }) {
  const href = itemHref(item)
  const body = (
    <>
      <ItemCover item={item} className="size-12" />
      <span className="flex flex-col">
        <span className="font-extrabold">{item.title}</span>
        <span className="text-muted-foreground text-sm">
          {item.kind === 'course' ? 'Curso' : 'Atividade'}
          {item.done ? ' · você já fez' : ''}
        </span>
      </span>
    </>
  )
  return href ? (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm hover:bg-white/80"
    >
      {body}
    </Link>
  ) : (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">{body}</div>
  )
}
