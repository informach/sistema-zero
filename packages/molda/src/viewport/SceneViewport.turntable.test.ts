import { afterEach, beforeEach, expect, test } from 'bun:test'
import {
  AxesHelper,
  type Camera,
  OrthographicCamera,
  PerspectiveCamera,
  type Scene,
  Vector3,
} from 'three'
import { createModelAsset } from '../core/model'
import { sceneBounds } from '../scene/bounds'
import { indexSceneDocument } from '../scene/documentIndex'
import type { AffineMatrix } from '../scene/matrix'
import { migrateLegacyModel } from '../scene/migrateLegacy'
import { SCENE_STACK_STEP } from '../scene/placement'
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

/** O palco de verdade com um renderer de mentira (sem WebGL), como o `SceneViewport.test.ts`. */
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
  let camera: Camera | undefined
  let scene: Scene | undefined
  const picks: Array<string | null> = []
  const deltas: AffineMatrix[] = []
  const ends: boolean[] = []
  const viewport = new SceneViewport(
    canvas,
    {
      select: (id) => picks.push(id),
      contextLost: () => {},
      transform: {
        begin: () => true,
        preview: (delta) => {
          deltas.push(delta)
          return true
        },
        end: (commit) => ends.push(commit),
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
          camera = active
          scene = world
        },
      }),
  )
  const source = migrateLegacyModel(createModelAsset({ name: 'Caixa' })).document
  viewport.setDocument(source)
  const tick = () => {
    const next = [...frames.values()]
    frames.clear()
    for (const fn of next) fn(0)
  }
  const pointer = (type: string, id: number, x: number, y: number, buttons = 0) =>
    canvas.dispatchEvent(
      new PointerEvent(type, {
        pointerId: id,
        pointerType: 'touch',
        button: 0,
        buttons,
        clientX: x,
        clientY: y,
        bubbles: true,
      }),
    )
  return {
    canvas,
    viewport,
    source,
    picks,
    deltas,
    ends,
    tick,
    pointer,
    get camera() {
      return camera
    },
    get scene() {
      return scene
    },
    close: () => {
      viewport.dispose()
      host.remove()
    },
  }
}

test('a mesa presa: diagonal ortográfica, sem grade nem eixos, com a mesa e a bandeirinha', () => {
  const f = setup()
  try {
    const id = f.source.nodes[0]!.id
    f.viewport.setSelection([id])
    f.viewport.setTransformTool('move')
    f.viewport.setTurntableStop(1)
    f.tick()
    const camera = f.camera as OrthographicCamera
    expect(camera).toBeInstanceOf(OrthographicCamera)
    const look = new Vector3()
    camera.getWorldDirection(look)
    expect(look.negate().distanceTo(new Vector3(...turntableDirection(1)))).toBeLessThan(1e-9)
    const named = (name: string) => f.scene!.getObjectByName(name)
    expect(named('molda-ground-grid')?.visible).toBe(false)
    expect(named('molda-turntable-table')?.visible).toBe(true)
    expect(named('molda-turntable-flag') !== undefined).toBe(true)
    // O eixo da peça escolhida (o AxesHelper do pivô) some na mesa da Faísca.
    const axes = f.scene!.children.filter((child) => child instanceof AxesHelper)
    expect(axes.every((child) => !child.visible)).toBe(true)
    // A roda não aproxima: a câmera fica onde a parada a pôs.
    const zoom = camera.zoom
    const position = camera.position.clone()
    f.canvas.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -400, bubbles: true, cancelable: true }),
    )
    f.tick()
    expect(camera.zoom).toBe(zoom)
    expect(camera.position.distanceTo(position)).toBe(0)
    // Sair da mesa devolve a grade.
    f.viewport.setTurntableStop(null)
    f.tick()
    expect(named('molda-ground-grid')?.visible).toBe(true)
    expect(named('molda-turntable-table')?.visible).toBe(false)
  } finally {
    f.close()
  }
})

test('arrastar a peça escolhida a leva pelo chão da mesa, de bloco em bloco, com um commit', () => {
  const f = setup()
  try {
    const id = f.source.nodes[0]!.id
    f.viewport.setTransformTool('move')
    f.viewport.setMovementStep(SCENE_STACK_STEP)
    f.viewport.setTurntableStop(0)
    f.viewport.setSelection([id])
    f.tick()
    const box = sceneBounds(indexSceneDocument(f.source), { includeHidden: false })!
    const top = new Vector3(
      (box.min[0] + box.max[0]) / 2,
      box.max[1],
      (box.min[2] + box.max[2]) / 2,
    ).project(f.camera!)
    const x = (top.x + 1) * 160
    const y = (1 - top.y) * 90
    f.pointer('pointerdown', 1, x, y, 1)
    for (let step = 1; step <= 8; step++) f.pointer('pointermove', 1, x + step * 15, y, 1)
    f.pointer('pointerup', 1, x + 120, y)
    expect(f.ends).toEqual([true])
    const moved = f.deltas.filter((delta) => delta[12] !== 0 || delta[14] !== 0)
    expect(moved.length).toBeGreaterThan(0)
    for (const delta of f.deltas) {
      // Só no chão (nunca sobe nem desce) e sempre em casas inteiras da mesa.
      expect(delta[13]).toBe(0)
      for (const value of [delta[12], delta[14]])
        expect(
          Math.abs(value / SCENE_STACK_STEP - Math.round(value / SCENE_STACK_STEP)),
        ).toBeLessThan(1e-9)
    }
    // Um toque curto numa peça só a escolhe; nada de gesto.
    expect(f.picks).toEqual([])
  } finally {
    f.close()
  }
})

test('Olhar do Explorador: Frente/Lado/Cima olham a mesma mesa presa, e a parada volta à diagonal', () => {
  const f = setup()
  try {
    f.viewport.setGroundLabels(true)
    f.viewport.setTurntableStop(0)
    f.tick()
    const named = (name: string) => f.scene!.getObjectByName(name)
    const look = () => {
      const direction = new Vector3()
      f.camera!.getWorldDirection(direction)
      return direction.negate()
    }
    const labels = () =>
      [...f.canvas.parentElement!.querySelectorAll('.mld-ground-casas > span')].map(
        (span) => span.textContent,
      )
    const casas = () => f.canvas.parentElement!.querySelector('.mld-ground-casas')!
    // Na diagonal, as casas da mesa: letras A–E e números 1–5.
    expect(casas().hasAttribute('data-mesa')).toBe(true)
    expect(labels().sort()).toEqual(['1', '2', '3', '4', '5', 'A', 'B', 'C', 'D', 'E'])
    for (const [view, direction] of [
      ['front', [0, 0, 1]],
      ['right', [1, 0, 0]],
      ['top', [0, 1, 0]],
    ] as const) {
      f.viewport.setView(view)
      f.tick()
      expect(look().distanceTo(new Vector3(...direction))).toBeLessThan(1e-9)
      // Ainda a mesa presa: a mesa à vista, sem grade e sem aproximar com a roda.
      expect(named('molda-turntable-table')?.visible).toBe(true)
      expect(named('molda-ground-grid')?.visible).toBe(false)
      const lerZoom = () => {
        const camera = f.camera
        if (!(camera instanceof OrthographicCamera))
          throw new Error('Esperava a câmera ortográfica da mesa.')
        return camera.zoom
      }
      const zoom = lerZoom()
      f.canvas.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -400, bubbles: true, cancelable: true }),
      )
      f.tick()
      expect(lerZoom()).toBe(zoom)
      // De frente e de lado o chão é uma linha: sem rótulos; de cima, as casas de novo.
      expect(labels().length > 0).toBe(view === 'top')
    }
    // A MESMA parada devolve a diagonal.
    f.viewport.setTurntableStop(0)
    f.tick()
    expect(look().distanceTo(new Vector3(...turntableDirection(0)))).toBeLessThan(1e-9)
    expect(labels().length).toBe(10)
  } finally {
    f.close()
  }
})

test('sem os rótulos pedidos (Faísca), a mesa presa não mostra casas', () => {
  const f = setup()
  try {
    f.viewport.setGroundLabels(false)
    f.viewport.setTurntableStop(0)
    f.tick()
    expect(f.canvas.parentElement!.querySelectorAll('.mld-ground-casas > span').length).toBe(0)
  } finally {
    f.close()
  }
})

test('a Cônica do Visionário: a mesa presa em perspectiva na mesma diagonal, e o toque segue a câmera', () => {
  const f = setup()
  try {
    const id = f.source.nodes[0]!.id
    f.viewport.setTurntableStop(0)
    f.tick()
    // O padrão segue ortográfico (as outras faixas não pedem nada).
    expect(f.camera).toBeInstanceOf(OrthographicCamera)
    f.viewport.setProjection('perspective')
    f.tick()
    const camera = f.camera as PerspectiveCamera
    expect(camera).toBeInstanceOf(PerspectiveCamera)
    const look = new Vector3()
    camera.getWorldDirection(look)
    expect(look.negate().distanceTo(new Vector3(...turntableDirection(0)))).toBeLessThan(1e-9)
    // O enquadramento cabe a mesa e o modelo: a caixa inteira cai dentro da imagem.
    const box = sceneBounds(indexSceneDocument(f.source), { includeHidden: false })!
    for (const x of [box.min[0], box.max[0]])
      for (const y of [box.min[1], box.max[1]])
        for (const z of [box.min[2], box.max[2]]) {
          const p = new Vector3(x, y, z).project(camera)
          expect(Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1).toBe(true)
        }
    // Tocar no meio da caixa, projetado pela câmera em perspectiva, escolhe a peça.
    const meio = new Vector3(
      (box.min[0] + box.max[0]) / 2,
      (box.min[1] + box.max[1]) / 2,
      (box.min[2] + box.max[2]) / 2,
    ).project(camera)
    const x = ((meio.x + 1) / 2) * 320
    const y = ((1 - meio.y) / 2) * 180
    f.pointer('pointerdown', 7, x, y, 1)
    f.pointer('pointerup', 7, x, y)
    expect(f.picks.at(-1)).toBe(id)
    // As vistas retas seguem ortográficas; voltar à diagonal devolve a perspectiva pedida.
    f.viewport.setView('front')
    f.tick()
    expect(f.camera).toBeInstanceOf(OrthographicCamera)
    f.viewport.setTurntableStop(0)
    f.tick()
    expect(f.camera).toBeInstanceOf(PerspectiveCamera)
    f.viewport.setProjection('orthographic')
    f.tick()
    expect(f.camera).toBeInstanceOf(OrthographicCamera)
  } finally {
    f.close()
  }
})
