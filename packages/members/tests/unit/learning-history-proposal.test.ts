import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ClassifyLessonHistorySchema,
  LESSON_HISTORY_DECISION_LESSONS_MAX,
} from '@sistemazero/core/learning-identity'
import { lessonHistoryProposal } from '../../src/infrastructure/persistence/drizzle/learning-history-preview.reader'

test('pessoa com mais aulas que o teto de uma decisão recebe uma proposta que o comando aceita', () => {
  // Review 3075ad251: 1001 assignable lessons produced a proposal the batch schema refuses (400).
  const previews = Array.from({ length: LESSON_HISTORY_DECISION_LESSONS_MAX + 1 }, () => ({
    lessonId: randomUUID(),
    blockers: [],
  })).sort((a, b) => (a.lessonId < b.lessonId ? -1 : 1))
  const { proposal, assignable } = lessonHistoryProposal('adult_account', previews)
  expect(proposal.state).toBe('classified')
  expect(assignable.length).toBe(LESSON_HISTORY_DECISION_LESSONS_MAX)
  expect(assignable).toEqual(
    previews.slice(0, LESSON_HISTORY_DECISION_LESSONS_MAX).map((row) => row.lessonId),
  )
  const parsed = ClassifyLessonHistorySchema.safeParse({
    id: randomUUID(),
    planId: randomUUID(),
    subjectId: randomUUID(),
    expectedPlanHash: 'a'.repeat(64),
    expectedSourceHash: 'b'.repeat(64),
    expectedIdentityHash: 'c'.repeat(64),
    replaces: null,
    reason: 'Conferido com o histórico da família.',
    confirmLearnerHistory: false,
    decision:
      proposal.state === 'classified'
        ? {
            state: 'classified',
            basis: 'reviewed_lesson_history',
            assignments: proposal.assignments,
          }
        : proposal,
  })
  expect(parsed.success).toBe(true)
})

test('aulas bloqueadas ficam fora; sem espaço único, a pessoa precisa de revisão', () => {
  const free = randomUUID(),
    blocked = randomUUID()
  const previews = [
    { lessonId: free, blockers: [] },
    { lessonId: blocked, blockers: ['facts_changed' as const] },
  ]
  expect(lessonHistoryProposal('learner_profile', previews).assignable).toEqual([free])
  expect(lessonHistoryProposal(null, previews).proposal).toEqual({ state: 'needs_review' })
})
