import { afterAll, expect, test } from 'bun:test'
import { installRecordingCanvas } from './__fixtures__/recordingCanvas'
import { createTurtleRenderer } from './renderer'

const canvas = installRecordingCanvas()
afterAll(() => canvas.restore())
const gif = new Uint8Array(
  Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'),
)
const request = (operations: unknown[]) => JSON.stringify({ version: 1, operations, query: null })

test('the real renderer retains the actual image after bye and independently owns a reused child id', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
  const bitmaps: { image: ImageBitmap; closes(): number }[] = []
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: async () => {
      let count = 0
      const image: ImageBitmap = {
        width: 1,
        height: 1,
        close() {
          count++
        },
      }
      bitmaps.push({ image, closes: () => count })
      return image
    },
  })
  const renderer = createTurtleRenderer(document.createElement('div'), {
    activityPresentation: true,
  })
  try {
    const upload = () =>
      renderer.exchange(request([{ op: 'open' }, { op: 'image', id: 1, path: 'owned.gif' }]), [
        { id: 1, bytes: gif.slice() },
      ])
    await upload()
    const first = renderer.retainImageForPresentation(1)
    expect(first.read()).toBe(bitmaps[0]!.image)
    await renderer.exchange(request([{ op: 'close' }]), [])
    expect(bitmaps[0]!.closes()).toBe(0)
    expect(first.read()).toBe(bitmaps[0]!.image)
    await upload()
    const second = renderer.retainImageForPresentation(1)
    expect(second.read()).toBe(bitmaps[1]!.image)
    expect(first.read()).not.toBe(second.read())
    renderer.dispose()
    expect(first.read()).toBeNull()
    expect(second.read()).toBeNull()
    expect(bitmaps.map((item) => item.closes())).toEqual([1, 1])
    first.release()
    second.release()
    renderer.dispose()
    expect(bitmaps.map((item) => item.closes())).toEqual([1, 1])
  } finally {
    renderer.dispose()
    if (descriptor) Object.defineProperty(globalThis, 'createImageBitmap', descriptor)
    else Reflect.deleteProperty(globalThis, 'createImageBitmap')
  }
})

test.each([
  'bye',
  'dispose',
] as const)('a bitmap close failure cannot retain the child canvas during %s', async (how) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
  let closes = 0
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: async () => ({
      width: 1,
      height: 1,
      close() {
        closes++
        throw new Error('decoder close failure')
      },
    }),
  })
  const host = document.createElement('div')
  const renderer = createTurtleRenderer(host, { activityPresentation: true })
  try {
    await renderer.exchange(
      JSON.stringify({
        version: 1,
        operations: [{ op: 'open' }, { op: 'image', id: 1, path: 'owned.gif' }],
        query: { type: 'present' },
      }),
      [{ id: 1, bytes: gif.slice() }],
    )
    expect(host.querySelector('canvas')).not.toBeNull()
    if (how === 'bye')
      await expect(renderer.exchange(request([{ op: 'close' }]), [])).rejects.toBeInstanceOf(
        AggregateError,
      )
    else expect(() => renderer.dispose()).toThrow(AggregateError)
    expect(host.querySelector('canvas')).toBeNull()
    expect(closes).toBe(1)
    renderer.dispose()
    expect(closes).toBe(1)
  } finally {
    renderer.dispose()
    if (descriptor) Object.defineProperty(globalThis, 'createImageBitmap', descriptor)
    else Reflect.deleteProperty(globalThis, 'createImageBitmap')
  }
})
