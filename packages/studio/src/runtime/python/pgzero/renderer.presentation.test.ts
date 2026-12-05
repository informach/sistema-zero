import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import type { PgzeroPresentationBatch, PgzeroPresentationInput } from './presentationProtocol'
import { PGZERO_PRESENTATION_VERSION } from './presentationProtocol'
import { PGZERO_LIST_ATTACHMENT, PGZERO_OP } from './protocol'
import { createPgzeroRenderer } from './renderer'

// happy-dom has no 2D canvas: a context that accepts every call stands in, and records what each
// canvas element receives. Pixels are checked in Chromium (the Multiplayer runtime E2E).
const logs = new Map<unknown, [string, ...unknown[]][]>()
const logOf = (canvas: unknown) => {
  let log = logs.get(canvas)
  if (!log) {
    log = []
    logs.set(canvas, log)
  }
  return log
}
/** As fontes que cada canvas recebeu (o tamanho do texto da camada). */
const fonts = new Map<unknown, string[]>()
const fontsOf = (canvas: unknown) => {
  let list = fonts.get(canvas)
  if (!list) {
    list = []
    fonts.set(canvas, list)
  }
  return list
}
const context = function (this: unknown) {
  return new Proxy(
    {},
    {
      get: (_target, key) =>
        key === 'getImageData'
          ? (_x: number, _y: number, w: number, h: number) => {
              logOf(this).push(['getImageData'])
              return { data: new Uint8ClampedArray(w * h * 4).fill(9) }
            }
          : key === 'measureText'
            ? (text: string) => ({
                width: text.length * 10,
                fontBoundingBoxAscent: 8,
                fontBoundingBoxDescent: 2,
              })
            : (...args: unknown[]) => {
                logOf(this).push([String(key), ...args])
              },
      set: (_target, key, value) => {
        if (key === 'font') fontsOf(this).push(String(value))
        return true
      },
    },
  )
}
class FakeOffscreenCanvas {
  constructor(
    public width: number,
    public height: number,
  ) {}
  getContext() {
    return context.call(this)
  }
}
const saved = {
  offscreen: Object.getOwnPropertyDescriptor(globalThis, 'OffscreenCanvas'),
  getContext: HTMLCanvasElement.prototype.getContext,
  toBlob: HTMLCanvasElement.prototype.toBlob,
}
beforeAll(() => {
  Object.defineProperty(globalThis, 'OffscreenCanvas', {
    configurable: true,
    value: FakeOffscreenCanvas,
  })
  HTMLCanvasElement.prototype.getContext = context as never
  HTMLCanvasElement.prototype.toBlob = (callback: BlobCallback) => {
    callback(new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' }))
  }
})
afterAll(() => {
  if (saved.offscreen) Object.defineProperty(globalThis, 'OffscreenCanvas', saved.offscreen)
  else Reflect.deleteProperty(globalThis, 'OffscreenCanvas')
  HTMLCanvasElement.prototype.getContext = saved.getContext
  HTMLCanvasElement.prototype.toBlob = saved.toBlob
})

const header = (change: Record<string, unknown> = {}) =>
  JSON.stringify({
    w: 200,
    h: 100,
    title: 'Jogo',
    keep: false,
    images: [],
    fonts: [],
    strings: [],
    styles: [],
    audio: [],
    ...change,
  })
const list = (...ops: number[]) => ({
  id: PGZERO_LIST_ATTACHMENT,
  bytes: new Uint8Array(new Float64Array(ops).buffer),
})
const actor = (change: Record<string, unknown> = {}) => ({
  op: 'actor' as const,
  id: 1,
  shape: 'box' as const,
  x: 0,
  y: 0,
  w: 30,
  h: 20,
  angle: 0,
  color: '#22c55e',
  pattern: 'stripes' as const,
  ring: null,
  label: 'Jogador 1',
  visible: true,
  image: null,
  move: 'snap' as const,
  ...change,
})
const batch = (layer: number, operations: ReturnType<typeof actor>[]): PgzeroPresentationBatch => ({
  version: PGZERO_PRESENTATION_VERSION,
  layer,
  operations,
})
const frames = () => new Promise((resolve) => setTimeout(resolve, 60))

function open(presentation = true) {
  const host = document.createElement('div')
  document.body.append(host)
  const renderer = createPgzeroRenderer(host, presentation ? { presentation: true } : {})
  const canvases = () => [...host.querySelectorAll('canvas')]
  return {
    host,
    renderer,
    game: () => canvases()[0]!,
    layer: () => canvases()[1],
    canvases,
    close() {
      renderer.dispose()
      host.remove()
    },
  }
}

describe('camada da partida no renderizador Pygame Zero', () => {
  test('é uma superfície própria depois da tela do jogo, que o jogo nunca vê', async () => {
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list(PGZERO_OP.FILL, 1, 2, 3, 255)])
      screen.renderer.presentation!.apply(batch(1, [actor()]))
      await frames()
      const game = screen.game()
      const layer = screen.layer()!
      // A primeira tela do contêiner continua sendo a do jogo (capa, controles e testes a usam).
      expect(screen.host.querySelector('canvas')).toBe(game)
      expect(layer.getAttribute('aria-hidden')).toBe('true')
      expect(layer.style.pointerEvents).toBe('none')
      expect([layer.width, layer.height]).toEqual([game.width, game.height])
      // A camada pinta só na superfície dela.
      expect(logOf(layer).some(([name]) => name === 'rect')).toBe(true)
      expect(logOf(game).some(([name]) => name === 'fillText')).toBe(false)
      expect(logOf(game).filter(([name]) => name === 'rect')).toEqual([])
      // O get_at lê a tela do jogo, não a camada.
      const before = logOf(layer).length
      const reply = await screen.renderer.exchange(header({ read: [5, 5] }), [list()])
      expect(JSON.parse(reply as string)).toEqual({ pixel: [9, 9, 9, 9] })
      expect(logOf(game).at(-1)).toEqual(['getImageData'])
      expect(
        logOf(layer)
          .slice(before)
          .some(([name]) => name === 'getImageData'),
      ).toBe(false)
    } finally {
      screen.close()
    }
  })

  test('pintar a camada não é um quadro do programa, e pinta com o Python parado', async () => {
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list()])
      await screen.renderer.exchange(header({ keep: true }), [])
      await frames()
      const painted = screen.renderer.paintedFrames()
      const layerPaints = screen.renderer.presentation!.paints()
      // O Python não manda mais nada (segurado, parado ou com erro): a camada continua pintando.
      for (let x = 0; x < 3; x++) {
        screen.renderer.presentation!.apply(batch(1, [actor({ x: x * 10 })]))
        await frames()
      }
      expect(screen.renderer.presentation!.paints()).toBeGreaterThanOrEqual(layerPaints + 3)
      expect(screen.renderer.paintedFrames()).toBe(painted)
    } finally {
      screen.close()
    }
  })

  test('a captura (capa e miniatura) leva só a tela do jogo', async () => {
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list()])
      await screen.renderer.exchange(header({ keep: true }), [])
      screen.renderer.presentation!.apply(
        batch(1, [actor({ label: 'Jogador 2' }), actor({ id: 2, x: 40 })]),
      )
      await frames()
      const image = await screen.renderer.capture()
      expect(image).not.toBeNull()
      const sources = [...logs.entries()]
        .flatMap(([, log]) => log)
        .filter(([name]) => name === 'drawImage')
        .map(([, source]) => source)
      expect(sources).toContain(screen.game())
      expect(sources).not.toContain(screen.layer())
    } finally {
      screen.close()
    }
  })

  test('a imagem atrasada muda só a aparência, no tamanho do collider', async () => {
    const decoder = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
    const bitmap = { width: 64, height: 48, close() {} }
    Object.defineProperty(globalThis, 'createImageBitmap', {
      configurable: true,
      value: async () => bitmap,
    })
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list()])
      screen.renderer.presentation!.apply(batch(1, [actor({ image: 'images/nave.png' })]))
      await frames()
      expect(logOf(screen.layer()).some(([name]) => name === 'drawImage')).toBe(false)
      const paints = screen.renderer.presentation!.paints()
      // O jogo da criança carrega a imagem depois (o Python manda o caminho do arquivo).
      await screen.renderer.exchange(
        header({ images: [[3, '/home/pyodide/projeto/images/nave.png', 64, 48]], keep: true }),
        [{ id: 3, bytes: new Uint8Array([137, 80, 78, 71]) }],
      )
      await frames()
      expect(screen.renderer.presentation!.paints()).toBeGreaterThan(paints)
      expect(logOf(screen.layer())).toContainEqual(['drawImage', bitmap, -15, -10, 30, 20])
      expect(screen.renderer.presentation!.inspect().actors[0]).toMatchObject({ w: 30, h: 20 })
    } finally {
      screen.close()
      if (decoder) Object.defineProperty(globalThis, 'createImageBitmap', decoder)
      else Reflect.deleteProperty(globalThis, 'createImageBitmap')
    }
  })

  test('nenhuma tecla fica presa: modificadores, foco, aba escondida e descarte', async () => {
    const screen = open()
    const got: PgzeroPresentationInput[] = []
    try {
      await screen.renderer.exchange(header(), [list()])
      screen.renderer.presentation!.subscribeInput((input) => got.push(input))
      screen.renderer.presentation!.apply(batch(1, []))
      const key = (type: string, code: string, value: string, init: KeyboardEventInit = {}) =>
        window.dispatchEvent(new KeyboardEvent(type, { code, key: value, ...init }))
      // Ctrl+seta é atalho: não vira partida. A soltura com Shift chega com o nome da pressão.
      key('keydown', 'ArrowLeft', 'ArrowLeft', { ctrlKey: true })
      key('keydown', 'KeyW', 'w')
      key('keyup', 'KeyW', 'W', { shiftKey: true })
      expect(got).toEqual([
        { kind: 'key', key: 'w', down: true },
        { kind: 'key', key: 'w', down: false },
      ])
      got.length = 0
      key('keydown', 'KeyD', 'd')
      window.dispatchEvent(new Event('blur'))
      expect(got).toEqual([
        { kind: 'key', key: 'd', down: true },
        { kind: 'key', key: 'd', down: false },
      ])
      got.length = 0
      key('keydown', 'KeyA', 'a')
      const visibility = Object.getOwnPropertyDescriptor(document, 'visibilityState')
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
      document.dispatchEvent(new Event('visibilitychange'))
      if (visibility) Object.defineProperty(document, 'visibilityState', visibility)
      else Reflect.deleteProperty(document, 'visibilityState')
      expect(got.at(-1)).toEqual({ kind: 'key', key: 'a', down: false })
      got.length = 0
      key('keydown', 'KeyS', 's')
      screen.renderer.dispose()
      key('keyup', 'KeyS', 's')
      key('keydown', 'KeyS', 's')
      // O descarte solta a tecla presa uma vez; depois dele, nada mais.
      expect(got).toEqual([
        { kind: 'key', key: 's', down: true },
        { kind: 'key', key: 's', down: false },
      ])
      expect(screen.canvases()).toEqual([])
    } finally {
      screen.close()
    }
  })

  test('a camada acompanha a tela do jogo e o texto cresce quando ela encolhe', async () => {
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list()])
      const game = screen.game()
      // A tela do jogo (200 × 100) aparece com 100 × 50 pixels da página, deslocada.
      game.getBoundingClientRect = () =>
        ({ left: 30, top: 40, width: 100, height: 50, right: 130, bottom: 90 }) as DOMRect
      screen.renderer.presentation!.apply({
        version: PGZERO_PRESENTATION_VERSION,
        layer: 1,
        operations: [actor(), { op: 'hud', lines: ['Família: 1'] }],
      } as never)
      await frames()
      const layer = screen.layer()!
      expect([layer.style.left, layer.style.top, layer.style.width, layer.style.height]).toEqual([
        '30px',
        '40px',
        '100px',
        '50px',
      ])
      expect(fontsOf(layer).some((font) => font.includes('24px'))).toBe(true)
    } finally {
      screen.close()
    }
  })

  test('o toque vai à partida em pixels do jogo a partir do centro', async () => {
    const screen = open()
    const got: PgzeroPresentationInput[] = []
    try {
      await screen.renderer.exchange(header(), [list()])
      screen.renderer.presentation!.subscribeInput((input) => got.push(input))
      screen.renderer.presentation!.apply(batch(1, []))
      const game = screen.game()
      game.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100 }) as DOMRect
      game.dispatchEvent(
        new PointerEvent('pointerdown', { clientX: 150, clientY: 20, button: 0, buttons: 1 }),
      )
      game.dispatchEvent(
        new PointerEvent('pointerup', { clientX: 150, clientY: 20, button: 0, buttons: 0 }),
      )
      expect(got).toEqual([
        { kind: 'pointer', x: 50, y: -30, down: true },
        { kind: 'pointer', x: 50, y: -30, down: false },
      ])
    } finally {
      screen.close()
    }
  })

  test('sem partida a execução solo mantém somente o canvas do jogo', async () => {
    const screen = open()
    try {
      await screen.renderer.exchange(header(), [list(PGZERO_OP.FILL, 1, 2, 3, 255)])
      await screen.renderer.exchange(header({ keep: true }), [])
      await frames()
      // Nenhum segundo canvas, nenhum texto de status: os specs solo seguem vendo um canvas só.
      expect(screen.canvases()).toHaveLength(1)
      expect(screen.host.querySelector('[role="status"]')).toBeNull()
      // A partida chega: a camada nasce agora, depois da tela do jogo.
      screen.renderer.presentation!.apply(batch(1, [actor()]))
      await frames()
      expect(screen.canvases()).toHaveLength(2)
      expect(screen.host.querySelector('canvas')).toBe(screen.game())
      expect(screen.host.querySelector('[role="status"]')).not.toBeNull()
    } finally {
      screen.close()
    }
  })

  test('o pygame-ce, sem a opção, não tem camada', async () => {
    const screen = open(false)
    try {
      await screen.renderer.exchange(header(), [list()])
      expect(screen.renderer.presentation).toBeUndefined()
      expect('presentation' in screen.renderer).toBe(false)
      expect(screen.canvases()).toHaveLength(1)
    } finally {
      screen.close()
    }
  })
})
