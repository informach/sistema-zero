import type {
  ClassifyLessonHistory,
  LessonHistoryBatchResult,
  LessonHistoryIdentityCase,
  LessonHistoryPreview,
  LessonHistorySubjectPreview,
} from '@sistemazero/core/learning-identity'

/** Same value as the Gateway and Members limits; batches above it are split here. */
export const LEARNING_HISTORY_BATCH_BYTES = 1_000_000
export const LEARNING_HISTORY_BATCH_ITEMS = 50
export const LEARNING_HISTORY_REASON_MIN = 20
export const LEARNING_HISTORY_REASON_MAX = 2000

export const IDENTITY_CASE_LABELS: Record<LessonHistoryIdentityCase, string> = {
  learner_only: 'Criança',
  adult_only: 'Adulto',
  same_uuid: 'Conta e perfil com o mesmo código',
  missing: 'Não encontrado no cadastro',
  inactive: 'Arquivado ou inativo',
  removal_marked: 'Conta em remoção',
  creator_divergent: 'Responsável divergente',
  adult_fenced: 'Conta adulta encerrada',
  learner_conflict: 'Registro da criança divergente',
}

const KIND_LABELS = { adult_account: 'adulto', learner_profile: 'criança' } as const

export function proposalText(subject: LessonHistorySubjectPreview) {
  if (subject.proposal.state === 'needs_review') return 'Precisa de revisão'
  return subject.proposal.assignments
    .map(
      (row) =>
        `${row.lessonIds.length} ${row.lessonIds.length === 1 ? 'aula' : 'aulas'} como ${KIND_LABELS[row.subjectKind]}`,
    )
    .join(' · ')
}

export function hasLearnerAssignment(subject: LessonHistorySubjectPreview) {
  return (
    subject.proposal.state === 'classified' &&
    subject.proposal.assignments.some((row) => row.subjectKind === 'learner_profile')
  )
}

/** Proposals the operator can confirm as they are: classified ones, never already decided. */
export function defaultSelection(preview: LessonHistoryPreview) {
  return new Set(
    preview.subjects
      .filter((row) => row.proposal.state === 'classified' && row.currentDecisionId === null)
      .map((row) => row.subjectId),
  )
}

/** Families whose legacy deletion becomes blocked by the selected children (upper bound). */
export function gatedFamilies(preview: LessonHistoryPreview, selected: ReadonlySet<string>) {
  return new Set(
    preview.subjects
      .filter(
        (row) =>
          selected.has(row.subjectId) && hasLearnerAssignment(row) && !row.canonicalLearnerExists,
      )
      .map((row) => row.creatorAccountSnapshotId),
  ).size
}

export function selectedLearners(preview: LessonHistoryPreview, selected: ReadonlySet<string>) {
  return preview.subjects.filter((row) => selected.has(row.subjectId) && hasLearnerAssignment(row))
    .length
}

/**
 * One reviewed command per subject, with its own nonce. The gate goes only on subjects with
 * learner lessons (Members refuses it elsewhere); the proposal is sent exactly as previewed.
 */
export function decisionCommands(input: {
  preview: LessonHistoryPreview
  selected: ReadonlySet<string>
  reason: string
  confirmLearnerHistory: boolean
  newId: () => string
}): ClassifyLessonHistory[] {
  const reason = input.reason.trim()
  return input.preview.subjects
    .filter((row) => input.selected.has(row.subjectId))
    .map((row) => ({
      id: input.newId(),
      planId: input.preview.planId,
      subjectId: row.subjectId,
      expectedPlanHash: input.preview.planHash,
      expectedSourceHash: row.itemSourceHash,
      expectedIdentityHash: row.identityHash,
      replaces: row.currentDecisionId,
      reason,
      confirmLearnerHistory: input.confirmLearnerHistory && hasLearnerAssignment(row),
      decision:
        row.proposal.state === 'classified'
          ? {
              state: 'classified',
              basis: 'reviewed_lesson_history',
              assignments: row.proposal.assignments.map((a) => ({
                subjectKind: a.subjectKind,
                lessonIds: [...a.lessonIds],
              })),
            }
          : { state: 'needs_review' },
    }))
}

const size = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length

/** Splits into batches of at most 50 items and ~1 MB; a single oversized item goes alone. */
export function splitDecisionBatches(
  items: readonly ClassifyLessonHistory[],
  maxBytes = LEARNING_HISTORY_BATCH_BYTES,
  maxItems = LEARNING_HISTORY_BATCH_ITEMS,
) {
  const batches: ClassifyLessonHistory[][] = []
  let current: ClassifyLessonHistory[] = []
  for (const item of items) {
    const next = [...current, item]
    if (current.length && (next.length > maxItems || size({ items: next }) > maxBytes)) {
      batches.push(current)
      current = [item]
    } else current = next
  }
  if (current.length) batches.push(current)
  return batches
}

export function reasonIssue(reason: string) {
  const length = reason.trim().length
  if (length < LEARNING_HISTORY_REASON_MIN)
    return `Escreva o motivo com pelo menos ${LEARNING_HISTORY_REASON_MIN} caracteres.`
  if (length > LEARNING_HISTORY_REASON_MAX)
    return `O motivo tem no máximo ${LEARNING_HISTORY_REASON_MAX} caracteres.`
  return null
}

export const RESULT_LABELS: Record<LessonHistoryBatchResult['state'], string> = {
  recorded: 'Registrada',
  replayed: 'Já registrada',
  refused: 'Recusada',
  not_attempted: 'Não tentada',
}

const ERROR_MESSAGES: Record<string, string> = {
  HISTORY_CLASSIFICATION_CONFLICT:
    'Os fatos ou o cadastro mudaram desde a conferência. Confira de novo antes de decidir.',
  HISTORY_LEARNER_GATE_REQUIRED: 'Confirme o passo das crianças antes de registrar.',
  LEARNING_HISTORY_SOURCE_UNAVAILABLE: 'O cadastro não respondeu. Tente de novo em instantes.',
  STAFF_AUTHORITY_UNAVAILABLE:
    'Não consegui confirmar a sua autorização agora. Tente de novo em instantes.',
}

export function learningHistoryErrorMessage(error: { code?: string; message?: string } | null) {
  if (error?.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code] as string
  return error?.message || 'Algo deu errado. Tente de novo.'
}
