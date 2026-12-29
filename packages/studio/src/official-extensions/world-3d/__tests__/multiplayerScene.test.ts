/**
 * O Mundo 3D com o cenário do Molda na variante Multiplayer COMPLETA (MP-38, 29/12/2026): o runtime
 * REAL (texto composto, `three` de verdade, `WebGLRenderer` falso) com o módulo das cenas na janela,
 * como o documento da partida o instala. A criança pede o cenário; o motor o abre pelo `SZScene3D`,
 * entrega a porta nativa, a foto do mundo diz `scene: 'molda'` (o mapa publicado é o do cenário) e a
 * pose confirmada do personagem vale sobre o cenário (a física local do cenário não a move).
 */
import { afterEach, expect, test } from 'bun:test'
import { resolverInicioDaCena } from '@sistemazero/molda-cenarios-motor/runtime'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { world3DMultiplayerRuntimeForVariant } from '../multiplayerRuntime'
import type {
  World3dHostApi,
  World3dNativePresentation,
  World3dPersonToken,
} from '../runtimeContract'
import { loadStartedWorld, type WorldApi } from './kitHarness'

type Api = Omit<WorldApi, 'person'> &
  World3dHostApi & {
    person(color: string, hat: string): World3dPersonToken | undefined
    loadScene(id: string): Promise<boolean>
  }

const BOOTSTRAP = '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'
const win = globalThis.window as unknown as Record<string, unknown>
let open: Api | null = null

afterEach(() => {
  open?.disposeAll()
  open = null
  Reflect.deleteProperty(win, BOOTSTRAP)
  Reflect.deleteProperty(win, 'SZScene3D')
})

test('a variante Multiplayer completa abre o cenário pelo SZScene3D, entrega a porta e segura a pose', async () => {
  const fonte = await criarTransporteDeEnsaio({ comRelevo: true, comRampa: true })
  Object.defineProperty(win, 'SZScene3D', {
    value: {
      carregar: (
        id: string,
        sinal: AbortSignal,
        ajustes?: Parameters<typeof carregarCena3DDoProjeto>[3],
      ) => carregarCena3DDoProjeto(id, fonte.assets, sinal, ajustes),
      inicio: resolverInicioDaCena,
    },
    configurable: true,
  })
  const holder: { port: World3dNativePresentation | null } = { port: null }
  Object.defineProperty(win, BOOTSTRAP, {
    value: Object.freeze({
      registerWorld3D(presentation: World3dNativePresentation) {
        holder.port = presentation
      },
    }),
    configurable: true,
  })
  let token: World3dPersonToken | undefined
  let asked: Promise<boolean> | undefined
  const body = world3DMultiplayerRuntimeForVariant('').replace(
    /^import \* as THREE from 'three';\n/,
    '',
  )
  const world = await loadStartedWorld(
    (raw) => {
      const api = raw as Api
      token = api.person('#f97316', 'bone')
      asked = api.loadScene(fonte.assetId)
    },
    {},
    undefined,
    body,
  )
  const api = world.api as Api
  open = api
  expect(await asked).toBe(true)
  const port = holder.port
  if (!port) throw new Error('A porta não foi entregue.')
  if (!token) throw new Error('O personagem não devolveu o valor da execução.')
  world.step(2)
  const photo = api.exportCollisionMap()
  if (!photo.ok) throw new Error(`O mundo não ficou pronto: ${photo.code}`)
  expect(photo.map.scene).toBe('molda')
  const scene = api.currentScene()
  if (!scene) throw new Error('sem cena')
  expect(api.suspendLocalPlayer(scene)).toBe(true)
  const binding = port.bind(token)
  port.present(
    () => binding.apply({ x: 4, y: 3, z: -2, qx: 0, qy: 0, qz: 0, qw: 1 }),
    (error) => {
      throw error
    },
  )
  world.step(20)
  // A pose confirmada vale sobre o cenário: nem o chão nem as paredes do cenário a movem.
  expect(api.playerPos('x')).toBeCloseTo(4, 6)
  expect(api.playerPos('z')).toBeCloseTo(-2, 6)
}, 60_000)
