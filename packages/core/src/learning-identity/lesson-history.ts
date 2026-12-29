import { z } from 'zod'
import { Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import type { HistoryIdentityRecordSchema } from './history-inspection'

/**
 * Qualified classification of legacy lesson facts (P1-02, A1+A2 step 1). The unit of review is
 * the physical `user_id` of the eleven legacy sources; a decision binds a reviewed set of its
 * lessons to one storage namespace. Nothing here grants a license, guardianship or payment.
 */
export const LESSON_HISTORY_SOURCES = [
  'lessonSectionProgress',
  'lessonEvidence',
  'lessonNavigation',
  'lessonBlockProgress',
  'learningAttempts',
  'lessonCompletions',
  'lessonProgress',
  'quizAttempts',
  'studioSubmissions',
  'galleryCopyAttempts',
  'studioLessonBindings',
] as const
export type LessonHistorySource = (typeof LESSON_HISTORY_SOURCES)[number]

/** Sources whose `account_id` can be NULL; a decision fills only NULL, never a divergent value. */
export const LESSON_HISTORY_FILLABLE_SOURCES = ['lessonEvidence', 'studioSubmissions'] as const
export type LessonHistoryFillableSource = (typeof LESSON_HISTORY_FILLABLE_SOURCES)[number]

export const LESSON_HISTORY_CAPTURE_MAX = 200
export const LESSON_HISTORY_BATCH_MAX = 50
export const LESSON_HISTORY_DECISION_LESSONS_MAX = 1000

const count = z.number().int().min(0).max(2_147_483_647)
const SourceCountsSchema = z.strictObject(
  Object.fromEntries(LESSON_HISTORY_SOURCES.map((key) => [key, count])) as Record<
    LessonHistorySource,
    typeof count
  >,
)
const FillCountsSchema = z.strictObject({ lessonEvidence: count, studioSubmissions: count })

const uniqueIds = (ids: readonly string[]) => new Set(ids).size === ids.length

export const CaptureLessonHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  after: IdentityUuidSchema.nullable(),
  limit: z.number().int().min(1).max(LESSON_HISTORY_CAPTURE_MAX),
  reason: z.string().trim().min(5).max(1000),
})
export type CaptureLessonHistory = z.infer<typeof CaptureLessonHistorySchema>

/** Captured facts of one (subject, lesson); `sourceHash` is computed by PostgreSQL in UTC. */
export const LessonHistoryLessonSchema = z.strictObject({
  lessonId: IdentityUuidSchema,
  counts: SourceCountsSchema,
  nullProvenance: FillCountsSchema,
  provenanceAccounts: z.array(IdentityUuidSchema).max(64),
  sourceHash: Sha256Schema,
})
export type LessonHistoryLesson = z.infer<typeof LessonHistoryLessonSchema>

export const LessonHistoryItemSchema = z.strictObject({
  subjectId: IdentityUuidSchema,
  lessons: z.array(LessonHistoryLessonSchema).min(1),
  sourceHash: Sha256Schema,
})
export type LessonHistoryItem = z.infer<typeof LessonHistoryItemSchema>

export interface LessonHistoryPlan {
  id: string
  sourceVersion: 'learning-lessons-v1'
  after: string | null
  upperBound: string | null
  sourceHash: string
  capturedBy: string
  createdAt: string
  items: LessonHistoryItem[]
}

const AssignmentSchema = z.strictObject({
  subjectKind: z.enum(['adult_account', 'learner_profile']),
  lessonIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(LESSON_HISTORY_DECISION_LESSONS_MAX)
    .refine(uniqueIds, 'Aulas repetidas.'),
})

export const LessonHistoryDecisionSchema = z.discriminatedUnion('state', [
  z
    .strictObject({
      state: z.literal('classified'),
      basis: z.literal('reviewed_lesson_history'),
      assignments: z.array(AssignmentSchema).min(1).max(2),
    })
    .superRefine((value, ctx) => {
      const kinds = value.assignments.map((row) => row.subjectKind),
        lessons = value.assignments.flatMap((row) => row.lessonIds)
      if (!uniqueIds(kinds) || !uniqueIds(lessons))
        ctx.addIssue({ code: 'custom', message: 'Cada aula pertence a um único espaço.' })
    }),
  z.strictObject({ state: z.literal('needs_review') }),
])
export type LessonHistoryDecision = z.infer<typeof LessonHistoryDecisionSchema>

/** One subject, one nonce. The operator's authority comes from the boundary, never the body. */
export const ClassifyLessonHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  planId: IdentityUuidSchema,
  subjectId: IdentityUuidSchema,
  expectedPlanHash: Sha256Schema,
  expectedSourceHash: Sha256Schema,
  expectedIdentityHash: Sha256Schema,
  replaces: IdentityUuidSchema.nullable(),
  reason: z.string().trim().min(20).max(2000),
  confirmLearnerHistory: z.boolean(),
  decision: LessonHistoryDecisionSchema,
})
export type ClassifyLessonHistory = z.infer<typeof ClassifyLessonHistorySchema>

export const ClassifyLessonHistoryBatchSchema = z
  .strictObject({
    items: z.array(ClassifyLessonHistorySchema).min(1).max(LESSON_HISTORY_BATCH_MAX),
  })
  .superRefine((value, ctx) => {
    if (
      !uniqueIds(value.items.map((row) => row.id)) ||
      !uniqueIds(value.items.map((row) => row.subjectId))
    )
      ctx.addIssue({ code: 'custom', message: 'Um pedido por pessoa, cada um com nonce próprio.' })
  })
export type ClassifyLessonHistoryBatch = z.infer<typeof ClassifyLessonHistoryBatchSchema>

/** Current course of a lesson decides which namespace the native reader accepts. */
export type LessonHistoryCourseFit = 'learner_profile' | 'adult_account' | 'missing'

export type LessonHistoryBlocker =
  | 'course_mismatch'
  | 'divergent_provenance'
  | 'already_bound'
  | 'facts_changed'

export interface LessonHistoryLessonPreview extends LessonHistoryLesson {
  courseId: string | null
  courseFit: LessonHistoryCourseFit
  suggestedKind: 'adult_account' | 'learner_profile' | null
  blockers: LessonHistoryBlocker[]
}

export type LessonHistoryIdentityCase =
  | 'learner_only'
  | 'adult_only'
  | 'same_uuid'
  | 'missing'
  | 'inactive'
  | 'removal_marked'
  | 'creator_divergent'
  | 'adult_fenced'
  | 'learner_conflict'

export interface LessonHistorySubjectPreview {
  subjectId: string
  itemSourceHash: string
  identityHash: string
  identity: z.infer<typeof HistoryIdentityRecordSchema>
  identityCase: LessonHistoryIdentityCase
  creatorAccountSnapshotId: string | null
  canonicalLearnerExists: boolean
  currentDecisionId: string | null
  proposal:
    | {
        state: 'classified'
        assignments: { subjectKind: 'adult_account' | 'learner_profile'; lessonIds: string[] }[]
      }
    | { state: 'needs_review' }
  lessons: LessonHistoryLessonPreview[]
  fills: z.infer<typeof FillCountsSchema>
}

export interface LessonHistoryPreview {
  planId: string
  planHash: string
  subjects: LessonHistorySubjectPreview[]
  totals: {
    subjects: number
    lessons: number
    proposedAdult: number
    proposedLearner: number
    needsReview: number
    blockedLessons: number
    fills: z.infer<typeof FillCountsSchema>
    /** Creator accounts whose legacy deletion becomes blocked by a new canonical learner. */
    familiesGated: number
  }
}

export interface LessonHistoryDecisionView {
  id: string
  planId: string
  subjectId: string
  sourceHash: string
  identityHash: string
  state: 'classified' | 'needs_review'
  creatorAccountSnapshotId: string | null
  assignments: { subjectKind: 'adult_account' | 'learner_profile'; lessonIds: string[] }[]
  effects: {
    lessonId: string
    beforeHash: string
    afterHash: string
    filled: z.infer<typeof FillCountsSchema>
  }[]
  learnerGate: boolean
  replaces: string | null
  reviewedBy: string
  createdAt: string
}

export type LessonHistoryBatchResult =
  | {
      id: string
      subjectId: string
      state: 'recorded' | 'replayed'
      decision: LessonHistoryDecisionView
    }
  | { id: string; subjectId: string; state: 'refused'; code: string; message: string }
  | { id: string; subjectId: string; state: 'not_attempted' }

/** Objective gate of the consumer cutover: unbound legacy (subject, lesson) pairs per source. */
export interface LessonHistoryCoverage {
  checkedAt: string
  unboundSubjects: number
  unboundLessons: number
  bySource: Record<LessonHistorySource, number>
  heads: { classified: number; needsReview: number }
}
