/**
 * A ponte do Mundo 3D (MP-38) num runtime real, em passos explícitos: réplicas, handles, mapa,
 * estado pessoal, efeitos, pausa, descarte, o jogo individual e o modelo atrasado. O kernel entra
 * em `world3dKernel.test.ts`.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { KernelEffect } from '@sistemazero/core/multiplayer'
import * as THREE from 'three'
import type { World3dPublishedMap } from '../../world-3d/multiplayerMap'
import {
  type AuthorizedEntityView,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { simulatorControls } from '../simulator/rulesControls'
import { touchEvents } from './__fixtures__/engineTouch'
import { WORLD_3D_APPEARANCE, WORLD_3D_TOOLS } from './__fixtures__/world3d/appearance'
import {
  createKitWindow,
  type KitWindow,
  type KitWindowOptions,
  photographWorld,
  settle,
} from './__fixtures__/world3d/kitWindow'
import { WORLD_3D_SOLO_SOURCE } from './__fixtures__/world3d/project'
import { compileWorld3dRules, WORLD_3D_REACTIONS } from './__fixtures__/world3d/rules'
import { engineTouchButtons } from './engineTouchInput'
import { WORLD_3D_PRESENTATION } from './world3dPresentation'
import { createWorld3dRuntimeBridge, type World3dRuntimeHost } from './world3dRuntimeBridge'

let compiled: Promise<{ rules: unknown; map: World3dPublishedMap }> | null = null
const opened: Array<{ window: KitWindow; bridge: World3dRuntimeHost | null }> = []

test('um tipo fora do catálogo não pode fingir ser uma entidade do mapa', async () => {
  const { bridge } = await world()
  expect(codeOf(() => bridge.createReplica(avatarView(900, false, { kind: 999 })))).toBe(
    'PRESENTATION_INVALID',
  )
  expect(bridge.findBoundEntity(900)).toBeNull()
})

test('as entidades já desenhadas pelo mundo não aceitam transformação diferente do mapa publicado', async () => {
  const { bridge, map, rules } = await world()
  const entity = map.initialState[0]!
  const definitions = (rules as { entities: readonly { id: string }[] }).entities
  const view: AuthorizedEntityView = {
    entityId: entity.entityId,
    ownerSlot: null,
    position: entity.position,
    rotation: entity.rotation,
    presentation: {
      kind: definitions.findIndex((item) => item.id === entity.definitionId),
      owned: false,
    },
  }
  const handle = bridge.createReplica(view)
  expect(codeOf(() => bridge.applyReplica(handle, { ...view, position: [1, 0, 0] }))).toBe(
    'STATE_INVALID',
  )
})

test('mudar a definição de uma réplica exige um handle novo', async () => {
  const { bridge } = await world()
  const view = avatarView(1, true)
  const handle = bridge.createReplica(view)
  expect(
    codeOf(() =>
      bridge.applyReplica(handle, { ...view, presentation: { ...view.presentation, kind: 1 } }),
    ),
  ).toBe('STATE_INVALID')
})

afterEach(() => {
  for (const { window, bridge } of opened.splice(0)) {
    bridge?.dispose()
    window.api.disposeAll()
  }
})

async function rulesAndMap() {
  compiled ??= (async () => {
    const kernel = await qualifiedKernel()
    const photo = await photographWorld()
    return compileWorld3dRules('cooperative', kernel.hash, photo)
  })()
  return compiled
}

async function world(options: KitWindowOptions & { load?: boolean } = {}) {
  const { rules, map } = await rulesAndMap()
  const window = createKitWindow(options)
  const entry: { window: KitWindow; bridge: World3dRuntimeHost | null } = { window, bridge: null }
  opened.push(entry)
  const bridge = createWorld3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    map,
    appearance: WORLD_3D_APPEARANCE,
    tools: WORLD_3D_TOOLS,
    reactions: WORLD_3D_REACTIONS,
    descriptor: WORLD_3D_PRESENTATION,
    controls: simulatorControls(rules),
    hud: window.hud,
  })
  entry.bridge = bridge
  const events: RuntimeLifecycleEvent[] = []
  bridge.subscribeLifecycle((event) => events.push(event))
  await window.run()
  if (options.load !== false) await window.loaded()
  await settle()
  return { window, bridge, rules, map, events }
}

function avatarView(
  entityId: number,
  owned: boolean,
  extra: Record<string, number | boolean> = {},
) {
  return {
    entityId,
    ownerSlot: owned ? 1 : 2,
    position: [entityId, 1, 0],
    rotation: [0, 0, 0, 1],
    presentation: { kind: 0, owned, 'field.vida': 3, 'field.estado': 0, ...extra },
  } as unknown as AuthorizedEntityView
}

function layerOf(window: KitWindow): THREE.Object3D {
  const found = window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')
  if (!found) throw new Error('sem camada')
  return found
}

const codeOf = (work: () => unknown) => {
  try {
    work()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'ok'
}

const effect = (kind: KernelEffect['kind'], value: unknown, entityId: number | null = null) =>
  ({
    effectId: `${kind}-${Math.random()}`,
    tick: 1,
    seatEpoch: null,
    recipient: null,
    kind,
    subjectId: null,
    entityId,
    value,
  }) as unknown as KernelEffect

describe('ponte do Mundo 3D · réplicas e handles', () => {
  test('o avatar entra na pose do kernel, na altura da cápsula, com os pés no fundo dela', async () => {
    const { window, bridge } = await world()
    bridge.createReplica(avatarView(1, true))
    const root = layerOf(window).children[0]!
    expect(root.position.toArray()).toEqual([1, 1, 0])
    const box = new THREE.Box3().setFromObject(root)
    // A cápsula das regras tem 1,8 m e o centro na pose: os pés ficam 0,9 m abaixo.
    expect(box.min.y).toBeCloseTo(0.1, 1)
    expect(box.max.y - box.min.y).toBeGreaterThan(1.6)
    expect(box.max.y - box.min.y).toBeLessThan(2)
  })

  test('as definições do mapa ganham handle e nenhum objeto', async () => {
    const { window, bridge, map } = await world()
    const before = layerOf(window).children.length
    const ground = map.initialState[0]!
    const handle = bridge.createReplica({
      entityId: ground.entityId,
      ownerSlot: null,
      position: [0, 0, 0],
      rotation: [0, 0, 0, 1],
      presentation: { kind: 5, owned: false },
    } as unknown as AuthorizedEntityView)
    expect(bridge.findBoundEntity(ground.entityId)).toBe(handle)
    expect(layerOf(window).children.length).toBe(before)
    bridge.removeReplica(handle)
    expect(bridge.findBoundEntity(ground.entityId)).toBeNull()
  })

  test('handle antigo, desconhecido e entidade já ligada são recusados; recriar dá handle novo', async () => {
    const { bridge } = await world()
    const first = bridge.createReplica(avatarView(1, true))
    expect(codeOf(() => bridge.createReplica(avatarView(1, true)))).toBe('ENTITY_ALREADY_BOUND')
    const bogus: LocalEntityHandle = {
      engineId: 'world-3d',
      localId: 999,
      generation: first.generation,
    }
    expect(codeOf(() => bridge.applyReplica(bogus, avatarView(1, true)))).toBe('UNKNOWN_HANDLE')
    bridge.clear()
    expect(codeOf(() => bridge.applyReplica(first, avatarView(1, true)))).toBe('STALE_HANDLE')
    const again = bridge.createReplica(avatarView(1, true))
    expect(again.localId).not.toBe(first.localId)
    expect(again.generation).toBe(first.generation + 1)
    expect(codeOf(() => bridge.removeReplica(first))).toBe('STALE_HANDLE')
  })

  test('quaternion nulo é recusado e nada fica registrado', async () => {
    const { window, bridge } = await world()
    const before = layerOf(window).children.length
    const bad = {
      ...avatarView(2, false),
      rotation: [0, 0, 0, 0],
    } as unknown as AuthorizedEntityView
    expect(codeOf(() => bridge.createReplica(bad))).toBe('STATE_INVALID')
    expect(bridge.findBoundEntity(2)).toBeNull()
    expect(layerOf(window).children.length).toBe(before)
  })

  test('estado, cor própria e vida que desce: só apresentação', async () => {
    const { window, bridge } = await world()
    const own = bridge.createReplica(avatarView(1, true))
    bridge.createReplica(avatarView(2, false))
    const colors = (root: THREE.Object3D) => {
      const found = new Set<string>()
      root.traverse((node) => {
        const material = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if (material?.color) found.add(material.color.getHexString())
      })
      return found
    }
    const [mine, other] = layerOf(window).children
    expect(colors(mine!).has('facc15')).toBe(true)
    expect(colors(other!).has('38bdf8')).toBe(true)
    bridge.applyReplica(own, avatarView(1, true, { 'field.estado': 1, 'field.vida': 2 }))
    expect(window.warnings.filter((warning) => warning.startsWith('erro'))).toEqual([])
  })
})

describe('ponte do Mundo 3D · estado pessoal', () => {
  test('C troca a câmera, Tab escolhe uma réplica e 1/2 trocam a ferramenta, só nesta tela', async () => {
    const { window, bridge } = await world()
    bridge.createReplica(avatarView(1, true))
    bridge.createReplica(avatarView(3, false))
    window.frame()
    window.key('KeyC', 'keydown')
    expect(bridge.personal().camera).toBe('topo')
    window.frame()
    window.frame()
    const camera = window.api.currentScene()!.camera
    expect(camera.position.y).toBeGreaterThan(15)
    window.key('Tab', 'keydown')
    expect(bridge.personal().selected).toBe(1)
    window.key('Tab', 'keydown')
    expect(bridge.personal().selected).toBe(3)
    const chosen = layerOf(window).children[1]!
    expect(
      chosen.children.some((child) => (child as THREE.Mesh).geometry?.type === 'RingGeometry'),
    ).toBe(true)
    window.key('Digit2', 'keydown')
    expect(bridge.personal().toolLabel).toBe('Bandeira')
    window.key('Digit9', 'keydown')
    expect(bridge.personal().tool).toBe(1)
    // Tirar a réplica escolhida desfaz a escolha.
    bridge.removeReplica(bridge.findBoundEntity(3)!)
    expect(bridge.personal().selected).toBeNull()
  })
})

describe('ponte do Mundo 3D · efeitos', () => {
  test('placar, objetivo, vez, fim e reação no texto do anfitrião; a volta ao começo treme só o dono', async () => {
    const { window, bridge } = await world()
    bridge.createReplica(avatarView(1, true))
    bridge.createReplica(avatarView(2, false))
    bridge.presentEffect(effect('score', 4))
    expect(window.hostHud()).toBe('Pontos: 4')
    bridge.presentEffect(effect('objective', 2))
    expect(window.hostHud()).toBe('Objetivo da família: 2')
    bridge.presentEffect(effect('turn', { kind: 'player-ref', slot: 3 }))
    expect(window.hostHud()).toBe('Vez do Jogador 3')
    bridge.presentEffect(effect('reaction', { kind: 'choice', id: 0 }))
    expect(window.hostHud()).toBe(WORLD_3D_REACTIONS[0])
    bridge.presentEffect(effect('result', { kind: 'player-ref', slot: 2 }))
    expect(window.hostHud()).toBe('Fim da partida: o Jogador 2 chegou primeiro')
    const shakes = window.shakes()
    bridge.presentEffect(effect('teleport', null, 2))
    expect(window.shakes()).toBe(shakes)
    bridge.presentEffect(effect('teleport', null, 1))
    expect(window.shakes()).toBe(shakes + 1)
  })
})

describe('ponte do Mundo 3D · toque (MP-38)', () => {
  test('o primeiro botão usa a ferramenta; o direcional, o pulo e os outros botões vão pelo teclado', async () => {
    const { rules, map } = await rulesAndMap()
    const window = createKitWindow()
    const touch = touchEvents(window.events)
    const entry: { window: KitWindow; bridge: World3dRuntimeHost | null } = { window, bridge: null }
    opened.push(entry)
    const controls = simulatorControls(rules)
    const bridge = createWorld3dRuntimeBridge({
      api: window.api,
      events: touch.events,
      rules,
      map,
      appearance: WORLD_3D_APPEARANCE,
      tools: WORLD_3D_TOOLS,
      reactions: WORLD_3D_REACTIONS,
      descriptor: WORLD_3D_PRESENTATION,
      controls,
      hud: window.hud,
    })
    entry.bridge = bridge
    await window.run()
    await window.loaded()
    await settle()
    const toolActions = new Set(WORLD_3D_TOOLS.map((tool) => tool.action))
    const others = controls.buttons.filter((action) => !toolActions.has(action))
    const tool = controls.buttons.some((action) => toolActions.has(action)) ? 1 : 0
    expect(tool).toBe(1)
    expect(touch.layout()).toEqual({
      movement: controls.movement !== null,
      jump: controls.movement !== null && controls.movement.arity > controls.movement.axes,
      buttons: engineTouchButtons(tool + Math.min(others.length, 4)),
    })
    const inputs: string[] = []
    bridge.subscribeInput((input) => inputs.push(input.action))
    touch.press('up')
    touch.release('up')
    expect(inputs).toEqual(['move', 'move'])
    // O primeiro botão usa a ferramenta escolhida (a Picareta), como a tecla E.
    touch.press('button', 0)
    touch.release('button', 0)
    expect(inputs.at(-1)).toBe('quebrar')
    for (let index = 1; index < touch.layout()!.buttons.length; index++) {
      touch.press('button', index)
      touch.release('button', index)
      expect(inputs.at(-1)).toBe(others[index - 1])
    }
    // Na pausa de quem hospeda, o toque não manda nada.
    window.api.pause()
    await settle()
    const count = inputs.length
    touch.press('left')
    touch.press('button', 0)
    expect(inputs).toHaveLength(count)
    window.api.resume()
    await settle()
    bridge.dispose()
    expect(touch.unsubscribed()).toBe(1)
  })

  test('no tablet, o joystick do jogo individual some enquanto a partida manda e volta depois', async () => {
    const { window, bridge } = await world({ coarse: true })
    const document = window.global('document') as Document
    const stick = document.querySelector('[aria-label="Controle de direção"]') as HTMLElement | null
    if (!stick) throw new Error('O mundo não desenhou o joystick do toque.')
    const jump = document.querySelector('button[aria-label="Pular"]')
    const parts = [stick, jump?.parentElement as HTMLElement]
    expect(parts.every(Boolean)).toBe(true)
    expect(window.api.isLocalPlayerSuspended()).toBe(true)
    expect(parts.every((part) => part.style.display === 'none')).toBe(true)
    bridge.dispose()
    expect(window.api.isLocalPlayerSuspended()).toBe(false)
    expect(parts.every((part) => part.style.display === '')).toBe(true)
  })
})

describe('ponte do Mundo 3D · ciclo de vida e o jogo individual', () => {
  test('pausa de quem hospeda: solta as teclas e vira stop; nada de entrada até retomar', async () => {
    const { window, bridge, events } = await world()
    const inputs: string[] = []
    bridge.subscribeInput((input) => inputs.push(input.action))
    window.key('KeyD', 'keydown')
    expect(inputs).toEqual(['move'])
    window.api.pause()
    await settle()
    expect(events).toEqual(['stop'])
    expect(inputs).toEqual(['move', 'move'])
    window.key('KeyE', 'keydown')
    window.key('KeyW', 'keydown')
    expect(inputs).toHaveLength(2)
    window.api.resume()
    await settle()
    window.key('KeyE', 'keydown')
    expect(inputs.at(-1)).toBe('quebrar')
  })

  test('o jogador da criança fica suspenso com a ponte e volta igual no descarte', async () => {
    const { window, bridge } = await world()
    expect(window.api.isLocalPlayerSuspended()).toBe(true)
    const z = window.api.playerPos('z')
    window.key('KeyW', 'keydown')
    for (let i = 0; i < 20; i++) window.frame()
    window.key('KeyW', 'keyup')
    expect(window.api.playerPos('z')).toBe(z)
    const listeners = window.listenerCount()
    bridge.dispose()
    bridge.dispose()
    expect(window.api.isLocalPlayerSuspended()).toBe(false)
    expect(window.listenerCount()).toBe(listeners - 4)
    expect(codeOf(() => bridge.personal() && bridge.createReplica(avatarView(1, true)))).toBe(
      'DETACHED',
    )
    // Sem a ponte, o jogo individual é o de sempre: a pessoa anda com o teclado do mundo.
    window.fire('keydown', { key: 'w', code: 'KeyW' })
    for (let i = 0; i < 20; i++) window.frame()
    window.fire('keyup', { key: 'w', code: 'KeyW' })
    expect(window.api.playerPos('z')).not.toBe(z)
    expect(window.soloFrames()).toBeGreaterThan(20)
  })

  test('o descarte do mundo descarta a ponte', async () => {
    const { window, bridge, events } = await world()
    window.api.disposeAll()
    await settle()
    expect(events).toContain('dispose')
    expect(codeOf(() => bridge.createReplica(avatarView(1, true)))).toBe('DETACHED')
  })

  test('modelo atrasado: o boneco aparece antes, o modelo chega depois, na mesma pose e altura', async () => {
    const { window, bridge } = await world({ holdModels: true, load: false })
    bridge.createReplica(avatarView(1, true))
    const root = layerOf(window).children[0]!
    const height = () => {
      const box = new THREE.Box3().setFromObject(root)
      return box.max.y - box.min.y
    }
    const rigHeight = height()
    expect(window.heldModels()).toBe(1)
    await window.releaseModels()
    await window.loaded()
    window.frame()
    window.frame()
    expect(root.position.toArray()).toEqual([1, 1, 0])
    const meshes: string[] = []
    root.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) meshes.push((node as THREE.Mesh).geometry.type)
    })
    // O modelo do Molda (um .glb) entrou no lugar das caixas do boneco.
    expect(meshes.some((type) => type !== 'BoxGeometry' && type !== 'CylinderGeometry')).toBe(true)
    expect(height()).toBeGreaterThan(1)
    expect(Math.abs(height() - rigHeight)).toBeLessThan(0.5)
  })
})

describe('ponte do Mundo 3D · achados da revisão', () => {
  async function bridgeWith(options: {
    map?: World3dPublishedMap
    source?: string
    holdModels?: boolean
  }) {
    const { rules, map } = await rulesAndMap()
    const window = createKitWindow({
      ...(options.source ? { source: options.source } : {}),
      ...(options.holdModels ? { holdModels: true } : {}),
    })
    const entry: { window: KitWindow; bridge: World3dRuntimeHost | null } = { window, bridge: null }
    opened.push(entry)
    const bridge = createWorld3dRuntimeBridge({
      api: window.api,
      events: window.events,
      rules,
      map: options.map ?? map,
      appearance: WORLD_3D_APPEARANCE,
      tools: WORLD_3D_TOOLS,
      descriptor: WORLD_3D_PRESENTATION,
      controls: simulatorControls(rules),
      hud: window.hud,
    })
    entry.bridge = bridge
    await window.run()
    await settle()
    return { window, bridge, map }
  }

  test('o mesmo terreno com uma árvore mudada de lugar é outro mundo; as réplicas de antes saem', async () => {
    const moved = WORLD_3D_SOLO_SOURCE.replace(
      'SZWorld3D.placeThing("arvores", -4, 6);',
      'SZWorld3D.placeThing("arvores", -4, 8);',
    )
    expect(moved).not.toBe(WORLD_3D_SOLO_SOURCE)
    const { window, bridge } = await bridgeWith({ source: moved, holdModels: true })
    // Enquanto o modelo não chega não há foto: a réplica aparece (a colisão é do kernel).
    const handle = bridge.createReplica(avatarView(1, true))
    expect(layerOf(window).children).toHaveLength(1)
    await window.releaseModels()
    await window.loaded()
    expect(codeOf(() => bridge.applyReplica(handle, avatarView(1, true)))).toBe('STATE_INVALID')
    expect(layerOf(window).children).toHaveLength(0)
    expect(bridge.findBoundEntity(1)).toBeNull()
  })

  test('um último dígito diferente no terreno (outro motor de JavaScript) não recusa a sala', async () => {
    const { map } = await rulesAndMap()
    const copy = JSON.parse(JSON.stringify(map)) as World3dPublishedMap & {
      assets: Array<{ heights?: number[] }>
      terrainCheck?: { heights: number[] }
    }
    // O chão em placas (lote D) confere pelas 65 x 65 amostras guardadas; a placa única, por ela.
    if (copy.terrainCheck)
      copy.terrainCheck.heights = copy.terrainCheck.heights.map((height) => height + 0.004)
    else copy.assets[0]!.heights = copy.assets[0]!.heights!.map((height) => height + 0.004)
    const { window, bridge } = await bridgeWith({ map: copy })
    await window.loaded()
    expect(codeOf(() => bridge.createReplica(avatarView(1, true)))).toBe('ok')
  })

  test('lote D: o chão em placas com outro morro (2 cm a mais) é outro mundo', async () => {
    const { map } = await rulesAndMap()
    const copy = JSON.parse(JSON.stringify(map)) as World3dPublishedMap & {
      terrainCheck?: { heights: number[] }
    }
    if (!copy.terrainCheck) throw new Error('o mundo da fixture tem chão em placas (lote D)')
    copy.terrainCheck.heights = copy.terrainCheck.heights.map((height, index) =>
      index === 2000 ? height + 0.02 : height,
    )
    const { window, bridge } = await bridgeWith({ map: copy })
    await window.loaded()
    expect(codeOf(() => bridge.createReplica(avatarView(1, true)))).toBe('STATE_INVALID')
  })

  test('Tab, andar e pular não fazem o navegador tirar o foco nem rolar a página', async () => {
    const { window } = await bridgeWith({})
    await window.loaded()
    for (const code of ['Tab', 'KeyW', 'ArrowLeft', 'Space']) {
      let prevented = 0
      window.fire('keydown', { code, key: code, preventDefault: () => prevented++ })
      window.fire('keyup', { code, key: code })
      expect({ code, prevented: prevented > 0 }).toEqual({ code, prevented: true })
    }
  })
})

describe('ponte do Mundo 3D · início pela notificação oficial', () => {
  test('o início não vale para um mundo descartado logo depois (o aviso da cena já estava na fila)', async () => {
    const window = createKitWindow()
    opened.push({ window, bridge: null })
    const started = window.run()
    window.api.disposeAll()
    await expect(started).rejects.toThrow('descartado')
  })
})

describe('ponte do Mundo 3D · teto dos corpos de avatar', () => {
  test('passado o teto, os próximos avatares usam o boneco; tirar um devolve a vaga do modelo', async () => {
    const window = createKitWindow()
    opened.push({ window, bridge: null })
    await window.run()
    await window.loaded()
    const scene = window.api.currentScene()
    if (!scene) throw new Error('sem cena')
    const layer = window.api.createPresentationLayer(scene)
    if (!layer) throw new Error('sem camada')
    const hasModel = (avatar: THREE.Object3D) => {
      let model = false
      avatar.traverse((node) => {
        if ((node as THREE.Mesh).geometry?.type === 'BufferGeometry') model = true
      })
      return model
    }
    const avatars = Array.from({ length: 40 }, () => layer.createAvatar() as THREE.Object3D)
    expect(avatars.filter(hasModel)).toHaveLength(32)
    expect(window.warnings.some((text) => text.includes('limite desta cena'))).toBe(true)
    layer.remove(avatars[0]!)
    expect(hasModel(layer.createAvatar() as THREE.Object3D)).toBe(true)
    expect(hasModel(layer.createAvatar() as THREE.Object3D)).toBe(false)
  })
})

describe('ponte do Mundo 3D · vínculo nativo (Etapa 3.4)', () => {
  /** A ponte nasce antes do mundo, como na prévia Multiplayer (a porta chega antes do `start`). */
  async function bridgeBeforeWorld(
    options: { source?: string; reportError?: (error: unknown) => void } = {},
  ) {
    const { rules, map } = await rulesAndMap()
    const window = createKitWindow(options.source ? { source: options.source } : {})
    const entry: { window: KitWindow; bridge: World3dRuntimeHost | null } = { window, bridge: null }
    opened.push(entry)
    const bridge = createWorld3dRuntimeBridge({
      api: window.api,
      events: window.events,
      rules,
      map,
      appearance: WORLD_3D_APPEARANCE,
      tools: WORLD_3D_TOOLS,
      reactions: WORLD_3D_REACTIONS,
      descriptor: WORLD_3D_PRESENTATION,
      controls: simulatorControls(rules),
      hud: window.hud,
      ...(options.reportError ? { reportError: options.reportError } : {}),
    })
    entry.bridge = bridge
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    return { window, bridge, events }
  }

  test('réplicas pedidas antes do mundo ficar pronto nascem nele, com os mesmos handles', async () => {
    const { window, bridge, events } = await bridgeBeforeWorld()
    const handle = bridge.createReplica(avatarView(1, true))
    expect(bridge.findBoundEntity(1)).toBe(handle)
    bridge.applyReplica(handle, { ...avatarView(1, true), position: [4, 1, -2] })
    // Mudar a definição antes do mundo também é recusado.
    expect(
      codeOf(() =>
        bridge.applyReplica(handle, {
          ...avatarView(1, true),
          presentation: { ...avatarView(1, true).presentation, kind: 1 },
        }),
      ),
    ).toBe('STATE_INVALID')
    await window.run()
    await window.loaded()
    await settle()
    expect(bridge.findBoundEntity(1)).toBe(handle)
    expect(layerOf(window).children[0]!.position.toArray()).toEqual([4, 1, -2])
    expect(window.api.isLocalPlayerSuspended()).toBe(true)
    expect(events).toEqual([])
    // Uma que esperava e saiu antes do mundo não nasce.
    const { window: other, bridge: second } = await bridgeBeforeWorld()
    const gone = second.createReplica(avatarView(2, false))
    second.removeReplica(gone)
    expect(second.findBoundEntity(2)).toBeNull()
    await other.run()
    await other.loaded()
    await settle()
    expect(layerOf(other).children).toHaveLength(0)
  })

  test('a parada pela partida segura a entrada; a pausa do runtime continua valendo depois', async () => {
    const { window, bridge, events } = await world()
    const inputs: string[] = []
    bridge.subscribeInput((input) => inputs.push(input.action))
    bridge.stop()
    expect(events).toEqual(['stop'])
    window.key('KeyD', 'keydown')
    expect(inputs).toEqual([])
    window.key('KeyD', 'keyup')
    window.api.pause()
    await settle()
    bridge.resume()
    window.key('KeyD', 'keydown')
    expect(inputs).toEqual([])
    window.key('KeyD', 'keyup')
    window.api.resume()
    await settle()
    window.key('KeyD', 'keydown')
    expect(inputs).toEqual(['move'])
  })

  test('a partida nova tira as réplicas e avisa; o mundo da criança não recomeça', async () => {
    const { window, bridge, events } = await world()
    const handle = bridge.createReplica(avatarView(1, true))
    const frames = window.soloFrames()
    bridge.restart()
    expect(events).toEqual(['restart'])
    expect(layerOf(window).children).toHaveLength(0)
    expect(codeOf(() => bridge.applyReplica(handle, avatarView(1, true)))).toBe('STALE_HANDLE')
    window.frame()
    expect(window.soloFrames()).toBeGreaterThan(frames)
    expect(window.api.isLocalPlayerSuspended()).toBe(true)
  })
})
