import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { Check } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  areaName,
  bandColor,
  bandName,
  itemHref,
  trackAction,
  trackProgressLine,
} from '@/lib/band-tracks'

/**
 * Trilhas por faixa (U1): as peças das telas de trilhas no desenho das pranchas (proposta de
 * 06/12/2026): o cartão branco com relevo do app (`a.kids-carta`), a capa na cor da área e a barra
 * verde do progresso.
 */

/** A cor da capa de cada área (as das pranchas); área nova cai no azul da marca. */
const AREA_COLORS: Readonly<Record<string, string>> = {
  'criacao-de-jogos': '#1b5cf3',
  computacao: '#0e7c86',
  matematica: '#0b7a3e',
  'lingua-portuguesa': '#d97a00',
  ciencias: '#0e7c86',
  arte: '#6b3fd1',
  'emocoes-e-convivencia': '#1b5cf3',
}
export function areaColor(slug: string | null): string {
  return (slug && AREA_COLORS[slug]) || '#1b5cf3'
}

/** O selo da faixa, na cor dela (fundo escuro, texto branco). */
export function BandChip({
  band,
  catalog,
  prefix = 'Faixa',
  large = false,
}: {
  band: AgeBand
  catalog: AgeBandsCatalog | null
  prefix?: string
  large?: boolean
}) {
  return (
    <span
      className={`inline-flex w-fit items-center whitespace-nowrap rounded-full font-extrabold text-white ${large ? 'px-4 py-1.5 text-base' : 'px-3 py-1 text-sm'}`}
      style={{ backgroundColor: bandColor(band, catalog) }}
    >
      {prefix ? `${prefix} ` : ''}
      {bandName(band, catalog)}
    </span>
  )
}

/** A capa: a imagem do item, ou o bloco na cor com o nome embaixo (o das pranchas). */
export function Thumb({
  color,
  label,
  imageUrl = null,
  className = 'h-28',
  small = false,
}: {
  color: string
  label: string
  imageUrl?: string | null
  className?: string
  small?: boolean
}) {
  if (imageUrl)
    return (
      <img src={imageUrl} alt="" className={`${className} shrink-0 rounded-[18px] object-cover`} />
    )
  return (
    <span
      aria-hidden="true"
      className={`${className} sz-display flex shrink-0 items-end rounded-[18px] font-extrabold text-white leading-tight ${small ? 'p-2.5 text-[0.8125rem]' : 'p-3.5 text-[1.125rem]'}`}
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  )
}

/** A barra do progresso de uma trilha (feitos de total), verde como nas pranchas. */
export function TrackProgressBar({
  done,
  total,
  className = '',
}: {
  done: number
  total: number
  className?: string
}) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      // Trilha vazia: 0 de 1, e não um máximo zero (que o leitor de tela não lê).
      aria-valuemax={Math.max(total, 1)}
      aria-valuenow={Math.min(done, Math.max(total, 1))}
      aria-label={`${done} de ${total}`}
      className={`h-2.5 w-full overflow-hidden rounded-full bg-[#e3e9f2] ${className}`}
    >
      <div className="h-full rounded-full bg-[#0b7a3e]" style={{ width: `${percent}%` }} />
    </div>
  )
}

/** O rótulo pequeno em maiúsculas ("SUA TRILHA PRINCIPAL"). */
export function Cap({ children }: { children: ReactNode }) {
  return (
    <span className="font-extrabold text-muted-foreground text-xs uppercase tracking-[0.14em]">
      {children}
    </span>
  )
}

/** O cartão de uma trilha na grade: capa da área, nome, objetivo, barra e "0 de 4 · Começar". */
export function TrackCard({
  track,
  catalog,
  thumbLabel,
  thumbColor,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
  thumbLabel?: string
  thumbColor?: string
}) {
  const area = areaName(track.areaSlug, catalog)
  return (
    <Link
      prefetch={false}
      href={`/trilhas/${track.id}`}
      className="kids-carta flex min-w-0 flex-col gap-3 p-6"
    >
      <Thumb
        color={thumbColor ?? areaColor(track.areaSlug)}
        label={thumbLabel ?? area ?? track.name}
        className="h-24 w-full"
      />
      <span className="font-extrabold">{track.name}</span>
      <span className="text-muted-foreground text-sm">{track.objective}</span>
      <TrackProgressBar done={track.done} total={track.total} />
      <span className="text-muted-foreground text-[0.8125rem]">
        {track.done} de {track.total} · {trackAction(track)}
      </span>
    </Link>
  )
}

/** Uma linha de lista com capa, nome, linha de apoio e, à direita, o sinal de feito. */
export function ListRow({
  href,
  thumb,
  title,
  line,
  done = false,
}: {
  href: string | null
  thumb: ReactNode
  title: string
  line: string
  done?: boolean
}) {
  const body = (
    <>
      {thumb}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-extrabold [overflow-wrap:anywhere]">{title}</span>
        <span className="text-muted-foreground text-sm">{line}</span>
      </span>
      {done ? (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0b7a3e] text-white">
          <Check className="size-5" aria-label="Completa" />
        </span>
      ) : null}
    </>
  )
  const cls = 'flex min-w-0 items-center gap-4 border-[#e3e9f2] border-t py-4 first:border-t-0'
  return href ? (
    <Link prefetch={false} href={href} className={`${cls} hover:opacity-90`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/** A linha de um item solto (para todas as idades). */
export function LooseItemRow({ item }: { item: LearnerTrackItemView }) {
  return (
    <ListRow
      href={itemHref(item)}
      thumb={
        <Thumb
          color="#121a30"
          label={item.title}
          imageUrl={item.coverImageUrl}
          className="h-[4.5rem] w-[7.5rem]"
          small
        />
      }
      title={item.title}
      line={`${item.kind === 'course' ? 'Curso' : item.kind === 'library' ? 'Biblioteca' : 'Atividade'}${item.done ? ' · você já fez' : ''}`}
      done={item.done}
    />
  )
}

/** A linha de uma trilha de faixa anterior ("para relembrar"): capa na cor da faixa. */
export function ReviewTrackRow({
  track,
  catalog,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
}) {
  const complete = track.total > 0 && track.done >= track.total
  return (
    <ListRow
      href={`/trilhas/${track.id}`}
      thumb={
        <Thumb
          color={track.ageBand ? bandColor(track.ageBand, catalog) : '#121a30'}
          label={track.ageBand ? bandName(track.ageBand, catalog) : track.name}
          className="h-[4.5rem] w-[7.5rem]"
          small
        />
      }
      title={track.name}
      line={
        complete ? `Você completou · ${track.done} de ${track.total}` : trackProgressLine(track)
      }
      done={complete}
    />
  )
}
