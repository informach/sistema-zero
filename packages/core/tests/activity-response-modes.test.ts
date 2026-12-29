import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityCompletionPolicySchema,
  type AttemptCompletionFacts,
  decideAttemptCompletion,
  deriveCompletionPolicy,
} from '../src/activity-attempts'
import {
  ActivityPublicationContentSchema,
  ActivityRecordSchema,
  activityLevelReference,
  toLearnerActivityContent,
} from '../src/activity-library'
import {
  exportActivityManifestContent,
  materializeActivityManifestContent,
} from '../src/activity-manifests'
import { interactiveFixture } from './support/activity-interactive-fixture'
import { questionJustification } from './support/activity-question-fixtures'

const facts = (
  result: 'saved' | 'passed' | 'not_yet' | 'recorded',
  stepId: string,
  submitted?: boolean,
): AttemptCompletionFacts => ({
  profileId: randomUUID(),
  startSha256: {},
  projects: [],
  checks: [],
  declarations: [],
  confirmations: [],
  confirmerAvailable: false,
  interactions: [{ stepId, result, submitted, withSupport: true }],
})
const contentFor = (mode: 'mastery' | 'practice' | 'assessment') => {
  const base = interactiveFixture()
  return ActivityPublicationContentSchema.parse({
    ...base,
    variants: base.variants.map((variant) => ({ ...variant, interactionPolicy: { mode } })),
  })
}
const first = <T>(items: readonly T[]): T => {
  if (!items[0]) throw new Error('Fixture vazia')
  return items[0]
}

describe('políticas de resposta e acervo', () => {
  test('prática e avaliação exigem envio válido; salvar e campos ausentes não concluem', () => {
    for (const mode of ['practice', 'assessment'] as const) {
      const content = contentFor(mode),
        variant = first(content.variants),
        step = first(variant.steps)
      const policy = deriveCompletionPolicy(content, variant.id)
      if (!policy) throw new Error('Política ausente')
      expect(policy.policyVersion).toBe('sz-activity-attempt-v3')
      expect(decideAttemptCompletion(policy, facts('saved', step.id, false)).kind).toBe(
        'incomplete',
      )
      expect(decideAttemptCompletion(policy, facts('not_yet', step.id)).kind).toBe('incomplete')
      expect(decideAttemptCompletion(policy, facts('not_yet', step.id, true))).toEqual({
        kind: 'complete',
        mode: 'with_support',
      })
      expect(decideAttemptCompletion(policy, facts('saved', step.id, true)).kind).toBe('incomplete')
    }
  })
  test('exigir acerto continua exigindo passed; não se afrouxa a política legada', () => {
    const content = contentFor('mastery'),
      variant = first(content.variants),
      step = first(variant.steps)
    const policy = deriveCompletionPolicy(content, variant.id)
    if (!policy) throw new Error('Política ausente')
    expect(decideAttemptCompletion(policy, facts('not_yet', step.id, true)).kind).toBe('incomplete')
    expect(decideAttemptCompletion(policy, facts('passed', step.id, true)).kind).toBe('complete')
    expect(
      ActivityCompletionPolicySchema.safeParse({
        ...policy,
        policyVersion: 'sz-activity-attempt-v2',
      }).success,
    ).toBe(false)
  })
  for (const mode of ['mastery', 'practice', 'assessment'] as const) {
    test(`justificativa em ${mode} exige registro, salvo entrega explícita em branco na prova`, () => {
      const base = contentFor(mode)
      const content = ActivityPublicationContentSchema.parse({
        ...base,
        variants: base.variants.map((variant) => ({
          ...variant,
          steps: variant.steps.map((step) => ({
            ...step,
            workspace: {
              kind: 'interactive',
              interaction: { ...questionJustification, hints: [] },
            },
          })),
        })),
      })
      const variant = first(content.variants)
      const step = first(variant.steps)
      const policy = deriveCompletionPolicy(content, variant.id)
      if (!policy) throw new Error('Política ausente')
      const decision = (
        result: 'recorded' | 'passed' | 'not_yet' | 'saved',
        blank = false,
        submitted = true,
      ) =>
        decideAttemptCompletion(policy, {
          ...facts(result, step.id),
          interactions: [
            { stepId: step.id, result, submitted, blankJustification: blank, withSupport: false },
          ],
        }).kind
      expect(decision('recorded')).toBe('complete')
      expect(decision('passed')).toBe('incomplete')
      expect(decision('not_yet')).toBe('incomplete')
      expect(decision('saved', true)).toBe('incomplete')
      expect(decision('not_yet', true, false)).toBe('incomplete')
      expect(decision('not_yet', true)).toBe(mode === 'assessment' ? 'complete' : 'incomplete')
    })
  }
  test('projeção de avaliação esconde dicas por padrão; origem e gabarito nunca entram', () => {
    const content = contentFor('assessment'),
      variant = first(content.variants)
    const hidden = toLearnerActivityContent(content, variant.id),
      shown = toLearnerActivityContent(content, variant.id, { revealAssessmentHints: true })
    const step = hidden?.steps[0],
      reviewed = shown?.steps[0]
    if (step?.workspace.kind !== 'interactive' || reviewed?.workspace.kind !== 'interactive')
      throw new Error('Fixture inválida')
    expect(step.workspace.interaction.hints).toEqual([])
    expect(reviewed.workspace.interaction.hints.length).toBeGreaterThan(0)
    expect(step.workspace.interaction).not.toHaveProperty('solution')
    expect(hidden?.interactionPolicy?.mode).toBe('assessment')
  })
  test('metadados editoriais e níveis do Ensino Médio sobrevivem ao manifesto', () => {
    const base = contentFor('practice')
    const learning = {
      sourceNamespace: 'missao-saber',
      sourceKey: 'missao:exemplo',
      sourceKind: 'mission' as const,
      skillKeys: ['fracao'],
      prerequisiteKeys: [],
      trackKeys: ['obmep-n3'],
      gradeRange: { from: 10, to: 12 },
    }
    const stepLearning = {
      skillKey: 'fracao',
      problemFamilyKey: 'fracao:learn:equivalencia',
      purpose: 'independent-practice' as const,
      domain: 'obmep' as const,
      sourceItemId: 'fracao:questao:1',
    }
    const content = ActivityPublicationContentSchema.parse({
      ...base,
      learning,
      record: {
        levels: { from: 10, to: 12 },
        suggestedAges: { from: 15, to: 17 },
        primaryArea: 'ma-fracoes-decimais',
        secondaryAreas: [],
        ageBand: 'visionario',
      },
      variants: base.variants.map((variant) => ({
        ...variant,
        steps: variant.steps.map((step) => ({ ...step, learning: stepLearning })),
      })),
    })
    const portable = exportActivityManifestContent(content, (node) => `n.${node.id}`)
    const restored = materializeActivityManifestContent(portable, () => randomUUID())
    expect(restored.learning).toEqual(learning)
    expect(restored.variants[0]?.steps[0]?.learning).toEqual(stepLearning)
    expect(restored.variants[0]?.interactionPolicy).toEqual({ mode: 'practice' })
    expect(ActivityRecordSchema.parse(content.record).levels).toEqual({ from: 10, to: 12 })
    expect(activityLevelReference(12)).toBe('3º ano do Ensino Médio')
    expect(toLearnerActivityContent(content, first(content.variants).id)).not.toHaveProperty(
      'learning',
    )
  })
})
