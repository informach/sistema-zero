/**
 * Mundo 3D com o kernel qualificado, o compilador real e a sala local da MP-32 (MP-38).
 *
 * Cada tela roda o runtime REAL do Mundo 3D com o mesmo mundo da criança; o mapa publicado (a foto
 * desse mundo) entra nas regras pelo `withWorld3dMap`. O kernel decide; as telas mostram o kernel
 * tick a tick. O que se confere aqui é cena e transformação (o Chromium confere pixels).
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerSlot, PublicState } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { isWorld3dMapDefinition } from '../../world-3d/multiplayerMap'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { encodeParticipantState, PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { simulatorControls } from '../simulator/rulesControls'
import { NETWORK_PRESETS } from '../simulator/types'
import { WORLD_3D_APPEARANCE, WORLD_3D_TOOLS } from './__fixtures__/world3d/appearance'
import {
  createKitWindow,
  type KitWindow,
  photographWorld,
  settle,
} from './__fixtures__/world3d/kitWindow'
import { WORLD_3D_LANDMARKS, WORLD_3D_SOLO_SOURCE } from './__fixtures__/world3d/project'
import {
  openWorld3dAdapterRoom,
  openWorld3dRoom,
  publicHash,
  SLOTS,
  type World3dRoom,
  type World3dRoomOptions,
} from './__fixtures__/world3d/room'
import {
  compileWorld3dRules,
  groundAt,
  WORLD_3D_LAYOUT,
  WORLD_3D_REACTIONS,
  type World3dRulesVariant,
} from './__fixtures__/world3d/rules'
import { WORLD_3D_PRESENTATION } from './world3dPresentation'
import { createWorld3dRuntimeBridge } from './world3dRuntimeBridge'

let photo: Promise<World3dCollisionMapExport> | null = null
const compiled = new Map<string, ReturnType<typeof compileWorld3dRules>>()

async function setup(variant: World3dRulesVariant) {
  const kernel = await qualifiedKernel()
  photo ??= photographWorld()
  const exported = await photo
  if (!compiled.has(variant))
    compiled.set(variant, compileWorld3dRules(variant, kernel.hash, exported))
  const result = await compiled.get(variant)!
  return { kernel, exported, ...result }
}

async function open(
  variant: World3dRulesVariant = 'cooperative',
  options: Partial<World3dRoomOptions> & { adapter?: boolean } = {},
): Promise<World3dRoom> {
  const { kernel, rules, map } = await setup(variant)
  const { adapter = true, ...rest } = options
  return (adapter ? openWorld3dAdapterRoom : openWorld3dRoom)({
    rules,
    map,
    kernel,
    windows: () => createKitWindow(),
    ...rest,
  })
}

async function loadedAll(match: World3dRoom, slots: readonly PlayerSlot[] = SLOTS) {
  for (const slot of slots) await match.seat(slot).window.loaded()
  await settle()
}

function group(match: World3dRoom, slot: PlayerSlot): THREE.Object3D {
  const found = match.seat(slot).window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')
  if (!found) throw new Error(`A tela ${slot} não tem camada de apresentação.`)
  return found
}

const round = (value: number) => Math.round(value * 1e7) / 1e7
const poseKey = (position: readonly number[], rotation: readonly number[]) =>
  JSON.stringify([...position, ...rotation].map(round))

function screenPoses(match: World3dRoom, slot: PlayerSlot): string[] {
  return group(match, slot)
    .children.map((root) => poseKey(root.position.toArray(), root.quaternion.toArray()))
    .sort()
}

/** O que a tela deve mostrar: o confirmado da vaga e a previsão por cima, sem o mapa. */
function kernelPoses(match: World3dRoom, slot: PlayerSlot): string[] {
  const current = match.seat(slot).view.current()
  const confirmed = current.confirmed
  if (!confirmed) throw new Error(`A vaga ${slot} ainda não tem estado.`)
  const predicted = new Map((current.render?.entities ?? []).map((e) => [e.entityId, e]))
  return confirmed.publicState.entities
    .filter((entity) => !isWorld3dMapDefinition(entity.definitionId))
    .map((entity) => {
      const own = predicted.get(entity.entityId)
      return own && own.generation === entity.generation
        ? poseKey(own.position, own.rotation)
        : poseKey(entity.position, entity.rotation)
    })
    .sort()
}

function expectScreensMatchKernel(match: World3dRoom) {
  for (const slot of SLOTS)
    expect({ slot, poses: screenPoses(match, slot) }).toEqual({
      slot,
      poses: kernelPoses(match, slot),
    })
}

async function hashes(match: World3dRoom) {
  return new Set(await Promise.all(SLOTS.map((slot) => publicHash(match.state(slot).publicState))))
}

const codeOf = (work: () => unknown) => {
  try {
    work()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'ok'
}

/** O que muda de um estado público para o outro (as entidades com outra pose ou outros campos). */
function changedIds(before: PublicState, after: PublicState): number[] {
  const old = new Map(before.entities.map((entity) => [entity.entityId, JSON.stringify(entity)]))
  const ids = new Set<number>()
  for (const entity of after.entities)
    if (old.get(entity.entityId) !== JSON.stringify(entity)) ids.add(entity.entityId)
  for (const id of old.keys())
    if (!after.entities.some((entity) => entity.entityId === id)) ids.add(id)
  return [...ids].sort((a, b) => a - b)
}

describe('Mundo 3D · mapa publicado no kernel', () => {
  test('o terreno segura os avatares e a árvore do mundo segura quem anda para ela', async () => {
    const { exported } = await setup('cooperative')
    const match = await open('cooperative', { adapter: false })
    try {
      await match.room.step(30)
      for (const slot of SLOTS) {
        const at = match.entity(1, slot)!.position
        const floor = groundAt(exported, at[0], at[2])
        // A cápsula de 1,8 m fica com o centro 0,9 m acima do chão (o terreno não deixa cair).
        expect(at[1]).toBeGreaterThan(floor + 0.75)
        expect(at[1]).toBeLessThan(floor + 1.1)
      }
      // O avatar 1 anda para a árvore (frente na tela = z negativo; a árvore fica em z = +6).
      const [treeX, treeZ] = WORLD_3D_LANDMARKS.tree
      expect(match.entity(1, 1)!.position[0]).toBe(treeX)
      for (let tick = 0; tick < 90; tick++) {
        match.move(1, [0, 1, 0])
        await match.room.step()
      }
      const z = match.entity(1, 1)!.position[2]
      expect(z).toBeGreaterThan(treeZ - 3)
      expect(z).toBeLessThan(treeZ - 0.5)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('as paredes dos limites seguram o avatar dentro do mundo', async () => {
    const { map } = await setup('cooperative')
    const match = await open('cooperative', { adapter: false })
    try {
      for (let tick = 0; tick < 600; tick++) {
        match.move(4, [1, 0, 0])
        await match.room.step()
      }
      const x = match.entity(1, 4)!.position[0]
      expect(x).toBeGreaterThan(map.bounds.maxX - 3)
      expect(x).toBeLessThanOrEqual(map.bounds.maxX)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('o mapa não viaja no estado: os deltas da partida são só das entidades das regras', async () => {
    const { rules, map } = await setup('cooperative')
    const match = await open('cooperative', { adapter: false })
    try {
      await match.room.step(2)
      const mapIds = new Set(map.initialState.map((instance) => instance.entityId))
      let before = match.state(1).publicState
      let largest = 0
      for (let tick = 0; tick < 40; tick++) {
        match.move(1, [1, 0, 0])
        match.move(2, [0, -1, 0])
        if (tick === 10) match.action(3, 'bandeira')
        await match.room.step()
        const after = match.state(1).publicState
        const changed = changedIds(before, after)
        for (const id of changed) expect(mapIds.has(id)).toBe(false)
        const delta = after.entities.filter((entity) => changed.includes(entity.entityId))
        largest = Math.max(largest, JSON.stringify(delta).length)
        before = after
      }
      // O estado inteiro (com as entidades do mapa paradas) é uma fração das regras com o mapa,
      // e o que muda por tick é ainda menor: o mundo publicado não é retransmitido.
      const stateBytes = JSON.stringify(match.state(1).publicState).length
      const rulesBytes = JSON.stringify(rules).length
      expect(stateBytes * 4).toBeLessThan(rulesBytes)
      expect(largest).toBeGreaterThan(0)
      expect(largest).toBeLessThan(4 * 1024)
    } finally {
      await match.close()
    }
  }, 60_000)
})

describe('Mundo 3D · adaptador fino com o kernel qualificado', () => {
  test('teclado da janela 1 move só o avatar 1; as quatro telas mostram o kernel tick a tick', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const before = match.entity(1, 2)!.position
      match.seat(1).window.key('KeyD', 'keydown')
      for (let tick = 0; tick < 12; tick++) {
        await match.step()
        expectScreensMatchKernel(match)
      }
      match.seat(1).window.key('KeyD', 'keyup')
      match.seat(1).window.key('Space', 'keydown')
      await match.step(6)
      expect(match.entity(1, 1)!.position[0]).toBeGreaterThan(WORLD_3D_LAYOUT.avatars[1][0] + 0.5)
      expect([match.entity(1, 2)!.position[0], match.entity(1, 2)!.position[2]]).toEqual([
        before[0],
        before[2],
      ])
      expect(await hashes(match)).toHaveProperty('size', 1)
      // O mapa não vira objeto: só as entidades das regras estão na camada.
      for (const slot of SLOTS) {
        const ruleEntities = match
          .state(slot)
          .publicState.entities.filter((e) => !isWorld3dMapDefinition(e.definitionId))
        expect(group(match, slot).children).toHaveLength(ruleEntities.length)
      }
    } finally {
      await match.close()
    }
  }, 60_000)

  test('o jogador da criança fica suspenso; a câmera segue o próprio avatar', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      for (const slot of SLOTS) {
        const window = match.seat(slot).window
        expect(window.api.isLocalPlayerSuspended()).toBe(true)
        const solo = window.api.playerPos('z')
        window.key('KeyW', 'keydown')
        await match.step(5)
        window.key('KeyW', 'keyup')
        expect(window.api.playerPos('z')).toBe(solo)
        const camera = window.api.currentScene()!.camera
        const own = match.entity(slot, slot)!.position
        const flat = Math.hypot(camera.position.x - own[0], camera.position.z - own[2])
        expect(flat).toBeLessThan(8)
      }
      // O jogo individual continua rodando por baixo (o "A cada quadro" da criança).
      expect(match.seat(1).window.soloFrames()).toBeGreaterThan(0)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('chunk atrasado: o modelo da pessoa chega em tempos diferentes e o kernel não muda', async () => {
    const windows = new Map<PlayerSlot, KitWindow>([
      [1, createKitWindow()],
      [2, createKitWindow({ holdModels: true })],
      [3, createKitWindow({ holdModels: true })],
      [4, createKitWindow()],
    ])
    const match = await open('cooperative', { windows: (slot) => windows.get(slot)! })
    try {
      await loadedAll(match, [1, 4])
      // Andar para a árvore com as telas 2 e 3 ainda carregando: a árvore segura do mesmo jeito.
      match.seat(1).window.key('KeyS', 'keydown')
      for (let tick = 0; tick < 70; tick++) {
        await match.step()
        if (tick === 20) {
          await windows.get(2)!.releaseModels()
          await windows.get(2)!.loaded()
        }
        expect(await hashes(match)).toHaveProperty('size', 1)
        expectScreensMatchKernel(match)
      }
      expect(match.entity(1, 1)!.position[2]).toBeLessThan(WORLD_3D_LANDMARKS.tree[1] - 0.5)
      // A tela 3 nunca recebeu o modelo, não fotografou o mundo e mostra as mesmas poses.
      expect(windows.get(3)!.heldModels()).toBeGreaterThan(0)
      expect(windows.get(3)!.api.exportCollisionMap().ok).toBe(false)
      expect(windows.get(2)!.api.exportCollisionMap().ok).toBe(true)
    } finally {
      await match.close()
    }
  }, 90_000)

  test('coleta concorrente: um aceite, o objetivo compartilhado sobe uma vez em todas as telas', async () => {
    const match = await open('cooperative', { adapter: true })
    try {
      await loadedAll(match)
      await match.step(2)
      const crystal = WORLD_3D_LAYOUT.crystals[0]!.id
      // O avatar 1 vai até o cristal (o kernel confere a distância).
      for (let tick = 0; tick < 40; tick++) {
        const me = match.entity(1, 1)!.position
        const target = match.entity(1, crystal)!.position
        const dx = target[0] - me[0]
        const dz = target[2] - me[2]
        if (Math.hypot(dx, dz) < 0.8) break
        match.move(1, [
          Math.sign(dx) * Math.min(1, Math.abs(dx)),
          Math.sign(dz) * Math.min(1, Math.abs(dz)),
          0,
        ])
        await match.step()
      }
      match.move(1, [0, 0, 0])
      await match.step()
      const values = [crystal, 0, 1, 0]
      const first = match.action(1, 'coletar', values, crystal)
      const second = match.action(1, 'coletar', values, crystal)
      await match.step(4)
      const states = [match.actionState(1, first), match.actionState(1, second)]
      expect(states.filter((state) => state === 'accepted')).toHaveLength(1)
      for (const slot of SLOTS) {
        expect(match.entity(slot, crystal)).toBeNull()
        expect(match.seat(slot).bridge.findBoundEntity(crystal)).toBeNull()
        expect(match.state(slot).publicState.objectives).toEqual([
          { objectiveId: 'cristais', progress: 1, target: 3, completed: false },
        ])
      }
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('estado pessoal: câmera, escolha e ferramenta não mudam o estado comum nem mandam nada', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const window = match.seat(1).window
      const commands = match.room.stats().queues.commands
      const hash = await publicHash(match.state(2).publicState)
      window.key('KeyC', 'keydown')
      window.key('Tab', 'keydown')
      window.key('Digit2', 'keydown')
      const personal = match.seat(1).bridge.personal()
      expect(personal.camera).toBe('topo')
      expect(personal.selected).not.toBeNull()
      expect(personal.toolLabel).toBe(WORLD_3D_TOOLS[1]!.label)
      expect(match.room.stats().queues.commands).toBe(commands)
      expect(await publicHash(match.state(2).publicState)).toBe(hash)
      // A escolha é um anel só nesta tela.
      const chosen = match.seat(1).bridge.personal().selected!
      for (const slot of [2, 3, 4] as const)
        expect(match.seat(slot).bridge.personal().selected).toBeNull()
      expect(chosen).toBeGreaterThan(0)
      // A câmera de cima continua seguindo o próprio avatar.
      await match.step(4)
      const camera = window.api.currentScene()!.camera
      expect(camera.position.y - match.entity(1, 1)!.position[1]).toBeGreaterThan(15)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('ferramentas: a picareta tira a pedra perto e a bandeira finca até o teto das regras', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(2)
      const stone = WORLD_3D_LAYOUT.stones[0]!
      // O avatar 2 já está perto da pedra 30 (x -2, z -5); anda um pouco até ela.
      for (let tick = 0; tick < 40; tick++) {
        const me = match.entity(1, 2)!.position
        const at = match.entity(1, stone.id)!.position
        if (Math.hypot(at[0] - me[0], at[2] - me[2]) < 1.8) break
        match.move(2, [Math.sign(at[0] - me[0]) * 0.5, Math.sign(at[2] - me[2]), 0])
        await match.step()
      }
      match.move(2, [0, 0, 0])
      await match.step()
      const window = match.seat(2).window
      window.key('Digit1', 'keydown')
      window.key('KeyE', 'keydown')
      await match.step(3)
      for (const slot of SLOTS) expect(match.entity(slot, stone.id)).toBeNull()
      window.key('Digit2', 'keydown')
      for (let flag = 0; flag < 8; flag++) {
        window.key('KeyE', 'keydown')
        await match.step(2)
      }
      const flags = match
        .state(3)
        .publicState.entities.filter((entity) => entity.definitionId === 'flag')
      expect(flags).toHaveLength(6)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('acerto instantâneo com o rewind do kernel; sem vida, volta ao começo e treme só a câmera do dono', async () => {
    const match = await open('competitive-action')
    try {
      await loadedAll(match)
      await match.step(3)
      // O avatar 1 (x -4) acena para +x: o avatar 2 (x -2) está na linha? Alinha o 2 em z = 0.
      for (let tick = 0; tick < 20; tick++) {
        const z2 = match.entity(1, 2)!.position[2]
        if (Math.abs(z2) < 0.15) break
        match.move(2, [0, -Math.sign(z2), 0])
        await match.step()
      }
      match.move(2, [0, 0, 0])
      await match.step(2)
      const shakes = SLOTS.map((slot) => match.seat(slot).window.shakes())
      for (let wave = 0; wave < 3; wave++) {
        match.seat(1).window.key('Enter', 'keydown')
        await match.step(16)
      }
      await match.step(4)
      expect(match.entity(1, 2)!.fields).toContainEqual({ fieldId: 'vida', value: 3 })
      expect(match.seat(2).window.shakes()).toBe(shakes[1]! + 1)
      for (const slot of [1, 3, 4] as const)
        expect(match.seat(slot).window.shakes()).toBe(shakes[slot - 1]!)
      expect(match.seat(3).window.hostHud()).toMatch(/Pontos|Acertou/)
      expectScreensMatchKernel(match)
      expect(WORLD_3D_REACTIONS[0]).toBe('Acertou um aceno!')
    } finally {
      await match.close()
    }
  }, 60_000)

  test('chegada: quem encosta primeiro dá o resultado, igual em todas as telas', async () => {
    const match = await open('competitive-action')
    try {
      await loadedAll(match)
      await match.step(2)
      match.seat(3).window.key('KeyD', 'keydown')
      for (let tick = 0; tick < 200 && !match.room.stats().finished; tick++) await match.step()
      match.seat(3).window.key('KeyD', 'keyup')
      expect(match.room.stats().finished).toBe(true)
      expect(match.room.stats().winner).toBe(3)
      for (const slot of SLOTS) expect(match.seat(slot).window.hostHud()).toMatch(/Fim da partida/)
      // A sala continua viva para mostrar o resultado; terminar a rodada não para os ticks.
      await match.step(60)
      expect(match.room.stats().finished).toBe(true)
      expect(match.room.stats().winner).toBe(3)
      for (const slot of SLOTS) expect(match.seat(slot).window.hostHud()).toMatch(/Fim da partida/)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 90_000)

  test('chegada simultânea confirma um vencedor e continua viva depois do resultado', async () => {
    const { rules, map, kernel } = await setup('competitive-action')
    const finish = rules.initialState.entities.find((entity) => entity.definitionId === 'finish')
    if (!finish) throw new Error('A corrida não tem chegada.')
    const match = await openWorld3dAdapterRoom({
      kernel,
      map,
      // Duas cápsulas em lados opostos da mesma chegada no primeiro tick.
      rules: {
        ...rules,
        initialState: {
          ...rules.initialState,
          entities: rules.initialState.entities.map((entity) =>
            entity.entityId === 1 || entity.entityId === 2
              ? {
                  ...entity,
                  position: [
                    finish.position[0] + (entity.entityId === 1 ? -0.8 : 0.8),
                    finish.position[1],
                    finish.position[2],
                  ],
                }
              : entity,
          ),
        },
      },
      windows: () => createKitWindow(),
    })
    try {
      await loadedAll(match)
      await match.step(2)
      expect(match.room.stats().finished).toBe(true)
      expect(match.room.stats().winner).toBe(1)
      await match.step(60)
      expect(match.room.stats().winner).toBe(1)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('efeito duplicado: o mesmo estado e os mesmos efeitos aplicados de novo não apresentam outra vez', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(2)
      match.seat(1).window.key('Digit2', 'keydown')
      match.seat(1).window.key('KeyE', 'keydown')
      await match.step(4)
      const seat = match.seat(2)
      const current = seat.view.current()
      expect(current.effects.length).toBeGreaterThan(0)
      seat.window.hud('')
      seat.adapter!.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      seat.adapter!.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      expect(seat.window.hostHud()).toBe('')
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 60_000)

  test('privado: o segredo só na vista do dono; nenhuma outra tela recebe nem mostra', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(32)
      for (const viewer of SLOTS)
        for (const owner of SLOTS) {
          const keys = Object.keys(match.view(viewer, owner)!.presentation)
          expect(keys.includes('private.segredo')).toBe(viewer === owner)
        }
      for (const slot of SLOTS) {
        const own = match.state(slot).privateState.entities
        expect(own.every((entity) => entity.ownerSlot === slot)).toBe(true)
        expect(match.seat(slot).window.hostHud()).not.toMatch(/Pista/)
      }
    } finally {
      await match.close()
    }
  }, 60_000)

  test('reconexão: a tela volta sem a pedra que saiu enquanto ela estava fora', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(2)
      const seat = match.seat(4)
      seat.adapter!.detach()
      seat.bridge.clear()
      // Enquanto a tela 4 está fora, o avatar 2 tira a pedra 30.
      const stone = WORLD_3D_LAYOUT.stones[0]!
      for (let tick = 0; tick < 40; tick++) {
        const me = match.entity(1, 2)!.position
        const at = match.entity(1, stone.id)!.position
        if (Math.hypot(at[0] - me[0], at[2] - me[2]) < 1.8) break
        match.move(2, [Math.sign(at[0] - me[0]) * 0.5, Math.sign(at[2] - me[2]), 0])
        await match.room.step()
      }
      match.move(2, [0, 0, 0])
      match.action(2, 'quebrar')
      await match.room.step(3)
      expect(match.entity(1, stone.id)).toBeNull()
      await seat.adapter!.attach({ playerSlot: 4, rules: match.rules })
      const current = seat.view.current()
      seat.adapter!.applyConfirmed(encodeParticipantState(current.confirmed!), [])
      expect(seat.bridge.findBoundEntity(stone.id)).toBeNull()
      expect(screenPoses(match, 4)).toEqual(
        kernelPoses(match, 4).filter((pose) => screenPoses(match, 4).includes(pose)),
      )
      await match.step(2)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 60_000)

  for (const variant of ['turn-based', 'competitive-action', 'hybrid'] as const)
    test(`modo ${variant}: entradas reais e telas iguais ao kernel no fim`, async () => {
      const match = await open(variant)
      try {
        await loadedAll(match)
        await match.step(3)
        match.seat(1).window.key('KeyW', 'keydown')
        match.seat(2).window.key('KeyA', 'keydown')
        await match.step(8)
        match.seat(1).window.key('KeyW', 'keyup')
        match.seat(2).window.key('KeyA', 'keyup')
        match.seat(1).window.key('Enter', 'keydown')
        match.seat(3).window.key('Digit2', 'keydown')
        match.seat(3).window.key('KeyE', 'keydown')
        await match.step(variant === 'hybrid' ? 100 : 30)
        if (variant === 'hybrid') {
          expect(match.state(1).publicState.phaseId).toBe('action')
          match.seat(1).window.key('Enter', 'keydown')
          await match.step(20)
        }
        expect(await hashes(match)).toHaveProperty('size', 1)
        expectScreensMatchKernel(match)
      } finally {
        await match.close()
      }
    }, 90_000)

  test('replay competitivo sob atraso e perda: depois de acalmar, telas iguais ao kernel', async () => {
    const match = await open('competitive-action', { network: NETWORK_PRESETS['bad-wifi'] })
    try {
      await loadedAll(match)
      await match.step(5)
      match.seat(1).window.key('KeyD', 'keydown')
      match.seat(2).window.key('KeyA', 'keydown')
      for (let i = 0; i < 20; i++) {
        if (i % 5 === 0) match.seat(1).window.key('Enter', 'keydown')
        await match.step()
      }
      match.seat(1).window.key('KeyD', 'keyup')
      match.seat(2).window.key('KeyA', 'keyup')
      match.room.injectNetwork(NETWORK_PRESETS.ideal)
      await match.step(60)
      expect(await hashes(match)).toHaveProperty('size', 1)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  }, 90_000)
})

describe('Mundo 3D · mundo publicado imutável', () => {
  test('troca de revisão preservando a sala antiga: a sala da revisão 1 segue enquanto a da 2 abre', async () => {
    const { kernel, rules, map } = await setup('cooperative')
    const otherSource = WORLD_3D_SOLO_SOURCE.replace(
      'SZWorld3D.placeThing("pedras", 7, -7);',
      'SZWorld3D.placeThing("pedras", 9, -9);',
    )
    expect(otherSource).not.toBe(WORLD_3D_SOLO_SOURCE)
    const mapBefore = JSON.stringify(map)
    const old = await open('cooperative', { simulationId: 'a0000000-0000-4000-8000-0000000038c1' })
    let fresh: World3dRoom | null = null
    try {
      await loadedAll(old)
      await old.step(3)
      old.seat(1).window.key('KeyD', 'keydown')
      await old.step(5)
      // A revisão 2 é publicada e uma sala nova abre com ela, com a sala antiga ainda andando.
      const newer = await photographWorld(otherSource)
      const revised = await compileWorld3dRules('cooperative', kernel.hash, newer, otherSource)
      expect(revised.map.terrainHash).not.toBe(map.terrainHash)
      fresh = await openWorld3dAdapterRoom({
        rules: revised.rules,
        map: revised.map,
        kernel,
        simulationId: 'a0000000-0000-4000-8000-0000000038c2',
        windows: () => createKitWindow({ source: otherSource }),
      })
      await loadedAll(fresh)
      for (let tick = 0; tick < 10; tick++) {
        await old.step()
        await fresh.step()
        expect(await hashes(old)).toHaveProperty('size', 1)
        expect(await hashes(fresh)).toHaveProperty('size', 1)
        expectScreensMatchKernel(old)
        expectScreensMatchKernel(fresh)
      }
      old.seat(1).window.key('KeyD', 'keyup')
      // A sala antiga continua com o próprio mapa; o avatar dela andou.
      expect(old.entity(1, 1)!.position[0]).toBeGreaterThan(WORLD_3D_LAYOUT.avatars[1][0] + 0.5)
      expect(JSON.stringify(old.map)).toBe(mapBefore)
      // Cada sala recusa o mapa da outra; nenhuma muda o mapa da outra.
      const crossed = createKitWindow({ source: otherSource })
      try {
        const base = {
          api: crossed.api,
          events: crossed.events,
          appearance: WORLD_3D_APPEARANCE,
          descriptor: WORLD_3D_PRESENTATION,
          hud: crossed.hud,
        }
        expect(
          codeOf(() =>
            createWorld3dRuntimeBridge({
              ...base,
              rules,
              map: revised.map,
              controls: simulatorControls(rules),
            }),
          ),
        ).toBe('STATE_INVALID')
        expect(
          codeOf(() =>
            createWorld3dRuntimeBridge({
              ...base,
              rules: revised.rules,
              map,
              controls: simulatorControls(revised.rules),
            }),
          ),
        ).toBe('STATE_INVALID')
      } finally {
        crossed.api.disposeAll()
      }
      expect(JSON.stringify(map)).toBe(mapBefore)
    } finally {
      await old.close()
      await fresh?.close()
    }
  }, 120_000)

  test('modelo recusado: a tela fica com o boneco, fotografa o mesmo mapa e mostra o kernel', async () => {
    const windows = new Map<PlayerSlot, KitWindow>([
      [1, createKitWindow()],
      [2, createKitWindow({ brokenModel: true })],
      [3, createKitWindow()],
      [4, createKitWindow()],
    ])
    const { map } = await setup('cooperative')
    const match = await open('cooperative', { windows: (slot) => windows.get(slot)! })
    try {
      await loadedAll(match)
      match.seat(1).window.key('KeyD', 'keydown')
      for (let tick = 0; tick < 12; tick++) {
        await match.step()
        expect(await hashes(match)).toHaveProperty('size', 1)
        expectScreensMatchKernel(match)
      }
      const refused = windows.get(2)!
      // O mundo dela é o publicado: a foto bate (o modelo da pessoa não entra no mapa).
      const photoResult = refused.api.exportCollisionMap()
      expect(photoResult.ok).toBe(true)
      if (photoResult.ok) expect(photoResult.map.colliders).toEqual(map.colliders)
      // O avatar ficou no boneco: nenhuma malha do .glb (que entra como BufferGeometry) na tela 2,
      // enquanto a tela 1 já mostra o modelo.
      const types = (slot: PlayerSlot) => {
        const found = new Set<string>()
        group(match, slot).traverse((node) => {
          const geometry = (node as THREE.Mesh).geometry
          if (geometry) found.add(geometry.type)
        })
        return found
      }
      expect(types(1).has('BufferGeometry')).toBe(true)
      expect(types(2).has('BufferGeometry')).toBe(false)
      expect(refused.warnings.some((text) => /modelo|heroi/.test(text))).toBe(true)
    } finally {
      await match.close()
    }
  }, 90_000)

  test('immutable-world-reset: a próxima sala começa no mundo publicado, sem mutação da anterior', async () => {
    const { rules, map } = await setup('cooperative')
    const mapBefore = JSON.stringify(map)
    const rulesBefore = JSON.stringify(rules)
    const sourceBefore = WORLD_3D_SOLO_SOURCE
    const first = await open('cooperative', {
      simulationId: 'a0000000-0000-4000-8000-0000000038a1',
    })
    let initial = ''
    try {
      await loadedAll(first)
      initial = await publicHash(first.state(1).publicState)
      // A sala A muda o que as regras deixam: tira uma pedra, finca bandeiras, pega um cristal.
      first.action(1, 'bandeira')
      first.action(2, 'bandeira')
      for (let tick = 0; tick < 40; tick++) {
        const me = first.entity(1, 2)!.position
        const at = first.entity(1, WORLD_3D_LAYOUT.stones[0]!.id)!.position
        if (Math.hypot(at[0] - me[0], at[2] - me[2]) < 1.8) break
        first.move(2, [Math.sign(at[0] - me[0]) * 0.5, Math.sign(at[2] - me[2]), 0])
        await first.step()
      }
      first.move(2, [0, 0, 0])
      first.action(2, 'quebrar')
      await first.step(4)
      const changed = first.state(1).publicState
      expect(changed.entities.filter((e) => e.definitionId === 'flag').length).toBeGreaterThan(0)
      expect(changed.entities.some((e) => e.entityId === WORLD_3D_LAYOUT.stones[0]!.id)).toBe(false)
      // O recomeço da MESMA sala também volta ao publicado.
      await first.reset()
      await first.step(1)
      const again = first.state(1).publicState
      expect(again.entities.filter((e) => e.definitionId === 'flag')).toHaveLength(0)
      expect(again.entities.some((e) => e.entityId === WORLD_3D_LAYOUT.stones[0]!.id)).toBe(true)
    } finally {
      await first.close()
    }
    const second = await open('cooperative', {
      simulationId: 'a0000000-0000-4000-8000-0000000038b2',
    })
    try {
      await loadedAll(second)
      expect(await publicHash(second.state(1).publicState)).toBe(initial)
      await second.step(1)
      const state = second.state(1).publicState
      expect(state.entities.filter((e) => e.definitionId === 'flag')).toHaveLength(0)
      for (const stone of WORLD_3D_LAYOUT.stones)
        expect(state.entities.some((e) => e.entityId === stone.id)).toBe(true)
      expectScreensMatchKernel(second)
    } finally {
      await second.close()
    }
    // Nenhuma ação dos visitantes editou o projeto do autor nem o mapa publicado.
    expect(JSON.stringify(map)).toBe(mapBefore)
    expect(JSON.stringify(rules)).toBe(rulesBefore)
    expect(WORLD_3D_SOLO_SOURCE).toBe(sourceBefore)
    expect(Object.isFrozen(map.entities)).toBe(true)
  }, 120_000)

  test('troca de revisão: regras da sala antiga com o mapa novo, ou um mundo aberto diferente, são recusados', async () => {
    const { kernel, rules, map } = await setup('cooperative')
    const otherSource = WORLD_3D_SOLO_SOURCE.replace(
      'SZWorld3D.flatten(0, 0, 18);',
      'SZWorld3D.flatten(0, 0, 9);',
    )
    const newer = await photographWorld(otherSource)
    const revised = await compileWorld3dRules('cooperative', kernel.hash, newer, otherSource)
    expect(revised.map.terrainHash).not.toBe(map.terrainHash)
    const window = createKitWindow()
    try {
      const base = {
        api: window.api,
        events: window.events,
        appearance: WORLD_3D_APPEARANCE,
        descriptor: WORLD_3D_PRESENTATION,
        controls: simulatorControls(rules),
        hud: window.hud,
      }
      // A sala antiga (regras com o mapa velho) não aceita o mapa da revisão nova.
      expect(codeOf(() => createWorld3dRuntimeBridge({ ...base, rules, map: revised.map }))).toBe(
        'STATE_INVALID',
      )
      // Regras sem mapa não abrem a ponte.
      const { compiled } = revised
      expect(
        codeOf(() => createWorld3dRuntimeBridge({ ...base, rules: compiled.rules, map })),
      ).toBe('STATE_INVALID')
    } finally {
      window.api.disposeAll()
    }
    // Uma tela que abriu a revisão nova do mundo não mostra a sala da revisão antiga.
    const stale = createKitWindow({ source: otherSource })
    await stale.run()
    await stale.loaded()
    await settle()
    const bridge = createWorld3dRuntimeBridge({
      api: stale.api,
      events: stale.events,
      rules,
      map,
      appearance: WORLD_3D_APPEARANCE,
      descriptor: WORLD_3D_PRESENTATION,
      controls: simulatorControls(rules),
      hud: stale.hud,
    })
    try {
      const view = {
        entityId: 1,
        ownerSlot: 1,
        position: [0, 1, 0] as const,
        rotation: [0, 0, 0, 1] as const,
        presentation: { kind: 0, owned: true },
      }
      expect(codeOf(() => bridge.createReplica(view))).toBe('STATE_INVALID')
    } finally {
      bridge.dispose()
      stale.api.disposeAll()
    }
  }, 120_000)

  test('limite de colisores: um mundo cheio demais é recusado antes da sala, com o lugar', async () => {
    const { kernel } = await setup('cooperative')
    const dense = `${WORLD_3D_SOLO_SOURCE}\nSZWorld3D.scatter(900, "arvores");`.replace(
      'SZWorld3D.clearArea(0, 0, 26);',
      '',
    )
    const crowded = await photographWorld(dense)
    // The common compiler now includes the map before issuing its receipt. Exercise that
    // publication boundary rather than trying to append a second map to an approved artifact.
    const refusal = await compileWorld3dRules('cooperative', kernel.hash, crowded, dense).then(
      () => null,
      (error) => String(error),
    )
    expect(refusal).toContain('RULES_BUDGET_EXCEEDED')
    expect(refusal).toContain('$.world.cells[')
    expect(refusal).toMatch(/perto de x -?\d+, z -?\d+/)
  }, 60_000)
})
