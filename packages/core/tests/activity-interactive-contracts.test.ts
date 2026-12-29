import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityCompletionPolicySchema,
  type AttemptCompletionFacts,
  decideAttemptCompletion,
  deriveCompletionPolicy,
  RecordActivityInteractionCommandSchema,
  SubmitActivityInteractionsCommandSchema,
} from '../src/activity-attempts'
import { toActivityMediationGuide } from '../src/activity-guidance'
import {
  ActivityDraftContentSchema,
  ActivityPublicationContentSchema,
  activityMaterialBindings,
  diagnoseActivityDraft,
  LearnerActivityContentSchema,
  qualifyEditorialReview,
  toLearnerActivityContent,
} from '../src/activity-library'
import { interactiveFixture } from './support/activity-interactive-fixture'
import { first, fixture, required, withStep, withVariant } from './support/activity-library-fixture'

const facts = (changes: Partial<AttemptCompletionFacts> = {}): AttemptCompletionFacts => ({
  profileId: randomUUID(),
  startSha256: {},
  projects: [],
  checks: [],
  declarations: [],
  confirmations: [],
  confirmerAvailable: false,
  ...changes,
})

describe('interactive publication without an artificial project', () => {
  test('one interactive step, inline instructions and inline guidance are publishable', () => {
    const content = interactiveFixture()
    const diagnosis = diagnoseActivityDraft(ActivityDraftContentSchema.parse(content), {
      curriculumFramework: null,
    })
    expect(diagnosis.issues).toEqual([])
    expect(diagnosis.content).toEqual(content)
    expect(activityMaterialBindings(content)).toEqual([])
    expect(first(content.variants).baseline).toBeNull()
  })

  test('legacy project content round trips without materializing new fields', () => {
    const original = fixture()
    const json = JSON.stringify(original)
    const parsed = ActivityPublicationContentSchema.parse(JSON.parse(json))
    expect(JSON.stringify(parsed)).toBe(json)
    expect(Object.hasOwn(first(parsed.variants), 'modality')).toBe(false)
    const policy = required(deriveCompletionPolicy(parsed, first(parsed.variants).id))
    expect(policy.policyVersion).toBe('sz-activity-attempt-v1')
  })

  test('project requirements remain mandatory', () => {
    const content = fixture()
    for (const candidate of [
      withVariant(content, { baseline: null }),
      withVariant(content, { solution: null }),
      withVariant(content, { requiredChanges: [] }),
      withStep(content, 0, { learnerDocument: null }),
      { ...content, playtestProcedure: [] },
      { ...content, homeGuide: null, homeGuidance: ['Orientação inline não substitui o projeto.'] },
    ])
      expect(ActivityPublicationContentSchema.safeParse(candidate).success).toBe(false)
  })

  test('interactive mode cannot hide project obligations or use an unlinked answer criterion', () => {
    const content = interactiveFixture()
    const legacy = first(fixture().variants)
    const criterion = first(content.criteria)
    for (const candidate of [
      withVariant(content, { modality: undefined }),
      withVariant(content, { format: 'build' }),
      withVariant(content, { baseline: legacy.baseline }),
      withVariant(content, { solution: legacy.solution }),
      withVariant(content, { requiredChanges: ['Mude um bloco.'] }),
      withVariant(content, { studio: { assembler: true } }),
      withStep(content, 0, { criterionIds: [] }),
      { ...content, criteria: [{ ...criterion, ruleRef: 'studio-objective:qualquer' }] },
      { ...content, criteria: [{ ...criterion, verification: 'editorial_observation' }] },
      { ...content, homeGuidance: [] },
    ])
      expect(ActivityPublicationContentSchema.safeParse(candidate).success).toBe(false)
  })

  test('a private solution never travels in learner or family guidance projections', () => {
    const content = interactiveFixture()
    const learner = required(toLearnerActivityContent(content, first(content.variants).id))
    const guide = required(
      toActivityMediationGuide(content, {
        libraryId: randomUUID(),
        activityId: randomUUID(),
        revisionId: randomUUID(),
      }),
    )
    expect(guide.homeGuidance).toEqual([...(content.homeGuidance ?? [])])
    expect(first(guide.variants).tool).toBeNull()
    expect(JSON.stringify(learner).includes('solution')).toBe(false)
    expect(JSON.stringify(learner).includes('Primeiro planeje')).toBe(false)
    expect(JSON.stringify(guide).includes('solution')).toBe(false)
    expect(JSON.stringify(guide).includes('Primeiro planeje')).toBe(false)
    expect(
      LearnerActivityContentSchema.safeParse({
        ...learner,
        steps: first(content.variants).steps,
      }).success,
    ).toBe(false)
  })

  test('the human editorial review remains required and checks each criterion', () => {
    const content = interactiveFixture()
    const observation = {
      variantId: first(content.variants).id,
      criterionId: first(content.criteria).id,
      baseline: 'not_met' as const,
      solution: 'met' as const,
      note: 'Conferida a ordem proposta e uma resposta fora de ordem.',
    }
    expect(qualifyEditorialReview(content, [observation])).toEqual([])
    expect(qualifyEditorialReview(content, []).map((issue) => issue.code)).toContain(
      'REVIEW_CRITERIA_MISMATCH',
    )
    expect(
      qualifyEditorialReview(content, [{ ...observation, solution: 'not_met' }]).map(
        (issue) => issue.code,
      ),
    ).toContain('SOLUTION_NOT_MEETING')
    expect(
      qualifyEditorialReview(content, [{ ...observation, baseline: 'met' }]).map(
        (issue) => issue.code,
      ),
    ).toContain('BASELINE_ALREADY_SATISFIES')
  })
})

describe('interactive attempt policy and commands', () => {
  test('the browser submits work, not an authoritative result', () => {
    const command = {
      operationId: randomUUID(),
      expectedVersion: 1,
      stepId: randomUUID(),
      action: 'save',
      state: { kind: 'ordering', order: [] },
      withSupport: false,
    }
    expect(RecordActivityInteractionCommandSchema.safeParse(command).success).toBe(true)
    for (const extra of [
      { result: 'passed' },
      { profileId: randomUUID() },
      { correct: true },
      { expectedVersion: 0 },
    ])
      expect(
        RecordActivityInteractionCommandSchema.safeParse({ ...command, ...extra }).success,
      ).toBe(false)
  })

  test('the exam delivery sends every answer once, never a result', () => {
    const item = {
      stepId: randomUUID(),
      state: { kind: 'choice', choiceId: 'blank' },
      withSupport: false,
    }
    const command = {
      operationId: randomUUID(),
      expectedVersion: 1,
      action: 'submit',
      items: [item, { ...item, stepId: randomUUID() }],
    }
    const aceita = (value: unknown) =>
      SubmitActivityInteractionsCommandSchema.safeParse(value).success
    expect(aceita(command)).toBe(true)
    for (const extra of [
      { action: 'save' },
      { items: [] },
      { items: [item, item] },
      { items: [{ ...item, result: 'passed' }] },
      { items: Array.from({ length: 61 }, () => ({ ...item, stepId: randomUUID() })) },
      { profileId: randomUUID() },
    ])
      expect(aceita({ ...command, ...extra })).toBe(false)
  })

  test('a single-step v2 policy requires the server-evaluated latest response', () => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    const stepId = first(variant.steps).id
    const policy = required(deriveCompletionPolicy(content, variant.id))
    expect(policy.policyVersion).toBe('sz-activity-attempt-v2')
    expect(policy.requirements).toEqual([{ kind: 'interactive_response', stepId }])
    expect(
      ActivityCompletionPolicySchema.safeParse({
        ...policy,
        policyVersion: 'sz-activity-attempt-v1',
      }).success,
    ).toBe(false)
    for (const requirements of [
      [{ kind: 'authored_revision', stepId }],
      [{ kind: 'interactive_response', stepId: randomUUID() }],
      [...policy.requirements, ...policy.requirements],
    ])
      expect(ActivityCompletionPolicySchema.safeParse({ ...policy, requirements }).success).toBe(
        false,
      )
    expect(decideAttemptCompletion(policy, facts()).kind).toBe('incomplete')
    for (const result of ['saved', 'not_yet'] as const)
      expect(
        decideAttemptCompletion(
          policy,
          facts({ interactions: [{ stepId, result, withSupport: false }] }),
        ).kind,
      ).toBe('incomplete')
    expect(
      decideAttemptCompletion(
        policy,
        facts({ interactions: [{ stepId, result: 'passed', withSupport: false }] }),
      ),
    ).toEqual({ kind: 'complete', mode: 'independent' })
    expect(
      decideAttemptCompletion(
        policy,
        facts({ interactions: [{ stepId, result: 'passed', withSupport: true }] }),
      ),
    ).toEqual({ kind: 'complete', mode: 'with_support' })
  })

  test('a new saved or incorrect response invalidates an older pass', () => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    const stepId = first(variant.steps).id
    const policy = required(deriveCompletionPolicy(content, variant.id))
    expect(
      decideAttemptCompletion(
        policy,
        facts({
          interactions: [
            { stepId, result: 'passed', withSupport: false },
            { stepId, result: 'saved', withSupport: false },
          ],
        }),
      ).kind,
    ).toBe('incomplete')
  })

  test('reflection is a separate declaration and cannot be substituted by the puzzle pass', () => {
    const content = interactiveFixture()
    const variant = first(content.variants)
    const stepId = first(variant.steps).id
    const reflectionId = randomUUID()
    const published = ActivityPublicationContentSchema.parse(
      withVariant(content, {
        steps: [
          ...variant.steps,
          {
            id: reflectionId,
            title: 'Conte como pensou',
            learnerDocument: null,
            workspace: { kind: 'reflection', statements: ['Mudei minha primeira escolha.'] },
            criterionIds: [],
            assets: [],
          },
        ],
      }),
    )
    const policy = required(deriveCompletionPolicy(published, variant.id))
    const interactions = [{ stepId, result: 'passed' as const, withSupport: false }]
    expect(decideAttemptCompletion(policy, facts({ interactions })).kind).toBe('incomplete')
    expect(
      decideAttemptCompletion(
        policy,
        facts({
          interactions,
          declarations: [
            {
              stepId: reflectionId,
              criterionId: null,
              projectRevision: null,
              withSupport: false,
            },
          ],
        }),
      ).kind,
    ).toBe('complete')
  })
})
