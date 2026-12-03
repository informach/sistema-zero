import type { MemberLearner } from './member-learners'
import type { Platform } from './platform'

export interface LearnerSelection {
  platform: Platform
  learnerId: string | null
  subjectKind?: 'adult_account' | 'learner_profile' | null
}

export function learnerSubjectKind(learner: MemberLearner) {
  return learner.kind === 'child' ? ('learner_profile' as const) : ('adult_account' as const)
}

export function learnerSelectionKey(learner: MemberLearner) {
  return `${learnerSubjectKind(learner)}:${learner.id}`
}

export function resolveMemberLearner(input: {
  learners: readonly MemberLearner[]
  platform: Platform
  selection: LearnerSelection
}): MemberLearner | undefined {
  const { learners, platform, selection } = input
  if (selection.platform === platform && selection.learnerId) {
    const matches = learners.filter((learner) => learner.id === selection.learnerId)
    if (selection.subjectKind)
      return matches.find((learner) => learnerSubjectKind(learner) === selection.subjectKind)
    // Um endereço antigo sem namespace só é aceito se houver um único candidato.
    return matches.length === 1 ? matches[0] : undefined
  }
  return (
    (platform === 'kids' ? learners.find((learner) => learner.kind === 'child') : undefined) ??
    learners[0]
  )
}
