/**
 * O Mundo 3D sem navegador e sem o executor de testes (MP-38): o runtime real com um renderizador
 * falso, num documento do happy-dom que quem chama já registrou. Serve para fotografar o mundo
 * publicado fora do `bun test` (o CLI do e2e); a janela dos testes é `kitWindow.ts`.
 *
 * A foto não depende dos modelos da pessoa (o mapa é o terreno, os colisores e os limites), então
 * esta janela não carrega nenhum modelo.
 */
import * as RealThree from 'three'
import { world3dPhotoMeasure } from '../../../../world-3d/multiplayerField'
import type { World3dMapPhoto } from '../../../../world-3d/multiplayerMap'
import { world3DRuntime } from '../../../../world-3d/runtime'
import type { World3dHostApi } from '../../../../world-3d/runtimeContract'
import { WORLD_3D_SOLO_SOURCE, world3dGeneratedScript } from './project'

class HeadlessRenderer {
  loop: ((time: number) => void) | null = null
  capabilities = { maxTextureSize: 2048 }
  shadowMap = { enabled: false, type: 0 }
  toneMapping = 0
  info = { memory: { geometries: 0, textures: 0 } }
  setPixelRatio() {}
  setSize() {}
  setRenderTarget() {}
  setAnimationLoop(loop: ((time: number) => void) | null) {
    this.loop = loop
  }
  render() {}
  dispose() {}
  forceContextLoss() {}
}

/** Roda o mundo da criança uma vez e devolve a foto do mapa publicado. */
export async function photographHeadless(source = WORLD_3D_SOLO_SOURCE): Promise<World3dMapPhoto> {
  const document = globalThis.document.implementation.createHTMLDocument('Mundo 3D')
  const renderers: HeadlessRenderer[] = []
  class Renderer extends HeadlessRenderer {
    constructor() {
      super()
      renderers.push(this)
    }
  }
  const windowObject: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    __SZGAME_ASSETS: {},
    __SZGAME_SOUNDS: {},
    __SZGAME_ASSETS_3D: {},
  }
  const quiet = { log() {}, info() {}, debug() {}, warn() {}, error() {} }
  const body = world3DRuntime.replace(/^import \* as THREE from 'three';\n/, '')
  new Function('THREE', 'window', 'document', 'console', body)(
    { ...RealThree, WebGLRenderer: Renderer },
    windowObject,
    document,
    quiet,
  )
  const api = windowObject.SZWorld3D as (World3dHostApi & { disposeAll(): void }) | undefined
  if (!api) throw new Error('O runtime não montou window.SZWorld3D.')
  // A medida do script da foto (lote D): embrulha fogueiras e pontes antes do código da criança.
  const measure = world3dPhotoMeasure(api)
  try {
    new Function('SZWorld3D', 'window', world3dGeneratedScript(source))(api, windowObject)
    for (let index = 0; index < 400 && !renderers[0]?.loop; index++)
      await new Promise((done) => setTimeout(done, 0))
    const result = api.exportCollisionMap()
    if (!result.ok) throw new Error(`O mundo não foi fotografado: ${result.code}`)
    return measure.finish(result.map)
  } finally {
    api.disposeAll()
  }
}
