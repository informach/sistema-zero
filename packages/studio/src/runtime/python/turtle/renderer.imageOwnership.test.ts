import { afterAll, expect, test } from 'bun:test'
import { installRecordingCanvas } from './__fixtures__/recordingCanvas'
import { createTurtleRenderer } from './renderer'

const canvas = installRecordingCanvas()
afterAll(() => canvas.restore())
const gif = new Uint8Array(
  Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64'),
)
const request = (operations: unknown[]) => JSON.stringify({ version: 1, operations, query: null })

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
