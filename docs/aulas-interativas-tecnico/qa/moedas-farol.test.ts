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
/** Real grader over primitive motor observations; the browser suite proves navigation and capture. */
function grade(name: string | undefined, hasKey = true) {
  const rule = objective()
  if (rule.type !== 'behavior') throw new Error('O farol precisa observar o estado do motor')
  const read = (target: typeof rule.expect.target) => {
    if (target.kind !== 'value') throw new Error('O farol precisa de uma observação de valor')
    let value: unknown
    if (target.path === 'farol.imageName') value = name
    else if (target.path === 'farol.image.url')
      value = MOEDAS_ASSETS_2D.find((item) => item.name === name)?.dataUrl
    else if (target.path === 'temChave') value = hasKey
    else throw new Error(`Observação desconhecida: ${target.path}`)
    return { found: value !== undefined, value }
  }
  return judgeExecutionObservation(rule, {
    id: 'farol',
    type: 'behavior',
    final: read(rule.expect.target),
    checkpoints: rule.checkpoints?.map((point) => ({ final: read(point.expect.target) })),
  }).passed
}

for (const style of ['listrado', 'de-pedra', 'de-madeira', 'colorido']) {
  test(`o farol ${style} aceso satisfaz o mesmo objetivo`, () => {
    image(`farol-${style}-aceso`)
    expect(grade(`farol-${style}-aceso`)).toBe(true)
  })
  test(`o farol ${style} apagado continua reprovando`, () => {
    image(`farol-${style}-apagado`)
    expect(grade(`farol-${style}-apagado`)).toBe(false)
  })
}
test('uma imagem diferente, vazia ou ausente não comprova farol aceso', () => {
  for (const name of ['bau-aberto', 'chave-dourada', 'farol-inventado-aceso', '', undefined])
    expect(grade(name)).toBe(false)
})
test('farol já aceso não dispensa pegar a chave', () => {
  expect(grade('farol-de-madeira-aceso', false)).toBe(false)
})
test('o manifesto e o gerador publicam a mesma regra, mantendo o percurso e a lista de objetivos', () => {
  const manifest = JSON.parse(
    readFileSync(
      new URL(
        '../../aulas-interativas/arquivados/poder-moedas-no-caminho/moedas-aula-1.manifesto.json',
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
