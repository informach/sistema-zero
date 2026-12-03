import { afterEach, describe, expect, it } from 'bun:test'
import type { Object3D } from 'three'
import * as RealTHREE from 'three'
import { MULTIPLAYER_PRESENTATION_MAX_OBJECTS } from '../../multiplayer/presentationLimits'
import { world3DRuntimeForVariant } from '../runtime'
import {
  WORLD_3D_HOST_API_KEYS,
  WORLD_3D_MAP_SAMPLES,
  WORLD_3D_PRESENTATION_MAX_OBJECTS,
  type World3dHostApi,
  type World3dLifecycleEvent,
} from '../runtimeContract'
import {
  type FakeRenderer,
  loadStartedWorld,
  makeFakeThree,
  pressKey,
  releaseKey,
  runtimeBody,
  type WorldApi,
} from './kitHarness'

/**
 * As APIs de quem HOSPEDA o Mundo 3D (MP-38): cena vigente, avisos, pausa separada da criança,
 * jogador da criança suspenso, camada de apresentação, câmera própria e o mapa de colisão do
 * mundo publicado. Tudo no runtime real (THREE de verdade, só o renderizador é falso).
 */

type Api = WorldApi &
  World3dHostApi & {
    restart(): void
    coinsRing(x: number, z: number, r: number, n: number): void
    coinCount(): number
    startTimer(seconds: number): void
    timeLeft(): number
    scatter(n: number, kind: string): void
    placeThing(kind: string, x: number, z: number, deg?: number): void
  }

const loaded: Api[] = []
afterEach(() => {
  for (const api of loaded.splice(0)) api.disposeAll()
})

async function world(beforeStart?: (api: Api) => void) {
  const out = await loadStartedWorld((api) => beforeStart?.(api as Api))
  const api = out.api as Api
  loaded.push(api)
  return { ...out, api }
}

function events(api: Api): World3dLifecycleEvent[] {
  const list: World3dLifecycleEvent[] = []
  api.onLifecycle((event) => list.push(event))
  return list
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

function sceneOf(api: Api) {
  const token = api.currentScene()
  if (!token) throw new Error('sem cena vigente')
  return token
}

function layerOf(api: Api, budget?: number) {
  const layer = api.createPresentationLayer(sceneOf(api), budget ? { budget } : undefined)
  if (!layer) throw new Error('sem camada')
  return layer
}

describe('Mundo 3D — chaves de quem hospeda', () => {
  it('o anel de seleção respeita e devolve o orçamento da camada', async () => {
    const { api } = await world()
    const layer = layerOf(api, 2)
    const root = layer.createModel()
    const other = layer.createBox()
    if (!root || !other) throw new Error('Missing presentation objects')
    expect(layer.setSelected(root, true)).toBe(false)
    layer.remove(other)
    expect(layer.setSelected(root, true)).toBe(true)
    expect(layer.count()).toBe(2)
    expect(layer.setSelected(root, false)).toBe(true)
    expect(layer.count()).toBe(1)
    layer.remove(root)
    expect(layer.count()).toBe(0)
  })

  it('uma foto nova reflete mudanças individuais feitas depois do carregamento', async () => {
    const { api } = await world((a) => a.terrain(0, 6))
    const before = api.exportCollisionMap()
    if (!before.ok) throw new Error(before.code)
    api.terrain(18, 4)
    const after = api.exportCollisionMap()
    if (!after.ok) throw new Error(after.code)
    expect(after.map.terrain.heights).not.toEqual(before.map.terrain.heights)
  })

  it('o mundo publicado fica imutável na partida e volta a aceitar edição no jogo individual', async () => {
    const { api } = await world((a) => a.terrain(0, 6))
    const token = sceneOf(api)
    api.suspendLocalPlayer(token)
    const before = api.exportCollisionMap()
    if (!before.ok) throw new Error(before.code)
    const height = api.groundHeight(10, 10)
    api.terrain(18, 4)
    api.placeThing('arvores', 10, 10)
    expect(api.groundHeight(10, 10)).toBe(height)
    expect(api.exportCollisionMap()).toEqual(before)
    api.restoreLocalPlayer(token)
    api.terrain(18, 4)
    expect(api.groundHeight(10, 10)).not.toBe(height)
  })

  it('as chaves existem, não são enumeráveis e a API da criança não muda', async () => {
    const { api } = await world()
    for (const key of WORLD_3D_HOST_API_KEYS) {
      expect(typeof (api as unknown as Record<string, unknown>)[key]).toBe('function')
      expect(Object.keys(api)).not.toContain(key)
    }
    expect(Object.keys(api)).not.toContain('exportCollisionMap')
  })
})

describe('Mundo 3D — fim do mundo (estado terminal)', () => {
  it('depois do descarte, uma execução nova do projeto não roda', async () => {
    const { api } = await world()
    api.disposeAll()
    let ran = 0
    ;(api as unknown as { runProject(fn: () => void): void }).runProject(() => {
      ran++
    })
    expect(ran).toBe(0)
  })

  it('um "Jogar de novo" a caminho não refaz o mundo descartado', async () => {
    const { api } = await world((a) => {
      a.person('#f97316', 'bone')
      a.hudText('top-left', 'Floresta')
    })
    const warnings: string[] = []
    const original = console.warn
    console.warn = (...parts: unknown[]) => warnings.push(parts.map(String).join(' '))
    try {
      // O recomeço das regras é adiado (pausa agora, recomeça no próximo giro).
      api.restart()
      api.disposeAll()
      await tick()
      await tick()
    } finally {
      console.warn = original
    }
    expect(warnings.filter((text) => text.includes('recomeçar'))).toEqual([])
    // Nada do mundo voltou à página depois do descarte.
    expect(document.querySelectorAll('#szw3d-stage')).toHaveLength(0)
  })

  it('o aviso de descarte é o último: nada sai depois dele', async () => {
    const { api } = await world()
    const seen = events(api)
    api.pause()
    api.disposeAll()
    api.resume()
    api.restart()
    await tick()
    await tick()
    expect(seen.map((event) => event.type)).toEqual(['pause', 'dispose'])
  })
})

describe('Mundo 3D — cena vigente e avisos', () => {
  it('a cena nasce no start, fica no reinício leve e vira null no descarte', async () => {
    const { THREE, renderers } = makeFakeThree()
    const win = globalThis.window as unknown as { SZWorld3D?: Api }
    new Function('THREE', 'window', runtimeBody)(THREE, win)
    const api = win.SZWorld3D as Api
    loaded.push(api)
    const seen = events(api)
    expect(api.currentScene()).toBeNull()
    api.setup({ style: 'floresta', world: 120 })
    api.start()
    for (let i = 0; i < 80 && !(renderers[0] as FakeRenderer | undefined)?.loop; i++) await tick()
    const first = sceneOf(api)
    expect(Object.isFrozen(first)).toBe(true)
    expect(first.scene).toBeInstanceOf(RealTHREE.Scene)
    await tick()
    expect(seen.map((event) => event.type)).toEqual(['scene'])
    api.restart()
    await tick()
    expect(api.currentScene()).toBe(first)
    expect(seen.map((event) => event.type)).toEqual(['scene', 'restart'])
    api.disposeAll()
    expect(api.currentScene()).toBeNull()
    await tick()
    expect(seen.map((event) => event.type)).toEqual(['scene', 'restart', 'dispose'])
    expect(seen[2]?.scene).toBeNull()
  })

  it('um erro de quem escuta não impede os outros', async () => {
    const { api } = await world()
    const original = console.error
    const errors: unknown[] = []
    console.error = (...args: unknown[]) => errors.push(args)
    try {
      const after: string[] = []
      api.onLifecycle(() => {
        throw new Error('quebrei')
      })
      api.onLifecycle((event) => after.push(event.type))
      api.pause()
      await tick()
      expect(after).toEqual(['pause'])
      expect(errors).toHaveLength(1)
    } finally {
      console.error = original
    }
  })
})

describe('Mundo 3D — pausa de quem hospeda', () => {
  it('congela o jogador, as regras e o teclado; o desenho continua', async () => {
    const { api, step, renderers } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(0, 0, 0)
    })
    api.startTimer(30)
    step(3)
    const seen = events(api)
    const timeBefore = api.timeLeft()
    const zBefore = api.playerPos('z')
    expect(api.pause()).toBe(true)
    expect(api.pause()).toBe(false)
    expect(api.isPaused()).toBe(true)
    pressKey('w', 'KeyW')
    let renders = 0
    const renderer = renderers[0] as FakeRenderer
    const originalRender = renderer.render
    renderer.render = (...args) => {
      renders++
      originalRender(...args)
    }
    step(20)
    expect(api.playerPos('z')).toBe(zBefore)
    expect(api.timeLeft()).toBe(timeBefore)
    expect(api.keyDown('w')).toBe(false)
    expect(renders).toBeGreaterThan(0)
    releaseKey('w', 'KeyW')
    expect(api.resume()).toBe(true)
    pressKey('w', 'KeyW')
    step(40)
    releaseKey('w', 'KeyW')
    expect(api.playerPos('z')).not.toBe(zBefore)
    expect(api.timeLeft()).toBeLessThan(timeBefore)
    await tick()
    expect(seen.map((event) => event.type)).toEqual(['pause', 'resume'])
  })

  it('o "Jogar de novo" espera a retomada sem perder o pedido', async () => {
    const { api, step } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(0, 0, 0)
    })
    const spawn = api.playerPos('z')
    pressKey('w', 'KeyW')
    step(15)
    releaseKey('w', 'KeyW')
    const moved = api.playerPos('z')
    expect(moved).not.toBe(spawn)
    api.pause()
    api.restart()
    await tick()
    step(5)
    expect(api.playerPos('z')).toBe(moved)
    api.resume()
    expect(api.playerPos('z')).toBe(spawn)
    // A partida da criança segue viva depois (a pausa do recomeço não ficou presa).
    pressKey('w', 'KeyW')
    step(15)
    releaseKey('w', 'KeyW')
    expect(api.playerPos('z')).not.toBe(spawn)
  })
})

describe('Mundo 3D — jogador da criança suspenso', () => {
  it('a pessoa some e não anda; as moedas ficam; volta igual ao soltar', async () => {
    const { api, step } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(0, 0, 0)
      a.coinsRing(0, 4, 2, 6)
    })
    const token = sceneOf(api)
    const scene = token.scene
    const person = scene.children.find(
      (child) => child.type === 'Group' && child.visible && child.position.z === api.playerPos('z'),
    )
    expect(api.suspendLocalPlayer(token)).toBe(true)
    expect(api.isLocalPlayerSuspended()).toBe(true)
    const zBefore = api.playerPos('z')
    pressKey('w', 'KeyW')
    step(40)
    releaseKey('w', 'KeyW')
    expect(api.playerPos('z')).toBe(zBefore)
    expect(api.coinCount()).toBe(0)
    expect(person?.visible).toBe(false)
    // O reinício leve não devolve o jogador à tela.
    api.restart()
    await tick()
    step(2)
    expect(person?.visible).toBe(false)
    expect(api.restoreLocalPlayer(token)).toBe(true)
    expect(api.isLocalPlayerSuspended()).toBe(false)
    expect(person?.visible).toBe(true)
    pressKey('w', 'KeyW')
    step(40)
    releaseKey('w', 'KeyW')
    expect(api.playerPos('z')).not.toBe(zBefore)
  })

  it('o piscar de quem se machucou não devolve a pessoa suspensa à tela', async () => {
    const { api, step } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(0, 0, 0)
    })
    const rules = api as unknown as { setLife(n: number): void; hurt(n: number): void }
    rules.setLife(3)
    const token = sceneOf(api)
    const person = token.scene.children.find(
      (child) => child.type === 'Group' && child.visible && child.position.z === api.playerPos('z'),
    )
    expect(person).toBeDefined()
    api.suspendLocalPlayer(token)
    rules.hurt(1)
    for (let i = 0; i < 30; i++) {
      step(1)
      expect(person?.visible).toBe(false)
    }
  })

  it('uma cena antiga não suspende nada', async () => {
    const { api } = await world((a) => a.person('#f97316', 'bone'))
    const fake = Object.freeze({ ...sceneOf(api), serial: 999 })
    expect(api.suspendLocalPlayer(fake)).toBe(false)
    expect(api.isLocalPlayerSuspended()).toBe(false)
  })
})

describe('Mundo 3D — camada de apresentação', () => {
  it('cria avatar e primitivas fora do mundo da criança, com pose validada', async () => {
    const { api, step } = await world((a) => a.person('#f97316', 'bone'))
    const layer = layerOf(api)
    const avatar = layer.createAvatar({ color: '#22c55e' }) as Object3D
    const box = layer.createBox({ color: '#ef4444' }) as Object3D
    const capsule = layer.createCapsule({ radius: 0.4, height: 1.8 }) as Object3D
    expect(layer.count()).toBe(3)
    expect(avatar.parent?.name).toBe('sz-apresentacao')
    expect(layer.setPose(avatar, 1, 2, 3, 0, 0, 0, 1)).toBe(true)
    expect(avatar.position.toArray()).toEqual([1, 2, 3])
    expect([...avatar.quaternion.toArray()]).toEqual([0, 0, 0, 1])
    // Normaliza o quaternion fora de escala; recusa nulo e não finito.
    expect(layer.setPose(box, 0, 0, 0, 0, 2, 0, 0)).toBe(true)
    expect([...box.quaternion.toArray()]).toEqual([0, 1, 0, 0])
    expect(layer.setPose(box, 5, 5, 5, 0, 0, 0, 0)).toBe(false)
    expect(layer.setPose(box, Number.NaN, 0, 0, 0, 0, 0, 1)).toBe(false)
    expect(box.position.toArray()).toEqual([0, 0, 0])
    expect(layer.setScaleXYZ(capsule, 1, 2, 3)).toBe(true)
    expect(layer.setScaleXYZ(capsule, -1, 2, 3)).toBe(false)
    expect(capsule.scale.toArray()).toEqual([1, 2, 3])
    expect(layer.setColor(avatar, '#0000ff')).toBe(true)
    expect(layer.setState(avatar, 'pulando')).toBe(true)
    expect(layer.stateOf(avatar)).toBe('pulando')
    // Na altura pedida (a do colisor das regras): o boneco natural tem 1,7 m.
    const tall = layer.createAvatar({ height: 3.4 }) as Object3D
    const size = new RealTHREE.Box3().setFromObject(tall).getSize(new RealTHREE.Vector3())
    const plain = new RealTHREE.Box3().setFromObject(avatar).getSize(new RealTHREE.Vector3())
    expect(size.y / plain.y).toBeCloseTo(2, 5)
    expect(layer.burst(0, 1, 0)).toBe(true)
    step(5)
  })

  it('o avatar não bloqueia a pessoa da criança (fora dos colisores)', async () => {
    const { api, step } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(0, 0, 0)
    })
    const layer = layerOf(api)
    for (let i = 1; i <= 6; i++) {
      const wall = layer.createBox() as Object3D
      layer.setPose(wall, 0, 0, i, 0, 0, 0, 1)
      layer.setScaleXYZ(wall, 6, 4, 1)
    }
    pressKey('w', 'KeyW')
    step(60)
    releaseKey('w', 'KeyW')
    expect(Math.abs(api.playerPos('z'))).toBeGreaterThan(6)
  })

  it('um grupo junta peças da mesma camada; tirar o grupo devolve todas as vagas', async () => {
    const { api, step } = await world()
    const layer = layerOf(api)
    const other = layerOf(api)
    const root = layer.createModel() as Object3D
    const avatar = layer.createAvatar() as Object3D
    const hat = layer.createBox() as Object3D
    const foreign = other.createBox() as Object3D
    expect(layer.add(root, avatar)).toBe(true)
    expect(layer.add(avatar, hat)).toBe(true)
    expect(layer.add(hat, root)).toBe(false)
    expect(layer.add(root, foreign)).toBe(false)
    expect(avatar.parent).toBe(root)
    // O avatar anda pelo grupo: a animação lê a posição no mundo.
    for (let i = 0; i < 20; i++) {
      layer.setPose(root, 0, 0, i * 0.4, 0, 0, 0, 1)
      step(1)
    }
    const swinging: Object3D[] = []
    avatar.traverse((node) => {
      if (node !== avatar && node.rotation.x !== 0) swinging.push(node)
    })
    expect(swinging.length).toBeGreaterThan(0)
    expect(layer.count()).toBe(3)
    expect(layer.remove(root)).toBe(true)
    expect(layer.count()).toBe(0)
    expect(other.count()).toBe(1)
  })

  it('o teto comum dos motores 3D vale somando as camadas e a remoção devolve a vaga', async () => {
    // O orçamento de apresentação v1 (128 raízes + 128 marcadores + 512 formas), o mesmo do
    // Jogo 3D e do 3D Avançado.
    expect(WORLD_3D_PRESENTATION_MAX_OBJECTS).toBe(MULTIPLAYER_PRESENTATION_MAX_OBJECTS)
    expect(WORLD_3D_PRESENTATION_MAX_OBJECTS).toBe(768)
    const { api } = await world()
    const first = layerOf(api, 700)
    const second = layerOf(api)
    const made: Object3D[] = []
    for (let i = 0; i < 700; i++) made.push(first.createBox() as Object3D)
    expect(first.createBox()).toBeNull()
    for (let i = 0; i < WORLD_3D_PRESENTATION_MAX_OBJECTS - 700; i++)
      expect(second.createSphere()).not.toBeNull()
    expect(second.createSphere()).toBeNull()
    expect(first.count() + second.count()).toBe(WORLD_3D_PRESENTATION_MAX_OBJECTS)
    expect(first.remove(made[0] as Object3D)).toBe(true)
    expect(first.remove(made[0] as Object3D)).toBe(false)
    expect(second.createSphere()).not.toBeNull()
  })

  it('geometria compartilhada só é descartada quando ninguém mais usa', async () => {
    let disposed = 0
    class SpyBox extends RealTHREE.BoxGeometry {
      override dispose() {
        disposed++
        super.dispose()
      }
    }
    const out = await loadStartedWorld(undefined, { BoxGeometry: SpyBox })
    const api = out.api as Api
    loaded.push(api)
    const before = disposed
    const layer = layerOf(api)
    const a = layer.createBox() as Object3D
    const b = layer.createBox() as Object3D
    layer.remove(a)
    expect(disposed).toBe(before)
    layer.remove(b)
    expect(disposed).toBe(before + 1)
  })

  it('a seleção é um anel local que sai sem deixar recurso', async () => {
    const { api } = await world()
    const layer = layerOf(api)
    const box = layer.createBox() as Object3D
    expect(layer.setSelected(box, true)).toBe(true)
    expect(layer.isSelected(box)).toBe(true)
    expect(box.children).toHaveLength(1)
    expect(layer.setSelected(box, false)).toBe(true)
    expect(layer.isSelected(box)).toBe(false)
    expect(box.children).toHaveLength(0)
    expect(layer.count()).toBe(1)
  })

  it('a camada morre com a cena e uma camada morta não cria nada', async () => {
    const { api } = await world()
    const layer = layerOf(api)
    const box = layer.createBox() as Object3D
    api.disposeAll()
    expect(layer.alive()).toBe(false)
    expect(layer.createBox()).toBeNull()
    expect(layer.setPose(box, 1, 1, 1, 0, 0, 0, 1)).toBe(false)
  })
})

describe('Mundo 3D — câmera de quem hospeda', () => {
  it('segue o avatar nos três modos e devolve a pose ao soltar', async () => {
    const { api, step } = await world()
    const token = sceneOf(api)
    const layer = layerOf(api)
    const avatar = layer.createAvatar() as Object3D
    layer.setPose(avatar, 30, 0, -20, 0, 0, 0, 1)
    step(3)
    const camera = token.camera
    const before = camera.position.clone()
    expect(api.hostFollowCamera(token, avatar)).toBe(true)
    step(2)
    expect(camera.position.distanceTo(new RealTHREE.Vector3(30, 0, -20))).toBeLessThan(8)
    // "seguir" fica atrás do avatar (frente +z): z menor que o do avatar.
    expect(camera.position.z).toBeLessThan(-20)
    expect(api.hostFollowCamera(token, avatar, { mode: 'topo' })).toBe(true)
    step(2)
    expect(camera.position.y).toBeGreaterThan(15)
    expect(api.releaseHostCamera(token)).toBe(true)
    expect(camera.position.distanceTo(before)).toBeLessThan(1)
  })

  it('remover o alvo solta a câmera', async () => {
    const { api, step } = await world()
    const token = sceneOf(api)
    const layer = layerOf(api)
    const avatar = layer.createAvatar() as Object3D
    api.hostFollowCamera(token, avatar)
    step(2)
    layer.remove(avatar)
    step(2)
    expect(api.releaseHostCamera(token)).toBe(false)
  })
})

describe('Mundo 3D — mapa de colisão do mundo publicado', () => {
  it('a foto sai depois do carregamento, com o terreno 65 x 65 e os colisores', async () => {
    const { api } = await world((a) => {
      a.scatter(40, 'arvores')
      a.flatten(0, 0, 10)
    })
    const result = api.exportCollisionMap()
    if (!result.ok) throw new Error(result.code)
    const map = result.map
    expect(Object.isFrozen(map)).toBe(true)
    expect(map.terrain.rows).toBe(WORLD_3D_MAP_SAMPLES)
    expect(map.terrain.columns).toBe(WORLD_3D_MAP_SAMPLES)
    expect(map.terrain.heights).toHaveLength(WORLD_3D_MAP_SAMPLES * WORLD_3D_MAP_SAMPLES)
    expect(map.worldSize).toBe(120)
    expect(map.bounds.maxX).toBe(58.5)
    expect(map.colliders.length).toBeGreaterThan(0)
    expect(map.scene).toBeNull()
    for (const h of map.terrain.heights) expect(Math.round(h * 100) / 100).toBe(h)
  })

  it('o mesmo mundo dá a mesma foto; o que muda no jogo não entra', async () => {
    const build = (a: Api) => {
      a.scatter(30, 'arvores')
      a.flatten(5, 5, 8)
    }
    const first = await world(build)
    const firstMap = first.api.exportCollisionMap()
    first.api.placeThing('pedra', 10, 10)
    first.api.flatten(-20, -20, 12)
    expect(first.api.exportCollisionMap()).toEqual(firstMap)
    first.api.disposeAll()
    const second = await world(build)
    expect(second.api.exportCollisionMap()).toEqual(firstMap)
  })

  it('antes do mundo pronto e depois do descarte não há foto', async () => {
    const { THREE } = makeFakeThree()
    const win = globalThis.window as unknown as { SZWorld3D?: Api }
    new Function('THREE', 'window', runtimeBody)(THREE, win)
    const api = win.SZWorld3D as Api
    loaded.push(api)
    expect(api.exportCollisionMap()).toEqual({ ok: false, code: 'MAP_NOT_READY' })
    api.disposeAll()
    expect(api.exportCollisionMap()).toEqual({ ok: false, code: 'MAP_NOT_READY' })
  })
})

describe('Mundo 3D — achados da revisão (jogador suspenso)', () => {
  type Car = { car(o: { style: string; color: string }): void }
  function personGroupOf(api: Api) {
    const scene = sceneOf(api).scene
    return scene.children.filter(
      (child) =>
        child.type === 'Group' &&
        child.name !== 'sz-apresentacao' &&
        Math.abs(child.position.x - api.playerPos('x')) < 1e-6 &&
        Math.abs(child.position.z - api.playerPos('z')) < 1e-6,
    )
  }

  it('um corpo refeito no meio da partida (modelo que chegou, chapéu novo) continua escondido', async () => {
    const { api } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(5, 5, 0)
    })
    const token = sceneOf(api)
    api.suspendLocalPlayer(token)
    // O mesmo caminho do modelo do Molda que chega depois: o personagem é refeito.
    api.person('#22c55e', 'palha')
    const rebuilt = personGroupOf(api)
    expect(rebuilt).toHaveLength(1)
    expect(rebuilt[0]?.visible).toBe(false)
    api.restoreLocalPlayer(token)
    // A volta é pelo estado ATUAL: o corpo novo aparece.
    expect(personGroupOf(api)[0]?.visible).toBe(true)
  })

  it('o segredo do foguete não refaz o carro escondido', async () => {
    const { api } = await world((a) =>
      (a as unknown as Car).car({ style: 'jipe', color: '#2b6cb0' }),
    )
    const scene = sceneOf(api).scene
    api.suspendLocalPlayer(sceneOf(api))
    const groupsBefore = scene.children.filter((child) => child.type === 'Group')
    const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
    for (const code of [...konami, 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']) {
      const key = code.startsWith('Key') ? code.slice(3).toLowerCase() : code
      pressKey(key, code)
      releaseKey(key, code)
    }
    // Nenhum carro novo (o foguete refaria o grupo do carro) e nada voltou à tela.
    const groupsAfter = scene.children.filter((child) => child.type === 'Group')
    expect(groupsAfter).toEqual(groupsBefore)
  })

  it('soltar depois de um piscar devolve a pessoa visível', async () => {
    const { api, step } = await world((a) => {
      a.person('#f97316', 'bone')
      a.personPlace(5, 5, 0)
    })
    const rules = api as unknown as { setLife(n: number): void; hurt(n: number): void }
    rules.setLife(3)
    const person = personGroupOf(api)[0]
    rules.hurt(1)
    // Suspende no meio do piscar, na fase apagada.
    for (let i = 0; i < 30 && person?.visible; i++) step(1)
    expect(person?.visible).toBe(false)
    const token = sceneOf(api)
    api.suspendLocalPlayer(token)
    step(90)
    api.restoreLocalPlayer(token)
    expect(person?.visible).toBe(true)
  })

  it('a capa do jogo individual (Começar o passeio) sai quando a partida compartilhada começa', async () => {
    const { api } = await world((a) => a.person('#f97316', 'bone'))
    const splash = document.querySelector('.szw3d-splash')
    expect(splash?.classList.contains('szw3d-hidden')).toBe(false)
    api.suspendLocalPlayer(sceneOf(api))
    expect(splash?.classList.contains('szw3d-hidden')).toBe(true)
  })

  it('a suspensão conta quem segura: só o último a soltar devolve o jogador', async () => {
    const { api } = await world((a) => a.person('#f97316', 'bone'))
    const token = sceneOf(api)
    expect(api.suspendLocalPlayer(token)).toBe(true)
    expect(api.suspendLocalPlayer(token)).toBe(true)
    expect(api.restoreLocalPlayer(token)).toBe(true)
    expect(api.isLocalPlayerSuspended()).toBe(true)
    expect(api.restoreLocalPlayer(token)).toBe(true)
    expect(api.isLocalPlayerSuspended()).toBe(false)
    expect(api.restoreLocalPlayer(token)).toBe(false)
  })

  it('a aba Investigar conta como jogado só o quadro que andou (pausa de quem hospeda)', () => {
    expect(world3DRuntimeForVariant('investigar')).toContain(
      'if (!_paused && !_hostPaused) _szJogados++',
    )
  })
})

describe('Mundo 3D — achados da segunda revisão', () => {
  it('desligar os efeitos descarta o compositor que já existia (mesma configuração gráfica)', async () => {
    let created = 0
    let disposed = 0
    class SpyTarget extends RealTHREE.WebGLRenderTarget {
      constructor(...args: ConstructorParameters<typeof RealTHREE.WebGLRenderTarget>) {
        super(...args)
        created++
      }
      override dispose() {
        disposed++
        super.dispose()
      }
    }
    const out = await loadStartedWorld(undefined, { WebGLRenderTarget: SpyTarget })
    const api = out.api as Api & { setEffects(on: string): void }
    loaded.push(api)
    out.step(5)
    expect(created).toBeGreaterThan(0)
    const before = disposed
    api.setEffects('desligados')
    expect(disposed).toBeGreaterThan(before)
    const createdOff = created
    out.step(5)
    // Sem efeitos, nenhum compositor novo nasce.
    expect(created).toBe(createdOff)
  })

  it('mesmo se soltar a cena falhar, o descarte avisa "dispose" e a pausa acaba de vez', async () => {
    const { api, step } = await world()
    const token = sceneOf(api)
    const layer = layerOf(api)
    const avatar = layer.createAvatar() as Object3D
    api.hostFollowCamera(token, avatar)
    step(3)
    api.pause()
    const seen = events(api)
    // Uma falha ao devolver a câmera (soltar a cena) no meio do descarte.
    token.camera.position.copy = () => {
      throw new Error('falhei ao devolver a câmera')
    }
    api.disposeAll()
    expect(api.resume()).toBe(false)
    await tick()
    expect(seen.map((event) => event.type)).toEqual(['pause', 'dispose'])
    expect(api.currentScene()).toBeNull()
  })
})
