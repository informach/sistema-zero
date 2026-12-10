import { expect, test } from 'bun:test'
import { actionValuesWidth, decodeActionValues, encodeActionValues } from './action-values'
import type { ActionArgument, SharedValue } from './rule-bindings.generated'
import { parsePlayerInput } from './schemas'

const arguments_: readonly ActionArgument[] = [
  { id: 'speed', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
  { id: 'jump', valueType: { kind: 'boolean' } },
  { id: 'card', valueType: { kind: 'choice', options: [{ id: 9, label: 'Nove' }] } },
  { id: 'player', valueType: { kind: 'player-ref' } },
  { id: 'entity', valueType: { kind: 'entity-ref', definitionId: 'hero', ownership: 'actor' } },
]
const logical: readonly SharedValue[] = [
  0.25,
  true,
  { kind: 'choice', id: 9 },
  { kind: 'player-ref', slot: 4 },
  { kind: 'entity-ref', entityId: 0x89abcdef, generation: 0xdeadbeef },
]
const wire = [0.25, 1, 9, 4, 52719, 35243, 48879, 57005]

test('vetor dourado preserva os 32 bits sem ultrapassar a magnitude da rede', () => {
  expect(actionValuesWidth(arguments_)).toBe(8)
  expect(encodeActionValues(arguments_, logical)).toEqual({ ok: true, value: wire })
  expect(decodeActionValues(arguments_, wire)).toEqual({ ok: true, value: logical })
  expect(parsePlayerInput({ seq: 1, tick: 1, action: 'test', values: wire }).ok).toBe(true)
})
test.each([
  1, 65535, 65536, 0x7fffffff, 0x80000000, 0xffffffff,
])('referência %i atravessa sem perda de bits', (id) => {
  const descriptors = arguments_.slice(4),
    value: readonly SharedValue[] = [{ kind: 'entity-ref', entityId: id, generation: id }]
  const encoded = encodeActionValues(descriptors, value)
  if (!encoded.ok) throw new Error('Não codificou.')
  expect(decodeActionValues(descriptors, encoded.value)).toEqual({ ok: true, value })
  expect(encoded.value.every((n) => Number.isInteger(n) && n >= 0 && n <= 65535)).toBe(true)
})
test('não converte booleano, escolha desconhecida nem referência truncada', () => {
  for (const bad of [
    [0.25, 2, ...wire.slice(2)],
    [0.25, 1, 8, ...wire.slice(3)],
    [...wire.slice(0, 4), -1, ...wire.slice(5)],
    wire.slice(0, -1),
    [...wire, 0],
  ])
    expect(decodeActionValues(arguments_, bad).ok).toBe(false)
  for (const value of [Number.NaN, Infinity, 1.1])
    expect(decodeActionValues(arguments_, [value, ...wire.slice(1)]).ok).toBe(false)
  expect(encodeActionValues(arguments_, [0.25, 1, ...logical.slice(2)]).ok).toBe(false)
  expect(encodeActionValues(arguments_, [2, ...logical.slice(1)]).ok).toBe(false)
})
test('limite é aplicado à largura serializada e não só à quantidade de argumentos', () => {
  const reference = arguments_[4]
  if (!reference) throw new Error('Fixture incompleta.')
  const descriptors = Array.from({ length: 5 }, (_, i) => ({ ...reference, id: `ref-${i}` }))
  const values = Array.from({ length: 5 }, () => logical[4])
  expect(actionValuesWidth(descriptors)).toBe(20)
  expect(encodeActionValues(descriptors, values).ok).toBe(false)
  expect(decodeActionValues(descriptors, Array(20).fill(1)).ok).toBe(false)
})
test('vetor com getter não é executado e referências nulas são recusadas', () => {
  let called = false
  const values = [...wire]
  Object.defineProperty(values, 0, {
    enumerable: true,
    get() {
      called = true
      return 0.25
    },
  })
  expect(decodeActionValues(arguments_, values).ok).toBe(false)
  expect(called).toBe(false)
  expect(decodeActionValues(arguments_.slice(4), [0, 0, 1, 0]).ok).toBe(false)
  expect(decodeActionValues(arguments_.slice(4), [1, 0, 0, 0]).ok).toBe(false)
})
