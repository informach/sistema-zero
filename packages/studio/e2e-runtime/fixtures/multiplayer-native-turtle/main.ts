import { readTurtleNativeAppearance } from '../../../src/runtime/python/turtle/nativeAppearance'
import { readTurtlePresentationBatch } from '../../../src/runtime/python/turtle/presentationProtocol'
import { createTurtleRenderer } from '../../../src/runtime/python/turtle/renderer'

const request = (operations: unknown[], present = true) =>
  JSON.stringify({ version: 1, operations, query: present ? { type: 'present' } : null })
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
async function open(raw: string) {
  const model = readTurtleNativeAppearance(raw)
  const root = document.createElement('div')
  root.style.cssText = 'width:640px;height:480px'
  document.querySelector('main')!.append(root)
  const renderer = createTurtleRenderer(root, { activityPresentation: true })
  const operations: unknown[] = [{ op: 'open' }]
  for (const part of model.parts) {
    if (part.kind !== 'polygon') throw new Error('This CPython source fixture must be polygonal')
    operations.push(
      { op: 'create', id: part.itemId, kind: 'polygon' },
      {
        op: 'patch',
        id: part.itemId,
        points: part.points,
        fill: part.fill,
        outline: part.outline,
        width: part.width,
      },
      { op: 'bind', id: part.itemId, event: 'click', button: 1, enabled: true },
    )
  }
  const childId = Math.max(...model.items) + 1
  operations.push(
    { op: 'create', id: childId, kind: 'polygon' },
    {
      op: 'patch',
      id: childId,
      points: [
        [-130, -80],
        [-100, -80],
        [-100, -50],
        [-130, -50],
      ],
      fill: '#00aa00',
      outline: '',
      width: 1,
    },
    { op: 'actor', id: model.actorId, items: model.items, x: 0, y: 0, visible: model.visible },
  )
  await renderer.exchange(request(operations), [])
  renderer.presentation.apply(
    readTurtlePresentationBatch({
      version: 1,
      layer: 1,
      operations: [
        {
          op: 'sprite',
          id: 1,
          shape: 'turtle',
          x: 80,
          y: -40,
          heading: 0,
          size: 10,
          color: '#ff00ff',
          visible: true,
          ring: null,
          label: null,
        },
      ],
    }),
  )
  await nextFrame()
  let binding: ReturnType<typeof renderer.native.adopt> | null = null
  const canvas = () => root.querySelector('canvas')!
  return {
    pixel(x: number, y: number) {
      return [
        ...canvas()
          .getContext('2d')!
          .getImageData(320 + x, 240 + y, 1, 1).data,
      ]
    },
    frames: () => renderer.paintedFrames(),
    adopt() {
      binding = renderer.native.adopt(renderer.native.epoch(), 1, 1, raw)
    },
    async clicks() {
      return JSON.parse(await renderer.exchange(request([], false), [])) as {
        events: { type: string; item?: number }[]
      }
    },
    async emptyCostume() {
      if (!binding) throw new Error('Native source has not been adopted')
      await renderer.exchange(
        request([
          ...model.items.map((id) => ({ op: 'delete', id })),
          { op: 'actor', id: model.actorId, items: [], x: 0, y: 0, visible: true },
        ]),
        [],
      )
      binding.replace(JSON.stringify({ ...model, items: [], parts: [] }))
    },
    async snapshot() {
      const capture = await renderer.capture()
      if (!capture) throw new Error('Child snapshot is missing')
      const image = new Image()
      image.src = capture.dataUrl
      await image.decode()
      const target = document.createElement('canvas')
      target.width = image.naturalWidth
      target.height = image.naturalHeight
      const ctx = target.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(0, 0, target.width, target.height).data
      let blue = 0,
        green = 0
      for (let at = 0; at < pixels.length; at += 4) {
        if (pixels[at] === 0 && pixels[at + 1] === 0 && pixels[at + 2] === 255) blue++
        if (pixels[at] === 0 && pixels[at + 1] === 170 && pixels[at + 2] === 0) green++
      }
      return { blue, green }
    },
    close() {
      binding?.release()
      renderer.dispose()
      root.remove()
    },
  }
}
export type NativeTurtleBrowserProof = Awaited<ReturnType<typeof open>>
declare global {
  interface Window {
    turtleNativeQA: { open: typeof open; current?: NativeTurtleBrowserProof }
  }
}
window.turtleNativeQA = { open }
