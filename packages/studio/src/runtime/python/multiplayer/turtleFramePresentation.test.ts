import { expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { TURTLE_APPEARANCE } from '../../../official-extensions/multiplayer/adapters/__fixtures__/turtle/appearance'
import {
  TURTLE_PALETTE,
  turtleRules,
} from '../../../official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import { simulatorControls } from '../../../official-extensions/multiplayer/simulator/rulesControls'
import { readTurtleFramePresentation } from './turtleFramePresentation'

const checked = validateRules(turtleRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value
const controls = simulatorControls(rules)
if (controls.dimension !== '2d' || controls.movement?.axes !== 2)
  throw new Error('Expected a 2D fixture')
function data() {
  return {
    version: 1 as const,
    appearance: structuredClone(TURTLE_APPEARANCE),
    palette: [...TURTLE_PALETTE],
    drawingBudget: 32,
    controls: {
      movement: controls.movement ? { ...controls.movement, axes: 2 as const } : null,
      buttons: [...controls.buttons],
      keys: { ' ': 'marcar' },
    },
  }
}
const read = (value: unknown) => readTurtleFramePresentation(JSON.stringify(value), rules)

test('copies real validated Turtle roles and explicit controls as frozen transient data', () => {
  const input = data(),
    result = read(input)
  expect(result).toEqual(input)
  expect(Object.isFrozen(result)).toBe(true)
  expect(Object.isFrozen(result.appearance)).toBe(true)
  expect(Object.isFrozen(result.appearance[0])).toBe(true)
  expect(Object.isFrozen(result.controls.keys)).toBe(true)
  input.palette[0] = '#010101'
  expect(result.palette[0]).not.toBe('#010101')
  expect(Object.keys(result).sort()).toEqual([
    'appearance',
    'controls',
    'drawingBudget',
    'palette',
    'version',
  ])
})

test('refuses owner capabilities, URLs, future versions and object getters without executing any accessor', () => {
  let calls = 0
  expect(() =>
    readTurtleFramePresentation(
      {
        get version() {
          calls++
          return 1
        },
      },
      rules,
    ),
  ).toThrow()
  expect(calls).toBe(0)
  for (const value of [
    { ...data(), version: 2 },
    { ...data(), network: true },
    { ...data(), port: {} },
    { ...data(), source: 'https://example.test/x.js' },
    { ...data(), controls: { ...data().controls, ready: true } },
    {
      ...data(),
      appearance: [{ ...TURTLE_APPEARANCE[0], server: true }, ...TURTLE_APPEARANCE.slice(1)],
    },
  ])
    expect(() => read(value)).toThrow()
  expect(() => readTurtleFramePresentation(' '.repeat(262145), rules)).toThrow()
})

test('field names must match the definition, recipient scope and actual field type', () => {
  const appearance = data().appearance
  for (const key of ['field.missing', 'private.cor', 'field.segredo', 'server.segredo'])
    expect(() =>
      read({
        ...data(),
        appearance: [{ role: 'turtle', size: 12, colorField: key }, ...appearance.slice(1)],
      }),
    ).toThrow()
  expect(
    read({
      ...data(),
      appearance: [
        { role: 'turtle', size: 12, colorField: 'private.segredo' },
        ...appearance.slice(1),
      ],
    }).appearance[0],
  ).toMatchObject({ colorField: 'private.segredo' })
  expect(() =>
    read({
      ...data(),
      appearance: [
        appearance[0],
        { ...appearance[1], lineField: 'field.missing' },
        ...appearance.slice(2),
      ],
    }),
  ).toThrow()
  expect(() =>
    read({
      ...data(),
      appearance: [
        appearance[0],
        appearance[1],
        { ...appearance[2], doneField: 'field.missing' },
        appearance[3],
      ],
    }),
  ).toThrow()
  expect(() =>
    read({
      ...data(),
      appearance: [
        appearance[0],
        appearance[1],
        { ...appearance[2], doneColor: undefined },
        appearance[3],
      ],
    }),
  ).toThrow()
})

test('zero drawing is explicit, and a native turtle need not invent a color field in the rules', () => {
  const appearance = data().appearance.map((item) =>
    item.role === 'point'
      ? { role: 'marker', shape: 'circle', size: 4, color: '#010203' }
      : item.role === 'turtle'
        ? { ...item, colorField: null }
        : item,
  )
  expect(read({ ...data(), appearance, drawingBudget: 0 }).drawingBudget).toBe(0)
  expect(() => read({ ...data(), drawingBudget: 0 })).toThrow()
  expect(() => read({ ...data(), drawingBudget: 31 })).toThrow()
})

test('a movement declaration must identify a real input layout, never an assumed first action', () => {
  if (!controls.movement) throw new Error('Movement fixture absent')
  for (const movement of [
    { ...controls.movement, action: 'missing' },
    { ...controls.movement, axes: 3 },
    { ...controls.movement, arity: controls.movement.arity + 1 },
    { action: 'marcar', arity: 2, axes: 2 },
  ])
    expect(() => read({ ...data(), controls: { ...data().controls, movement } })).toThrow()
  expect(
    read({ ...data(), controls: { movement: null, buttons: [], keys: {} } }).controls.movement,
  ).toBeNull()
})

test('action bindings cannot replace movement, camera or selection, or point at undeclared actions', () => {
  for (const keys of [
    { c: 'marcar' },
    { x: 'marcar' },
    { w: 'marcar' },
    { ArrowUp: 'marcar' },
    { E: 'marcar' },
    { Enter: 'missing' },
    JSON.parse('{"__proto__":"marcar"}'),
  ])
    expect(() => read({ ...data(), controls: { ...data().controls, keys } })).toThrow()
  expect(() =>
    read({ ...data(), controls: { ...data().controls, buttons: ['marcar', 'marcar'] } }),
  ).toThrow()
})

test('all role count, drawing, colors, text and size boundaries fail before renderer mutation', () => {
  for (const value of [
    { ...data(), appearance: [] },
    { ...data(), palette: [] },
    { ...data(), palette: ['red'] },
    { ...data(), drawingBudget: 4097 },
    {
      ...data(),
      appearance: [{ role: 'turtle', size: 65, colorField: null }, ...data().appearance.slice(1)],
    },
    {
      ...data(),
      appearance: [
        ...data().appearance.slice(0, 3),
        { role: 'marker', shape: 'square', size: 12, color: '#010203', label: 'line\nbreak' },
      ],
    },
  ])
    expect(() => read(value)).toThrow()
})
