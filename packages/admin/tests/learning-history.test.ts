import { expect, test } from 'bun:test'
import type {
  LessonHistoryPreview,
  LessonHistorySubjectPreview,
} from '@sistemazero/core/learning-identity'
import {
  decisionCommands,
  defaultSelection,
  gatedFamilies,
  learningHistoryErrorMessage,
  proposalText,
  reasonIssue,
  selectedLearners,
  splitDecisionBatches,
} from '../src/lib/learning-history'

const sha = (c: string) => c.repeat(64)
let n = 0
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`

function subject(
  kind: 'adult_account' | 'learner_profile' | null,
  extra: Partial<LessonHistorySubjectPreview> = {},
): LessonHistorySubjectPreview {
  const id = uuid()
  return {
    subjectId: id,
    itemSourceHash: sha('b'),
    identityHash: sha('c'),
    identity: { id, account: null, profile: null, creation: null },
    identityCase: kind === 'learner_profile' ? 'learner_only' : kind ? 'adult_only' : 'missing',
    creatorAccountSnapshotId: kind === 'learner_profile' ? uuid() : kind ? id : null,
    canonicalLearnerExists: false,
    currentDecisionId: null,
    proposal: kind
      ? { state: 'classified', assignments: [{ subjectKind: kind, lessonIds: [uuid(), uuid()] }] }
      : { state: 'needs_review' },
    lessons: [],
    fills: { lessonEvidence: 0, studioSubmissions: 0 },
    ...extra,
  }
}

function preview(subjects: LessonHistorySubjectPreview[]): LessonHistoryPreview {
  return {
    planId: uuid(),
    planHash: sha('a'),
    subjects,
    totals: {
      subjects: subjects.length,
      lessons: 0,
      proposedAdult: 0,
      proposedLearner: 0,
      needsReview: 0,
      blockedLessons: 0,
      fills: { lessonEvidence: 0, studioSubmissions: 0 },
      familiesGated: 0,
    },
  }
}

test('seleção padrão inclui só propostas classificadas e ainda não decididas', () => {
  const adult = subject('adult_account'),
    child = subject('learner_profile'),
    review = subject(null),
    decided = subject('adult_account', { currentDecisionId: uuid() })
  const selected = defaultSelection(preview([adult, child, review, decided]))
  expect([...selected].sort()).toEqual([adult.subjectId, child.subjectId].sort())
  expect(proposalText(adult)).toBe('2 aulas como adulto')
  expect(proposalText(review)).toBe('Precisa de revisão')
})

test('o passo das crianças só vale para quem tem aula de criança; famílias contadas uma vez', () => {
  const creator = uuid()
  const a = subject('learner_profile', { creatorAccountSnapshotId: creator }),
    b = subject('learner_profile', { creatorAccountSnapshotId: creator }),
    c = subject('learner_profile', { canonicalLearnerExists: true }),
    adult = subject('adult_account'),
    review = subject(null)
  const p = preview([a, b, c, adult, review]),
    selected = new Set([a, b, c, adult, review].map((row) => row.subjectId))
  expect(selectedLearners(p, selected)).toBe(3)
  expect(gatedFamilies(p, selected)).toBe(1)
  const commands = decisionCommands({
    preview: p,
    selected,
    reason: '  Conferido com a família e o curso.  ',
    confirmLearnerHistory: true,
    newId: uuid,
  })
  expect(commands.map((row) => row.confirmLearnerHistory)).toEqual([true, true, true, false, false])
  expect(commands[0]?.reason).toBe('Conferido com a família e o curso.')
  expect(commands[0]).toMatchObject({
    planId: p.planId,
    expectedPlanHash: p.planHash,
    expectedSourceHash: a.itemSourceHash,
    expectedIdentityHash: a.identityHash,
    replaces: null,
    decision: { state: 'classified', basis: 'reviewed_lesson_history' },
  })
  expect(commands[4]?.decision).toEqual({ state: 'needs_review' })
  expect(new Set(commands.map((row) => row.id)).size).toBe(5)
})

test('lote respeita 50 itens e o teto de bytes; item maior que o teto vai sozinho', () => {
  const subjects = Array.from({ length: 120 }, () => subject('adult_account'))
  const p = preview(subjects)
  const commands = decisionCommands({
    preview: p,
    selected: new Set(subjects.map((row) => row.subjectId)),
    reason: 'x'.repeat(30),
    confirmLearnerHistory: false,
    newId: uuid,
  })
  expect(splitDecisionBatches(commands).map((batch) => batch.length)).toEqual([50, 50, 20])
  const small = splitDecisionBatches(commands.slice(0, 5), 1200)
  expect(small.every((batch) => batch.length >= 1)).toBe(true)
  expect(small.flat().length).toBe(5)
  expect(small.length).toBeGreaterThan(1)
})

test('motivo e recados de erro', () => {
  expect(reasonIssue('curto')).toContain('20')
  expect(reasonIssue('x'.repeat(2001))).toContain('2000')
  expect(reasonIssue('Conferido com a família toda.')).toBeNull()
  expect(learningHistoryErrorMessage({ code: 'HISTORY_LEARNER_GATE_REQUIRED' })).toContain(
    'crianças',
  )
  expect(learningHistoryErrorMessage({ code: 'OUTRO', message: 'Frase do servidor.' })).toBe(
    'Frase do servidor.',
  )
  expect(learningHistoryErrorMessage(null)).toBe('Algo deu errado. Tente de novo.')
})
