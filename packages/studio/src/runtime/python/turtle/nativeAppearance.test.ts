import { afterAll, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'
import { installRecordingCanvas } from './__fixtures__/recordingCanvas'
import { createTurtleBitmapOwnership } from './imageOwnership'
import {
  prepareTurtleNativeGlyph,
  readTurtleNativeAppearance,
  TURTLE_NATIVE_MODEL_LIMITS,
  TurtleNativeAppearanceError,
} from './nativeAppearance'

const recorder = installRecordingCanvas()
afterAll(() => recorder.restore())
const polygon = () => ({
  actorId: 123,
  items: [7],
  visible: true,
  parts: [
    {
      kind: 'polygon',
      itemId: 7,
      points: [
        [0, 0],
        [10, 5],
        [-3, 4],
      ],
      fill: '#ff0000',
      outline: '#000000',
      width: 2,
    },
  ],
})
const image = (imageId: number) => ({
  actorId: 123,
  items: [7],
  visible: true,
  parts: [{ kind: 'image', itemId: 7, imageId }],
})

test('real CPython source shapes cross the bounded parser without losing geometry or color', () => {
  // Real bundled engine and capture, with only the graphics transport recording a viewport.
  const script = fileURLToPath(
    new URL('../multiplayer/__tests__/turtle_native_test.py', import.meta.url),
  )
  const run = spawnSync(
    multiplayerPythonExecutable(),
    ['-I', '-B', '-X', 'utf8', script, '--appearances'],
    { encoding: 'utf8', windowsHide: true, timeout: 30_000 },
  )
  if (run.status !== 0) throw new Error(run.stderr)
  const raw: unknown[] = JSON.parse(run.stdout)
  const models = raw.map((source) => readTurtleNativeAppearance(JSON.stringify(source)))
  expect(models).toHaveLength(4)
  expect(models[0]!.parts).toMatchObject([
    { kind: 'polygon', fill: '#0000ff', outline: '#ff0000', width: 0 },
  ])
  expect(models[1]!.parts).toMatchObject([
    { kind: 'polygon', fill: '#ff0000', outline: '#000000' },
    { kind: 'polygon', fill: '#0000ff', outline: '#008000' },
  ])
  expect(models[2]!.parts).toMatchObject([{ kind: 'image', imageId: 0 }])
  expect(models[3]).toMatchObject({ items: [], parts: [], visible: true })
  expect(models[1]!.items).toEqual(models[1]!.parts.map((part) => part.itemId))
})

test('accepts only immutable bounded JSON, never author objects or accessors', () => {
  let getters = 0
  expect(() =>
    readTurtleNativeAppearance({
      get parts() {
        getters++
        return []
      },
    }),
  ).toThrow(TurtleNativeAppearanceError)
  expect(getters).toBe(0)
  const source = polygon()
  const parsed = readTurtleNativeAppearance(JSON.stringify(source))
  source.parts[0]!.points[0]![0] = 999
  expect(parsed.parts[0]).toMatchObject({
    points: [
      [0, 0],
      [10, 5],
      [-3, 4],
    ],
  })
  expect(Object.isFrozen(parsed)).toBe(true)
  expect(Object.isFrozen(parsed.parts)).toBe(true)
  const first = parsed.parts[0]!
  expect(first.kind === 'polygon' && Object.isFrozen(first.points[0])).toBe(true)
  for (const bad of [
    null,
    '',
    '{',
    JSON.stringify({ ...polygon(), extra: true }),
    JSON.stringify({ ...polygon(), actorId: 0 }),
    JSON.stringify({ ...polygon(), visible: 1 }),
    JSON.stringify({ ...polygon(), items: [7, 7] }),
    JSON.stringify({ ...polygon(), items: [8] }),
    JSON.stringify({ ...polygon(), parts: [] }),
    JSON.stringify({ ...polygon(), parts: [{ ...polygon().parts[0], width: -1 }] }),
    JSON.stringify({ ...polygon(), parts: [{ ...polygon().parts[0], fill: 'red' }] }),
    JSON.stringify({ ...polygon(), parts: [{ ...polygon().parts[0], points: [[Infinity, 0]] }] }),
    JSON.stringify({ ...polygon(), parts: [{ ...polygon().parts[0], points: [[1, 2, 3]] }] }),
    JSON.stringify({
      ...polygon(),
      parts: [
        {
          ...polygon().parts[0],
          points: Array.from({ length: TURTLE_NATIVE_MODEL_LIMITS.points + 1 }, () => [0, 0]),
        },
      ],
    }),
    ' '.repeat(TURTLE_NATIVE_MODEL_LIMITS.chars + 1),
  ])
    expect(() => readTurtleNativeAppearance(bad)).toThrow(TurtleNativeAppearanceError)
})

test('uses the child even-odd fill and zero-width outline policy, and release is final', () => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const source = polygon()
  source.parts[0]!.width = 0
  const glyph = prepareTurtleNativeGlyph(JSON.stringify(source), () => {
    throw new Error('image')
  })
  glyph.draw(ctx, 45)
  const calls = recorder.lastPaint(canvas)
  expect(calls.filter((call) => call.name === 'fill').map((call) => call.args[1])).toEqual([
    'evenodd',
  ])
  expect(calls.some((call) => call.name === 'stroke')).toBe(false)
  expect(calls.filter((call) => call.name === 'rotate').map((call) => call.args[0])).toEqual([
    -Math.PI / 4,
  ])
  const count = calls.length
  glyph.release()
  glyph.release()
  glyph.draw(ctx, 90)
  expect(recorder.lastPaint(canvas)).toHaveLength(count)
})

test('pins the actual bitmap across source clear, stays upright and closes once on retirement', () => {
  let closes = 0
  const bitmap: ImageBitmap = {
    width: 8,
    height: 6,
    close() {
      closes++
    },
  }
  const images = createTurtleBitmapOwnership({
    images: 2,
    imagePixels: 64,
    totalImagePixels: 128,
    leases: 2,
  })
  images.adopt(11, bitmap)
  const glyph = prepareTurtleNativeGlyph(JSON.stringify(image(11)), (id) => images.lease(id))
  images.clear()
  expect(closes).toBe(0)
  const canvas = document.createElement('canvas')
  glyph.draw(canvas.getContext('2d')!, 123)
  const calls = recorder.lastPaint(canvas)
  expect(calls.filter((call) => call.name === 'drawImage').map((call) => call.args)).toEqual([
    [bitmap, -4, -3],
  ])
  expect(calls.some((call) => call.name === 'rotate')).toBe(false)
  glyph.release()
  glyph.release()
  expect(closes).toBe(1)
  expect(images.inspect()).toEqual({ images: 0, childImages: 0, pixels: 0, leases: 0 })
  images.dispose()
})

test('hidden and actual blank costumes paint nothing; unavailable images refuse preparation', () => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const retain = () => {
    throw new Error('unavailable decoded image')
  }
  prepareTurtleNativeGlyph(JSON.stringify({ ...polygon(), visible: false }), retain).draw(ctx, 0)
  prepareTurtleNativeGlyph(JSON.stringify(image(0)), retain).draw(ctx, 80)
  expect(
    recorder.lastPaint(canvas).some((call) => ['fill', 'stroke', 'drawImage'].includes(call.name)),
  ).toBe(false)
  expect(() => prepareTurtleNativeGlyph(JSON.stringify(image(42)), retain)).toThrow(
    'unavailable decoded image',
  )
})
