import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  type LearnerPedagogicalClassification,
  learningDifficultyLabel,
  reviewedClassificationsForBand,
} from '@sistemazero/core/learning-difficulty'
import { Selo } from '@sistemazero/member-shell/components/kids'

/** A faixa acompanha o nível: a classificação pertence ao conteúdo, nunca à criança. */
export function PedagogicalDifficultyBadges({
  classifications,
  ageBand,
}: {
  classifications?: readonly LearnerPedagogicalClassification[]
  ageBand: AgeBand | null | undefined
}) {
  const reviewed = reviewedClassificationsForBand(classifications, ageBand ?? null)
  if (reviewed.length === 0) return null
  return (
    <span className="flex flex-wrap gap-2">
      {reviewed.map((entry) => (
        <Selo key={`${entry.ageBand}:${entry.topic}`}>
          {`${entry.topic}: ${learningDifficultyLabel(entry.difficulty)} · ${AGE_BAND_DEFINITIONS[entry.ageBand].defaultName}`}
        </Selo>
      ))}
    </span>
  )
}
