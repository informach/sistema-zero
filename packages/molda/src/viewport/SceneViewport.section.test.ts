/**
 * O Corte do Visionário (18/12/2026) no palco de verdade com um renderer de mentira (sem WebGL):
 * os planos chegam só aos materiais do modelo (e ao verso escuro), nunca às guias; o toque ignora o
 * lado cortado; a foto sai com o corte desligado; `null` devolve tudo; as 4 vistas não cortam.
 */
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import {
  type Camera,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  type Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { createModelAsset } from '../core/model'
import { sceneBounds } from '../scene/bounds'
import { indexSceneDocument } from '../scene/documentIndex'
import { migrateLegacyModel } from '../scene/migrateLegacy'
import { planoDoCorte, type SceneSection } from './planoDoCorte'
import { SceneViewport } from './SceneViewport'
import { ViewportThumbnail } from './viewportThumbnail'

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
  let camera: Camera | undefined
  let scene: Scene | undefined
  const picks: Array<string | null> = []
  // O protótipo do WebGLRenderer liga a foto (`ViewportThumbnail`), espionada nos testes.
  const renderer = Object.assign(Object.create(WebGLRenderer.prototype), {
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
  }) as WebGLRenderer
  const viewport = new SceneViewport(
    canvas,
    { select: (id) => picks.push(id), contextLost: () => {} },
    true,
    () => renderer,
  )
  const source = migrateLegacyModel(createModelAsset({ name: 'Caixa' })).document
  viewport.setDocument(source)
  viewport.setView('front')
  const tick = () => {
    const next = [...frames.values()]
    frames.clear()
    for (const fn of next) fn(0)
  }
  tick()
  const tap = (point: Vector3) => {
    const p = point.clone().project(camera!)
    const x = (p.x + 1) * 160
    const y = (1 - p.y) * 90
    for (const type of ['pointerdown', 'pointerup'])
      canvas.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          clientX: x,
          clientY: y,
          bubbles: true,
        }),
      )
  }
  const bounds = sceneBounds(indexSceneDocument(source), {
    includeHidden: false,
    includeLocators: true,
  })!
  return {
    viewport,
    renderer,
    source,
    picks,
    bounds,
    tick,
    tap,
    get scene() {
      return scene!
    },
    close: () => {
      viewport.dispose()
      host.remove()
    },
  }
}

const materiaisDe = (object: Object3D): Material[] =>
  object instanceof Mesh
    ? Array.isArray(object.material)
      ? object.material
      : [object.material]
    : []

/** Os materiais do modelo (o `resource.root`, com o verso escuro) e os de todo o resto do palco. */
function materiais(scene: Scene) {
  const modelo: Material[] = []
  const resto: Material[] = []
  const root = scene.children.find((child) =>
    child.children.some((mesh) => materiaisDe(mesh).some((m) => m instanceof MeshStandardMaterial)),
  )!
  root.traverse((object) => {
    modelo.push(...materiaisDe(object))
  })
  scene.traverse((object) => {
    let dentro = false
    for (let o: Object3D | null = object; o; o = o.parent) if (o === root) dentro = true
    if (!dentro) resto.push(...materiaisDe(object))
  })
  return { modelo, resto }
}

const cortado = (material: Material) => (material.clippingPlanes?.length ?? 0) > 0

test('o corte chega só aos materiais do modelo e ao verso; as guias não são cortadas', () => {
  const f = setup()
  try {
    // Guias de tela ligadas: o molde, o boneco/robô do guia e a mesa presa.
    f.viewport.setMoldeGuide({ min: [-3, 0, -3], max: [3, 4, 3] })
    f.viewport.setReferenceGuide({
      boneco: null,
      medida: null,
      robo: { min: [2, 0, 0], max: [3, 2, 1] },
      cotas: [{ from: [-1, 0, 1], to: [1, 0, 1], rotulo: '2,00 m' }],
    })
    const corte: SceneSection = { eixo: 'y', t: 0.5, invertido: false }
    f.viewport.setSection(corte)
    f.tick()
    expect(f.renderer.localClippingEnabled).toBe(true)
    const { modelo, resto } = materiais(f.scene)
    const padrao = modelo.filter((m) => m instanceof MeshStandardMaterial)
    const verso = modelo.filter((m) => m instanceof MeshBasicMaterial && m.visible)
    expect(padrao.length).toBeGreaterThan(0)
    expect(verso.length).toBeGreaterThan(0)
    const esperado = planoDoCorte(f.bounds, corte)!
    for (const material of [...padrao, ...verso]) {
      expect(material.clippingPlanes).toHaveLength(1)
      expect(material.clippingPlanes![0]!.equals(esperado)).toBe(true)
    }
    // A sombra também respeita o corte (o que está dentro não fica no escuro da casca).
    for (const material of padrao) expect(material.clipShadows).toBe(true)
    expect(resto.length).toBeGreaterThan(0)
    expect(resto.some(cortado)).toBe(false)
    // Mover a régua muda o MESMO plano (uniform), sem trocar o material.
    const antes = padrao[0]!.clippingPlanes
    f.viewport.setSection({ ...corte, t: 0.25 })
    expect(padrao[0]!.clippingPlanes).toBe(antes)
    expect(antes![0]!.equals(planoDoCorte(f.bounds, { ...corte, t: 0.25 })!)).toBe(true)
    // null devolve tudo como era.
    f.viewport.setSection(null)
    expect(f.renderer.localClippingEnabled).toBe(false)
    expect(modelo.some(cortado)).toBe(false)
    for (const material of padrao) expect(material.clipShadows).toBe(false)
  } finally {
    f.close()
  }
})

test('o toque ignora o lado cortado; invertido, a frente volta a ser tocada', () => {
  const f = setup()
  try {
    const id = f.source.nodes[0]!.id
    const meio = new Vector3(
      (f.bounds.min[0] + f.bounds.max[0]) / 2,
      (f.bounds.min[1] + f.bounds.max[1]) / 2,
      f.bounds.max[2],
    )
    f.tap(meio)
    expect(f.picks).toEqual([id])
    // De frente, cortando no meio do fundo: a face da frente saiu e a de trás é verso (sem toque).
    f.viewport.setSection({ eixo: 'z', t: 0.5, invertido: false })
    f.tap(meio)
    expect(f.picks).toEqual([id, null])
    f.viewport.setSection({ eixo: 'z', t: 0.5, invertido: true })
    f.tap(meio)
    expect(f.picks).toEqual([id, null, id])
  } finally {
    f.close()
  }
})

test('a foto sai inteira: o corte é desligado só durante a foto e volta depois', () => {
  const durante: boolean[] = []
  const f = setup()
  const capture = spyOn(ViewportThumbnail.prototype, 'render').mockImplementation(() => {
    durante.push(f.renderer.localClippingEnabled)
    return 'data:image/jpeg;base64,AAAA'
  })
  try {
    f.viewport.setSection({ eixo: 'x', t: 0.4, invertido: false })
    expect(f.viewport.renderThumb()).toBe('data:image/jpeg;base64,AAAA')
    expect(f.viewport.captureImage(128, 0)).toBe('data:image/jpeg;base64,AAAA')
    expect(durante).toEqual([false, false])
    expect(f.renderer.localClippingEnabled).toBe(true)
    // O documento não mudou: o corte nunca chega a ele.
    expect(f.viewport.setDocument(f.source)).toEqual([])
  } finally {
    capture.mockRestore()
    f.close()
  }
})

test('as 4 vistas não cortam; ao voltar para um palco só, o corte volta', () => {
  const f = setup()
  try {
    f.viewport.setSection({ eixo: 'y', t: 0.5, invertido: false })
    f.viewport.setQuadView(true)
    expect(f.renderer.localClippingEnabled).toBe(false)
    expect(materiais(f.scene).modelo.some(cortado)).toBe(false)
    f.viewport.setQuadView(false)
    expect(f.renderer.localClippingEnabled).toBe(true)
    expect(materiais(f.scene).modelo.filter(cortado).length).toBeGreaterThan(0)
  } finally {
    f.close()
  }
})
