import { describe, expect, test } from 'bun:test'
import {
  hasInventorWork,
  INVENTOR_WORK_LIMITS,
  inventorCheckState,
  inventorPartWaitsFor,
  nextInventorPartState,
  sanitizeInventorChecks,
  sanitizeInventorCredits,
  sanitizeInventorPlan,
  sanitizeInventorTestLog,
  sanitizeInventorWork,
  staleInventorChecks,
  withoutInventorWork,
} from './inventor-work'
import { moldaContentFingerprint } from './molda-content-fingerprint'

const IMPRESSAO_A = `v1:${'a'.repeat(64)}`
const IMPRESSAO_B = `v1:${'b'.repeat(64)}`

describe('plano', () => {
  test('saneia partes, dependências e estimativas', () => {
    const plan = sanitizeInventorPlan([
      {
        id: 'p1',
        name: '  Corpo  e cabeça ',
        state: 'feito',
        dependsOn: null,
        check: 'nomes',
        estimate: 1,
        took: 2,
      },
      { id: 'p2', name: 'Braços', state: 'fazendo', dependsOn: 'p1', check: '', estimate: 9 },
      { id: 'p2', name: 'repetida', state: 'fazer' },
      { id: 'p3', name: 'Aceno', state: 'estranho', dependsOn: 'nao-existe', estimate: 2, took: 5 },
      { id: 'x y', name: 'id torto' },
      { id: 'p4', name: '' },
      'lixo',
    ])
    expect(plan?.map((p) => p.id)).toEqual(['p1', 'p2', 'p3'])
    expect(plan?.[0]).toMatchObject({ name: 'Corpo e cabeça', took: 2 })
    expect(plan?.[1]).toMatchObject({ dependsOn: 'p1', estimate: 1 })
    // Estado desconhecido vira "fazer" e "levou" só vale para a parte feita.
    expect(plan?.[2]).toMatchObject({ state: 'fazer', dependsOn: null, took: null })
  })

  test('ciclo de dependências: a parte que fecha o ciclo perde a dependência', () => {
    const plan = sanitizeInventorPlan([
      { id: 'a', name: 'A', dependsOn: 'b' },
      { id: 'b', name: 'B', dependsOn: 'a' },
      { id: 'c', name: 'C', dependsOn: 'c' },
    ])
    expect(plan?.find((p) => p.id === 'a')?.dependsOn).toBeNull()
    expect(plan?.find((p) => p.id === 'b')?.dependsOn).toBe('a')
    expect(plan?.find((p) => p.id === 'c')?.dependsOn).toBeNull()
  })

  test('teto de partes e lista vazia', () => {
    const muitas = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, name: `Parte ${i}` }))
    expect(sanitizeInventorPlan(muitas)?.length).toBe(INVENTOR_WORK_LIMITS.planParts)
    expect(sanitizeInventorPlan([])).toBeUndefined()
    expect(sanitizeInventorPlan('nada')).toBeUndefined()
  })

  test('a parte espera a dependência que não está feita', () => {
    const plan =
      sanitizeInventorPlan([
        { id: 'a', name: 'A', state: 'fazendo' },
        { id: 'b', name: 'B', state: 'fazer', dependsOn: 'a' },
        { id: 'c', name: 'C', state: 'feito', dependsOn: 'a' },
      ]) ?? []
    if (!plan[1] || !plan[2]) throw new Error('Esperava as três partes do plano')
    expect(inventorPartWaitsFor(plan, plan[1])?.id).toBe('a')
    expect(inventorPartWaitsFor(plan, plan[2])).toBeNull()
    expect(nextInventorPartState('fazer')).toBe('fazendo')
    expect(nextInventorPartState('fazendo')).toBe('feito')
    expect(nextInventorPartState('feito')).toBe('fazer')
  })
})

test('registro: hipóteses com estado, o que viu e a conferência ligada', () => {
  const log = sanitizeInventorTestLog([
    {
      id: 't1',
      text: 'Acho que some de noite.',
      status: 'aberta',
      seen: 'ignorado',
      checkId: 'visivel',
      at: 10,
    },
    {
      id: 't2',
      text: 'Acho que 8 por segundo fica natural.',
      status: 'confirmou',
      seen: 'Com 8 ficou.',
      checkId: 'outra',
      at: -1,
    },
    { id: 't3', text: '   ' },
  ])
  expect(log).toEqual([
    {
      id: 't1',
      text: 'Acho que some de noite.',
      status: 'aberta',
      seen: '',
      checkId: 'visivel',
      at: 10,
    },
    {
      id: 't2',
      text: 'Acho que 8 por segundo fica natural.',
      status: 'confirmou',
      seen: 'Com 8 ficou.',
      checkId: null,
      at: 0,
    },
  ])
})

test('créditos: só os três tipos', () => {
  expect(
    sanitizeInventorCredits([
      { id: 'c1', kind: 'mim', text: 'Feito por mim.' },
      { id: 'c2', kind: 'roubado', text: 'x' },
      { id: 'c3', kind: 'ajuda', text: '' },
    ]),
  ).toEqual([{ id: 'c1', kind: 'mim', text: 'Feito por mim.' }])
})

test('conferências: hipótese, conferida e mudou depois', () => {
  const checks = sanitizeInventorChecks({
    tamanho: IMPRESSAO_A,
    contato: 'torta',
    outra: IMPRESSAO_A,
  })
  expect(checks).toEqual({ tamanho: IMPRESSAO_A })
  expect(inventorCheckState(checks, 'tamanho', IMPRESSAO_A)).toBe('conferido')
  expect(inventorCheckState(checks, 'tamanho', IMPRESSAO_B)).toBe('mudou')
  expect(inventorCheckState(checks, 'tamanho', null)).toBe('mudou')
  expect(inventorCheckState(checks, 'contato', IMPRESSAO_A)).toBe('hipotese')
  expect(staleInventorChecks(checks, IMPRESSAO_B)).toEqual(['tamanho'])
})

test('o documento sem trabalho do Inventor fica igual; com ele, só os campos presentes', () => {
  expect(sanitizeInventorWork({})).toEqual({})
  const work = sanitizeInventorWork({ plan: [{ id: 'a', name: 'A' }], checks: {} })
  expect(Object.keys(work)).toEqual(['plan'])
  expect(hasInventorWork({ plan: [] })).toBe(true)
  expect(hasInventorWork({ versions: [] })).toBe(false)
  const documento: Record<string, unknown> = {
    a: 1,
    plan: [],
    testLog: [],
    credits: [],
    checks: {},
  }
  expect(withoutInventorWork(documento)).toEqual({ a: 1 })
  expect(documento).toHaveProperty('plan')
})

test('Molda 4: o trabalho do Inventor fica fora da impressão; a marca de contato, dentro', async () => {
  const modelo = { id: 'm', name: 'Drone', formatVersion: 3, nodes: [{ id: 'n1', shape: 'box' }] }
  const base = await moldaContentFingerprint(modelo)
  expect(base).not.toBeNull()
  const com = await moldaContentFingerprint({
    ...modelo,
    formatVersion: 4,
    plan: [{ id: 'p', name: 'Corpo' }],
    testLog: [],
    credits: [],
    checks: { tamanho: IMPRESSAO_A },
  })
  expect(com).toBe(base)
  const semContato = await moldaContentFingerprint({
    ...modelo,
    formatVersion: 4,
    nodes: [{ id: 'n1', shape: 'box', noContact: true }],
  })
  expect(semContato).not.toBe(base)
  expect(await moldaContentFingerprint({ ...modelo, formatVersion: 6 })).toBeNull()
})
