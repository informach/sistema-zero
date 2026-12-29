import { afterEach, describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { cenaView3DSource } from '../runtimeView3D'

type Attempt = 'healthy' | 'lost' | 'unavailable'
const cleanups: (() => void)[] = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

/** Vista real e geometria do Three; só GPU, janela e relógio pertencem a este ambiente. */
function harness(attempts: Attempt[]) {
  let clock = 0
  let nextTimer = 0
  const timers = new Map<number, { at: number; run: () => void }>()
  const setTimer = (run: () => void, delay = 0) => {
    const id = ++nextTimer
    timers.set(id, { at: clock + delay, run })
    return id
  }
  const clearTimer = (id: number) => timers.delete(id)
  const advance = (ms: number) => {
    const end = clock + ms
    for (;;) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]
      if (!next || next[1].at > end) break
      timers.delete(next[0])
      clock = next[1].at
      next[1].run()
    }
    clock = end
  }
  const context = { lost: false, isContextLost: () => context.lost }
  const calls = {
    attempts: [] as HTMLCanvasElement[],
    restored: [] as number[],
    renders: [] as { scene: THREE.Scene; camera: THREE.Camera }[],
    outsideRestores: 0,
    disposed: 0,
    forceLoss: 0,
  }
  class Renderer {
    readonly onLost = (event: Event) => event.preventDefault()
    readonly onRestored: () => void
    constructor(readonly options: { canvas: HTMLCanvasElement; antialias: boolean }) {
      const attempt = calls.attempts.push(options.canvas)
      const result = attempts[attempt - 1] ?? 'healthy'
      this.onRestored = () => {
        calls.restored.push(attempt)
        if (result !== 'healthy') throw new TypeError('renderer parcial: info.autoReset')
      }
      options.canvas.addEventListener('webglcontextlost', this.onLost)
      options.canvas.addEventListener('webglcontextrestored', this.onRestored, { capture: true })
      if (result !== 'healthy') {
        context.lost = result === 'lost'
        throw new Error(result === 'lost' ? 'contexto perdido na construção' : 'GPU indisponível')
      }
    }
    get domElement() {
      return this.options.canvas
    }
    setPixelRatio() {}
    setSize(width: number, height: number) {
      this.domElement.width = width
      this.domElement.height = height
    }
    render(scene: THREE.Scene, camera: THREE.Camera) {
      calls.renders.push({ scene, camera })
    }
    dispose() {
      calls.disposed++
      this.domElement.removeEventListener('webglcontextlost', this.onLost)
      this.domElement.removeEventListener('webglcontextrestored', this.onRestored, true)
    }
    forceContextLoss() {
      calls.forceLoss++
      context.lost = true
    }
  }
  const canvases: HTMLCanvasElement[] = []
  const el = (tag: string, style: string, parent: HTMLElement) => {
    const node = document.createElement(tag)
    node.style.cssText = style
    if (node instanceof HTMLCanvasElement) {
      canvases.push(node)
      Object.defineProperty(node, 'getContext', {
        value: (kind: string) =>
          kind === 'webgl2' ? context : { setTransform: () => {}, clearRect: () => {} },
      })
      node.addEventListener('webglcontextrestored', () => calls.outsideRestores++)
    }
    parent.append(node)
    return node
  }
  const warnings: string[] = []
  const window = Object.assign(new EventTarget(), { devicePixelRatio: 1 })
  const view = new Function(
    'THREE',
    'window',
    'MODELS3D',
    'createSzModels',
    'el',
    'veste',
    'COLS',
    'ROWS',
    'ResizeObserver',
    'setTimeout',
    'clearTimeout',
    'console',
    'P',
    `${cenaView3DSource}\nreturn { build: viewBuild, dispose: viewDispose, draw: viewDraw, state: V };`,
  )(
    { ...THREE, WebGLRenderer: Renderer },
    window,
    {},
    () => ({ cancelAll: () => {}, disposeAll: () => {} }),
    el,
    // Sem a dica do Explorador, o palco usa o estilo de sempre.
    (_classe: string, estilo: string) => estilo,
    6,
    4,
    undefined,
    setTimer,
    clearTimer,
    { warn: (message: string) => warnings.push(message) },
    { scene: 'pronta:noite', light: true, order: [], actors: {}, parado: false, celebrate: 0 },
  ) as {
    build(box: HTMLElement): HTMLCanvasElement
    dispose(): void
    draw(time: number): void
    state: { renderer: Renderer | null; scene: THREE.Scene | null; tiles: THREE.Mesh[] }
  }
  cleanups.push(() => view.dispose())
  const box = document.createElement('div')
  const canvas = view.build(box)
  const restore = () => {
    context.lost = false
    canvas.dispatchEvent(new Event('webglcontextrestored'))
  }
  return {
    view,
    window,
    canvas,
    canvases,
    box,
    calls,
    warnings,
    advance,
    restore,
    pendingTimers: () => timers.size,
  }
}

describe('Cena Viva: uma recuperação da construção 3D após restaurar o contexto', () => {
  test('mantém canvas, toque e observadores; só o novo renderer recebe restaurações futuras', () => {
    const h = harness(['lost', 'healthy'])
    let touches = 0
    h.canvas.addEventListener('pointerdown', () => touches++)
    const lost = new Event('webglcontextlost', { cancelable: true })
    h.canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    h.advance(2999)
    expect(h.calls.attempts).toHaveLength(1)
    expect(h.view.state.renderer).toBeNull()
    expect(h.box.querySelectorAll('[role="alert"]').length).toBe(0)
    h.restore()
    expect(h.calls.attempts).toHaveLength(1)
    h.advance(0)
    expect(h.calls.attempts).toHaveLength(2)
    expect(h.calls.attempts.every((canvas) => canvas === h.canvas)).toBe(true)
    expect(h.view.state.renderer?.domElement === h.canvas).toBe(true)
    expect(h.canvases).toHaveLength(2)
    expect(Object.hasOwn(h.canvas, 'addEventListener')).toBe(false)
    expect(h.calls.restored).toEqual([])
    h.canvas.dispatchEvent(new Event('pointerdown'))
    h.restore()
    expect(touches).toBe(1)
    expect(h.calls.outsideRestores).toBe(2)
    expect(h.calls.restored).toEqual([2])
    h.view.draw(0)
    expect(h.calls.renders).toHaveLength(1)
    expect(h.calls.renders[0]?.scene === h.view.state.scene).toBe(true)
    expect(h.calls.renders[0]?.camera).toBeInstanceOf(THREE.OrthographicCamera)
    expect(h.view.state.tiles).toHaveLength(24)
    expect(h.pendingTimers()).toBe(0)
    expect(h.warnings).toEqual([])
  })

  test('um renderer pronto mantém seus handlers e o descarte normal', () => {
    const h = harness(['healthy'])
    h.restore()
    expect(h.calls.restored).toEqual([1])
    expect(h.pendingTimers()).toBe(0)
    h.view.draw(0)
    expect(h.calls.renders).toHaveLength(1)
    h.view.dispose()
    h.restore()
    expect(h.calls.restored).toEqual([1])
    expect(h.calls.outsideRestores).toBe(2)
    expect(h.calls.disposed).toBe(1)
    expect(h.calls.forceLoss).toBe(1)
    expect(h.warnings).toEqual([])
  })

  test('sem restauração em três segundos, mostra um aviso e não tenta depois do prazo', () => {
    const h = harness(['lost', 'healthy'])
    h.advance(2999)
    expect(h.box.querySelectorAll('[role="alert"]').length).toBe(0)
    h.advance(1)
    expect(h.box.querySelectorAll('[role="alert"]').length).toBe(1)
    expect(h.box.textContent).toContain('Este aparelho não mostra a mesa 3D.')
    h.restore()
    h.advance(10_000)
    expect(h.calls.attempts).toHaveLength(1)
    expect(h.calls.restored).toEqual([])
    expect(h.warnings).toHaveLength(1)
    expect(h.pendingTimers()).toBe(0)
  })

  test('se a única reconstrução falhar, preserva o aviso sem tentar uma terceira vez', () => {
    const h = harness(['lost', 'lost', 'healthy'])
    h.restore()
    h.advance(0)
    expect(h.calls.attempts).toHaveLength(2)
    expect(h.box.querySelectorAll('[role="alert"]').length).toBe(1)
    h.restore()
    h.advance(10_000)
    expect(h.calls.attempts).toHaveLength(2)
    expect(h.calls.restored).toEqual([])
    expect(h.warnings).toHaveLength(1)
    expect(h.pendingTimers()).toBe(0)
  })

  for (const afterRestoration of [false, true]) {
    test(`sair cancela ${afterRestoration ? 'a reconstrução já agendada' : 'a espera pela restauração'}`, () => {
      const h = harness(['lost', 'healthy'])
      if (afterRestoration) h.restore()
      h.window.dispatchEvent(new Event('pagehide'))
      h.restore()
      h.advance(10_000)
      expect(h.calls.attempts).toHaveLength(1)
      expect(h.calls.restored).toEqual([])
      expect(h.box.querySelectorAll('[role="alert"]').length).toBe(0)
      expect(h.warnings).toEqual([])
      expect(h.pendingTimers()).toBe(0)
    })
  }
})
