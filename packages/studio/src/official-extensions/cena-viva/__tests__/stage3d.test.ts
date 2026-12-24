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
/** O que a camada 2D de cima desenhou: cada traço de arco com a cor e o raio. */
const strokes: { style: unknown; r: number; x: number; y: number }[] = []
const fills: { style: unknown }[] = []
const contextState: Record<string, unknown> = {}
let lastArc = { x: 0, y: 0, r: 0 }
const fakeContext = new Proxy(contextState, {
  get: (target, key) => {
    if (key === 'measureText') return () => ({ width: 10 })
    if (key === 'canvas') return undefined
    if (key === 'arc') return (x: number, y: number, r: number) => (lastArc = { x, y, r })
    if (key === 'stroke') return () => strokes.push({ style: target.strokeStyle, ...lastArc })
    if (key === 'fill') return () => fills.push({ style: target.fillStyle })
    return key in target ? target[key as string] : noop
  },
  set: (target, key, value) => {
    target[key as string] = value
    return true
  },
})
const originalGetContext = HTMLCanvasElement.prototype.getContext
const originalRect = HTMLCanvasElement.prototype.getBoundingClientRect

beforeEach(() => {
  document.body.innerHTML = ''
  drawn = null
  strokes.length = 0
  fills.length = 0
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

function boot(source = SOURCE, image = Image): CenaApi {
  const THREE = { ...REAL_THREE, WebGLRenderer: FakeRenderer }
  const body = cenaViva3DRuntime.replace("import * as THREE from 'three';\n", '')
  new Function('THREE', 'Image', body)(THREE, image)
  const api = win.SZCenaViva as CenaApi
  const program = new Function('SZCenaViva', compileStatements(parseJS(source), 0))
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
  test('Subir afasta o ator do chão em Y e conserva X e Z', async () => {
    boot(SOURCE.replace('eu.andar("direita", 2)', 'eu.andar("subir", 2)'))
    // O palco avança por quadro. Sob carga, um tempo fixo pode capturar o primeiro passo.
    const ator = () => drawn?.scene.children.find((o) => o.userData.szActor === 'pronta:gato')
    const limite = Date.now() + 4000
    while ((ator()?.position.y ?? 0) <= 0.5 && Date.now() < limite) await wait(40)
    const gato = ator()!
    const base = center(1, 2)
    expect(gato.position.x).toBeCloseTo(base.x)
    expect(gato.position.z).toBeCloseTo(base.z)
    expect(gato.position.y).toBeGreaterThan(0.5)
  })

  test('Ao tocar → Sumir tira o grupo do desenho 3D até Aparecer, sem deslocá-lo', async () => {
    boot(
      SOURCE.replace('quando: "comecar"', 'quando: "tocar"').replace(
        'eu.andar("direita", 2)',
        'eu.mostrar("sumir"); eu.esperar(1); eu.mostrar("aparecer")',
      ),
    )
    await wait(150)
    const scene = drawn?.scene as REAL_THREE.Scene
    const gato = scene.children.find((o) => o.userData.szActor === 'pronta:gato')!
    const pos = gato.position.clone()
    const visible = () => visibleIn(scene, (o) => o === gato).length
    expect(visible()).toBe(1)
    const canvas = document.querySelector('#tela') as HTMLCanvasElement
    pointer('pointerdown', screenOf(1, 2), canvas)
    pointer('pointerup', screenOf(1, 2), window)
    await wait(250)
    // Three.js só exclui do desenho objetos com visible === false.
    expect(visible()).toBe(0)
    expect(gato.visible).toBe(false)
    expect(visibleIn(scene, (o) => o.userData.szActor === 'pronta:peixe').length).toBeGreaterThan(0)
    expect(gato.position.equals(pos)).toBe(true)
    await wait(1350)
    expect(visible()).toBe(1)
    expect(gato.position.equals(pos)).toBe(true)
  })

  test('Pinta 3D seleciona a emoção na mesma pose e conserva o balão sem carinha', async () => {
    class LoadedImage {
      naturalWidth = 128
      naturalHeight = 320
      onload?: () => void
      set src(_value: string) {
        this.onload?.()
      }
    }
    const calls: number[][] = []
    contextState.drawImage = (_img: unknown, ...args: number[]) => calls.push(args)
    const runtime = window as unknown as Record<string, unknown>
    runtime.__SZGAME_ASSETS = {
      mel: 'data:image/png;base64,AAAA',
      lu: 'data:image/png;base64,BBBB',
    }
    runtime.__SZGAME_ASSET_META = { mel: { sprite: { frameW: 64, frameH: 64, faceRows: 1 } } }
    try {
      const src = SOURCE.replaceAll('pronta:gato', 'mel')
        .replaceAll('pronta:peixe', 'lu')
        .replace('eu.andar("direita", 2)', 'eu.desenho(2); eu.cara("bravo")')
        .replace(
          'roteiros: [',
          'roteiros: [{quando:"comecar",quem:"lu",com:[],fazer:function(eu){eu.cara("feliz");}},',
        )
      boot(src, LoadedImage as unknown as typeof Image)
      await wait(500)
      expect(calls.some(([x, y, w, h]) => x === 64 && y === 192 && w === 64 && h === 64)).toBe(true)
      const sprites = (name: string) =>
        drawn?.scene.children
          .find((child) => child.userData.szActor === name)
          ?.children.filter((child) => child.type === 'Sprite')
      expect(sprites('mel')).toHaveLength(1)
      expect(sprites('lu')).toHaveLength(2)
    } finally {
      delete contextState.drawImage
      delete runtime.__SZGAME_ASSETS
      delete runtime.__SZGAME_ASSET_META
    }
  })

  test('Virar espelha só a textura do gato e Voltar ao começo restaura a figura', async () => {
    class LoadedImage {
      naturalWidth = 256
      naturalHeight = 256
      onload?: () => void
      set src(_value: string) {
        this.onload?.()
      }
    }
    boot(
      SOURCE.replace('eu.andar("direita", 2)', 'eu.virar()'),
      LoadedImage as unknown as typeof Image,
    )
    await wait(350)
    const scene = drawn?.scene as REAL_THREE.Scene
    function leftEdge(actor: string) {
      const sprite = scene.children
        .find((child) => child.userData.szActor === actor)
        ?.getObjectByProperty('type', 'Sprite') as REAL_THREE.Sprite
      const texture = sprite.material.map as REAL_THREE.Texture
      texture.updateMatrix()
      return texture.transformUv(new REAL_THREE.Vector2(0, 0.5)).x
    }
    expect(leftEdge('pronta:gato')).toBe(1)
    expect(leftEdge('pronta:peixe')).toBe(0)
    ;(document.querySelector('[aria-label="Voltar ao começo"]') as HTMLElement).click()
    await wait(80)
    expect(leftEdge('pronta:gato')).toBe(0)
  })

  test('quem chega na casa de outro fica ao lado dele, do lado de onde veio', async () => {
    boot(SOURCE.replace('coluna: 4, linha: 0', 'coluna: 3, linha: 2'))
    await wait(1600)
    const at = (quem: string) =>
      drawn?.scene.children.find((o) => o.userData.szActor === quem)?.position as REAL_THREE.Vector3
    const gato = at('pronta:gato')
    const peixe = at('pronta:peixe')
    const casa = center(3, 2)
    expect(gato.distanceTo(peixe)).toBeCloseTo(0.8, 2)
    // O gato veio da esquerda da tela (x menor, z maior), e os dois continuam em volta da casa.
    expect(gato.x).toBeLessThan(peixe.x)
    expect(gato.z).toBeGreaterThan(peixe.z)
    expect((gato.x + peixe.x) / 2).toBeCloseTo(casa.x, 5)
    expect((gato.z + peixe.z) / 2).toBeCloseTo(casa.z, 5)
  })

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

  test('o jeito do palco 2D: fundo escuro, grade tracejada fora do toque e a casa dourada', async () => {
    boot()
    await wait(1600)
    const scene = drawn?.scene as REAL_THREE.Scene
    // Em volta da mesa, o azul-escuro do painel (não mais o céu da cena).
    expect((scene.background as REAL_THREE.Color).getHex()).toBe(0x1b2547)
    // A grade: uma malha só de traços brancos, que o raio do toque atravessa.
    const grid = visibleIn(scene, flat('BufferGeometry')).find(
      (mesh) => (mesh.material as REAL_THREE.MeshBasicMaterial).color?.getHex() === 0xffffff,
    )
    expect(grid).toBeDefined()
    const hits: REAL_THREE.Intersection[] = []
    grid?.raycast(
      new REAL_THREE.Raycaster(new REAL_THREE.Vector3(0, 5, 0), new REAL_THREE.Vector3(0, -1, 0)),
      hits,
    )
    expect(hits.length).toBe(0)
    // Parado: a moldura dourada e o miolo dourado translúcido na casa do escolhido.
    ;(document.querySelector('[aria-label="Voltar ao começo"]') as HTMLElement).click()
    await wait(80)
    const gold = visibleIn(scene, (o) => {
      if (!(o instanceof REAL_THREE.Mesh)) return false
      return (o.material as REAL_THREE.MeshBasicMaterial).color?.getHex() === 0xffc02e
    })
    expect(gold.length).toBe(2)
    expect(gold.some((mesh) => (mesh.material as REAL_THREE.MeshBasicMaterial).transparent)).toBe(
      true,
    )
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

    const origin = screenOf(1, 2)
    const gato = scene.children.find((o) => o.userData.szActor === 'pronta:gato')!
    pointer('pointerdown', origin, canvas)
    pointer('pointermove', { ...origin, clientX: origin.clientX + 2 }, window)
    await wait(80)
    expect(gato.position.y).toBe(0)
    expect(gato.scale.x).toBe(1)
    expect(target()).toBeUndefined()
    pointer('pointerup', origin, window)
    pointer('pointerdown', origin, canvas)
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

  test('F6: quem age ganha o halo amarelo e o balão com a figura do bloco', async () => {
    boot()
    await wait(250)
    const halo = strokes.filter((s) => s.style === '#ffd34d')
    expect(halo.length).toBeGreaterThan(0)
    expect(halo[0]?.r).toBeCloseTo(70, 5)
    // O balão escuro acima do halo.
    expect(fills.some((f) => f.style === '#1b2540')).toBe(true)
    // Depois do último passo, o halo some (700 ms sem agir).
    await wait(2200)
    strokes.length = 0
    await wait(80)
    expect(strokes.filter((s) => s.style === '#ffd34d').length).toBe(0)
  })

  test('F6: sem o guia do Estúdio (player), nada de halo', async () => {
    delete win.__szCenaVivaJeito
    boot()
    await wait(250)
    expect(strokes.filter((s) => s.style === '#ffd34d').length).toBe(0)
  })

  test('A7: soltar numa casa ocupada faz o personagem tremer e voltar', async () => {
    boot()
    await wait(1600)
    ;(document.querySelector('[aria-label="Voltar ao começo"]') as HTMLElement).click()
    await wait(80)
    const canvas = document.querySelector('#tela') as HTMLCanvasElement
    const scene = drawn?.scene as REAL_THREE.Scene
    const gato = () => {
      let root: REAL_THREE.Object3D | null = null
      scene.traverse((o) => {
        if (!root && o.userData.szActor === 'pronta:gato') {
          root = o
          while (root.parent && root.parent !== scene) root = root.parent
        }
      })
      return root as unknown as REAL_THREE.Object3D
    }
    pointer('pointerdown', screenOf(1, 2), canvas)
    pointer('pointermove', screenOf(4, 0), window)
    await wait(40)
    pointer('pointerup', screenOf(4, 0), window)
    const xs: number[] = []
    for (let i = 0; i < 8; i++) {
      await wait(30)
      xs.push(gato().position.x)
    }
    // Ficou na casa de antes, mas balançou em volta dela.
    expect(xs.some((x) => Math.abs(x - center(1, 2).x) > 0.01)).toBe(true)
    await wait(400)
    expect(gato().position.x).toBeCloseTo(center(1, 2).x, 5)
    expect(gato().position.z).toBeCloseTo(center(1, 2).z, 5)
  })
})
