import { expect, test } from 'bun:test'
import { installRecordingCanvas } from './__fixtures__/recordingCanvas'
import { createTurtleHostPresentation } from './hostPresentation'
import { readTurtlePresentationBatch } from './presentationProtocol'

test('inspecionar o desenho não entrega os pontos mutáveis da camada', () => {
  const host = createTurtleHostPresentation(() => {})
  host.apply(
    readTurtlePresentationBatch({
      version: 1,
      layer: 1,
      operations: [
        {
          op: 'stroke',
          id: 1,
          color: '#ff0000',
          width: 2,
          points: [
            [0, 0],
            [10, 20],
          ],
        },
      ],
    }),
  )
  const inspected = host.inspect()
  const point = inspected.strokes[0]!.points[1]! as [number, number]
  point[0] = 999
  expect(host.inspect().strokes[0]!.points[1]).toEqual([10, 20])
  host.dispose()
})

test('quatro tartarugas juntas mantêm os nomes legíveis sem sobreposição', () => {
  const canvasPort = installRecordingCanvas()
  const host = createTurtleHostPresentation(() => {})
  try {
    host.apply(
      readTurtlePresentationBatch({
        version: 1,
        layer: 1,
        operations: [1, 2, 3, 4].map((id) => ({
          op: 'sprite',
          id,
          shape: 'turtle',
          x: id * 4,
          y: 0,
          heading: 0,
          size: 10,
          color: '#22c55e',
          visible: true,
          ring: null,
          label: `Jogador ${id}`,
        })),
      }),
    )
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 320, 240)
    host.draw(ctx)
    const labels = canvasPort.lastPaint(canvas).filter((call) => call.name === 'fillText')
    expect(labels).toHaveLength(4)
    for (let i = 0; i < labels.length; i++)
      for (let j = i + 1; j < labels.length; j++) {
        const [textA, xA, yA] = labels[i]!.args as [string, number, number]
        const [textB, xB, yB] = labels[j]!.args as [string, number, number]
        const overlaps =
          Math.abs(xA - xB) < ((textA.length + textB.length) * 7) / 2 && Math.abs(yA - yB) < 14
        expect(overlaps).toBe(false)
      }
  } finally {
    host.dispose()
    canvasPort.restore()
  }
})
