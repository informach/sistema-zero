/**
 * As "4 vistas" do Inventor (17/12/2026) no palco de verdade com um renderer de mentira (sem
 * WebGL): quatro câmeras por quadro, o toque escolhendo pela área, nada de arrasto, e o medidor
 * de quadros por segundo que liga as fotos das três pequenas.
 */
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { type Camera, OrthographicCamera, type Scene, Vector3 } from 'three'
import { createModelAsset } from '../core/model'
import { migrateLegacyModel } from '../scene/migrateLegacy'
import {
  SCENE_QUAD_GAP,
  SceneQuadFrameMeter,
  sceneQuadAreaAt,
  sceneQuadRects,
} from './SceneQuadView'
import { SceneViewport } from './SceneViewport'
import { turntableDirection } from './viewportCamera'

let request: typeof requestAnimationFrame
let cancel: typeof cancelAnimationFrame
let frames: Map<number, FrameRequestCallback>
beforeEach(() => {
  request = globalThis.requestAnimationFrame
  cancel = globalThis.cancelAnimationFrame
  frames = new Map()
  let next = 0
  globalThis.requestAnimationFrame = (fn) => {
    frames.set(++next, fn)
    return next
  }
  globalThis.cancelAnimationFrame = (id) => {
    frames.delete(id)
  }
})
afterEach(() => {
  globalThis.requestAnimationFrame = request
  globalThis.cancelAnimationFrame = cancel
})

function setup() {
  const host = document.createElement('div')
  Object.defineProperties(host, { clientWidth: { value: 320 }, clientHeight: { value: 180 } })
  const canvas = document.createElement('canvas')
  Object.defineProperties(canvas, { clientWidth: { value: 320 }, clientHeight: { value: 180 } })
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 320, 180)
  canvas.setPointerCapture = () => {}
  canvas.releasePointerCapture = () => {}
  canvas.hasPointerCapture = () => false
  host.append(canvas)
  document.body.append(host)
  const renders: Camera[][] = [[]]
  const picks: Array<string | null> = []
  let begins = 0
  const viewport = new SceneViewport(
    canvas,
    {
      select: (id) => picks.push(id),
      contextLost: () => {},
      transform: {
        begin: () => {
          begins++
          return true
        },
        preview: () => true,
        end: () => {},
      },
    },
    true,
    () =>
      Object.assign(Object.create(Object.prototype), {
        setPixelRatio: () => {},
        setClearColor: () => {},
        setSize: () => {},
        dispose: () => {},
        render: (world: Scene, active: Camera) => {
          world.updateMatrixWorld(true)
          active.updateMatrixWorld(true)
          renders.at(-1)!.push(active)
        },
      }),
  )
  const source = migrateLegacyModel(createModelAsset({ name: 'Caixa' })).document
  viewport.setDocument(source)
  const tick = () => {
    renders.push([])
    const next = [...frames.values()]
    frames.clear()
    for (const fn of next) fn(0)
    return renders.at(-1)!
  }
  const tap = (x: number, y: number) => {
    for (const type of ['pointerdown', 'pointerup'])
      canvas.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: 'touch',
          button: 0,
          buttons: type === 'pointerdown' ? 1 : 0,
          clientX: x,
          clientY: y,
          bubbles: true,
        }),
      )
  }
  return {
    canvas,
    viewport,
    source,
    picks,
    tick,
    tap,
    get begins() {
      return begins
    },
    close: () => {
      viewport.dispose()
      host.remove()
    },
  }
}

const looking = (camera: Camera) => {
  const direction = new Vector3()
  camera.getWorldDirection(direction)
  return direction.negate()
}

test('as quatro áreas em grade 2 × 2, com o espaço entre elas', () => {
  const rects = sceneQuadRects(320, 180)
  const w = (320 - SCENE_QUAD_GAP) / 2
  const h = (180 - SCENE_QUAD_GAP) / 2
  expect(rects).toEqual([
    { x: 0, y: 0, width: w, height: h },
    { x: w + SCENE_QUAD_GAP, y: 0, width: w, height: h },
    { x: 0, y: h + SCENE_QUAD_GAP, width: w, height: h },
    { x: w + SCENE_QUAD_GAP, y: h + SCENE_QUAD_GAP, width: w, height: h },
  ])
  expect(sceneQuadAreaAt(rects, 10, 10)).toBe(0)
  expect(sceneQuadAreaAt(rects, 300, 170)).toBe(3)
  // No espaço entre as áreas, nenhuma.
  expect(sceneQuadAreaAt(rects, w + SCENE_QUAD_GAP / 2, 10)).toBe(-1)
})

test('4 vistas: quatro câmeras por quadro (diagonal, frente, lado e cima); desligar volta a uma', () => {
  const f = setup()
  try {
    f.viewport.setTurntableStop(0)
    expect(f.tick()).toHaveLength(1)
    f.viewport.setQuadView(true)
    expect(f.viewport.quadViewMode).toBe('live')
    const cameras = f.tick()
    expect(cameras).toHaveLength(4)
    expect(cameras.every((camera) => camera instanceof OrthographicCamera)).toBe(true)
    const expected = [
      new Vector3(...turntableDirection(0)),
      new Vector3(0, 0, 1),
      new Vector3(1, 0, 0),
      new Vector3(0, 1, 0),
    ]
    for (const [i, camera] of cameras.entries())
      expect(looking(camera).distanceTo(expected[i]!)).toBeLessThan(1e-6)
    f.viewport.setQuadView(false)
    expect(f.viewport.quadViewMode).toBeNull()
    expect(f.tick()).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('o toque escolhe pela área sob o ponteiro, e nada se arrasta', () => {
  const f = setup()
  try {
    const id = f.source.nodes[0]!.id
    f.viewport.setTurntableStop(0)
    f.viewport.setTransformTool('move')
    f.viewport.setSelection([id])
    f.viewport.setQuadView(true)
    f.tick()
    const [, front, right, top] = sceneQuadRects(320, 180)
    // O meio de cada vista reta mira a peça no meio da mesa.
    for (const rect of [front!, right!, top!])
      f.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
    expect(f.picks).toEqual([id, id, id])
    // O canto da vista de cima é mesa vazia: tira a escolha.
    f.tap(top!.x + 2, top!.y + 2)
    expect(f.picks.at(-1)).toBeNull()
    // O espaço entre as áreas não escolhe nada.
    const before = f.picks.length
    f.tap(front!.x - SCENE_QUAD_GAP / 2, 20)
    expect(f.picks).toHaveLength(before)
    // Apertar e arrastar a peça escolhida não começa um movimento.
    const x = front!.x + front!.width / 2
    const y = front!.y + front!.height / 2
    f.canvas.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        pointerType: 'touch',
        button: 0,
        buttons: 1,
        clientX: x,
        clientY: y,
        bubbles: true,
      }),
    )
    f.canvas.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 2,
        pointerType: 'touch',
        buttons: 1,
        clientX: x + 40,
        clientY: y,
        bubbles: true,
      }),
    )
    expect(f.begins).toBe(0)
  } finally {
    f.close()
  }
})

test('o medidor: só quadros seguidos contam; abaixo de 30 por segundo liga as fotos', () => {
  const rapido = new SceneQuadFrameMeter()
  for (let i = 0; i <= 40; i++) expect(rapido.sample(i * 16)).toBe(false)
  expect(rapido.slow).toBe(false)
  expect(Math.round(rapido.fps)).toBe(63)

  const lento = new SceneQuadFrameMeter()
  let ligou = -1
  for (let i = 0; i <= 20; i++) if (lento.sample(i * 50)) ligou = i
  expect(lento.slow).toBe(true)
  expect(ligou).toBe(12)

  // Parado (intervalos grandes) não conta: a câmera parada não é "lenta".
  const parado = new SceneQuadFrameMeter()
  for (let i = 0; i <= 40; i++) parado.sample(i * 400)
  expect(parado.slow).toBe(false)
  lento.reset()
  expect(lento.slow).toBe(false)
})
