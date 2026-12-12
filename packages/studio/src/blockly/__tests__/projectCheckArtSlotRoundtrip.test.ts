import { expect, test } from 'bun:test'
import {
  isExecutionRule,
  isLearningManifest,
  isSectionCompletion,
  readManifestStudioProjectExamples,
  type SectionJavaScriptProjectCheck,
} from '@sistemazero/core/learning'
import { prepareStudioSectionObjectives } from '../projectCheckAuthoring'
import naveFixture from './fixtures/art-slot-nave-roundtrip.json'
import fixture from './fixtures/art-slot-role-roundtrip.json'

function checks() {
  const completion: unknown = { version: 1, blockIds: [], projectChecks: fixture.checks }
  if (!isSectionCompletion(completion)) throw new Error('Invalid captured official criteria')
  return (completion.projectChecks ?? []).filter(
    (check): check is SectionJavaScriptProjectCheck => check.programmingLanguage !== 'python',
  )
}

test('the actual Meu Jeito entry round trip can be checked before drawing the animated ship', () => {
  const completion: unknown = { version: 1, blockIds: [], projectChecks: naveFixture.checks }
  if (!isSectionCompletion(completion)) throw new Error('Invalid captured official criteria')
  const checks = (completion.projectChecks ?? []).filter(
    (check): check is SectionJavaScriptProjectCheck => check.programmingLanguage !== 'python',
  )
  const prepared = prepareStudioSectionObjectives(
    checks,
    naveFixture.candidate,
    naveFixture.initial,
    naveFixture.references,
  )
  expect(prepared.executionChecks).toHaveLength(6)
  expect(prepared.finish().passed).toBe(false)
})

test('the real Pinta-to-Studio browser round trip keeps object roles after material and literal representation changes', () => {
  const prepared = prepareStudioSectionObjectives(
    checks(),
    fixture.candidate,
    fixture.initial,
    fixture.references,
  )
  expect(prepared.executionChecks).toHaveLength(1)
  expect(prepared.finish().results).toEqual([
    { checkId: 'minha-chave-em-execucao', passed: false, optional: false },
    { checkId: 'minha-chave-no-sprite', passed: true, optional: false },
  ])
  expect(prepared.finish().passed).toBe(false)
  expect(prepared.finish(new Map([['minha-chave-em-execucao', true]])).passed).toBe(true)
})

test('a private reference never supplies the material the learner failed to use', () => {
  const changed = structuredClone(fixture.candidate)
  changed.files['script.js'] = changed.files['script.js'].replaceAll('minha-chave', 'outra-imagem')
  const wrong: unknown = JSON.parse(
    JSON.stringify(changed).replaceAll('minha-chave', 'outra-imagem'),
  )
  const prepared = prepareStudioSectionObjectives(
    checks(),
    wrong,
    fixture.initial,
    fixture.references,
  )
  expect(prepared.finish(new Map([['minha-chave-em-execucao', true]])).passed).toBe(false)
  expect(
    prepared.finish().results.find((result) => result.checkId === 'minha-chave-no-sprite')?.passed,
  ).toBe(false)
})

test('the two equally initialized memories can both be renamed consistently', () => {
  const renamed: unknown = JSON.parse(
    JSON.stringify(fixture.candidate)
      .replaceAll('temChave', 'jaPegueiMeuDesenho')
      .replaceAll('ganhou', 'termineiMeuJogo'),
  )
  const prepared = prepareStudioSectionObjectives(
    checks(),
    renamed,
    fixture.initial,
    fixture.references,
  )
  const observed = prepared.executionChecks[0]?.rule
  if (observed?.type !== 'behavior' || observed.expect.target.kind !== 'value')
    throw new Error('Expected bound observation')
  expect(observed.expect.target.path).toBe('jaPegueiMeuDesenho')
  expect(prepared.finish().passed).toBe(false)
  expect(prepared.finish(new Map([['minha-chave-em-execucao', true]])).passed).toBe(true)
})

test('a not-yet-created 3D piece is missing evidence in the entry snapshot, while its real solution passes', async () => {
  const raw: unknown = await Bun.file(
    new URL(
      '../../../../community-kids/e2e-art-slots/fixtures/molda-course/minha-peca-aula-2.manifesto.json',
      import.meta.url,
    ),
  ).json()
  if (!isLearningManifest(raw)) throw new Error('Invalid official Molda fixture')
  const workspace = raw.blocks.find(
    (block) => 'content' in block && block.content.kind === 'studio',
  )
  if (!workspace || !('content' in workspace) || workspace.content.kind !== 'studio')
    throw new Error('Missing Studio')
  const registry = readManifestStudioProjectExamples(workspace.content.projectExamples)
  if (registry.kind !== 'valid') throw new Error('Invalid private examples')
  const binding = registry.value.sections.colocar
  const entry = binding?.entryExampleId && registry.value.examples[binding.entryExampleId]
  const solution = binding?.solutionExampleId && registry.value.examples[binding.solutionExampleId]
  if (!entry || !solution) throw new Error('Missing captured snapshots')
  const part = raw.sections.find((section) => section.key === 'colocar')
  const structural = (part?.completion?.projectChecks ?? []).filter(
    (check): check is SectionJavaScriptProjectCheck =>
      check.programmingLanguage !== 'python' && !isExecutionRule(check.rule),
  )
  expect(structural).toHaveLength(3)
  const allChecks = (part?.completion?.projectChecks ?? []).filter(
    (check): check is SectionJavaScriptProjectCheck => check.programmingLanguage !== 'python',
  )
  const incomplete = prepareStudioSectionObjectives(
    allChecks,
    entry,
    workspace.content.initialProject,
    [entry, solution],
  )
  expect(incomplete.executionChecks).toHaveLength(0)
  expect(incomplete.finish(new Map(allChecks.map((check) => [check.id, true]))).passed).toBe(false)
  expect(incomplete.finish().results.every((result) => !result.passed)).toBe(true)
  expect(
    prepareStudioSectionObjectives(structural, entry, workspace.content.initialProject, [
      entry,
      solution,
    ])
      .finish()
      .results.every((result) => !result.passed),
  ).toBe(true)
  expect(
    prepareStudioSectionObjectives(structural, solution, workspace.content.initialProject, [
      entry,
      solution,
    ]).finish().passed,
  ).toBe(true)
})
