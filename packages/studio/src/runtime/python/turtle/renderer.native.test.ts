import { afterAll, expect, test } from 'bun:test'
import { installRecordingCanvas } from './__fixtures__/recordingCanvas'
import {
  readTurtlePresentationBatch,
  type TurtlePresentationOperation,
} from './presentationProtocol'
import { createTurtleRenderer } from './renderer'

const recorder = installRecordingCanvas()
afterAll(() => recorder.restore())
const SOURCE = '#ab1234',
  SYNTHETIC = '#22bb33',
  CHILD = '#0000ff'
const model = (actorId = 100, itemId = 7, fill = SOURCE) =>
  JSON.stringify({
    actorId,
    items: [itemId],
    visible: true,
    parts: [
      {
        kind: 'polygon',
        itemId,
        points: [
          [0, 0],
          [15, 0],
          [0, -15],
        ],
        fill,
        outline: '',
        width: 1,
      },
    ],
  })
const sprite = (id = 1): TurtlePresentationOperation => ({
  op: 'sprite',
  id,
  shape: 'turtle',
  x: 80,
  y: -20,
  heading: 30,
  size: 10,
  color: SYNTHETIC,
  visible: true,
  ring: null,
  label: null,
})
const batch = (operations: TurtlePresentationOperation[], layer = 1) =>
  readTurtlePresentationBatch({ version: 1, layer, operations })
const request = (operations: unknown[], present = true) =>
  JSON.stringify({ version: 1, operations, query: present ? { type: 'present' } : null })
const polygonOps = (id: number, fill: string) => [
  { op: 'create', id, kind: 'polygon' },
  {
    op: 'patch',
    id,
    points: [
      [0, 0],
      [15, 0],
      [0, -15],
    ],
    fill,
    outline: '',
    width: 1,
  },
]
async function screen() {
  const container = document.createElement('div')
  const renderer = createTurtleRenderer(container, { activityPresentation: true })
  await renderer.exchange(
    request([
      { op: 'open' },
      ...polygonOps(7, SOURCE),
      ...polygonOps(8, CHILD),
      { op: 'actor', id: 100, items: [7], x: 0, y: 0, visible: true },
    ]),
    [],
  )
  renderer.presentation.apply(batch([sprite()]))
  recorder.frames()
  const canvas = () => container.querySelector('canvas')
  const fills = (color: string) =>
    recorder.lastPaint(canvas()).filter((call) => call.name === 'fill' && call.fillStyle === color)
      .length
  return { renderer, fills, canvas }
}

test('adopts actual source items atomically, paints the native model once and counts no program frame', async () => {
  const { renderer, fills } = await screen()
  try {
    const frames = renderer.paintedFrames()
    expect(renderer.missionPose(100)).not.toBeNull()
    expect(fills(SOURCE)).toBe(1)
    expect(fills(SYNTHETIC)).toBe(1)
    const binding = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    expect(fills(SOURCE)).toBe(1)
    expect(fills(SYNTHETIC)).toBe(0)
    expect(fills(CHILD)).toBe(1)
    expect(renderer.paintedFrames()).toBe(frames)
    expect(renderer.missionPose(100)).toBeNull()
    binding.release()
    expect(fills(SOURCE)).toBe(1)
    expect(fills(SYNTHETIC)).toBe(1)
    binding.release()
    expect(renderer.paintedFrames()).toBe(frames)
  } finally {
    renderer.dispose()
  }
})

test('refuses forged source identity, stale scene/layer and pending child changes without losing the original', async () => {
  const { renderer, fills } = await screen()
  try {
    const epoch = renderer.native.epoch()
    for (const args of [
      [epoch - 1, 1, 1, model()],
      [epoch, 0, 1, model()],
      [epoch, 1, 9, model()],
      [epoch, 1, 1, model(101)],
      [epoch, 1, 1, model(100, 8)],
    ] as const)
      expect(() => renderer.native.adopt(args[0], args[1], args[2], args[3])).toThrow()
    expect(fills(SOURCE)).toBe(1)
    expect(fills(SYNTHETIC)).toBe(1)
    await renderer.exchange(request([{ op: 'patch', id: 8, fill: '#ffff00' }], false), [])
    expect(() => renderer.native.adopt(epoch, 1, 1, model())).toThrow()
    expect(fills(CHILD)).toBe(1) // No partial child frame has leaked through the host paint.
  } finally {
    renderer.dispose()
  }
})

test('source costume changes stay suppressed before their first paint; failed replacement keeps the last model', async () => {
  const { renderer, fills } = await screen()
  try {
    const binding = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    await renderer.exchange(
      request([
        { op: 'delete', id: 7 },
        ...polygonOps(9, '#ffff00'),
        { op: 'actor', id: 100, items: [9], x: 12, y: 7, visible: true },
      ]),
      [],
    )
    expect(fills('#ffff00')).toBe(0)
    expect(fills(SOURCE)).toBe(1)
    expect(() => binding.replace(model())).toThrow()
    expect(fills(SOURCE)).toBe(1)
    binding.replace(model(100, 9, '#ffff00'))
    expect(fills('#ffff00')).toBe(1)
    expect(fills(SOURCE)).toBe(0)
    expect(fills(SYNTHETIC)).toBe(0)
  } finally {
    renderer.dispose()
  }
})

test('old receipts cannot affect a new child screen reusing actor, sprite and item ids', async () => {
  const { renderer, fills } = await screen()
  try {
    const epoch = renderer.native.epoch()
    const old = renderer.native.adopt(epoch, 1, 1, model())
    await renderer.exchange(
      request([
        { op: 'open' },
        ...polygonOps(7, SOURCE),
        { op: 'actor', id: 100, items: [7], x: 0, y: 0, visible: true },
      ]),
      [],
    )
    expect(renderer.native.epoch()).toBeGreaterThan(epoch)
    expect(() => old.replace(model())).toThrow()
    expect(() => renderer.native.adopt(epoch, 1, 1, model())).toThrow()
    const fresh = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    old.release()
    expect(fills(SYNTHETIC)).toBe(0)
    expect(fills(SOURCE)).toBe(1)
    fresh.release()
    expect(fills(SYNTHETIC)).toBe(1)
  } finally {
    renderer.dispose()
  }
})

test('remove/recreate in one presentation batch and a new room retire old native receipts', async () => {
  const { renderer, fills } = await screen()
  try {
    const old = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    renderer.presentation.apply(batch([{ op: 'sprite-remove', id: 1 }, sprite()]))
    recorder.frames()
    expect(() => old.replace(model())).toThrow()
    expect(fills(SYNTHETIC)).toBe(1)
    expect(fills(SOURCE)).toBe(0) // Losing the entity must not resurrect a locally executable ghost.
    const fresh = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    renderer.presentation.apply(batch([sprite()], 2))
    recorder.frames()
    expect(() => fresh.replace(model())).toThrow()
    const newer = renderer.native.adopt(renderer.native.epoch(), 2, 1, model())
    old.release()
    fresh.release()
    expect(fills(SYNTHETIC)).toBe(0)
    newer.release()
  } finally {
    renderer.dispose()
  }
})

test('native images retain their real bitmap after bye and a new execution retires the old receipt', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
  let closes = 0
  const bitmap: ImageBitmap = {
    width: 1,
    height: 1,
    close() {
      closes++
    },
  }
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: async () => bitmap,
  })
  const gif = new Uint8Array(
    Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'),
  )
  const container = document.createElement('div')
  const renderer = createTurtleRenderer(container, { activityPresentation: true })
  try {
    await renderer.exchange(
      request([
        { op: 'open' },
        { op: 'image', id: 1, path: 'source.gif' },
        { op: 'create', id: 7, kind: 'image', x: 0, y: 0, image: 0 },
        { op: 'patch', id: 7, x: 0, y: 0, image: 1 },
        { op: 'actor', id: 100, items: [7], x: 0, y: 0, visible: true },
      ]),
      [{ id: 1, bytes: gif }],
    )
    renderer.presentation.apply(batch([sprite()]))
    recorder.frames()
    const raw = JSON.stringify({
      actorId: 100,
      items: [7],
      visible: true,
      parts: [{ kind: 'image', itemId: 7, imageId: 1 }],
    })
    const old = renderer.native.adopt(renderer.native.epoch(), 1, 1, raw)
    const canvas = () => container.querySelector('canvas')
    const painted = () =>
      recorder
        .lastPaint(canvas())
        .filter((call) => call.name === 'drawImage' && call.args[0] === bitmap).length
    expect(painted()).toBe(1)
    await renderer.exchange(request([{ op: 'close' }], false), [])
    recorder.frames()
    expect(closes).toBe(0)
    expect(painted()).toBe(1)
    expect(() => old.replace(raw)).toThrow()
    await renderer.exchange(request([{ op: 'open' }]), [])
    expect(closes).toBe(1)
    expect(() => old.replace(raw)).toThrow()
    old.release()
    expect(closes).toBe(1)
  } finally {
    renderer.dispose()
    if (descriptor) Object.defineProperty(globalThis, 'createImageBitmap', descriptor)
    else Reflect.deleteProperty(globalThis, 'createImageBitmap')
  }
  expect(closes).toBe(1)
})

test('an actual empty compound has no drawable items, keeps its binding and is never mission pose evidence', async () => {
  const { renderer, fills } = await screen()
  try {
    const binding = renderer.native.adopt(renderer.native.epoch(), 1, 1, model())
    await renderer.exchange(
      request([
        { op: 'delete', id: 7 },
        { op: 'actor', id: 100, items: [], x: 20, y: 30, visible: true },
      ]),
      [],
    )
    binding.replace(JSON.stringify({ actorId: 100, items: [], visible: true, parts: [] }))
    expect(fills(SOURCE)).toBe(0)
    expect(fills(SYNTHETIC)).toBe(0)
    expect(renderer.missionPose(100)).toBeNull()
    await renderer.exchange(
      request([
        ...polygonOps(9, SOURCE),
        { op: 'actor', id: 100, items: [9], x: 20, y: 30, visible: true },
      ]),
      [],
    )
    expect(fills(SOURCE)).toBe(0)
    binding.replace(model(100, 9))
    expect(fills(SOURCE)).toBe(1)
    expect(fills(SYNTHETIC)).toBe(0)
  } finally {
    renderer.dispose()
  }
})

test('source-ending lifecycle runs before mutable screen reset and admits one owner only', async () => {
  const { renderer } = await screen()
  try {
    const seen: number[] = [],
      epoch = renderer.native.epoch()
    const detach = renderer.native.onSourceEnding(() => seen.push(renderer.native.epoch()))
    expect(() => renderer.native.onSourceEnding(() => {})).toThrow()
    await renderer.exchange(request([{ op: 'open' }]), [])
    expect(seen).toEqual([epoch])
    expect(renderer.native.epoch()).toBeGreaterThan(epoch)
    detach()
    const stop = renderer.native.onSourceEnding(() => seen.push(renderer.native.epoch()))
    detach() // An old release cannot revoke a new owner.
    await renderer.exchange(request([{ op: 'delete', id: 'all' }]), [])
    expect(seen.length).toBe(2)
    await renderer.exchange(request([{ op: 'close' }], false), [])
    expect(seen.length).toBe(3)
    stop()
  } finally {
    renderer.dispose()
  }
})
