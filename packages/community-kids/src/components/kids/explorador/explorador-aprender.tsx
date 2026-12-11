import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { ChevronRight, Star, Zap } from 'lucide-react'
import Link from 'next/link'
import { TrackProgressBar } from '@/components/kids/band-tracks/track-parts'
import { areaName, bandName, challengeGroups } from '@/lib/band-tracks'
import type { LeagueMeView, MissionView } from '@/lib/types'
import { ExploradorCarta, LigaCartao, MissoesCartao } from './explorador-parts'

/**
 * A coluna da direita do Aprender do Explorador (proposta visual de 11/12/2026, prancha P3): a liga,
 * as missões do dia, os desafios que vêm da faixa seguinte (valem XP em dobro) e as trilhas das
 * faixas anteriores para relembrar. O que aparece é o que o Members já decide para a faixa.
 *
 * O Construtor (prancha P3 da proposta dele) troca as missões pelas outras trilhas da faixa, com a
 * barra de cada uma, e a liga diz também quem desce.
 */
export function ExploradorLadoAprender({
  view,
  catalog,
  missoes,
  liga,
  rankingShown,
  outras,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  missoes: readonly MissionView[]
  liga: LeagueMeView | null
  rankingShown: boolean
  /** As outras trilhas da faixa (Construtor); com elas as missões saem desta coluna. */
  outras?: readonly LearnerTrackView[]
}) {
  const desafios = challengeGroups(view)
  const faixaDosDesafios = view.challenges?.band ?? null
  const construtor = outras !== undefined
  return (
    <>
      {rankingShown ? <LigaCartao liga={liga} descida={construtor} /> : null}
      {construtor ? (
        outras.length ? (
          <ExploradorCarta titulo="Mais trilhas da sua faixa">
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {outras.map((trilha) => (
                <li key={trilha.id}>
                  <Link
                    href={`/trilhas/${trilha.id}`}
                    prefetch={false}
                    className="flex min-h-12 items-center gap-3 rounded-2xl px-1 font-extrabold hover:bg-(--sz-surface-2)"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="truncate">
                        {areaName(trilha.areaSlug, catalog) ?? trilha.name}
                      </span>
                      <TrackProgressBar done={trilha.done} total={trilha.total} />
                      <span className="font-bold text-(--sz-ink-muted) text-sm">
                        {trilha.done} de {trilha.total}
                      </span>
                    </span>
                    <ChevronRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </ExploradorCarta>
        ) : null
      ) : (
        <MissoesCartao missoes={missoes} />
      )}
      {desafios.length ? (
        <ExploradorCarta titulo="Para ir além">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden
              className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#6d3bf5] text-white"
            >
              <Zap className="size-7" fill="currentColor" strokeWidth={1.5} />
            </span>
            <p className="font-extrabold">
              {faixaDosDesafios
                ? `Desafios da faixa ${bandName(faixaDosDesafios, catalog)}.`
                : 'Desafios de outra faixa.'}{' '}
              Valem XP em dobro.
            </p>
          </div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {desafios.map((grupo) => (
              <li key={grupo.trackId}>
                <Link
                  href={`/trilhas/desafio?trilha=${grupo.trackId}`}
                  prefetch={false}
                  className={`fx-botao fx-botao--branco w-full justify-between text-lg ${construtor ? 'fx-botao--co' : 'fx-botao--ex'}`}
                >
                  <span className="truncate">
                    {areaName(grupo.areaSlug, catalog) ?? grupo.trackName}
                  </span>
                  <ChevronRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </ExploradorCarta>
      ) : null}
      {view.review.length ? (
        <ExploradorCarta titulo="Para relembrar" plana>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {view.review.map((track) => (
              <li key={track.id}>
                <Link
                  href={`/trilhas/${track.id}`}
                  prefetch={false}
                  className="flex min-h-12 items-center gap-3 rounded-2xl px-1 font-extrabold hover:bg-(--sz-surface-2)"
                >
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-[0.875rem] bg-(--sz-yellow-surface) text-[#8a6100]"
                  >
                    <Star className="size-6" fill="currentColor" strokeWidth={1.5} />
                  </span>
                  <span className="min-w-0 flex-1">{track.name}</span>
                  <ChevronRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </ExploradorCarta>
      ) : null}
    </>
  )
}
