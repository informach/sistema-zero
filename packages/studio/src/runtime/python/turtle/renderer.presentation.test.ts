import { afterAll, describe, expect, test } from 'bun:test'
import { readPythonFrameMessage } from '../frameMessages'
import { installRecordingCanvas, sharedMarks } from './__fixtures__/recordingCanvas'
import {
  readTurtlePresentationBatch,
  TURTLE_PRESENTATION_LIMITS,
  type TurtlePresentationOperation,
} from './presentationProtocol'
import { createTurtleRenderer } from './renderer'

const canvasPort = installRecordingCanvas()
afterAll(() => canvasPort.restore())

const SHARED = '#ef4444'
const CHILD = '#2563eb'
const request = (operations: unknown[], query: unknown = { type: 'present' }) =>
  JSON.stringify({ version: 1, operations, query })
const childLine = (id: number) => [
  { op: 'create', id, kind: 'line' },
  {
    op: 'patch',
    id,
    points: [
      [0, 0],
      [40, 40],
    ],
    fill: CHILD,
    width: 2,
  },
]
const batch = (layer: number, operations: readonly TurtlePresentationOperation[]) =>
  readTurtlePresentationBatch({ version: 1, layer, operations })
const stroke = (id: number, points: [number, number][]): TurtlePresentationOperation => ({
  op: 'stroke',
  id,
  color: SHARED,
  width: 3,
  points,
})
const turtle = (id: number, x: number): TurtlePresentationOperation => ({
  op: 'sprite',
  id,
  shape: 'turtle',
  x,
  y: 0,
  heading: 0,
  size: 10,
  color: '#22c55e',
  visible: true,
  ring: '#facc15',
  label: null,
})

async function screen() {
  const container = document.createElement('div')
  // Apresentação de atividade: o Python pinta a cada `present`, sem quadro de animação.
  const renderer = createTurtleRenderer(container, { activityPresentation: true })
  await renderer.exchange(request([{ op: 'open' }, ...childLine(1)]), [])
  const canvas = () => container.querySelector('canvas')
  return { container, renderer, canvas }
}

describe('camada da partida no renderizador Turtle', () => {
  test('teclas com acento ficam no programa sem emitir mensagem inválida da partida', async () => {
    const { renderer, canvas } = await screen()
    const keys: [string, boolean][] = [],
      invalid: unknown[] = []
    let sequence = 0
    const stop = renderer.presentation.subscribeKeys((key, down) => {
      const message = {
        protocol: 1,
        challenge: 'c'.repeat(64),
        sequence: ++sequence,
        identity: {
          projectId: 'project',
          revision: 'a'.repeat(64),
          instanceId: 'editor-1',
          runId: 'run-1',
          writerEpoch: null,
          runtimeManifestSha256: 'b'.repeat(64),
        },
        type: 'turtle-presentation-key',
        key,
        down,
      }
      if (!readPythonFrameMessage(message)) invalid.push(message)
      keys.push([key, down])
    })
    try {
      renderer.presentation.apply(batch(1, [turtle(1, 0)]))
      const fire = (type: 'keydown' | 'keyup', key: string, code: string) =>
        canvas()!.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true }))
      for (const [key, code] of [
        ['ç', 'Semicolon'],
        ['é', 'Quote'],
        ['🎮', 'KeyG'],
      ] as const) {
        fire('keydown', key, code)
        fire('keyup', key, code)
      }
      // Even an unsupported release name must release the physical key pressed earlier.
      fire('keydown', 'a', 'KeyA')
      fire('keyup', 'á', 'KeyA')
      expect(invalid).toEqual([])
      expect(keys).toEqual([
        ['a', true],
        ['a', false],
      ])
      const reply = JSON.parse(await renderer.exchange(request([]), [])) as {
        events: { type: string; key?: string }[]
      }
      for (const key of ['ç', 'é', '🎮'])
        expect(reply.events.some((event) => event.type === 'keypress' && event.key === key)).toBe(
          true,
        )
    } finally {
      stop()
      renderer.dispose()
    }
  })

  test('pinta sozinha com o Python parado e fica por cima do desenho da criança', async () => {
    const { renderer, canvas } = await screen()
    try {
      const before = canvasPort.paints(canvas())
      renderer.presentation.apply(
        batch(1, [
          stroke(1, [
            [0, 0],
            [20, 0],
          ]),
          turtle(5, 20),
        ]),
      )
      expect(canvasPort.pendingFrames()).toBe(1)
      canvasPort.frames()
      expect(canvasPort.paints(canvas())).toBe(before + 1)
      const paint = canvasPort.lastPaint(canvas())
      expect(sharedMarks(paint, SHARED).lines).toBe(1)
      // A linha da criança continua pintada, antes da camada.
      const childIndex = paint.findIndex(
        (call) => call.name === 'stroke' && call.strokeStyle === CHILD,
      )
      const sharedIndex = paint.findIndex(
        (call) => call.name === 'stroke' && call.strokeStyle === SHARED,
      )
      expect(childIndex).toBeGreaterThanOrEqual(0)
      expect(sharedIndex).toBeGreaterThan(childIndex)
      expect(renderer.presentation.counts()).toEqual({
        layer: 1,
        sprites: 1,
        strokes: 1,
        points: 2,
        listeners: 0,
      })
    } finally {
      renderer.dispose()
    }
  })

  test('aplicar o mesmo lote de novo não duplica nenhum segmento', async () => {
    const { renderer, canvas } = await screen()
    try {
      const operations = [
        stroke(1, [
          [0, 0],
          [10, 10],
        ]),
        stroke(2, [[30, 30]]),
      ]
      for (let index = 0; index < 5; index++) {
        renderer.presentation.apply(batch(1, operations))
        canvasPort.frames()
      }
      expect(renderer.presentation.counts()).toMatchObject({ strokes: 2, points: 3 })
      expect(sharedMarks(canvasPort.lastPaint(canvas()), SHARED)).toEqual({ lines: 1, dots: 1 })
    } finally {
      renderer.dispose()
    }
  })

  test('clear, delete all, close e open da criança não tocam a partida', async () => {
    const { renderer, canvas } = await screen()
    try {
      renderer.presentation.apply(
        batch(1, [
          stroke(1, [
            [0, 0],
            [10, 0],
          ]),
        ]),
      )
      canvasPort.frames()
      // O clear() do Python é um delete all.
      await renderer.exchange(request([{ op: 'delete', id: 'all' }]), [])
      expect(renderer.presentation.counts().strokes).toBe(1)
      let paint = canvasPort.lastPaint(canvas())
      expect(sharedMarks(paint, SHARED).lines).toBe(1)
      expect(paint.some((call) => call.strokeStyle === CHILD && call.name === 'stroke')).toBe(false)
      // bye(): a tela da criança fecha, a partida continua visível num canvas novo.
      await renderer.exchange(request([{ op: 'close' }], null), [])
      expect(canvas()).toBeNull()
      canvasPort.frames()
      expect(canvas()).not.toBeNull()
      expect(sharedMarks(canvasPort.lastPaint(canvas()), SHARED).lines).toBe(1)
      // O Python abre outra tela e desenha de novo: as duas camadas convivem.
      await renderer.exchange(request([{ op: 'open' }, ...childLine(7)]), [])
      paint = canvasPort.lastPaint(canvas())
      expect(sharedMarks(paint, SHARED).lines).toBe(1)
      expect(sharedMarks(paint, CHILD).lines).toBe(0)
      expect(paint.some((call) => call.strokeStyle === CHILD && call.name === 'stroke')).toBe(true)
      expect(renderer.presentation.counts()).toMatchObject({ layer: 1, strokes: 1, points: 2 })
    } finally {
      renderer.dispose()
    }
  })

  test('lote acima do orçamento não muda nada; camada antiga é ignorada; camada nova recomeça', async () => {
    const { renderer } = await screen()
    try {
      renderer.presentation.apply(
        batch(2, [
          stroke(1, [
            [0, 0],
            [1, 1],
          ]),
        ]),
      )
      const half = TURTLE_PRESENTATION_LIMITS.strokePoints / 2
      const long = (id: number) =>
        stroke(
          id,
          Array.from({ length: half }, (_, index) => [index % 100, Math.floor(index / 100)]),
        )
      expect(() => renderer.presentation.apply(batch(2, [long(2), long(3)]))).toThrow(
        'passou do limite',
      )
      expect(renderer.presentation.counts()).toMatchObject({ layer: 2, strokes: 1, points: 2 })
      const sprites = Array.from({ length: TURTLE_PRESENTATION_LIMITS.sprites + 1 }, (_, index) =>
        turtle(index + 1, index),
      )
      expect(() => renderer.presentation.apply(batch(2, sprites))).toThrow('passou do limite')
      expect(renderer.presentation.counts().sprites).toBe(0)
      // Uma ponte antiga (camada 1) não desenha mais nada.
      expect(renderer.presentation.apply(batch(1, [turtle(9, 0)]))).toBe('stale')
      expect(renderer.presentation.counts().sprites).toBe(0)
      // Uma camada nova começa vazia: nada da anterior sobra.
      expect(renderer.presentation.apply(batch(3, [turtle(9, 0)]))).toBe('applied')
      expect(renderer.presentation.counts()).toEqual({
        layer: 3,
        sprites: 1,
        strokes: 0,
        points: 0,
        listeners: 0,
      })
    } finally {
      renderer.dispose()
    }
  })

  test('as teclas da partida saem sem repetição, só com camada viva, e o Python continua recebendo', async () => {
    const { renderer, canvas } = await screen()
    const keys: [string, boolean][] = []
    const stop = renderer.presentation.subscribeKeys((key, down) => keys.push([key, down]))
    try {
      const press = (type: 'keydown' | 'keyup', key: string, repeat = false) =>
        canvas()!.dispatchEvent(new KeyboardEvent(type, { key, repeat, bubbles: true }))
      press('keydown', 'ArrowLeft')
      expect(keys).toEqual([])
      renderer.presentation.apply(batch(1, [turtle(1, 0)]))
      press('keydown', 'ArrowLeft')
      press('keydown', 'ArrowLeft', true)
      press('keyup', 'ArrowLeft')
      press('keyup', 'ArrowLeft')
      press('keydown', ' ')
      canvas()!.dispatchEvent(new FocusEvent('blur'))
      expect(keys).toEqual([
        ['ArrowLeft', true],
        ['ArrowLeft', false],
        [' ', true],
        [' ', false],
      ])
      // O programa da criança recebe as teclas como antes.
      const reply = JSON.parse(await renderer.exchange(request([]), [])) as {
        events: { type: string; key?: string }[]
      }
      expect(reply.events.some((event) => event.type === 'keypress' && event.key === 'Left')).toBe(
        true,
      )
    } finally {
      stop()
      renderer.dispose()
    }
  })

  test('nenhuma tecla da partida fica presa: soltura com Ctrl, com Shift e no bye()', async () => {
    const { renderer, canvas } = await screen()
    const keys: [string, boolean][] = []
    const stop = renderer.presentation.subscribeKeys((key, down) => keys.push([key, down]))
    try {
      renderer.presentation.apply(batch(1, [turtle(1, 0)]))
      const fire = (type: 'keydown' | 'keyup', init: KeyboardEventInit) =>
        canvas()!.dispatchEvent(new KeyboardEvent(type, { bubbles: true, ...init }))
      // Apertou a seta, depois o Ctrl, e soltou a seta com o Ctrl ainda apertado.
      fire('keydown', { key: 'ArrowLeft', code: 'ArrowLeft' })
      fire('keyup', { key: 'ArrowLeft', code: 'ArrowLeft', ctrlKey: true })
      // O Shift muda o nome da tecla entre apertar e soltar; a tecla física é a mesma.
      fire('keydown', { key: 'k', code: 'KeyK' })
      fire('keyup', { key: 'K', code: 'KeyK', shiftKey: true })
      // Um atalho com Ctrl segue para o navegador: a pressão não vai à partida.
      fire('keydown', { key: 'l', code: 'KeyL', ctrlKey: true })
      fire('keyup', { key: 'l', code: 'KeyL' })
      // O bye() tira da página o canvas com o foco e a tecla apertada.
      fire('keydown', { key: 'ArrowUp', code: 'ArrowUp' })
      await renderer.exchange(request([{ op: 'close' }], null), [])
      expect(keys).toEqual([
        ['ArrowLeft', true],
        ['ArrowLeft', false],
        ['k', true],
        ['k', false],
        ['ArrowUp', true],
        ['ArrowUp', false],
      ])
    } finally {
      stop()
      renderer.dispose()
    }
  })

  test('a pintura da partida não é um quadro do programa nem mostra o que o Python não apresentou', async () => {
    const { renderer, canvas } = await screen()
    const PENDING = '#a855f7'
    const strokes = (color: string) =>
      canvasPort
        .lastPaint(canvas())
        .filter((call) => call.name === 'stroke' && call.strokeStyle === color).length
    try {
      const frames = renderer.paintedFrames()
      // A partida chega com o programa parado: o desenho da criança continua, sem quadro novo.
      renderer.presentation.apply(batch(1, [turtle(5, 20)]))
      canvasPort.frames()
      expect(renderer.paintedFrames()).toBe(frames)
      expect(strokes(CHILD)).toBe(1)
      // O Python cria uma linha e ainda não chamou update() (tracer(0), pausa do Investigar).
      await renderer.exchange(
        request(
          [
            { op: 'create', id: 2, kind: 'line' },
            {
              op: 'patch',
              id: 2,
              points: [
                [0, 0],
                [-40, 40],
              ],
              fill: PENDING,
              width: 2,
            },
          ],
          null,
        ),
        [],
      )
      renderer.presentation.apply(batch(1, [turtle(5, 40)]))
      canvasPort.frames()
      expect(renderer.paintedFrames()).toBe(frames)
      expect(strokes(PENDING)).toBe(0)
      // O último quadro apresentado volta inteiro (a linha da criança), com a partida por cima.
      expect(canvasPort.lastPaint(canvas()).some((call) => call.name === 'drawImage')).toBe(true)
      // O update() do Python pinta tudo e conta um quadro.
      await renderer.exchange(request([]), [])
      expect(renderer.paintedFrames()).toBe(frames + 1)
      expect(strokes(PENDING)).toBe(1)
      expect(strokes(CHILD)).toBe(1)
    } finally {
      renderer.dispose()
    }
  })

  test('a captura do projeto leva só o desenho da criança, nunca a partida', async () => {
    const { renderer, canvas } = await screen()
    const images: HTMLCanvasElement[] = []
    const create = document.createElement.bind(document)
    const spy = (tag: string, ...rest: unknown[]) => {
      const element = (create as (tag: string, ...rest: unknown[]) => HTMLElement)(tag, ...rest)
      if (tag === 'canvas') images.push(element as HTMLCanvasElement)
      return element
    }
    document.createElement = spy as typeof document.createElement
    const toBlob = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = (done: BlobCallback) => done(null)
    try {
      renderer.presentation.apply(
        batch(1, [
          turtle(5, 20),
          {
            op: 'hud',
            lines: ['Sua pista: 3'],
          },
        ]),
      )
      canvasPort.frames()
      images.length = 0
      await renderer.capture()
      // A imagem da captura não copia o canvas visível (que tem a partida por cima)...
      const sources = images
        .flatMap((image) => canvasPort.lastPaint(image))
        .filter((call) => call.name === 'drawImage')
        .map((call) => call.args[0])
      expect(sources.length).toBeGreaterThan(0)
      expect(sources.includes(canvas())).toBe(false)
      // ...e sim o desenho da criança sozinho: a linha dela, sem tartarugas, placar nem pista.
      const painted = sources.flatMap((source) => canvasPort.lastPaint(source as HTMLCanvasElement))
      expect(painted.some((call) => call.name === 'stroke' && call.strokeStyle === CHILD)).toBe(
        true,
      )
      expect(painted.some((call) => call.fillStyle === '#22c55e')).toBe(false)
      expect(painted.some((call) => call.name === 'fillText')).toBe(false)
    } finally {
      document.createElement = create as typeof document.createElement
      HTMLCanvasElement.prototype.toBlob = toBlob
      renderer.dispose()
    }
  })

  test('depois do descarte: nada é aplicado, pintado ou avisado', async () => {
    const { renderer, canvas } = await screen()
    const keys: string[] = []
    renderer.presentation.subscribeKeys((key) => keys.push(key))
    renderer.presentation.apply(batch(1, [turtle(1, 0)]))
    const target = canvas()!
    renderer.dispose()
    expect(canvasPort.pendingFrames()).toBe(0)
    expect(() => renderer.presentation.apply(batch(2, [turtle(1, 0)]))).toThrow('encerrada')
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
    expect(keys).toEqual([])
    expect(renderer.presentation.subscribeKeys(() => keys.push('x'))).toBeFunction()
    expect(renderer.presentation.counts()).toMatchObject({ sprites: 0, strokes: 0 })
  })
})
