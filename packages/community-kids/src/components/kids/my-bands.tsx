import { AGE_BANDS, type AgeBand, nextAgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { bandColor, bandName } from '@/lib/band-tracks'

export interface BandStep {
  band: AgeBand
  state: 'past' | 'current' | 'next'
  line: string
}

const trilhas = (n: number) => (n === 1 ? '1 trilha' : `${n} trilhas`)

/**
 * "Minhas faixas" (prancha Kids-Perfil da proposta de trilhas de 06/12/2026): as faixas que a
 * criança já passou (com as trilhas completas de cada uma), a de agora (com as trilhas começadas)
 * e a próxima (com os desafios dela já feitos). As faixas à frente da próxima não aparecem, e a
 * anterior em que ela não fez nada (quem chegou já no Construtor) também não.
 */
export function bandSteps(view: LearnerTracksView): BandStep[] {
  const current = view.band.band
  if (!current) return []
  const past = AGE_BANDS.slice(0, AGE_BANDS.indexOf(current)).filter((band) =>
    view.review.some((track) => track.ageBand === band && track.done > 0),
  )
  const completed = (band: AgeBand) =>
    [...view.review, ...view.official].filter(
      (track) => track.ageBand === band && track.total > 0 && track.done === track.total,
    ).length
  const started = view.official.filter((track) => track.done > 0).length
  const next = nextAgeBand(current)
  const challengesDone = view.challenges?.items.filter((item) => item.done).length ?? 0
  return [
    ...past.map((band) => ({
      band,
      state: 'past' as const,
      line: `${trilhas(completed(band))} ${completed(band) === 1 ? 'completa' : 'completas'}`,
    })),
    {
      band: current,
      state: 'current' as const,
      line: `Você está aqui · ${trilhas(started)} ${started === 1 ? 'começada' : 'começadas'}`,
    },
    ...(next
      ? [
          {
            band: next,
            state: 'next' as const,
            line: `A próxima faixa · ${challengesDone === 1 ? '1 desafio dela feito' : `${challengesDone} desafios dela feitos`}`,
          },
        ]
      : []),
  ]
}

export function MyBands({
  view,
  catalog,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
}) {
  const steps = bandSteps(view)
  if (steps.length === 0) return null
  return (
    <section aria-labelledby="minhas-faixas" className="rounded-[1.75rem] bg-card p-5 md:p-7">
      <h2 id="minhas-faixas" className="sz-display text-xl md:text-[1.375rem]">
        Minhas faixas
      </h2>
      <ol className="mt-4 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
        {steps.map((step) => (
          <li
            key={step.band}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={`rounded-[1.25rem] px-5 py-4 ${step.state === 'next' ? 'bg-background' : 'text-white'}`}
            style={
              step.state === 'next' ? undefined : { backgroundColor: bandColor(step.band, catalog) }
            }
          >
            <p
              className={`sz-display text-[1.375rem] leading-tight ${step.state === 'next' ? 'text-muted-foreground' : ''}`}
            >
              {bandName(step.band, catalog)}
            </p>
            <p
              className={`mt-1 font-medium text-sm ${step.state === 'next' ? 'text-muted-foreground' : 'text-white/90'}`}
            >
              {step.line}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
