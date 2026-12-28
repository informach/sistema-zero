/**
 * O cenário do Molda na partida do Jogo 3D Avançado (MP-37, 28/12/2026). Runtime REAL: a variante
 * Multiplayer que a prévia troca pelo runtime completo (o da criança que usa `loadScene`), com o
 * módulo das cenas (`SZScene3D`) instalado como no documento da partida.
 *
 * Antes, a prévia só aceitava a variante sem o cenário e recusava este runtime.
 */
import { afterEach, expect, test } from 'bun:test'
import type { Object3D } from 'three'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { criarInstaladorDeCenas3D } from '../../../three/scene3dCanvas'
import { usesMoldaScene } from '../../sceneVariant'
import { gameKit3DMultiplayerRuntimeFor } from '../multiplayerRuntime'
import { gameKit3DRuntimeForVariant } from '../runtime'
import type { Game3dAdvancedNativePresentation } from '../runtimeContract'
import { gameKit3DRuntimeVariant } from '../sceneVariant'
import { type KitApi, makeFakeThree } from './kitHarness'

type Entity = { mesh: Object3D; _alive: boolean; grounded: boolean }
type Api = KitApi & {
  loadScene(id: string): Promise<boolean>
  disposeAll(): void
}

const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const win = globalThis.window as unknown as Record<string, unknown>
const cleanups: (() => void)[] = []
afterEach(() => {
  while (cleanups.length) cleanups.pop()!()
})

async function openMatchWithScene() {
  const plano = await criarTransporteDeEnsaio({ comRampa: true })
  // O código da criança pede o cenário: a prévia carrega o runtime COMPLETO do Avançado.
  const code = `SZGameKit3D.loadScene(${JSON.stringify(plano.assetId)});`
  expect(usesMoldaScene(code)).toBe(true)
  const individual = gameKit3DRuntimeForVariant(
    gameKit3DRuntimeVariant({ code } as Parameters<typeof gameKit3DRuntimeVariant>[0]),
  )
  const multiplayer = gameKit3DMultiplayerRuntimeFor(individual)
  if (multiplayer === null)
    throw new Error('A prévia Multiplayer não aceitou o runtime do Avançado com o cenário.')
  const carregar = (
      id: string,
      sinal: AbortSignal,
      ajustes?: Parameters<typeof carregarCena3DDoProjeto>[3],
    ) => carregarCena3DDoProjeto(id, plano.assets, sinal, ajustes),
    instalador = criarInstaladorDeCenas3D(carregar)
  const { resolverInicioDaCena } = await import('@sistemazero/molda-cenarios-motor/runtime')
  const anterior = Object.getOwnPropertyDescriptor(window, 'SZScene3D')
  Object.defineProperty(window, 'SZScene3D', {
    value: {
      carregar,
      instalar: instalador.instalar,
      instalado: instalador.instalado,
      inicio: resolverInicioDaCena,
    },
    configurable: true,
  })
  const holder: { port: Game3dAdvancedNativePresentation | null } = { port: null }
  Object.defineProperty(win, BOOTSTRAP, {
    value: Object.freeze({
      registerGameKit3D(presentation: Game3dAdvancedNativePresentation) {
        holder.port = presentation
      },
    }),
    configurable: true,
  })
  const { THREE, renderers } = makeFakeThree()
  new Function('THREE', 'window', multiplayer.replace(/^import \* as THREE from 'three';\n/, ''))(
    THREE,
    win,
  )
  const api = win.SZGameKit3D as Api
  cleanups.push(() => {
    api.disposeAll()
    instalador.descartar()
    Reflect.deleteProperty(win, BOOTSTRAP)
    if (anterior) Object.defineProperty(window, 'SZScene3D', anterior)
    else Reflect.deleteProperty(window, 'SZScene3D')
  })
  api.setup({ width: 640, height: 360, world: 80 })
  api.setEffects({ bloom: false, vignette: false })
  api.defineMold('heroi', { health: 3, speed: 4 }, () => {
    api.part({ shape: 'box', color: '#3355cc', w: 0.5, h: 1, d: 0.5, x: 0, y: 0.5, z: 0 })
  })
  // Uma caixa com gravidade, só do jogo da criança.
  api.defineMold('caixa', { health: 1, speed: 0 }, () => {
    api.part({ shape: 'box', color: '#cc5533', w: 0.5, h: 0.5, d: 0.5, x: 0, y: 0.25, z: 0 })
  })
  api.setPhysics('caixa', 'caixa')
  const carga = api.loadScene(plano.assetId)
  api.start()
  expect(await carga).toBe(true)
  for (let i = 0; i < 60 && !renderers[0]?.loop; i++)
    await new Promise((resolve) => setTimeout(resolve, 5))
  const renderer = renderers[0]!
  let now = 0
  const step = (frames: number) => {
    if (!renderer.loop) throw new Error('O loop do Avançado não foi ligado.')
    for (let i = 0; i < frames; i++) {
      now += 1000 / 60
      renderer.loop(now)
    }
  }
  step(1)
  api.setState('jogando')
  const port = holder.port
  if (!port) throw new Error('A porta da partida não foi entregue.')
  const cena = instalador.instalado(renderer.scene!)
  if (!cena) throw new Error('O cenário não foi instalado na cena do jogo.')
  return { api, port, step, cena }
}

test('MP-37: o Avançado com o cenário do Molda abre a partida: a pose confirmada vale sobre o cenário', async () => {
  const { api, port, step, cena } = await openMatchWithScene()
  // O chão do cenário num ponto da rampa do fixture, pelo MESMO `apoio` que o motor usa.
  const ground = cena.colisoes.apoio(0.37, 0.21, 0, 200, -200, 0.35)
  if (!ground) throw new Error('O cenário não tem chão no ponto medido.')
  // O personagem ligado à partida: a física local do cenário não o move.
  const hero = api.spawn('heroi', 0, 0, 0) as Entity
  const binding = port.bind(hero)
  binding.apply({ x: 0.37, y: ground.y + 3, z: 0.21, qx: 0, qy: 0, qz: 0, qw: 1 })
  step(30)
  expect(hero.mesh.position.y).toBeCloseTo(ground.y + 3 - 0.5, 9)
  // Uma caixa só da criança cai no chão do cenário (o jogo individual continua o mesmo).
  const local = api.spawn('caixa', 0.37, ground.y + 3, 0.21) as Entity
  step(180)
  expect(local.grounded).toBe(true)
  expect(Math.abs(local.mesh.position.y - ground.y)).toBeLessThan(0.05)
  binding.release()
})
