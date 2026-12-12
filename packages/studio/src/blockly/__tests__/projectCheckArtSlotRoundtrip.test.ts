import { expect, test } from 'bun:test'
import { isSectionCompletion, type SectionJavaScriptProjectCheck } from '@sistemazero/core/learning'
import { prepareStudioSectionObjectives } from '../projectCheckAuthoring'
import fixture from './fixtures/art-slot-role-roundtrip.json'

function checks() {
  const completion: unknown = { version: 1, blockIds: [], projectChecks: fixture.checks }
  if (!isSectionCompletion(completion)) throw new Error('Invalid captured official criteria')
  return (completion.projectChecks ?? []).filter(
    (check): check is SectionJavaScriptProjectCheck => check.programmingLanguage !== 'python',
  )
}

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
