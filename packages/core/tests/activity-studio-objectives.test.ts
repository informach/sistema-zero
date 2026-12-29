import { describe, expect, test } from 'bun:test'
import { deriveCompletionPolicy } from '../src/activity-attempts'
import {
  ACTIVITY_STUDIO_OBJECTIVES_MAX,
  ActivityPublicationContentSchema,
  diagnoseActivityDraft,
  parseStudioObjectiveRuleRef,
  resolveActivityStudioObjective,
  STUDIO_OBJECTIVE_RULE_PREFIX,
  studioObjectiveAssociationIssues,
  studioObjectiveRuleRef,
  toLearnerActivityContent,
} from '../src/activity-library'
import { first, fixture, withStep, withVariant } from './support/activity-library-fixture'

const codes = (issues: readonly { code: string }[]) => issues.map((item) => item.code)
const objective = (id: string) => ({
  id,
  label: 'O projeto usa uma repetição.',
  rule: { type: 'usesLoop' },
})

describe('ruleRef studio-objective:<id>', () => {
  test('formats and parses only the convention', () => {
    expect(studioObjectiveRuleRef('regra-1')).toBe(`${STUDIO_OBJECTIVE_RULE_PREFIX}regra-1`)
    expect(() => studioObjectiveRuleRef('com espaço')).toThrow(RangeError)
    expect(parseStudioObjectiveRuleRef('studio-objective:regra-1')).toBe('regra-1')
    expect(parseStudioObjectiveRuleRef('studio-objective:')).toBeNull()
    expect(parseStudioObjectiveRuleRef('studio-objective:-x')).toBeNull()
    expect(parseStudioObjectiveRuleRef('p110-rule')).toBeNull()
    expect(parseStudioObjectiveRuleRef(null)).toBeNull()
    expect(parseStudioObjectiveRuleRef(undefined)).toBeNull()
  })
})

describe('objetivos do Estúdio na variante', () => {
  test('the variant accepts the lesson objective format and stays optional', () => {
    const content = fixture()
    expect(first(content.variants).studioObjectives).toHaveLength(1)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withVariant(content, { studioObjectives: undefined }),
      ).success,
    ).toBe(true)
  })

  test('refuses malformed rules, repeated ids, Python and lists above the cap', () => {
    const content = fixture()
    const refused = (studioObjectives: unknown) =>
      ActivityPublicationContentSchema.safeParse(withVariant(content, { studioObjectives })).success
    expect(refused([objective('a'), objective('a')])).toBe(false)
    expect(refused([{ ...objective('a'), rule: { type: 'inexistente' } }])).toBe(false)
    expect(refused([{ ...objective('a'), programmingLanguage: 'python' }])).toBe(false)
    expect(refused([{ ...objective('a'), id: 'com espaço' }])).toBe(false)
    expect(
      refused(
        Array.from({ length: ACTIVITY_STUDIO_OBJECTIVES_MAX + 1 }, (_, i) => objective(`o${i}`)),
      ),
    ).toBe(false)
    expect(refused([objective('a'), objective('b')])).toBe(true)
  })

  test('never reaches the learner content (the objectives hold the answers)', () => {
    const content = fixture()
    const learner = toLearnerActivityContent(content, first(content.variants).id)
    expect(JSON.stringify(learner)).not.toContain('studioObjectives')
    expect(JSON.stringify(learner)).not.toContain('usesLoop')
  })
})

describe('resolveActivityStudioObjective', () => {
  const content = fixture()
  const criterion = first(content.criteria)
  const variantId = first(content.variants).id

  test('returns the frozen executable rule of the pinned variant', () => {
    const resolved = resolveActivityStudioObjective(content, {
      variantId,
      criterionId: criterion.id,
      ruleRef: criterion.ruleRef ?? '',
    })
    expect(resolved).toEqual([{ id: 'regra-autoral', rule: { type: 'usesLoop' } }])
    expect(Object.isFrozen(resolved)).toBe(true)
  })

  test('null when the ruleRef, criterion, variant or objective does not match', () => {
    const base = { variantId, criterionId: criterion.id, ruleRef: criterion.ruleRef ?? '' }
    expect(
      resolveActivityStudioObjective(content, { ...base, ruleRef: 'studio-objective:x' }),
    ).toBe(null)
    expect(resolveActivityStudioObjective(content, { ...base, criterionId: variantId })).toBeNull()
    expect(resolveActivityStudioObjective(content, { ...base, variantId: criterion.id })).toBeNull()
    const withoutObjective = ActivityPublicationContentSchema.parse(
      withVariant(content, { studioObjectives: undefined }),
    )
    expect(resolveActivityStudioObjective(withoutObjective, base)).toBeNull()
    const legacy = ActivityPublicationContentSchema.parse({
      ...content,
      criteria: [{ ...criterion, ruleRef: 'p110-rule' }],
    })
    expect(resolveActivityStudioObjective(legacy, { ...base, ruleRef: 'p110-rule' })).toBeNull()
  })
})

describe('associação critério → objetivo na prévia', () => {
  test('a coherent association produces no issue', () => {
    const content = fixture()
    expect(studioObjectiveAssociationIssues(content)).toEqual([])
    expect(diagnoseActivityDraft(content, { curriculumFramework: null }).issues).toEqual([])
  })

  test('native_check outside the convention is RULE_REF_UNRESOLVED on the criterion', () => {
    const content = fixture()
    const draft = { ...content, criteria: [{ ...first(content.criteria), ruleRef: 'p110-rule' }] }
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.content).toBeNull()
    expect(diagnosis.issues).toEqual([
      expect.objectContaining({ code: 'RULE_REF_UNRESOLVED', path: ['criteria', 0, 'ruleRef'] }),
    ])
  })

  test('a variant without the objective points to its studioObjectives', () => {
    const content = fixture()
    const diagnosis = diagnoseActivityDraft(withVariant(content, { studioObjectives: [] }), {
      curriculumFramework: null,
    })
    expect(codes(diagnosis.issues)).toEqual(['RULE_REF_UNRESOLVED'])
    expect(diagnosis.issues[0]?.path).toEqual(['variants', 0, 'studioObjectives'])
    expect(diagnosis.issues[0]?.message).toContain('regra-autoral')
  })

  test('an automatic check only exists for Studio projects', () => {
    const content = fixture()
    const step = first(first(content.variants).steps)
    const pintaStep = withStep(content, 0, {
      workspace: { ...step.workspace, tool: 'pinta' },
    })
    const issues = studioObjectiveAssociationIssues(pintaStep as never)
    expect(issues.map((item) => item.path)).toEqual([
      ['variants', 0, 'steps', 0, 'criterionIds'],
      ['variants', 0, 'steps', 1, 'criterionIds'],
    ])
  })

  test('an automatic check on a reflection cannot silently become a learner declaration', () => {
    const content = fixture()
    const variant = first(content.variants)
    const reflectionIndex = variant.steps.length
    const draft = withVariant(content, {
      steps: [
        ...variant.steps,
        {
          ...first(variant.steps),
          id: crypto.randomUUID(),
          title: 'Contar o que mudou',
          workspace: { kind: 'reflection' },
          criterionIds: [first(content.criteria).id],
        },
      ],
    })
    const published = ActivityPublicationContentSchema.parse(draft)
    expect(deriveCompletionPolicy(published, first(published.variants).id)).toBeNull()
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.content).toBeNull()
    expect(diagnosis.issues).toEqual([
      expect.objectContaining({
        code: 'RULE_REF_UNRESOLVED',
        path: ['variants', 0, 'steps', reflectionIndex, 'criterionIds'],
      }),
    ])
  })

  test('non-native criteria are never asked for an objective', () => {
    const content = fixture()
    const draft = {
      ...content,
      criteria: [
        { ...first(content.criteria), verification: 'editorial_observation', ruleRef: null },
      ],
    }
    expect(studioObjectiveAssociationIssues(draft)).toEqual([])
  })
})
