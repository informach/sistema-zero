import type {
  CreatorMasteryId,
  CreatorMasteryJourneyFacts,
  CreatorMasteryLevel,
  MasteryReviewInput,
} from '@sistemazero/core/journey'

/**
 * Lote FK (07/12/2026): as Maestrias saíram (sem envio, fila nem prêmio). Os envios, revisões e
 * prêmios gravados ficam como histórico. Lote FC1: o currículo dos cursos (`courseCurriculum`)
 * saiu; a projeção ainda entra na reconciliação da admissão Kids (`kids-journey.repository.ts`) e
 * na conversão J5 (`adult-journey-capture.ts`), que saem com o bootstrap (FC2).
 */
export interface MasteryOwner {
  userId: string
  accountId: string | null
  audience: 'kids' | 'adult'
}
interface MasterySubmissionFact {
  id: string
  masteryId: CreatorMasteryId
  level: 1 | 2 | 3
  definition: CreatorMasteryLevel
  submittedAt: Date
}
interface MasteryReviewFact extends MasteryReviewInput {
  submissionId: string
}

/** The repository has already verified owner/account/audience; project payloads are unnecessary. */
export function masteryJourneyFacts(records: {
  submissions: readonly MasterySubmissionFact[]
  reviews: readonly MasteryReviewFact[]
  awards: CreatorMasteryJourneyFacts['masteryAwards']
}): CreatorMasteryJourneyFacts {
  const ordered = [...records.submissions].sort(
    (a, b) => a.submittedAt.getTime() - b.submittedAt.getTime() || a.id.localeCompare(b.id),
  )
  const definitions = new Map<string, CreatorMasteryJourneyFacts['masteryDefinitions'][number]>()
  const reviews = new Map(records.reviews.map((review) => [review.submissionId, review]))
  const approvals: CreatorMasteryJourneyFacts['masteryApprovals'][number][] = []
  for (const submission of ordered) {
    const key = `${submission.masteryId}:${submission.level}`
    if (!definitions.has(key))
      definitions.set(key, { masteryId: submission.masteryId, definition: submission.definition })
    const review = reviews.get(submission.id)
    if (!review) continue
    approvals.push({
      masteryId: submission.masteryId,
      level: submission.level,
      rubricVersion: submission.definition.rubric.version,
      submissionId: submission.id,
      decision: review.criteria.every((criterion) => criterion.result === 'approved')
        ? 'approved'
        : 'changes-requested',
      approvedCriteriaIds: review.criteria
        .filter((criterion) => criterion.result === 'approved')
        .map((criterion) => criterion.criterionId),
      nucleusEquivalent: review.credits.some((credit) => credit.requirementId === 'nucleus'),
      workshopCredits: review.credits
        .filter((credit) => credit.requirementId !== 'nucleus')
        .map((credit) => credit.requirementId),
    })
  }
  return {
    masteryAwards: records.awards,
    masteryApprovals: approvals,
    masteryAdmissions: [...definitions.values()].map(({ masteryId, definition }) => ({
      masteryId,
      level: definition.level,
    })),
    masteryDefinitions: [...definitions.values()],
  }
}
