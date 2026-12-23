import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityAssessmentHistoryItemSchema,
  type ActivityItemObservationFact,
  ActivityLearningQuerySchema,
  activityAssessmentNovelty,
  activitySkillObservations,
} from '../src/activity-learning'
import { ActivityTrackImportIndexSchema } from '../src/activity-manifests'

const fact = (change: Partial<ActivityItemObservationFact> = {}): ActivityItemObservationFact => ({
  sourceNamespace: 'tests.learning',
  skillKey: 'sequencia',
  sourceItemId: 'item-1',
  problemFamilyKey: 'familia-1',
  purpose: 'independent-practice',
  firstResult: 'passed',
  firstWithSupport: false,
  firstAt: '2026-12-08T12:00:00Z',
  firstMode: 'practice',
  responses: 1,
  supportedResponses: 0,
  recordedResponses: 0,
  lastAt: '2026-12-08T12:00:00Z',
  ...change,
})

test('participação, conclusão e repetição não fabricam domínio nem novos itens independentes', () => {
  const [result] = activitySkillObservations(
    [
      fact({ firstResult: 'not_yet', responses: 8 }),
      fact({ sourceItemId: 'item-2', firstWithSupport: true, supportedResponses: 1 }),
      fact({ sourceItemId: 'item-3', firstResult: 'recorded', recordedResponses: 1 }),
      fact({ sourceItemId: 'item-4', firstMode: 'exam' }),
      fact({ sourceItemId: 'item-4', firstMode: 'exam' }),
    ],
    [
      {
        sourceNamespace: 'tests.learning',
        skillKey: 'sequencia',
        startedAttempts: 5,
        completedAttempts: 4,
      },
    ],
  )
  expect(result).toMatchObject({
    startedAttempts: 5,
    completedAttempts: 4,
    answeredItems: 4,
    submittedResponses: 11,
    independentItems: 0,
    assessmentItems: 1,
    correctAssessmentItems: 1,
    recordedExplanations: 1,
    mastery: 'not_inferred',
    observation: 'participation',
  })
})

test('apoio de acesso preserva a evidência; diversidade depende de famílias e dias locais', () => {
  const facts = [
    fact({ firstAt: '2026-12-08T01:00:00Z', accessSupportedResponses: 1 }),
    fact({
      sourceItemId: 'item-2',
      problemFamilyKey: 'familia-2',
      firstAt: '2026-12-08T02:00:00Z',
    }),
    fact({
      sourceItemId: 'item-3',
      problemFamilyKey: 'familia-3',
      firstAt: '2026-12-08T12:00:00Z',
    }),
  ]
  expect(activitySkillObservations(facts, [])[0]).toMatchObject({
    independentItems: 3,
    independentFamilies: 3,
    independentDays: 2,
    accessSupportedResponses: 1,
    supportedResponses: 0,
    observation: 'varied_practice',
    mastery: 'not_inferred',
  })
  expect(activitySkillObservations(facts.slice(0, 2), [])[0]?.independentDays).toBe(1)
  expect(
    activitySkillObservations([facts[0]!, fact({ sourceNamespace: 'outra.origem' })], []),
  ).toHaveLength(2)
})

test('novidade distingue famílias vistas mesmo sem resposta e nunca considera banco vazio inédito', () => {
  expect(activityAssessmentNovelty(['a', 'a'], new Set())).toBe('fresh')
  expect(activityAssessmentNovelty(['a', 'b'], new Set(['a']))).toBe('mixed')
  expect(activityAssessmentNovelty(['a', 'a'], new Set(['a']))).toBe('practice')
  expect(activityAssessmentNovelty([], new Set())).toBe('practice')
})

test('transporte fecha cursor e não aceita resultado de avaliação em andamento', () => {
  expect(ActivityLearningQuerySchema.safeParse({ before: '2026-12-08T10:00:00Z' }).success).toBe(
    false,
  )
  expect(
    ActivityLearningQuerySchema.safeParse({
      before: '2026-12-08T10:00:00.123456Z',
      beforeId: randomUUID(),
    }).success,
  ).toBe(true)
  const history = {
    attemptId: randomUUID(),
    activityId: randomUUID(),
    revisionId: randomUUID(),
    revisionNumber: 2,
    libraryId: randomUUID(),
    title: 'Avaliação',
    mode: 'diagnostic',
    state: 'active',
    startedAt: '2026-12-08T10:00:00Z',
    completedAt: null,
    novelty: 'fresh',
    items: 3,
    submittedItems: 2,
    correctItems: null,
    recordedExplanations: null,
    withSupport: false,
    withAccessSupport: false,
    openedHints: 0,
  }
  expect(ActivityAssessmentHistoryItemSchema.safeParse(history).success).toBe(true)
  expect(
    ActivityAssessmentHistoryItemSchema.safeParse({ ...history, correctItems: 1 }).success,
  ).toBe(false)
  expect(
    ActivityAssessmentHistoryItemSchema.safeParse({
      ...history,
      state: 'completed',
      correctItems: 1,
      recordedExplanations: 0,
    }).success,
  ).toBe(true)
})

test('índice completo conserva 14 caminhos ordenados e impede banco reservado na prática', async () => {
  const raw = await Bun.file(
    new URL(
      '../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/trilhas.json',
      import.meta.url,
    ),
  ).json()
  const index = ActivityTrackImportIndexSchema.parse(raw)
  expect(index.tracks).toHaveLength(14)
  expect(index.tracks.reduce((sum, track) => sum + track.activityKeys.length, 0)).toBe(432)
  const first = index.tracks[0]!
  expect(
    ActivityTrackImportIndexSchema.safeParse({
      ...index,
      tracks: [
        { ...first, activityKeys: [first.diagnosticActivityKey, ...first.activityKeys.slice(1)] },
      ],
    }).success,
  ).toBe(false)
  expect(
    ActivityTrackImportIndexSchema.safeParse({ ...index, tracks: [first, first] }).success,
  ).toBe(false)
  expect(
    ActivityTrackImportIndexSchema.safeParse({ ...index, tracks: [{ ...first, path: [] }] })
      .success,
  ).toBe(false)
})
