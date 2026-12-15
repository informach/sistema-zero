import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import * as REAL_THREE from 'three'
import { compileStatements } from '../../../generators/js'
import { parseJS } from '../../../parsers/js'
import { cenaViva3DRuntime } from '../runtime'

/**
 * A mesa 3D da Cena Viva com o motor INTEIRO (Jogo 2D + linguagem + palco + vista 3D) e o three
 * de verdade; só a GPU é trocada (`WebGLRenderer` guarda a cena e a câmera do último desenho). Aqui
 * valem a casa acesa ao arrastar e o rastro (F6/A7 do canvas da Faísca), que antes só o 2D tinha.
 */
interface CenaApi {
  runProject(fn: () => void): void
  stop(): void
  disposeAll(): void
}
type Win = Window & Record<string, unknown>
const win = window as unknown as Win

let drawn: { scene: REAL_THREE.Scene; camera: REAL_THREE.Camera } | null = null
class FakeRenderer {
  domElement: HTMLCanvasElement
  constructor({ canvas }: { canvas: HTMLCanvasElement }) {
    this.domElement = canvas
  }
  setPixelRatio() {}
  setSize() {}
  render(scene: REAL_THREE.Scene, camera: REAL_THREE.Camera) {
    // Como o renderer de verdade: as matrizes do mundo são atualizadas a cada desenho.
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    drawn = { scene, camera }
  }
  dispose() {}
}

const noop = () => {}
const fakeContext = new Proxy(
  {},
  {
    get: (_, key) =>
      key === 'measureText' ? () => ({ width: 10 }) : key === 'canvas' ? undefined : noop,
  },
)
const originalGetContext = HTMLCanvasElement.prototype.getContext
const originalRect = HTMLCanvasElement.prototype.getBoundingClientRect

beforeEach(() => {
  document.body.innerHTML = ''
  drawn = null
  for (const key of ['SZCenaViva', 'SZGame2D', '__SZProjectLifecycle', '__szCenaVivaParado'])
    delete win[key]
  win.__szCenaVivaJeito = 'faisca'
  win.__szCenaVivaReport = noop
  HTMLCanvasElement.prototype.getContext = (() =>
    fakeContext) as unknown as typeof HTMLCanvasElement.prototype.getContext
  // O palco ocupa 1180×600 na tela (o raio do toque precisa de um tamanho).
  HTMLCanvasElement.prototype.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 1180, height: 600, right: 1180, bottom: 600 }) as DOMRect
})
afterEach(() => {
  ;(win.SZCenaViva as CenaApi | undefined)?.disposeAll()
  delete win.__szCenaVivaJeito
  delete win.__szCenaVivaReport
  HTMLCanvasElement.prototype.getContext = originalGetContext
  HTMLCanvasElement.prototype.getBoundingClientRect = originalRect
})

const SOURCE = `SZCenaViva.cena({
  palco: "3d",
  inicio: "pronta:praia",
  escolhido: "pronta:gato",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 4, linha: 0 },
  ],
  roteiros: [
    { quando: "comecar", quem: "pronta:gato", com: [], fazer: function (eu) { eu.andar("direita", 2); } },
  ],
});`

function boot(): CenaApi {
  const THREE = { ...REAL_THREE, WebGLRenderer: FakeRenderer }
  const body = cenaViva3DRuntime.replace("import * as THREE from 'three';\n", '')
  new Function('THREE', body)(THREE)
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', compileStatements(parseJS(SOURCE), 0))
  api.runProject(() => program(api))
  return api
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const COLS = 6
const ROWS = 4
const center = (col: number, row: number) =>
  new REAL_THREE.Vector3(col - COLS / 2 + 0.5, 0, row - ROWS / 2 + 0.5)

/** O ponto da tela (1180×600) sobre o centro de uma casa, pela câmera do último desenho. */
function screenOf(col: number, row: number) {
  if (!drawn) throw new Error('nada desenhado')
  const p = center(col, row).project(drawn.camera)
  return { clientX: ((p.x + 1) / 2) * 1180, clientY: ((1 - p.y) / 2) * 600 }
}

const flat = (geometry: string) => (o: REAL_THREE.Object3D) =>
  o instanceof REAL_THREE.Mesh && o.geometry.type === geometry && o.visible
const visibleIn = (scene: REAL_THREE.Scene, test: (o: REAL_THREE.Object3D) => boolean) => {
  const found: REAL_THREE.Mesh[] = []
  scene.traverseVisible((o) => {
    if (test(o)) found.push(o as REAL_THREE.Mesh)
  })
  return found
}

function pointer(type: string, at: { clientX: number; clientY: number }, target: EventTarget) {
  const event = new Event(type, { bubbles: true }) as Event & Record<string, number>
  Object.assign(event, { ...at, pointerId: 1, button: 0 })
  target.dispatchEvent(event)
}

describe('mesa 3D da Cena Viva', () => {
  test('o rastro: discos no chão nas casas por onde o personagem passou', async () => {
    boot()
    await wait(1600)
    expect(drawn).not.toBeNull()
    const scene = drawn?.scene as REAL_THREE.Scene
    const dots = visibleIn(scene, flat('CircleGeometry'))
    expect(dots.length).toBeGreaterThanOrEqual(1)
    // Cada disco fica numa casa por onde o gato passou (linha 2, entre as colunas 1 e 3).
    for (const dot of dots) {
      expect(dot.position.z).toBeCloseTo(center(0, 2).z + 0.3, 5)
      expect([1, 2].map((c) => center(c, 2).x)).toContain(dot.position.x)
    }
  })

  test('arrastando parado: a casa de destino acende (vermelha sobre outro) e o personagem cresce', async () => {
    boot()
    await wait(1600)
    ;(document.querySelector('[aria-label="Voltar ao começo"]') as HTMLElement).click()
    await wait(80)
    const canvas = document.querySelector('#tela') as HTMLCanvasElement
    const scene = drawn?.scene as REAL_THREE.Scene
    const target = () => visibleIn(scene, flat('PlaneGeometry')).find((m) => m.position.y > 0.011)
    // Parado e sem arrastar: nenhuma casa acesa, e o rastro sumiu com o Começo.
    expect(target()).toBeUndefined()
    expect(visibleIn(scene, flat('CircleGeometry')).length).toBe(0)

    pointer('pointerdown', screenOf(1, 2), canvas)
    pointer('pointermove', screenOf(3, 1), window)
    await wait(80)
    const spot = target()
    expect(spot).toBeDefined()
    expect(spot?.position.x).toBeCloseTo(center(3, 1).x, 5)
    expect(spot?.position.z).toBeCloseTo(center(3, 1).z, 5)
    const material = spot?.material as REAL_THREE.MeshBasicMaterial
    // Casa livre em verde (o canvas: "a casa de destino acende em verde").
    expect(material.color.getHex()).toBe(0x22c55e)
    // O gato arrastado fica 15% maior.
    const roots = new Set<REAL_THREE.Object3D>()
    scene.traverse((o) => {
      if (o.userData.szActor === 'pronta:gato') {
        let root: REAL_THREE.Object3D = o
        while (root.parent && root.parent !== scene) root = root.parent
        roots.add(root)
      }
    })
    expect([...roots].some((r) => Math.abs(r.scale.x - 1.15) < 1e-6)).toBe(true)

    // Sobre o peixe: vermelha.
    pointer('pointermove', screenOf(4, 0), window)
    await wait(80)
    expect((target()?.material as REAL_THREE.MeshBasicMaterial).color.getHex()).toBe(0xdc2626)

    pointer('pointerup', screenOf(4, 0), window)
    await wait(80)
    expect(target()).toBeUndefined()
  })
})
