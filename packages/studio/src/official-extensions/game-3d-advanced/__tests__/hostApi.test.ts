import { afterEach, describe, expect, it } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import {
  type AnimationMixer,
  type BufferGeometry,
  Group,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three'
import { makeAnimatedGlb } from '../../__tests__/three3d/assetFixtures'
import fixture from '../../__tests__/three3d/molda-skinned.json'
import {
  GAME_3D_ADVANCED_HOST_API_KEYS,
  GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS,
  type Game3dAdvancedHostApi,
  type Game3dAdvancedLifecycleEvent,
  type Game3dAdvancedPresentationLayer,
  type Game3dAdvancedScene,
} from '../runtimeContract'
import { type KitApi, loadStartedKit, makeFakeThree, runtimeBody } from './kitHarness'

/**
 * APIs de quem HOSPEDA o Jogo 3D Avançado (MP-37): cena vigente, avisos do ciclo de vida, pausa e
 * recomeço de quem hospeda, camada de apresentação (instâncias de molde e primitivas fora dos
 * moldes vivos da criança), o caminho online da física e a câmera de quem hospeda.
 */

type Api = KitApi & Game3dAdvancedHostApi & { recycleAll(mold: string): void }
type Kit = Awaited<ReturnType<typeof loadStartedKit>> & { api: Api }

let open: Api | null = null
afterEach(() => {
  open?.disposeAll()
  open = null
  delete (window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D
})

const settle = async (rounds = 3) => {
  for (let i = 0; i < rounds; i++) await new Promise((done) => setTimeout(done, 0))
}

function heroMold(api: KitApi, color = '#ff0000') {
  api.defineMold('heroi', { health: 3, speed: 4 }, () => {
    api.part({ shape: 'box', color, w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
  })
  api.setPhysics('heroi', 'personagem')
}

async function startKit(recipe: (api: KitApi) => void = heroMold): Promise<Kit> {
  const kit = (await loadStartedKit((api) => api.runProject(() => recipe(api)))) as Kit
  open = kit.api
  return kit
}

function record(api: Api) {
  const events: Game3dAdvancedLifecycleEvent[] = []
  const stop = api.onLifecycle((event) => events.push(event))
  return { events, stop, types: () => events.map((event) => event.type) }
}

function layerOf(api: Api): Game3dAdvancedPresentationLayer {
  const scene = api.currentScene()
  if (!scene) throw new Error('sem cena')
  const layer = api.createPresentationLayer(scene)
  if (!layer) throw new Error('sem camada')
  return layer
}

function meshesOf(root: Object3D) {
  const out: Mesh<BufferGeometry, MeshStandardMaterial>[] = []
  root.traverse((node) => {
    if (node instanceof Mesh) out.push(node as Mesh<BufferGeometry, MeshStandardMaterial>)
  })
  return out
}

describe('SZGameKit3D — APIs de quem hospeda', () => {
  it('ficam fora da lista de blocos (não enumeráveis) e batem com o contrato', () => {
    const win = { addEventListener() {}, SZGameKit3D: undefined } as unknown as Record<
      string,
      unknown
    >
    new Function('THREE', 'window', runtimeBody)({}, win)
    const api = win.SZGameKit3D as Record<string, unknown>
    const own = Object.getOwnPropertyNames(api)
    for (const key of GAME_3D_ADVANCED_HOST_API_KEYS) {
      expect(own).toContain(key)
      expect(typeof api[key]).toBe('function')
      expect(Object.keys(api)).not.toContain(key)
    }
    expect(GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS).toBe(
      2 * MULTIPLAYER_LIMITS_V1.maxEntities + MULTIPLAYER_LIMITS_V1.maxColliders,
    )
  })

  it('a cena nasce com o mundo, muda a cada partida nova e nunca volta; avisos fora da chamada', async () => {
    let before: Game3dAdvancedScene | null | undefined
    let api!: Api
    const kit = (await loadStartedKit((kitApi) => {
      api = kitApi as Api
      before = api.currentScene()
      kitApi.runProject(() => heroMold(kitApi))
    })) as Kit
    open = kit.api
    expect(before).toBeNull()
    const first = api.currentScene()
    expect(first?.scene).toBeDefined()
    expect(Object.isFrozen(first)).toBe(true)

    const log = record(api)
    let inside = 0
    api.onLifecycle(() => inside++)
    expect(api.restart()).toBe(true)
    // O aviso sai numa microtarefa, nunca dentro de quem pediu.
    expect(inside).toBe(0)
    const second = api.currentScene()
    expect(second).not.toBe(first)
    expect(second?.scene).toBe(first?.scene)
    await settle()
    expect(log.types()).toEqual(['restart'])
    expect(log.events[0]?.scene).toBe(second)
    expect(api.state()).toBe('jogando')
    // A camada só nasce na cena vigente: a antiga é recusada.
    expect(api.createPresentationLayer(first as Game3dAdvancedScene)).toBeNull()

    // Recomeçar no meio da partida também é uma partida nova (os moldes são refeitos).
    expect(api.restart()).toBe(true)
    const third = api.currentScene()
    expect(third).not.toBe(second)
    // Uma receita nova com o mundo pronto também troca a cena.
    api.runProject(() => heroMold(api, '#00ff00'))
    expect(api.currentScene()).not.toBe(third)
    await settle()
    expect(log.types()).toEqual(['restart', 'restart', 'scene'])
    for (const old of [first, second, third]) expect(api.currentScene()).not.toBe(old)

    // Quem escuta e quebra não impede os outros; quem sai não recebe mais.
    const errors: unknown[] = []
    const originalError = console.error
    console.error = (...parts: unknown[]) => errors.push(parts)
    try {
      api.onLifecycle(() => {
        throw new Error('quebrei')
      })
      log.stop()
      const after = record(api)
      api.pause()
      await settle()
      expect(after.types()).toEqual(['pause'])
      expect(log.types()).toEqual(['restart', 'restart', 'scene'])
      expect(errors.length).toBe(1)
    } finally {
      console.error = originalError
    }
  })

  it('próxima fase não troca a cena nem fecha a camada', async () => {
    const { api, step } = await startKit()
    api.setState('jogando')
    const scene = api.currentScene()
    const layer = layerOf(api)
    const box = layer.createBox()
    api.nextLevel()
    step(2)
    expect(api.level()).toBe(2)
    expect(api.currentScene()).toBe(scene)
    expect(layer.alive()).toBe(true)
    expect(box?.parent?.name).toBe('sz-apresentacao')
  })

  it('a instância de molde fica fora dos moldes vivos e da física local (caminho online)', async () => {
    const { api, step } = await startKit()
    api.setState('jogando')
    const layer = layerOf(api)
    const hero = layer.createMold('heroi') as Object3D
    expect(hero).not.toBeNull()
    expect(layer.setPose(hero, 2, 5, -3, 0, 0, 0, 1)).toBe(true)
    // Um vivo do MESMO molde cai (física "personagem"); a instância apresentada fica onde o
    // kernel mandou, quadro após quadro.
    const kid = api.spawn('heroi', 0, 5, 0)
    step(40)
    expect(api.posOf(kid, 'y')).toBeLessThan(1)
    expect(hero.position.toArray()).toEqual([2, 5, -3])
    // A criança não alcança a instância: nem contagem, nem "Para cada", nem vizinho.
    expect(api.countAlive('heroi')).toBe(1)
    const seen: unknown[] = []
    api.forEachAlive('heroi', (e) => seen.push(e))
    expect(seen).toEqual([kid])
    expect(api.nearest('heroi', kid)).toBeNull()
    api.forEachNear(kid, 'heroi', 50, (other) => seen.push(other))
    expect(seen).toEqual([kid])
    // Recolher tudo da criança não mexe na camada.
    api.recycleAll('heroi')
    expect(hero.parent?.name).toBe('sz-apresentacao')
  })

  it('pose: quaternion unitário exato, não unitário normalizado, inválido recusado; escala só positiva', async () => {
    const { api } = await startKit()
    const layer = layerOf(api)
    const box = layer.createBox() as Object3D
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7)
    // Um quaternion de 32 bits (o do kernel) entra exato.
    const f32 = Float32Array.from([q.x, q.y, q.z, q.w])
    expect(layer.setPose(box, 1, 2, 3, f32[0]!, f32[1]!, f32[2]!, f32[3]!)).toBe(true)
    expect([...box.quaternion.toArray()]).toEqual([...f32])
    expect(layer.setPose(box, 0, 0, 0, 0, 0, 0, 2)).toBe(true)
    expect(box.quaternion.toArray()).toEqual([0, 0, 0, 1])
    expect(layer.setPose(box, 0, 0, 0, 1e300, 0, 0, 1e300)).toBe(true)
    expect(box.quaternion.x).toBeCloseTo(Math.SQRT1_2, 12)
    for (const bad of [
      [0, 0, 0, 0, 0, 0, 0],
      [Number.NaN, 0, 0, 0, 0, 0, 1],
      [0, 0, Number.POSITIVE_INFINITY, 0, 0, 0, 1],
    ]) {
      expect(
        layer.setPose(box, ...(bad as [number, number, number, number, number, number, number])),
      ).toBe(false)
    }
    expect(box.position.toArray()).toEqual([0, 0, 0])
    expect(box.quaternion.x).toBeCloseTo(Math.SQRT1_2, 12)
    expect(layer.setScaleXYZ(box, 2, 0.5, 300)).toBe(true)
    expect(box.scale.toArray()).toEqual([2, 0.5, 300])
    for (const bad of [
      [-1, 1, 1],
      [1, 0, 1],
      [1, 1, Number.NaN],
    ]) {
      expect(layer.setScaleXYZ(box, ...(bad as [number, number, number]))).toBe(false)
    }
    expect(box.scale.toArray()).toEqual([2, 0.5, 300])
  })

  it('caixa declarada do molde, cápsula pela altura total e cor só das primitivas', async () => {
    const { api } = await startKit()
    const layer = layerOf(api)
    expect(layer.moldBox('heroi')).toEqual({ min: [-0.5, 0, -0.5], max: [0.5, 2, 0.5] })
    expect(layer.moldBox('nao-existe')).toBeNull()
    const capsule = layer.createCapsule({ radius: 0.4, height: 1.8, color: '#123456' }) as Mesh
    capsule.geometry.computeBoundingBox()
    const size = capsule.geometry.boundingBox?.getSize(new Vector3()) as Vector3
    expect(size.y).toBeCloseTo(1.8, 6)
    expect(size.x).toBeCloseTo(0.8, 6)
    expect(layer.setColor(capsule, '#ff00ff')).toBe(true)
    expect((capsule.material as MeshStandardMaterial).color.getHexString()).toBe('ff00ff')
    const hero = layer.createMold('heroi') as Object3D
    expect(layer.setColor(hero, '#000000')).toBe(false)
    expect(meshesOf(hero)[0]?.material.color.getHexString()).toBe('ff0000')
  })

  it('recursos: a instância divide o molde e não descarta o que outro ainda usa', async () => {
    const { api } = await startKit()
    api.setState('jogando')
    const layer = layerOf(api)
    const a = layer.createMold('heroi') as Object3D
    const b = layer.createMold('heroi') as Object3D
    const kid = api.spawn('heroi', 0, 0, 0) as { mesh: Object3D }
    const material = meshesOf(a)[0]!.material
    const geometry = meshesOf(a)[0]!.geometry
    expect(meshesOf(b)[0]!.material).toBe(material)
    expect(meshesOf(kid.mesh)[0]!.material).toBe(material)
    let materialDisposals = 0
    let geometryDisposals = 0
    material.addEventListener('dispose', () => materialDisposals++)
    geometry.addEventListener('dispose', () => geometryDisposals++)
    expect(layer.remove(a)).toBe(true)
    expect(layer.remove(a)).toBe(false)
    // A criança redefine o molde: o material antigo fica enquanto uma instância e o vivo o usam.
    heroMold(api, '#0000ff')
    expect(materialDisposals).toBe(0)
    api.recycle(kid)
    expect(materialDisposals).toBe(0)
    expect(layer.remove(b)).toBe(true)
    expect(materialDisposals).toBe(1)
    expect(geometryDisposals).toBe(0)

    // Primitivas: geometria compartilhada com contagem de usos, material de cada uma.
    const c1 = layer.createCapsule({ radius: 0.5, height: 2 }) as Mesh
    const c2 = layer.createCapsule({ radius: 0.5, height: 2 }) as Mesh
    expect(c1.geometry).toBe(c2.geometry)
    expect(c1.material).not.toBe(c2.material)
    let capsuleGeometry = 0
    let c1Material = 0
    c1.geometry.addEventListener('dispose', () => capsuleGeometry++)
    ;(c1.material as MeshStandardMaterial).addEventListener('dispose', () => c1Material++)
    layer.remove(c1)
    expect([capsuleGeometry, c1Material]).toEqual([0, 1])
    layer.remove(c2)
    expect(capsuleGeometry).toBe(1)
  })

  it('teto por cena somando as camadas; recusa misturar camadas e ciclos', async () => {
    const { api } = await startKit()
    const scene = api.currentScene() as Game3dAdvancedScene
    const a = api.createPresentationLayer(scene, { budget: 2 }) as Game3dAdvancedPresentationLayer
    const b = api.createPresentationLayer(scene) as Game3dAdvancedPresentationLayer
    expect(a.budget).toBe(2)
    const root = a.createModel() as Object3D
    const part = a.createBox() as Object3D
    expect(a.createBox()).toBeNull()
    expect(a.add(root, part)).toBe(true)
    expect(a.add(part, root)).toBe(false)
    const foreign = b.createBox() as Object3D
    expect(a.add(root, foreign)).toBe(false)
    expect(a.remove(foreign)).toBe(false)
    // Tirar o modelo tira as peças nele e devolve as duas vagas.
    expect(a.remove(root)).toBe(true)
    expect(a.count()).toBe(0)
    let made = 1
    while (b.createBox()) made++
    expect(made).toBe(GAME_3D_ADVANCED_PRESENTATION_MAX_OBJECTS)
    expect(a.createBox()).toBeNull()
    b.dispose()
    expect(a.createBox()).not.toBeNull()
    expect(b.createBox()).toBeNull()
  })

  it('estado de apresentação toca a animação amarrada, sem rodar os ganchos de estado da criança', async () => {
    ;(window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D = {
      comossos: { kind: 'model3d', dataUrl: fixture.dataUrl, fileName: 'comossos.glb' },
    }
    let entered = 0
    const { api, step } = await startKit((kitApi) => {
      kitApi.defineMold('boneco', { health: 1, speed: 0 }, () => {
        kitApi.part({ shape: 'modelo', model: 'comossos', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
      })
      kitApi.setStateAnim('boneco', 'atingido', 'Acenar', false)
      kitApi.onEnterEntityState('boneco', 'atingido', () => entered++)
    })
    const layer = layerOf(api)
    const doll = layer.createMold('boneco') as Object3D
    expect(layer.setState(doll, 'atingido')).toBe(true)
    expect(layer.stateOf(doll)).toBe('atingido')
    expect(entered).toBe(0)
    const anim = (doll.userData as { szHosted: { anim: { mixer: AnimationMixer } } }).szHosted.anim
    const time = anim.mixer.time
    step(5)
    expect(anim.mixer.time).toBeGreaterThan(time)
    // Na pausa de quem hospeda a animação para.
    api.pause()
    const frozen = anim.mixer.time
    step(5)
    expect(anim.mixer.time).toBe(frozen)
  })

  it('um .glb que chega depois troca a reserva pelo modelo, sem mudar a caixa declarada', async () => {
    ;(window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D = {
      comossos: { kind: 'model3d', dataUrl: fixture.dataUrl, fileName: 'comossos.glb' },
    }
    const { api, step } = await startKit(() => {})
    // O molde nasce DEPOIS do start: o modelo ainda vai ser lido.
    api.defineMold('tarde', { health: 1, speed: 0 }, () => {
      api.part({ shape: 'modelo', model: 'comossos', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
    })
    const layer = layerOf(api)
    const box = layer.moldBox('tarde')
    const late = layer.createMold('tarde') as Object3D
    layer.setPose(late, 4, 0, 4, 0, 0, 0, 1)
    const reserve = late.children[0]
    expect(meshesOf(late)).toHaveLength(1)
    for (let i = 0; i < 60 && layer.moldBox('tarde') && meshesOf(late).length < 2; i++) {
      await settle(2)
      step(1)
    }
    expect(late.children[0]).not.toBe(reserve)
    expect(meshesOf(late).length).toBeGreaterThan(1)
    expect(late.position.toArray()).toEqual([4, 0, 4])
    expect(layer.moldBox('tarde')).toEqual(box)
  })

  it('pausa de quem hospeda: um aviso por mudança, teclas soltas, mundo parado, desenho seguindo', async () => {
    const { api, step, renderers } = await startKit()
    api.setState('jogando')
    let updates = 0
    api.onUpdate(() => updates++)
    await settle()
    const log = record(api)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    expect(api.keyDown('a')).toBe(true)
    expect(api.pause()).toBe(true)
    expect(api.pause()).toBe(false)
    expect(api.isPaused()).toBe(true)
    expect(api.keyDown('a')).toBe(false)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }))
    expect(api.keyDown('d')).toBe(false)
    const kid = api.spawn('heroi', 0, 5, 0)
    const renderer = renderers[0]
    if (!renderer) throw new Error('sem renderer')
    renderer.camera = null
    step(10)
    expect(updates).toBe(0)
    expect(api.posOf(kid, 'y')).toBe(5)
    // O desenho continua na pausa.
    expect(renderer.camera).not.toBeNull()
    expect(api.state()).toBe('jogando')
    expect(api.resume()).toBe(true)
    expect(api.resume()).toBe(false)
    step(10)
    expect(updates).toBeGreaterThan(0)
    expect(api.posOf(kid, 'y')).toBeLessThan(5)
    await settle()
    expect(log.types()).toEqual(['pause', 'resume'])
    // A pausa acaba com o descarte geral.
    api.pause()
    api.disposeAll()
    expect(api.isPaused()).toBe(false)
  })

  it('câmera de quem hospeda: segue a instância por cima do modo da criança e devolve a pose', async () => {
    const { api, step, renderers } = await startKit()
    api.setState('jogando')
    const layer = layerOf(api)
    const scene = api.currentScene() as Game3dAdvancedScene
    const hero = layer.createMold('heroi') as Object3D
    layer.setPose(hero, 10, 0, 10, 0, 0, 0, 1)
    step(1)
    const camera = renderers[0]?.camera
    if (!camera) throw new Error('sem câmera')
    const before = camera.position.clone()
    expect(api.hostFollowCamera(scene, hero, { distance: 6, height: 3 })).toBe(true)
    step(1)
    expect(camera.position.toArray()).toEqual([10, 3, 16])
    layer.setPose(hero, -10, 0, 0, 0, 0, 0, 1)
    step(1)
    expect(camera.position.toArray()).toEqual([-10, 3, 6])
    expect(api.releaseHostCamera(scene)).toBe(true)
    expect(camera.position.toArray()).toEqual(before.toArray())
    // Objeto de fora da camada, ou cena antiga: recusado.
    expect(api.hostFollowCamera(scene, camera, {})).toBe(false)
    api.hostFollowCamera(scene, hero, {})
    // Tirar o alvo solta a câmera sozinho.
    layer.remove(hero)
    step(1)
    expect(api.releaseHostCamera(scene)).toBe(false)
    api.restart()
    expect(api.hostFollowCamera(scene, hero, {})).toBe(false)
  })

  it('descarte: um aviso, cena nula, camada morta, geometrias liberadas', async () => {
    const { api } = await startKit()
    const scene = api.currentScene() as Game3dAdvancedScene
    const layer = layerOf(api)
    const capsule = layer.createCapsule() as Mesh
    const hero = layer.createMold('heroi') as Object3D
    let geometry = 0
    capsule.geometry.addEventListener('dispose', () => geometry++)
    const log = record(api)
    api.disposeAll()
    api.disposeAll()
    expect(api.currentScene()).toBeNull()
    expect(layer.alive()).toBe(false)
    expect(layer.createBox()).toBeNull()
    expect(hero.parent).toBeNull()
    expect(geometry).toBe(1)
    expect(api.createPresentationLayer(scene)).toBeNull()
    expect(api.restart()).toBe(false)
    await settle()
    expect(log.types()).toEqual(['dispose'])
    open = null
  })

  it('trocar a cena fecha as camadas da anterior e libera o que era delas', async () => {
    const { api } = await startKit()
    api.setState('jogando')
    const layer = layerOf(api)
    const hero = layer.createMold('heroi') as Object3D
    const capsule = layer.createCapsule() as Mesh
    let geometry = 0
    capsule.geometry.addEventListener('dispose', () => geometry++)
    api.restart()
    expect(layer.alive()).toBe(false)
    expect(hero.parent).toBeNull()
    expect(geometry).toBe(1)
    expect(layer.setPose(hero, 0, 0, 0, 0, 0, 0, 1)).toBe(false)
    const next = layerOf(api)
    expect(next.createMold('heroi')).not.toBeNull()
  })
})

describe('SZGameKit3D — APIs de quem hospeda · revisão', () => {
  it('partida nova: o custo de modelo das instâncias sai ANTES do orçamento zerar (os vivos novos da criança ficam contados)', async () => {
    ;(window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D = {
      comossos: { kind: 'model3d', dataUrl: fixture.dataUrl, fileName: 'comossos.glb' },
    }
    // Sonda do orçamento global de modelos (sem API pública), no padrão da sonda da grade.
    const anchor = '\nvar api = {'
    expect(runtimeBody.split(anchor)).toHaveLength(2)
    const body = runtimeBody.replace(
      anchor,
      `\nwindow.__szG3kCost = function () { return activeModelCost.meshes; };${anchor}`,
    )
    const kit = (await loadStartedKit(
      (kitApi) =>
        kitApi.runProject(() => {
          kitApi.defineMold('boneco', { health: 1, speed: 0 }, () => {
            kitApi.part({ shape: 'modelo', model: 'comossos', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
          })
          kitApi.onEnterState('jogando', () => {
            kitApi.spawn('boneco', 0, 0, 0)
          })
        }),
      { body },
    )) as Kit
    open = kit.api
    const cost = (window as unknown as { __szG3kCost: () => number }).__szG3kCost
    const api = kit.api
    api.setState('jogando')
    const one = cost()
    expect(one).toBeGreaterThan(0)
    layerOf(api).createMold('boneco')
    expect(cost()).toBe(2 * one)
    // Partida nova: a instância sai, o vivo antigo sai, o vivo novo da criança entra.
    expect(api.restart()).toBe(true)
    expect(api.countAlive('boneco')).toBe(1)
    expect(cost()).toBe(one)
  })

  it('recomeçar durante o carregamento é recusado (o fim do carregamento leva ao menu)', async () => {
    ;(window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D = {
      comossos: { kind: 'model3d', dataUrl: fixture.dataUrl, fileName: 'comossos.glb' },
    }
    const { THREE } = makeFakeThree()
    const win = window as unknown as Record<string, unknown>
    new Function('THREE', 'window', runtimeBody)(THREE, win)
    const api = win.SZGameKit3D as Api
    open = api
    api.runProject(() => {
      api.defineMold('boneco', { health: 1, speed: 0 }, () => {
        api.part({ shape: 'modelo', model: 'comossos', w: 1, h: 2, d: 1, x: 0, y: 1, z: 0 })
      })
    })
    api.start()
    // O mundo já existe (a cena nasceu), mas o começo espera o modelo.
    expect(api.state()).toBe('carregando')
    expect(api.currentScene()).not.toBeNull()
    expect(api.restart()).toBe(false)
    expect(api.state()).toBe('carregando')
    for (let i = 0; i < 100 && api.state() !== 'menu'; i++) await settle(1)
    expect(api.state()).toBe('menu')
    expect(api.restart()).toBe(true)
    expect(api.state()).toBe('jogando')
  })
})

describe('SZGameKit3D — APIs de quem hospeda · revisão independente', () => {
  it('descarte durante uma transição cancela os recomeços já enfileirados', async () => {
    let recipes = 0
    const { api } = await startKit((kit) => {
      recipes++
      heroMold(kit)
      kit.onEnterState('jogando', () => {
        kit.setState('menu')
        kit.setState('jogando')
        ;(kit as Api).disposeAll()
      })
    })
    const lifecycle = record(api)
    expect(api.restart()).toBe(true)
    expect(recipes).toBe(2)
    expect(api.currentScene()).toBeNull()
    api.setState('menu')
    api.setState('jogando')
    api.runProject(() => {
      recipes++
    })
    expect(recipes).toBe(2)
    await settle()
    expect(lifecycle.types().at(-1)).toBe('dispose')
    lifecycle.stop()
  })

  it('uma camada descartada não consulta moldes da cena seguinte', async () => {
    const { api } = await startKit()
    const old = layerOf(api)
    expect(old.moldBox('heroi')).not.toBeNull()
    expect(api.restart()).toBe(true)
    expect(layerOf(api).moldBox('heroi')).not.toBeNull()
    expect(old.moldBox('heroi')).toBeNull()
  })

  it('um clone que falha não para o laço nem gasta vaga da camada', async () => {
    ;(window as unknown as Record<string, unknown>).__SZGAME_ASSETS_3D = {
      simples: { kind: 'model3d', dataUrl: makeAnimatedGlb('simples') },
    }
    const { api, step } = await startKit(() => {})
    api.setState('jogando')
    api.defineMold('tarde', { health: 1, speed: 0 }, () => {
      api.part({ shape: 'modelo', model: 'simples', w: 1, h: 1, d: 1, x: 0, y: 0.5, z: 0 })
    })
    const layer = layerOf(api)
    const late = layer.createMold('tarde') as Object3D
    // O modelo chega ao molde (sem quadro nenhum: a instância ainda tem o clone de antes). Um vivo
    // de prova da criança mostra a chegada.
    let arrived = false
    for (let i = 0; i < 80 && !arrived; i++) {
      await settle(2)
      const probe = api.spawn('tarde', 0, 0, 0) as { mesh: Object3D }
      arrived = meshesOf(probe.mesh).some((mesh) => mesh.geometry.type !== 'BoxGeometry')
      api.recycle(probe)
    }
    expect(arrived).toBe(true)
    expect(meshesOf(late).every((mesh) => mesh.geometry.type === 'BoxGeometry')).toBe(true)
    const original = Group.prototype.clone
    Group.prototype.clone = () => {
      throw new Error('clone quebrado')
    }
    try {
      // O passo de quem hospeda tenta trocar o clone e falha: o quadro não pode explodir.
      for (let i = 0; i < 5; i++) expect(() => step(1)).not.toThrow()
      expect(late.parent?.name).toBe('sz-apresentacao')
      const used = layer.count()
      expect(layer.createMold('tarde')).toBeNull()
      expect(layer.count()).toBe(used)
    } finally {
      Group.prototype.clone = original
    }
    // Com o clone de volta, a instância recebe o modelo no quadro seguinte.
    step(1)
    expect(meshesOf(late).some((mesh) => mesh.geometry.type !== 'BoxGeometry')).toBe(true)
  })

  it('a pausa de quem hospeda também segura os botões das telas da criança', async () => {
    const { api } = await startKit()
    expect(api.state()).toBe('menu')
    const stages = document.querySelectorAll('#szg3k-stage')
    const play = stages[stages.length - 1]!.querySelector<HTMLButtonElement>(
      '[data-szg3k-screen="menu"] button',
    )
    expect(play).not.toBeNull()
    api.pause()
    play!.click()
    expect(api.state()).toBe('menu')
    api.resume()
    play!.click()
    expect(api.state()).toBe('jogando')
  })

  it('soltar a câmera devolve a pose sem o tremor que quem hospeda aplicou', async () => {
    const { api, step, renderers } = await startKit()
    api.setState('jogando')
    // A câmera da criança fica parada: segue um objeto que saiu do jogo.
    const kid = api.spawn('heroi', 3, 0, 3)
    api.cameraFollow(kid, 6, 3)
    step(3)
    api.recycle(kid)
    step(2)
    const camera = renderers[0]!.camera!
    const resting = camera.position.toArray()
    const scene = api.currentScene() as Game3dAdvancedScene
    const layer = layerOf(api)
    const hero = layer.createMold('heroi') as Object3D
    api.cameraShake(2, 10)
    expect(api.hostFollowCamera(scene, hero, {})).toBe(true)
    step(3)
    expect(api.releaseHostCamera(scene)).toBe(true)
    step(2)
    expect(camera.position.toArray()).toEqual(resting)
  })
})
