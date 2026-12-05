import type { ExecutionMotionSample } from '@sistemazero/core/learning'
import type { StudioPythonPlaytestRecipe } from '@sistemazero/core/studio/python-playtest'
import { STUDIO_SNAPSHOT_LIMITS } from '../../snapshotImage'
import type { StudioRuntimeImage } from '../../types'
import { createPythonMissionPoseTracker } from '../missionPose'
import { createPythonRendererFocus, type PythonRendererFocusOptions } from '../rendererFocus'
import {
  TURTLE_GRAPHICS_LIMITS as LIMITS,
  readTurtleGraphicsRequest,
  type TurtleFont,
  type TurtleInputEvent,
  type TurtleOperation,
  type TurtlePatch,
  type TurtlePoint,
} from './graphicsProtocol'
import {
  createTurtleHostPresentation,
  type TurtleHostKeyListener,
  type TurtleHostPresentationContents,
  type TurtleHostPresentationCounts,
} from './hostPresentation'
import { createTurtleBitmapOwnership } from './imageOwnership'
import { decodeTurtleImage, readTurtleImage, TurtleImageError } from './images'
import { createTurtleNativeAdoption, type TurtleNativeBinding } from './nativeAdoption'
import { drawTurtlePolygon } from './polygon'
import type { TurtlePresentationBatch } from './presentationProtocol'
import { canvasTurtleFont, layoutTurtleText } from './text'

// Below one 60 Hz frame, so a steady 60 Hz program never waits a whole frame for its paint.
const IMMEDIATE_PAINT_AFTER_MS = 12
// Items unchanged for this many paints join the retained layer, in runs of at least this size.
const RETAIN_AFTER_PAINTS = 2
const RETAIN_MIN_ITEMS = 64
const OPAQUE_COLOR = /^#[0-9a-f]{6}$/i
const KEY_NAMES: Record<string, string> = {
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ' ': 'space',
  Space: 'space',
  Enter: 'Return',
  Escape: 'Escape',
  Backspace: 'BackSpace',
  Delete: 'Delete',
  Tab: 'Tab',
  // Tk names keys by keysym: onkey(f, 'plus'), onkey(f, 'Prior') as on the desktop.
  PageUp: 'Prior',
  PageDown: 'Next',
  CapsLock: 'Caps_Lock',
  '+': 'plus',
  '-': 'minus',
  '*': 'asterisk',
  '/': 'slash',
  '\\': 'backslash',
  '=': 'equal',
  '.': 'period',
  ',': 'comma',
  ';': 'semicolon',
  ':': 'colon',
  "'": 'apostrophe',
  '"': 'quotedbl',
  '!': 'exclam',
  '?': 'question',
  '@': 'at',
  '#': 'numbersign',
  $: 'dollar',
  '%': 'percent',
  '&': 'ampersand',
  '^': 'asciicircum',
  _: 'underscore',
  '`': 'grave',
  '~': 'asciitilde',
  '|': 'bar',
  '<': 'less',
  '>': 'greater',
  '(': 'parenleft',
  ')': 'parenright',
  '[': 'bracketleft',
  ']': 'bracketright',
  '{': 'braceleft',
  '}': 'braceright',
}
/** Modifier keys are named by side, which only the key code tells. */
const CODE_NAMES: Record<string, string> = {
  ShiftLeft: 'Shift_L',
  ShiftRight: 'Shift_R',
  ControlLeft: 'Control_L',
  ControlRight: 'Control_R',
  AltLeft: 'Alt_L',
  AltRight: 'Alt_R',
}

interface SceneItem extends TurtlePatch {
  kind: 'polygon' | 'line' | 'image' | 'text'
  text?: string
  align?: 'left' | 'center' | 'right'
  font?: TurtleFont
  bindings: Set<string>
  layout?: ReturnType<typeof layoutTurtleText>
  /** Paints completed before this item last changed its look or its place in the order. */
  changedAt: number
}
/** A camada da partida compartilhada (MP-39): só o anfitrião a alimenta; o Python não a vê. */
export interface TurtleRendererPresentation {
  /** Aplica um lote validado (`readTurtlePresentationBatch`); `stale` para uma camada antiga. */
  apply(batch: TurtlePresentationBatch): 'applied' | 'stale'
  /** Teclas do canvas para a partida, sem repetição automática, só com uma camada viva. */
  subscribeKeys(listener: TurtleHostKeyListener): () => void
  counts(): TurtleHostPresentationCounts
  /** O conteúdo atual da camada (para o anfitrião conferir; o Python não o vê). */
  inspect(): TurtleHostPresentationContents
}
export interface TurtleRenderer {
  readonly presentation: TurtleRendererPresentation
  /** Private owner port. Not part of graphics/presentation messages accepted from Python. */
  readonly native: {
    epoch(): number
    /** One protected owner, invoked before source reset/close and before Python resumes. */
    onSourceEnding(listener: () => void): () => void
    adopt(epoch: number, layer: number, spriteId: number, source: string): TurtleNativeBinding
  }
  readonly readyForActivityControls: boolean
  prepareActivityControls(): Promise<void>
  dispatchActivityControls(recipe: Pick<StudioPythonPlaytestRecipe, 'keys' | 'clicks'>): void
  /** Host-owned cooperative wake; does not synthesize a learner input event. */
  requestCheckpoint(): void
  exchange(raw: string, images: { id: number; bytes: Uint8Array<ArrayBuffer> }[]): Promise<string>
  dispose(): void
  capture(): Promise<StudioRuntimeImage | null>
  /** Quantos quadros já pintou (a aba Desempenho conta por aqui; não toca no programa). */
  paintedFrames(): number
  missionPose(objectId: number): ExecutionMotionSample | null
}

/** One instance per frame generation. Never exposes learner objects or callback code to DOM APIs. */
export function createTurtleRenderer(
  container: HTMLElement,
  options: PythonRendererFocusOptions & { activityPresentation?: boolean } = {},
): TurtleRenderer {
  const focusCanvas = createPythonRendererFocus(options)
  const scene = new Map<number, SceneItem>()
  const mission = createPythonMissionPoseTracker(LIMITS.turtles)
  const actorItems = new Map<number, number[]>()
  let sourceEpoch = 0
  let sourceEnding: (() => void) | null = null
  // 128 live models plus one synchronous replacement candidate; decoded image/pixel
  // budgets remain unchanged. A refused replacement preserves the last working glyph.
  const images = createTurtleBitmapOwnership({ ...LIMITS, leases: LIMITS.turtles + 1 })
  const inputs: TurtleInputEvent[] = []
  let listeners = new AbortController()
  let canvas: HTMLCanvasElement | undefined
  let context: CanvasRenderingContext2D | undefined
  let background = '#ffffff'
  let width = 640
  let height = 480
  let pointCount = 0
  let textChars = 0
  let disposed = false
  let closed = false
  let busy = false
  let dirty = true
  let frameSequence = 0
  let presentedWidth = 0
  let presentedHeight = 0
  let capturing = false
  let raf: number | undefined
  let lastPaintAt: number | undefined
  // The retained layer holds the background and the scene's first items as pixels, so a long
  // drawing repaints only what still changes. A composite over an opaque background is exact;
  // any change to a retained item, its order, the background or the size drops the layer.
  let layer: { ctx: CanvasRenderingContext2D; items: Set<number> } | undefined
  let layerSurface: HTMLCanvasElement | undefined
  let lastId: number | undefined
  let presentationTimer: ReturnType<typeof setTimeout> | undefined
  let pendingPresent: { resolve(): void; reject(error: Error): void } | undefined
  let drag: { item: number; button: number } | undefined
  let inputError: Error | undefined
  let pendingWait: { resolve(): void; reject(error: Error): void } | undefined
  let waitTimer: ReturnType<typeof setTimeout> | undefined
  let checkpointPending = false
  let activityEventLoopReady = false
  const activityReadiness = new Set<{ resolve(): void; reject(error: Error): void }>()
  // A camada da partida pinta sozinha quando muda, mesmo com o Python parado (programa
  // terminado, mainloop ou pausa do Investigar); a pintura do Python não espera por ela.
  // Essa pintura não é um quadro do programa: não conta em `paintedFrames`, não avança a pose da
  // missão e repete o último quadro que o Python apresentou (`childFrame`), nunca as operações
  // dele ainda sem `update()`.
  let hostRaf: number | undefined
  let childFrame: HTMLCanvasElement | undefined
  /** O canvas visível já tem a partida por cima (não é mais só o quadro da criança). */
  let canvasHasHost = false
  function scheduleHostPaint() {
    if (disposed) return
    if (hostRaf !== undefined) return
    hostRaf = requestAnimationFrame(() => {
      hostRaf = undefined
      if (!disposed) paintHost()
    })
  }
  const host = createTurtleHostPresentation(scheduleHostPaint, (ctx, layer, sprite) =>
    native.draw(ctx, layer, sprite),
  )
  const native = createTurtleNativeAdoption({
    epoch: () => sourceEpoch,
    settled: () => !disposed && !closed && !busy && !dirty,
    actorItems: (id) => actorItems.get(id),
    item: (id) => scene.get(id),
    retainImage: (id) => images.lease(id),
    hasSprite: (layer, id) => host.ownsSprite(layer, id),
    changed() {
      dropLayer()
      // Redraw only the last complete child frame. Native repaint is never a program frame.
      if (!disposed && !closed && !busy && !dirty) paintHost()
      else scheduleHostPaint()
    },
  })

  function settleActivityReadiness(error?: Error) {
    for (const waiting of activityReadiness) {
      if (error) waiting.reject(error)
      else waiting.resolve()
    }
    activityReadiness.clear()
  }

  function active() {
    if (disposed) throw new Error('A execução Turtle foi encerrada.')
  }
  function queue(event: TurtleInputEvent) {
    if (disposed || closed) return
    // Mouse motion is replaceable, but key/release order is not silently dropped.
    const last = inputs.at(-1)
    if (
      event.type === 'drag' &&
      last?.type === 'drag' &&
      event.item === last.item &&
      event.button === last.button
    )
      inputs[inputs.length - 1] = event
    else if (inputs.length < LIMITS.inputEvents) inputs.push(event)
    else if (event.type === 'keypress' || event.type === 'drag') {
      // A held key or a moving mouse while Python is busy: drop the extra repeats instead of
      // ending the program. Presses already queued still reach the callbacks in order.
    } else {
      // Releases and clicks must not be lost: make room by dropping the oldest repeat.
      const replaceable = inputs.findIndex(
        (item) => item.type === 'keypress' || item.type === 'drag',
      )
      if (replaceable >= 0) {
        inputs.splice(replaceable, 1)
        inputs.push(event)
      } else {
        inputs.length = 0
        inputError = new Error('A fila de entrada Turtle excedeu o limite.')
        listeners.abort()
      }
    }
    wake()
  }
  function wake(error?: Error) {
    if (waitTimer !== undefined) clearTimeout(waitTimer)
    waitTimer = undefined
    const waiting = pendingWait
    pendingWait = undefined
    if (error) waiting?.reject(error)
    else waiting?.resolve()
  }
  function wait(timeoutMs: number | null) {
    active()
    if (checkpointPending) {
      checkpointPending = false
      return Promise.resolve()
    }
    if (inputs.length || closed || inputError) return Promise.resolve()
    return new Promise<void>((resolve, reject) => {
      pendingWait = { resolve, reject }
      if (timeoutMs !== null) waitTimer = setTimeout(() => wake(), timeoutMs)
    })
  }
  function changes(current: SceneItem, patch: TurtlePatch) {
    for (const [key, value] of Object.entries(patch) as [keyof TurtlePatch, unknown][]) {
      if (key !== 'points') {
        if (current[key] !== value) return true
        continue
      }
      const before = current.points
      const after = value as TurtlePoint[]
      if (!before || before.length !== after.length) return true
      for (let index = 0; index < after.length; index++)
        if (before[index]![0] !== after[index]![0] || before[index]![1] !== after[index]![1])
          return true
    }
    return false
  }
  function path(points: TurtlePoint[], close: boolean) {
    const result = new Path2D()
    if (points.length) {
      result.moveTo(...points[0]!)
      for (let index = 1; index < points.length; index++) result.lineTo(...points[index]!)
      if (close) result.closePath()
    }
    return result
  }
  function measure(item: SceneItem) {
    item.layout ??= layoutTurtleText(
      ensureCanvas(),
      item.text!,
      item.font!,
      item.align!,
      item.x!,
      item.y!,
    )
    return item.layout
  }
  function hit(x: number, y: number) {
    const ctx = ensureCanvas()
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    try {
      for (const [id, item] of [...scene].reverse()) {
        if (native.suppressed(item)) continue
        // Tk picks the topmost geometric item before looking up its binding.
        // Even an unfilled polygon owns its interior and occludes lower items.
        if (
          item.kind === 'polygon' &&
          item.points?.length &&
          ctx.isPointInPath(path(item.points, true), x, y)
        )
          return id
        if ((item.kind === 'line' || item.kind === 'polygon') && item.points?.length) {
          ctx.lineWidth = (item.width ?? 1) + 2 // Tk canvas closeenough defaults to one pixel.
          if (ctx.isPointInStroke(path(item.points, item.kind === 'polygon'), x, y)) return id
        }
        if (item.kind === 'text') {
          const bounds = measure(item).bounds
          if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom)
            return id
        }
        if (item.kind === 'image' && item.image) {
          const image = images.get(item.image)
          if (
            image &&
            Math.abs(x - (item.x ?? 0)) <= image.width / 2 &&
            Math.abs(y - (item.y ?? 0)) <= image.height / 2
          )
            return id
        }
      }
      return undefined
    } finally {
      ctx.restore()
    }
  }
  function pointer(event: PointerEvent, type: 'click' | 'release' | 'drag') {
    if (closed || disposed || !canvas) return
    const bounds = canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = ((event.clientX - bounds.left) * width) / bounds.width - width / 2
    const y = ((event.clientY - bounds.top) * height) / bounds.height - height / 2
    const button = type === 'drag' ? drag?.button : [1, 2, 3][event.button]
    if (!button) return
    const item = type === 'click' ? hit(x, y) : drag?.item
    if (type === 'click') {
      focusCanvas(canvas)
      if (item !== undefined) drag = { item, button }
      canvas.setPointerCapture(event.pointerId)
    }
    if (type !== 'drag' || item !== undefined)
      queue({ type, button, x, y, ...(item === undefined ? {} : { item }) })
    if (type === 'release') drag = undefined
    event.preventDefault()
  }
  function ensureCanvas() {
    active()
    if (context) return context
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', 'Desenho Turtle. Clique para usar o teclado.')
    canvas.style.cssText =
      'display:block;max-width:100%;max-height:100%;object-fit:contain;touch-action:none;outline-offset:-2px'
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D não está disponível neste navegador.')
    context = ctx
    // A tela fechada pelo Python (bye) ainda mostra a partida: o canvas volta com ouvintes novos.
    if (closed && listeners.signal.aborted && !inputError) listeners = new AbortController()
    const settings = { signal: listeners.signal }
    for (const [dom, type] of [
      ['keydown', 'keypress'],
      ['keyup', 'keyrelease'],
    ] as const) {
      canvas.addEventListener(
        dom,
        (event) => {
          if (event.key.length > 80 || disposed) return
          const modified = event.ctrlKey || event.metaKey || event.altKey
          // A partida compartilhada recebe a tecla também; o programa da criança continua igual.
          // A soltura chega sempre (mesmo com Ctrl ou Shift já apertado), pela tecla física.
          if (dom === 'keyup' || !modified)
            host.key(event.code || event.key, event.key, dom === 'keydown', event.repeat)
          // Browser navigation shortcuts remain available; game keys stay in the canvas.
          if (modified) return
          if (closed) {
            if (host.live() && event.key !== 'Tab') event.preventDefault()
            return
          }
          const key = CODE_NAMES[event.code] ?? KEY_NAMES[event.key] ?? event.key
          // Auto-repeat of a key whose press is still waiting adds nothing for Python.
          if (
            event.repeat &&
            inputs.some((item) => item.type === type && 'key' in item && item.key === key)
          ) {
            if (event.key !== 'Tab') event.preventDefault()
            return
          }
          queue({ type, key })
          if (event.key !== 'Tab') event.preventDefault()
        },
        settings,
      )
    }
    canvas.addEventListener('pointerdown', (event) => pointer(event, 'click'), settings)
    canvas.addEventListener('pointermove', (event) => pointer(event, 'drag'), settings)
    canvas.addEventListener('pointerup', (event) => pointer(event, 'release'), settings)
    canvas.addEventListener(
      'pointercancel',
      () => {
        drag = undefined
      },
      settings,
    )
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), settings)
    canvas.addEventListener('blur', () => host.release(), settings)
    container.append(canvas)
    return ctx
  }
  function draw(ctx: CanvasRenderingContext2D, item: SceneItem) {
    if (native.suppressed(item)) return
    if (item.kind === 'polygon') {
      drawTurtlePolygon(
        ctx,
        item.points ?? [],
        item.fill ?? '',
        item.outline ?? '',
        item.width ?? 1,
      )
    } else if (item.kind === 'line') {
      if (!item.points?.length) return
      const shape = path(item.points, false)
      const stroke = item.fill
      if (stroke && (item.width ?? 1) > 0) {
        const [x, y] = item.points[0]!
        if (item.points.every(([px, py]) => px === x && py === y)) {
          // Canvas prunes zero-length segments, so their round caps paint nothing. Tk draws
          // them as a disc, and turtle.dot() is exactly such a line: paint the disc.
          ctx.fillStyle = stroke
          ctx.beginPath()
          ctx.arc(x, y, (item.width ?? 1) / 2, 0, Math.PI * 2)
          ctx.fill()
          return
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = item.width ?? 1
        ctx.stroke(shape)
      }
    } else if (item.kind === 'image' && item.image) {
      const image = images.get(item.image)
      if (image)
        ctx.drawImage(image, (item.x ?? 0) - image.width / 2, (item.y ?? 0) - image.height / 2)
    } else if (item.kind === 'text' && item.fill) {
      const layout = measure(item)
      ctx.font = canvasTurtleFont(item.font!)
      ctx.fillStyle = item.fill
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      const styles = item.font![2].split(/\s+/)
      for (const [index, line] of layout.lines.entries()) {
        const baseline = layout.top + layout.ascent + index * layout.lineHeight
        for (const chunk of line.chunks)
          ctx.fillText(chunk.text, layout.left + chunk.left, baseline)
        const thickness = Math.max(1, layout.size / 16)
        if (styles.includes('underline'))
          ctx.fillRect(layout.left, baseline + layout.descent / 2, line.width, thickness)
        if (styles.includes('overstrike'))
          ctx.fillRect(layout.left, baseline - layout.ascent / 3, line.width, thickness)
      }
    }
  }
  function sceneSpace(ctx: CanvasRenderingContext2D) {
    ctx.translate(width / 2, height / 2)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }
  /** Extends the retained layer with the next items that stayed unchanged; returns its size. */
  function retain() {
    if (!OPAQUE_COLOR.test(background)) {
      layer = undefined
      return 0
    }
    const retained = layer?.items.size ?? 0
    const stable: [number, SceneItem][] = []
    let index = 0
    for (const entry of scene) {
      if (index++ < retained) continue
      if (entry[1].changedAt > frameSequence - RETAIN_AFTER_PAINTS) break
      stable.push(entry)
    }
    if (stable.length < RETAIN_MIN_ITEMS) return retained
    if (!layer) {
      layerSurface ??= document.createElement('canvas')
      layerSurface.width = width
      layerSurface.height = height
      const ctx = layerSurface.getContext('2d')
      if (!ctx) return 0
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)
      sceneSpace(ctx)
      layer = { ctx, items: new Set() }
    }
    for (const [id, item] of stable) {
      draw(layer.ctx, item)
      layer.items.add(id)
    }
    return layer.items.size
  }
  function dropLayer(id?: number) {
    if (id === undefined || layer?.items.has(id)) layer = undefined
  }
  /** A partida por cima do desenho da criança; o placar e o aviso no espaço da tela. */
  function drawHost(ctx: CanvasRenderingContext2D) {
    sceneSpace(ctx)
    host.draw(ctx)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    host.drawOverlay(ctx, width, height)
    canvasHasHost = true
  }
  /** O desenho da criança como o Python o deixou (fundo, camada retida e itens). */
  function renderChild(ctx: CanvasRenderingContext2D) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, width, height)
    const retained = retain()
    if (retained) ctx.drawImage(layerSurface!, 0, 0)
    else if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)
    }
    sceneSpace(ctx)
    let index = 0
    for (const item of scene.values()) if (index++ >= retained) draw(ctx, item)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }
  /** O último quadro apresentado pela criança, guardado sem a partida (se ainda vale). */
  function presentedChildFrame() {
    return childFrame &&
      childFrame.width === width &&
      childFrame.height === height &&
      presentedWidth === width &&
      presentedHeight === height
      ? childFrame
      : undefined
  }
  /**
   * Guarda o canvas visível (só o quadro da criança) sem a partida, para a pintura da camada repetir
   * enquanto o Python tem operações ainda sem `update()` (laço com tracer(0), pausa do Investigar).
   */
  function keepChildFrame() {
    if (!canvas) return
    childFrame ??= document.createElement('canvas')
    if (childFrame.width !== width || childFrame.height !== height) {
      childFrame.width = width
      childFrame.height = height
    }
    const frame = childFrame.getContext('2d')
    if (!frame) return
    frame.setTransform(1, 0, 0, 1, 0, 0)
    frame.clearRect(0, 0, width, height)
    frame.drawImage(canvas, 0, 0)
  }
  /** Um quadro do programa da criança (o `update()` do Python). */
  function paint() {
    if (!dirty || closed) return
    const ctx = ensureCanvas()
    renderChild(ctx)
    canvasHasHost = false
    if (host.live()) {
      keepChildFrame()
      drawHost(ctx)
    } else childFrame = undefined
    dirty = false
    frameSequence++
    mission.present()
    presentedWidth = width
    presentedHeight = height
    lastPaintAt = performance.now()
  }
  /**
   * Só a camada da partida mudou. Não é um quadro do programa: o desenho da criança é o último que
   * ela apresentou (a cena, se nada mudou desde então; senão o quadro guardado).
   */
  function paintHost() {
    if (!host.live()) return
    const ctx = ensureCanvas()
    // A partida acabou de chegar e o canvas ainda é o último quadro da criança: guarda-o antes.
    if (
      !closed &&
      dirty &&
      !canvasHasHost &&
      !presentedChildFrame() &&
      presentedWidth === width &&
      presentedHeight === height
    )
      keepChildFrame()
    const frame = presentedChildFrame()
    if (!closed && !dirty) {
      renderChild(ctx)
      keepChildFrame()
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, width, height)
      if (!closed && frame) ctx.drawImage(frame, 0, 0)
      else {
        // Tela fechada pelo `bye()` ou o Python ainda sem o primeiro quadro: só o fundo.
        ctx.fillStyle = background
        ctx.fillRect(0, 0, width, height)
      }
    }
    drawHost(ctx)
  }
  /** A imagem da criança sem a partida, para a captura (capa e miniatura do projeto). */
  function childOnly(): HTMLCanvasElement | undefined {
    if (dirty) return presentedChildFrame()
    const image = document.createElement('canvas')
    image.width = width
    image.height = height
    const ctx = image.getContext('2d')
    if (!ctx) return
    renderChild(ctx)
    return image
  }
  function present() {
    active()
    if (closed || !dirty) return Promise.resolve()
    // Like Tk's update(), a program presenting no faster than the display paints now: waiting
    // for the next animation frame there only stalls Python for up to a whole frame. A program
    // that already painted within this frame, and the first paint, still wait for the frame,
    // which keeps faster producers paced by the display.
    if (
      !options.activityPresentation &&
      raf === undefined &&
      lastPaintAt !== undefined &&
      performance.now() - lastPaintAt >= IMMEDIATE_PAINT_AFTER_MS
    ) {
      paint()
      return Promise.resolve()
    }
    return new Promise<void>((resolve, reject) => {
      pendingPresent = { resolve, reject }
      const render = () => {
        raf = undefined
        presentationTimer = undefined
        pendingPresent = undefined
        try {
          active()
          paint()
          resolve()
        } catch (error) {
          reject(error)
        }
      }
      // Offscreen activity frames have no visible animation frame budget. Keep
      // their cooperative presentation bounded at 60Hz without skipping paints
      // or advancing the Python clock. Interactive players retain browser RAF.
      if (options.activityPresentation) presentationTimer = setTimeout(render, 16)
      else raf = requestAnimationFrame(render)
    })
  }
  function item(id: number) {
    const value = scene.get(id)
    if (!value) throw new Error('Objeto Turtle ausente.')
    return value
  }
  function remove(id: number) {
    const previous = scene.get(id)
    pointCount -= previous?.points?.length ?? 0
    textChars -= previous?.text?.length ?? 0
    scene.delete(id)
    if (lastId === id) lastId = undefined
    dropLayer(id)
    if (drag?.item === id) drag = undefined
  }
  function apply(operation: Exclude<TurtleOperation, { op: 'image' }>) {
    if (closed && operation.op !== 'close' && operation.op !== 'open')
      throw new Error('A tela Turtle foi fechada.')
    if (!['bind', 'title', 'focus'].includes(operation.op)) dirty = true
    switch (operation.op) {
      case 'actor':
        if (!actorItems.has(operation.id) && actorItems.size >= LIMITS.turtles)
          throw new Error('Muitas tartarugas para observar.')
        if (operation.items.some((id) => !scene.has(id)))
          throw new Error('A tartaruga observada não possui desenho no motor gráfico.')
        actorItems.set(operation.id, operation.items)
        if (native.refreshActor(operation.id)) dropLayer()
        mission.stage(
          operation.id,
          operation.x,
          operation.y,
          operation.visible && operation.items.length > 0,
        )
        break
      case 'open':
        sourceEnding?.()
        sourceEpoch++
        native.reset()
        mission.clearStage()
        actorItems.clear()
        releaseScreen()
        activityEventLoopReady = false
        listeners = new AbortController()
        closed = false
        width = 640
        height = 480
        background = '#ffffff'
        break
      case 'create': {
        if (scene.has(operation.id) || scene.size >= LIMITS.items)
          throw new Error('Limite de objetos Turtle atingido.')
        const { op: _op, id, ...data } = operation
        if (data.kind === 'text') {
          textChars += data.text.length
          if (textChars > 1_000_000) throw new Error('Limite de texto Turtle atingido.')
        }
        scene.set(id, { ...data, bindings: new Set(), changedAt: frameSequence })
        lastId = id
        break
      }
      case 'patch': {
        const current = item(operation.id)
        if (operation.points) {
          if (current.kind !== 'line' && current.kind !== 'polygon')
            throw new Error('Tipo de desenho inválido.')
          pointCount += operation.points.length - (current.points?.length ?? 0)
          if (pointCount > LIMITS.points) throw new Error('Limite de pontos Turtle atingido.')
        }
        if (operation.image && !images.has(operation.image))
          throw new Error('Imagem Turtle não carregada.')
        const { op: _op, id: _id, ...patch } = operation
        // Turtle redraws every turtle on update(); an identical patch changes nothing.
        if (!changes(current, patch)) break
        Object.assign(current, patch)
        current.layout = undefined
        current.changedAt = frameSequence
        dropLayer(operation.id)
        break
      }
      case 'delete':
        if (operation.id === 'all') {
          sourceEnding?.()
          sourceEpoch++
          native.reset()
          scene.clear()
          actorItems.clear()
          mission.clearStage()
          pointCount = textChars = 0
          drag = undefined
          lastId = undefined
          dropLayer()
        } else remove(operation.id)
        break
      case 'raise': {
        const value = item(operation.id)
        lastId ??= [...scene.keys()].at(-1)
        if (operation.id === lastId) break
        scene.delete(operation.id)
        scene.set(operation.id, value)
        value.changedAt = frameSequence
        lastId = operation.id
        dropLayer(operation.id)
        break
      }
      case 'lower': {
        const value = item(operation.id)
        value.changedAt = frameSequence
        if (lastId === operation.id) lastId = undefined
        dropLayer()
        const rest = [...scene].filter(([id]) => id !== operation.id)
        scene.clear()
        scene.set(operation.id, value)
        for (const [id, entry] of rest) scene.set(id, entry)
        break
      }
      case 'background':
        if (operation.color !== background) dropLayer()
        background = operation.color
        break
      case 'size':
        width = operation.width
        height = operation.height
        presentedWidth = presentedHeight = 0
        dropLayer()
        if (canvas) {
          canvas.width = width
          canvas.height = height
        }
        break
      case 'title':
        ensureCanvas()
        canvas!.setAttribute('aria-label', operation.text)
        break
      case 'focus':
        ensureCanvas()
        focusCanvas(canvas!)
        break
      case 'bind': {
        const binding = `${operation.event}:${operation.button}`
        const target = item(operation.id).bindings
        if (operation.enabled) target.add(binding)
        else target.delete(binding)
        break
      }
      case 'close':
        sourceEnding?.()
        closed = true
        native.detachSources()
        actorItems.clear()
        mission.clearStage()
        settleActivityReadiness(new Error('A tela Turtle foi fechada.'))
        releaseScreen()
        // A partida continua visível sem a tela da criança.
        if (host.live()) scheduleHostPaint()
        break
    }
  }
  function releaseScreen() {
    // O canvas com o foco sai da página: nenhuma tecla da partida fica presa.
    host.release()
    childFrame = undefined
    canvasHasHost = false
    listeners.abort()
    wake()
    try {
      images.clear()
    } finally {
      scene.clear()
      layer = lastId = undefined
      inputs.length = 0
      pointCount = textChars = 0
      presentedWidth = presentedHeight = 0
      drag = undefined
      canvas?.remove()
      canvas = undefined
      context = undefined
    }
  }
  return {
    presentation: {
      apply(batch) {
        active()
        const result = host.apply(batch)
        if (result === 'applied')
          native.presentationChanged(
            new Set(
              batch.operations
                .filter((operation) => operation.op === 'sprite-remove')
                .map((operation) => operation.id),
            ),
          )
        return result
      },
      subscribeKeys: (listener) => host.subscribeKeys(listener),
      counts: () => host.counts(),
      inspect: () => host.inspect(),
    },
    native: {
      epoch: () => sourceEpoch,
      onSourceEnding(listener) {
        active()
        if (sourceEnding) throw new Error('A tela Turtle já possui um anfitrião.')
        sourceEnding = listener
        return () => {
          if (sourceEnding === listener) sourceEnding = null
        }
      },
      adopt(epoch, layer, spriteId, raw) {
        active()
        return native.adopt(epoch, layer, spriteId, raw)
      },
    },
    missionPose(objectId) {
      const items = actorItems.get(objectId)
      if (
        disposed ||
        closed ||
        !items?.length ||
        !items.every((id) => {
          const source = scene.get(id)
          return source !== undefined && !native.suppressed(source)
        })
      )
        return null
      return mission.read(objectId)
    },
    get readyForActivityControls() {
      return !disposed && !closed && activityEventLoopReady && !!canvas && frameSequence > 0
    },
    prepareActivityControls() {
      active()
      if (closed) return Promise.reject(new Error('A tela Turtle foi fechada.'))
      if (activityEventLoopReady && canvas && frameSequence > 0) return Promise.resolve()
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          activityReadiness.delete(waiting)
          reject(new Error('A tela Turtle não ficou pronta dentro do prazo da tarefa.'))
        }, 10_000)
        const waiting = {
          resolve() {
            clearTimeout(timer)
            resolve()
          },
          reject(error: Error) {
            clearTimeout(timer)
            reject(error)
          },
        }
        activityReadiness.add(waiting)
      })
    },
    dispatchActivityControls(recipe) {
      active()
      if (!canvas || closed || !frameSequence || !activityEventLoopReady)
        throw new Error('A tela Turtle ainda não está pronta para os controles da tarefa.')
      // Host-owned, schema-checked recipe. No controls are accepted from worker data.
      for (const key of recipe.keys) {
        queue({ type: 'keypress', key: KEY_NAMES[key] ?? key })
        queue({ type: 'keyrelease', key: KEY_NAMES[key] ?? key })
      }
      for (const click of recipe.clicks) {
        const x = click.x * width - width / 2
        const y = click.y * height - height / 2
        const button = { left: 1, middle: 2, right: 3 }[click.button]
        const target = hit(x, y)
        const item = target === undefined ? {} : { item: target }
        queue({ type: 'click', x, y, button, ...item })
        queue({ type: 'release', x, y, button, ...item })
      }
    },
    requestCheckpoint() {
      active()
      checkpointPending = !pendingWait
      wake()
    },
    paintedFrames() {
      return frameSequence
    },
    async capture() {
      active()
      if (capturing) throw new Error('Uma captura Turtle já está em andamento.')
      if (
        closed ||
        !canvas ||
        !frameSequence ||
        canvas.width !== presentedWidth ||
        canvas.height !== presentedHeight
      )
        return null
      const scale = Math.min(
        1,
        STUDIO_SNAPSHOT_LIMITS.width / canvas.width,
        STUDIO_SNAPSHOT_LIMITS.height / canvas.height,
      )
      // Com a partida na tela, a captura é só o desenho da criança: a camada da partida mostra a
      // pista privada e as tartarugas dos outros, e a captura vira capa e miniatura do projeto.
      const source = host.live() ? childOnly() : canvas
      if (!source || source.width !== canvas.width || source.height !== canvas.height) return null
      const image = document.createElement('canvas')
      image.width = Math.max(1, Math.round(canvas.width * scale))
      image.height = Math.max(1, Math.round(canvas.height * scale))
      const ctx = image.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(source, 0, 0, image.width, image.height)
      // Copy the presented frame now; encoding may finish after another frame paints.
      const capturedSequence = frameSequence
      const capturedCanvas = canvas
      capturing = true
      try {
        const blob = await new Promise<Blob | null>((resolve) => image.toBlob(resolve, 'image/png'))
        active()
        if (!blob || closed || canvas !== capturedCanvas) return null
        if (blob.size > Math.floor(((STUDIO_SNAPSHOT_LIMITS.dataUrlChars - 22) * 3) / 4))
          return null
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Não foi possível ler a captura.'))
          reader.onerror = () =>
            reject(reader.error ?? new Error('Não foi possível ler a captura.'))
          reader.onabort = () => reject(new DOMException('Captura cancelada.', 'AbortError'))
          reader.readAsDataURL(blob)
        })
        active()
        if (closed || canvas !== capturedCanvas) return null
        if (
          !dataUrl.startsWith('data:image/png;base64,') ||
          dataUrl.length > STUDIO_SNAPSHOT_LIMITS.dataUrlChars
        )
          return null
        return {
          dataUrl,
          width: image.width,
          height: image.height,
          frameSequence: capturedSequence,
        }
      } finally {
        capturing = false
      }
    },
    async exchange(raw, attachments) {
      active()
      if (inputError) throw inputError
      if (busy) throw new Error('Uma atualização Turtle já está em andamento.')
      busy = true
      try {
        const request = readTurtleGraphicsRequest(raw)
        const requestedImages = request.operations.filter((operation) => operation.op === 'image')
        if (
          !Array.isArray(attachments) ||
          attachments.length !== requestedImages.length ||
          attachments.length + images.size > LIMITS.images
        )
          throw new Error('Imagens Turtle inválidas.')
        const supplied = new Map<number, Uint8Array<ArrayBuffer>>()
        for (const attachment of attachments) {
          if (supplied.has(attachment.id)) throw new Error('Imagem Turtle duplicada.')
          supplied.set(attachment.id, attachment.bytes)
        }
        for (const operation of request.operations) {
          active()
          if (operation.op !== 'image') {
            apply(operation)
            continue
          }
          if (images.has(operation.id)) throw new Error('Imagem Turtle duplicada.')
          const source = readTurtleImage(supplied.get(operation.id))
          const pixels = source.width * source.height
          if (images.pixels + pixels > LIMITS.totalImagePixels)
            throw new Error('Limite de imagens Turtle atingido.')
          const decoded = await decodeTurtleImage(source)
          if (disposed || closed) {
            decoded.close()
            active()
            throw new Error('A tela Turtle foi fechada.')
          }
          images.adopt(operation.id, decoded)
        }
        let value: unknown = null
        if (request.query?.type === 'viewport') {
          const availableWidth = container.clientWidth
          const availableHeight = container.clientHeight
          // A hidden/unmeasured host is not a one-pixel desktop. Keep the logical
          // canvas size until layout exists; fractional Screen.setup defaults
          // otherwise turn that temporary viewport into an invalid zero-sized screen.
          value =
            availableWidth > 1 && availableHeight > 1
              ? [availableWidth, availableHeight]
              : [width, height]
        } else if (request.query?.type === 'text-bounds') {
          const target = item(request.query.id)
          if (target.kind !== 'text') throw new Error('Medição Turtle exige texto.')
          value = measure(target).bounds
        } else if (request.query?.type === 'activity-turn') {
          await present()
          activityEventLoopReady = true
          settleActivityReadiness()
        } else if (request.query?.type === 'present') await present()
        else if (request.query?.type === 'wait') {
          await present()
          activityEventLoopReady = true
          settleActivityReadiness()
          await wait(request.query.timeoutMs)
        }
        active()
        if (inputError) throw inputError
        mission.advance()
        return JSON.stringify({ events: inputs.splice(0), value })
      } catch (error) {
        active()
        if (error instanceof TurtleImageError)
          return JSON.stringify({
            // Python raises the image exception before importing response events.
            // Keep input for the next successful exchange in this generation.
            events: [],
            error: { kind: 'image', message: error.message },
          })
        throw error
      } finally {
        busy = false
      }
    },
    dispose() {
      mission.retire()
      actorItems.clear()
      if (disposed) return
      disposed = true
      sourceEnding = null
      host.dispose()
      settleActivityReadiness(new Error('A execução Turtle foi encerrada.'))
      wake(new Error('A execução Turtle foi encerrada.'))
      listeners.abort()
      if (raf !== undefined) cancelAnimationFrame(raf)
      raf = undefined
      if (hostRaf !== undefined) cancelAnimationFrame(hostRaf)
      hostRaf = undefined
      if (presentationTimer !== undefined) clearTimeout(presentationTimer)
      presentationTimer = undefined
      pendingPresent?.reject(new Error('A execução Turtle foi encerrada.'))
      pendingPresent = undefined
      try {
        try {
          native.dispose()
        } finally {
          images.dispose()
        }
      } finally {
        scene.clear()
        layer = layerSurface = childFrame = lastId = undefined
        inputs.length = 0
        canvas?.remove()
        canvas = undefined
        context = undefined
      }
    },
  }
}
