import { expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { toLearnerPedagogicalClassifications } from '../learning-difficulty'
import {
  guideReferenceCatalog,
  validateGuidePlanningReference,
} from '../pedagogical-guide/planning'
import { draftGuidePlanning, GuidePlanningSchema, GuideReferenceCatalogSchema } from '.'

test('as sete faixas têm referências reais, pesquisa e vínculos restritos à edição e faixa', () => {
  for (const band of AGE_BANDS) {
    const catalog = GuideReferenceCatalogSchema.parse(guideReferenceCatalog(band))
    expect(catalog.total).toBeGreaterThan(0)
    const reference = catalog.items[0]!
    const planning = { ...draftGuidePlanning(catalog), objectiveRefs: [reference.id] }
    expect(validateGuidePlanningReference(planning)).toBeNull()
    expect(
      validateGuidePlanningReference({ ...planning, sourceSha256: '0'.repeat(64) }),
    ).not.toBeNull()
    expect(
      validateGuidePlanningReference({ ...planning, objectiveRefs: ['2026-12-06:p999999'] }),
    ).not.toBeNull()
    expect(guideReferenceCatalog(band, { selected: [reference.id] }).selected[0]?.id).toBe(
      reference.id,
    )
  }
  const search = guideReferenceCatalog('faisca', { query: 'computacao' })
  expect(search.total).toBeGreaterThan(0)
  expect(() => guideReferenceCatalog('faisca', { section: '2026-12-06:p999999' })).toThrow()
})

test('rascunho não ganha revisão nem diagnóstico; revisão exige referências e planejamento completo', () => {
  const draft = draftGuidePlanning(guideReferenceCatalog('faisca'))
  expect(GuidePlanningSchema.safeParse(draft).success).toBe(true)
  expect(GuidePlanningSchema.safeParse({ ...draft, status: 'reviewed' }).success).toBe(false)
  const classification = {
    ageBand: 'faisca' as const,
    topic: 'Sequência',
    difficulty: { from: 'basic' as const, to: 'basic' as const },
    status: 'reviewed' as const,
    objective: 'Prever e alterar uma sequência.',
    rationale: 'A tarefa exige uma mudança por vez.',
    prerequisites: [],
    supports: [],
    rubricVersion: 1 as const,
    guidePlanning: draft,
  }
  const learner = toLearnerPedagogicalClassifications([classification], 'faisca')[0]
  expect(learner).not.toHaveProperty('guidePlanning')
  expect(learner).not.toHaveProperty('rationale')
  expect(learner?.objective).toBe(classification.objective)
})
