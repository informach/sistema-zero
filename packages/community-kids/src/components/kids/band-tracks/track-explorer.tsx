'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { bandTrackUnitLine, type LearnerTrackView } from '@sistemazero/core/band-tracks'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { Check, Star } from 'lucide-react'
import Link from 'next/link'
import { Fragment, useState } from 'react'
import { itemHref, itemStatus, nextItem, unitStartingAt } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { PedagogicalDifficultyBadges } from '../pedagogical-difficulty-badges'
import { TrackChestList } from './track-chest'
import { UnitAnimationThumb } from './unit-animation'

export function TrackExplorer({
  track,
  viewerId,
  band,
  initialView,
  curricularBand,
  readOnly = false,
}: {
  track: LearnerTrackView
  viewerId: string
  band: AgeBand | null
  initialView?: 'path' | 'list'
  curricularBand?: AgeBand | null
  readOnly?: boolean
}) {
  const guidance = kidsLearningGuidance(band)
  const [view, setView] = useState(initialView ?? guidance.view)
  const [count, setCount] = useState(guidance.visible)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const current = nextItem(track)
  async function choose(value: 'path' | 'list') {
    setView(value)
    if (readOnly) return
    setSaving(true)
    setMessage('')
    try {
      await savePlatformPreference(viewerId, { trackView: value })
    } catch {
      setMessage('A visualização mudou nesta página. Não conseguimos guardar a preferência agora.')
    } finally {
      setSaving(false)
    }
  }
  const items = view === 'list' ? track.items : track.items.slice(0, count)
  return (
    <section
      aria-label="Etapas da trilha"
      className="kids-carta flex min-w-0 flex-col gap-5 p-5 md:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sz-display text-xl">
          {band === 'faisca' ? 'O que vamos fazer?' : 'Etapas do percurso'}
        </h2>
        <div role="group" aria-label="Visualização da trilha" className="flex gap-2">
          {(['path', 'list'] as const).map((value) => (
            <button
              type="button"
              key={value}
              disabled={saving}
              aria-pressed={view === value}
              onClick={() => void choose(value)}
              className={`min-h-11 rounded-full border-2 px-4 font-bold ${view === value ? 'border-primary bg-primary text-primary-foreground' : 'border-muted bg-background'}`}
            >
              {value === 'path' ? 'Mapa' : 'Lista'}
            </button>
          ))}
        </div>
      </div>
      <p className="text-muted-foreground">
        A ordem é uma sugestão. Você pode abrir qualquer etapa disponível e voltar às que já fez.
      </p>
      {message ? <p role="status">{message}</p> : null}
      {!track.items.length ? (
        <p>
          Ainda não há etapas publicadas nesta trilha. Você pode voltar a Aprender ou pedir
          orientação.
        </p>
      ) : null}
      <ol className={`m-0 flex list-none flex-col p-0 ${view === 'path' ? 'gap-5' : 'divide-y'}`}>
        {items.map((item, index) => {
          const status = itemStatus(item),
            href = itemHref(item, fromTrack(track.id))
          const now = current?.id === item.id && current.kind === item.kind
          // Marco B (B5): o título da unidade antes do primeiro item dela.
          const comeca = unitStartingAt(track, index)
          return (
            <Fragment key={`${item.kind}:${item.id}`}>
              {comeca ? (
                <li className="flex items-center gap-4 pt-2">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-bold text-muted-foreground text-sm">
                      {bandTrackUnitLine(comeca.order, comeca.total)} · {comeca.unit.done} de{' '}
                      {comeca.unit.count}
                    </span>
                    <span className="sz-display text-lg">{comeca.unit.title}</span>
                    {comeca.unit.summary ? (
                      <span className="text-muted-foreground">{comeca.unit.summary}</span>
                    ) : null}
                  </span>
                  <UnitAnimationThumb animation={comeca.unit.animation} className="size-20" />
                </li>
              ) : null}
              <li
                className={
                  view === 'path'
                    ? `relative flex items-start gap-4 rounded-2xl bg-background p-4 sm:max-w-[85%] ${index % 2 ? 'sm:ml-auto' : ''}`
                    : 'flex items-start gap-4 py-5'
                }
              >
                <span
                  aria-hidden
                  className={`grid size-14 shrink-0 place-items-center rounded-full border-b-4 font-extrabold text-xl ${item.done ? 'border-green-900 bg-[#0b7a3e] text-white' : now ? 'border-blue-900 bg-primary text-primary-foreground' : 'border-muted-foreground/30 bg-muted'}`}
                >
                  {item.done ? <Check /> : now ? <Star /> : index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {now ? (
                    <span className="font-bold text-primary text-sm">Próxima sugestão</span>
                  ) : null}
                  <h3 className="sz-display break-words text-xl">{item.title}</h3>
                  <PedagogicalDifficultyBadges
                    classifications={item.pedagogicalClassifications}
                    ageBand={curricularBand}
                  />
                  {item.subtitle ? <p className="text-muted-foreground">{item.subtitle}</p> : null}
                  <p className="text-sm text-muted-foreground">{status.line}</p>
                  {href ? (
                    <Link
                      href={href}
                      prefetch={false}
                      aria-label={`${status.action}: ${item.title}`}
                      className="sz-btn-gradient inline-flex min-h-12 w-fit items-center px-5"
                    >
                      {status.action}
                    </Link>
                  ) : (
                    <p>O acesso a esta etapa está sendo preparado.</p>
                  )}
                </div>
              </li>
            </Fragment>
          )
        })}
      </ol>
      {view === 'path' && items.length < track.items.length ? (
        <button
          type="button"
          onClick={() => setCount((value) => value + guidance.visible)}
          className="sz-btn-gradient sz-btn-contorno min-h-12 w-fit px-5"
        >
          Ver mais etapas ({track.items.length - items.length})
        </button>
      ) : null}
      {/* Marco B (B5): as unidades e o baú de cada uma (no Realizador, sóbrios: "Recompensa"). */}
      <TrackChestList track={track} sober={band === 'realizador'} readOnly={readOnly} />
      {track.total > 0 && track.done >= track.total ? (
        <p className="rounded-2xl bg-(--band-menta) p-4 font-bold">
          Percurso concluído. Reveja suas escolhas ou escolha outra experiência em Aprender.
        </p>
      ) : null}
    </section>
  )
}
