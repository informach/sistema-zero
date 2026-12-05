import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  isSectionExecutionRule,
  judgeExecutionObservation,
} from '../../../packages/core/src/learning/project-execution'
import { moedasChecks } from './moedas-criterios'
import { MOEDAS_ASSETS_2D } from './moedas-projeto'

function objective() {
  const check = moedasChecks('2d', 'bau').find((item) => item.id === 'farol')
  if (!check || !isSectionExecutionRule(check.rule)) throw new Error('Objetivo do farol inválido')
  return check.rule
}
function image(name: string) {
  const asset = MOEDAS_ASSETS_2D.find((item) => item.name === name)
  if (!asset) throw new Error(`Arte de teste ausente: ${name}`)
  return asset.dataUrl
}
/** Execute the authored predicate; browser tests separately prove navigation and the actual motor. */
function grade(url: unknown) {
  const rule = objective()
  if (rule.type === 'behavior')
    return judgeExecutionObservation(rule, {
      id: 'farol',
      type: 'behavior',
      final: { found: true, value: url },
    }).passed
  if (rule.type !== 'script') throw new Error('O farol precisa de uma regra de execução')
  const verdict: unknown = new Function('jogo', 'texto', 'console', rule.code)(
    { farol: { image: { url } } },
    '',
    [],
  )
  return judgeExecutionObservation(rule, {
    id: 'farol',
    type: 'script',
    verdict: verdict === true,
    returned: String(verdict),
  }).passed
}

for (const style of ['listrado', 'de-pedra', 'de-madeira', 'colorido']) {
  test(`o farol ${style} aceso satisfaz o mesmo objetivo`, () => {
    expect(grade(image(`farol-${style}-aceso`))).toBe(true)
  })
  test(`o farol ${style} apagado continua reprovando`, () => {
    expect(grade(image(`farol-${style}-apagado`))).toBe(false)
  })
}
test('uma imagem diferente, vazia ou ausente não comprova farol aceso', () => {
  for (const url of [image('bau-aberto'), image('chave-dourada'), '', undefined, null])
    expect(grade(url)).toBe(false)
})
test('o manifesto e o gerador publicam a mesma regra, mantendo o percurso e a lista de objetivos', () => {
  const manifest = JSON.parse(
    readFileSync(
      new URL(
        '../../aulas-interativas/faisca/poder-moedas-no-caminho/moedas-aula-1.manifesto.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  const checks = manifest.sections.find((section: { key: string }) => section.key === 'bau')
    .completion.projectChecks
  const farol = checks.find((check: { id: string }) => check.id === 'farol')
  expect(JSON.stringify(farol.rule)).toBe(JSON.stringify(objective()))
  expect(checks.map((check: { id: string }) => check.id)).toEqual([
    'zero',
    'contar',
    'uma-vez',
    'placar',
    'meta',
    'cinco',
    'seis',
    'reinicio',
    'farol',
  ])
})
