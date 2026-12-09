import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import {
  createMissaoSaberDraft,
  MISSAO_SABER_PILOT_ACTIVITIES,
} from '@sistemazero/core/activity-interactions/pilot'
import {
  ActivityPublicationContentSchema,
  diagnoseActivityDraft,
  type EditorialCriterionObservation,
  qualifyEditorialReview,
} from '@sistemazero/core/activity-library'

test('o importador prepara rascunhos e retoma falhas sem duplicar em UI isolada', async () => {
  const child = Bun.spawn([process.execPath, 'test', './tests/fixtures/missao-saber-import.tsx'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
}, 30_000)

test('os nove modelos incluem a curadoria e conservam o portão curricular e a revisão de cada variante', () => {
  for (const template of MISSAO_SABER_PILOT_ACTIVITIES) {
    const draft = createMissaoSaberDraft(template.id, () => crypto.randomUUID())
    expect(draft.curricularReferences.length).toBeGreaterThan(0)
    expect(draft.curricularReferences.every((reference) => reference.framework === 'BNCC')).toBe(
      true,
    )
    const classifications = draft.record?.pedagogicalClassifications ?? []
    expect(classifications.length).toBeGreaterThan(0)
    expect(
      classifications.every(
        (entry) => entry.status === 'reviewed' && entry.ageBand === template.recommendedAgeBand,
      ),
    ).toBe(true)
    const curriculumCheck = diagnoseActivityDraft(draft, { curriculumFramework: 'BNCC' })
    expect(
      curriculumCheck.issues.some((issue) => issue.code === 'CURRICULAR_REFERENCE_REQUIRED'),
    ).toBe(false)
    const withoutReferences = diagnoseActivityDraft(
      { ...draft, curricularReferences: [] },
      { curriculumFramework: 'BNCC' },
    )
    expect(
      withoutReferences.issues.some((issue) => issue.code === 'CURRICULAR_REFERENCE_REQUIRED'),
    ).toBe(true)
    const otherCurriculum = diagnoseActivityDraft(draft, { curriculumFramework: 'Currículo local' })
    expect(
      otherCurriculum.issues.some((issue) => issue.code === 'CURRICULAR_REFERENCE_REQUIRED'),
    ).toBe(true)

    const content = ActivityPublicationContentSchema.parse(draft)
    expect(qualifyEditorialReview(content, []).map((issue) => issue.code)).toContain(
      'REVIEW_CRITERIA_MISMATCH',
    )
    const observations: EditorialCriterionObservation[] = content.variants.flatMap((variant) =>
      content.criteria.map((criterion) => ({
        variantId: variant.id,
        criterionId: criterion.id,
        baseline: 'not_met',
        solution: 'met',
        note: 'Enunciado, ponto de partida e resposta de referência conferidos pela revisão.',
      })),
    )
    expect(qualifyEditorialReview(content, observations)).toEqual([])
    expect(
      qualifyEditorialReview(content, observations.slice(1)).map((issue) => issue.code),
    ).toContain('REVIEW_CRITERIA_MISMATCH')
    expect(
      qualifyEditorialReview(
        content,
        observations.map((item) => ({ ...item, solution: 'inconclusive' })),
      ).map((issue) => issue.code),
    ).toContain('QUALIFICATION_INCONCLUSIVE')
    expect(
      qualifyEditorialReview(
        content,
        observations.map((item) => ({ ...item, baseline: 'met' })),
      ).map((issue) => issue.code),
    ).toContain('BASELINE_ALREADY_SATISFIES')
  }
})
