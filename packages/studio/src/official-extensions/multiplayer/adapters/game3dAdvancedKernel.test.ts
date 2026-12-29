/**
 * Jogo 3D Avançado com o kernel qualificado, o compilador real e a sala local da MP-32 (MP-37).
 *
 * Duas partes:
 * - PROBES da ponte em passos explícitos (criar e aplicar as vistas autorizadas que o teste nomeia):
 *   as telas mostram o kernel tick a tick;
 * - o ADAPTADOR fino sobre a base comum: entrada, conciliação, previsão e efeitos são da base; o
 *   teste confere o que ficou na cena de cada tela contra o estado do kernel daquela vaga.
 *
 * Prova de cena e transformações: o motor não renderiza aqui (os pixels são do Chromium).
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { type LocalEntityHandle, PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { NETWORK_PRESETS } from '../simulator/types'
import { createKitWindow, type KitWindow, settle } from './__fixtures__/game3dAdvanced/kitWindow'
import {
  type Game3dAdvancedRoom,
  type Game3dAdvancedRoomOptions,
  openGame3dAdvancedAdapterRoom,
  openGame3dAdvancedRoom,
  publicHash,
  SLOTS,
} from './__fixtures__/game3dAdvanced/room'
import {
  compileGame3dAdvancedRules,
  type Game3dAdvancedRulesVariant,
  GAME_3D_ADVANCED_LAYOUT as LAYOUT,
} from './__fixtures__/game3dAdvanced/rules'

const compiled = new Map<Game3dAdvancedRulesVariant, Promise<unknown>>()
async function rulesOf(variant: Game3dAdvancedRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant))
    compiled.set(
      variant,
      compileGame3dAdvancedRules(variant, kernel.hash).then((result) => result.rules),
    )
  return { kernel, rules: await compiled.get(variant)! }
}

async function open(
  variant: Game3dAdvancedRulesVariant = 'competitive-action',
  options: Partial<Game3dAdvancedRoomOptions> & { adapter?: boolean } = {},
): Promise<Game3dAdvancedRoom> {
  const { kernel, rules } = await rulesOf(variant)
  const { adapter = true, ...rest } = options
  const match = await (adapter ? openGame3dAdvancedAdapterRoom : openGame3dAdvancedRoom)({
    rules,
    kernel,
    windows: () => createKitWindow(),
    ...rest,
  })
  return match
}

async function loadedAll(match: Game3dAdvancedRoom, slots: readonly PlayerSlot[] = SLOTS) {
  for (const slot of slots) await match.seat(slot).window.loaded()
}

function group(match: Game3dAdvancedRoom, slot: PlayerSlot): THREE.Object3D {
  const found = match.seat(slot).window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')
  if (!found) throw new Error(`A tela ${slot} não tem camada de apresentação.`)
  return found
}

const round = (value: number) => Math.round(value * 1e7) / 1e7
const poseKey = (position: readonly number[], rotation: readonly number[]) =>
  JSON.stringify([...position, ...rotation].map(round))

/** As poses das réplicas que estão na cena desta tela. */
function screenPoses(match: Game3dAdvancedRoom, slot: PlayerSlot): string[] {
  return group(match, slot)
    .children.map((root) => poseKey(root.position.toArray(), root.quaternion.toArray()))
    .sort()
}

/**
 * O que esta tela deve mostrar: o estado confirmado da vaga e, com o adaptador, a previsão por
 * cima (a base comum aplica a renderização prevista; os probes da ponte só o confirmado).
 */
function kernelPoses(match: Game3dAdvancedRoom, slot: PlayerSlot, predictedToo = true): string[] {
  const current = match.seat(slot).view.current()
  const confirmed = current.confirmed
  if (!confirmed) throw new Error(`A vaga ${slot} ainda não tem estado.`)
  const predicted = new Map(
    (predictedToo ? (current.render?.entities ?? []) : []).map((entity) => [
      entity.entityId,
      entity,
    ]),
  )
  return confirmed.publicState.entities
    .map((entity) => {
      const own = predicted.get(entity.entityId)
      return own && own.generation === entity.generation
        ? poseKey(own.position, own.rotation)
        : poseKey(entity.position, entity.rotation)
    })
    .sort()
}

function expectScreensMatchKernel(match: Game3dAdvancedRoom) {
  for (const slot of SLOTS) expect(screenPoses(match, slot)).toEqual(kernelPoses(match, slot))
}

const codeOf = (work: () => unknown) => {
  try {
    work()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'ok'
}

describe('Jogo 3D Avançado · probes da ponte com o kernel (passos explícitos)', () => {
  test('tick a tick, as quatro telas mostram o kernel: o carrinho gira e a plataforma anda', async () => {
    const match = await open('cooperative', { adapter: false })
    try {
      await loadedAll(match)
      const initial = match.state(1).publicState.entities.map((entity) => entity.entityId)
      const shown = new Map<PlayerSlot, Map<number, LocalEntityHandle>>()
      for (const slot of SLOTS) {
        const screen = new Map<number, LocalEntityHandle>()
        for (const id of initial)
          screen.set(id, match.seat(slot).bridge.createReplica(match.view(slot, id)!))
        shown.set(slot, screen)
      }
      const kart = () => match.entity(1, LAYOUT.kart.id)!
      const platformX = match.entity(1, LAYOUT.platform.id)!.position[0]
      const rotations = new Set<string>()
      for (let tick = 0; tick < 70; tick++) {
        await match.step()
        for (const slot of SLOTS)
          for (const [id, handle] of shown.get(slot)!)
            match.seat(slot).bridge.applyReplica(handle, match.view(slot, id)!)
        for (const slot of SLOTS)
          expect(screenPoses(match, slot)).toEqual(kernelPoses(match, slot, false))
        rotations.add(JSON.stringify(kart().rotation.map(round)))
      }
      // O veículo vira para onde anda (ida e volta): os dois giros do kernel chegaram iguais às
      // telas, e nenhum é o giro parado.
      expect(rotations.size).toBe(2)
      expect(rotations.has(JSON.stringify([0, 0, 0, 1]))).toBe(false)
      expect(match.entity(1, LAYOUT.platform.id)!.position[0]).not.toBe(platformX)
    } finally {
      await match.close()
    }
  })
})

describe('Jogo 3D Avançado · adaptador fino com o kernel qualificado', () => {
  test('teclado da janela 1: andar e pular movem só o herói 1, igual nas quatro telas', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const start = SLOTS.map((slot) => match.entity(1, slot)!.position)
      // Para a esquerda (longe do herói 2, que está à direita dele).
      match.seat(1).window.key('KeyA', 'keydown')
      await match.step(10)
      match.seat(1).window.key('Space', 'keydown')
      await match.step(4)
      const jumping = match.entity(1, 1)!.position[1]
      match.seat(1).window.key('KeyA', 'keyup')
      await match.step(20)
      const after = SLOTS.map((slot) => match.entity(1, slot)!.position)
      expect(after[0]![0]).toBeLessThan(start[0]![0] - 1)
      expect(jumping).toBeGreaterThan(start[0]![1] + 0.1)
      // Os heróis 2 e 3 ficaram parados (o 4 anda junto com a plataforma em que nasceu).
      for (const index of [1, 2]) expect(after[index]![0]).toBeCloseTo(start[index]![0], 5)
      expectScreensMatchKernel(match)
      const hashes = await Promise.all(
        SLOTS.map((slot) => publicHash(match.state(slot).publicState)),
      )
      expect(new Set(hashes).size).toBe(1)
    } finally {
      await match.close()
    }
  })

  test('projétil e acerto de bala: nasce, anda, acerta; vida desce, estado e reação confirmados', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      match.seat(1).window.key('Enter', 'keydown')
      await match.step()
      const bullets = () =>
        match.state(1).publicState.entities.filter((entity) => entity.definitionId === 'bullet')
      expect(bullets()).toHaveLength(1)
      const firstX = bullets()[0]!.position[0]
      // A bala nasce na frente do herói 1 (+x) e anda em +x a cada tick.
      expect(firstX).toBeCloseTo(LAYOUT.heroes[1][0] + LAYOUT.muzzle[0], 3)
      for (const slot of SLOTS) expect(screenPoses(match, slot)).toEqual(kernelPoses(match, slot))
      await match.step()
      expect(bullets()[0]!.position[0]).toBeGreaterThan(firstX)
      for (let i = 0; i < 20 && bullets().length; i++) await match.step()
      expect(bullets()).toHaveLength(0)
      const hero2 = match.entity(1, 2)!
      expect(hero2.fields.find((item) => item.fieldId === 'vida')?.value).toBe(2)
      // A reação chegou à camada de texto de todas as telas.
      for (const slot of SLOTS) expect(match.seat(slot).window.hostHud()).toBe('Acerto de bala!')
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

  test('destruir e recriar o herói: geração nova, handle novo; o handle da geração encerrada não controla o novo', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const old = match.seat(3).bridge.findBoundEntity(2)
      expect(old).not.toBeNull()
      // Três balas no herói 2 (cada uma espera a anterior sumir).
      for (let shot = 0; shot < 3; shot++) {
        match.seat(1).window.key('Enter', 'keydown')
        await match.step(2)
        for (let i = 0; i < 25; i++) {
          await match.step()
          if (!match.state(1).publicState.entities.some((e) => e.definitionId === 'bullet')) break
        }
      }
      await match.step(2)
      const hero2 = match
        .state(1)
        .publicState.entities.find(
          (entity) => entity.definitionId === 'hero' && entity.ownerSlot === 2,
        )!
      expect(hero2.generation).toBeGreaterThan(1)
      expect(hero2.fields.find((item) => item.fieldId === 'vida')?.value).toBe(3)
      expect(hero2.position[0]).toBeCloseTo(LAYOUT.respawn[0], 0)
      for (const slot of SLOTS) {
        const fresh = match.seat(slot).bridge.findBoundEntity(hero2.entityId)!
        expect(fresh).not.toBeNull()
        if (slot === 3 && old) {
          expect(fresh.localId).not.toBe(old.localId)
          expect(
            codeOf(() => match.seat(3).bridge.applyReplica(old, match.view(3, hero2.entityId)!)),
          ).toBe('UNKNOWN_HANDLE')
        }
      }
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

  test('acerto instantâneo com o rewind do kernel; sem vida, o respawn treme só a câmera do dono', async () => {
    const match = await open('competitive-action')
    try {
      await loadedAll(match)
      await match.step(3)
      const shakesBefore = SLOTS.map((slot) => match.seat(slot).window.shakes())
      for (let zap = 0; zap < 3; zap++) {
        match.seat(1).window.key('KeyF', 'keydown')
        await match.step(16)
      }
      await match.step(2)
      const hero2 = match.entity(1, 2)!
      expect(hero2.position[0]).toBeCloseTo(LAYOUT.respawn[0], 0)
      expect(hero2.fields.find((item) => item.fieldId === 'vida')?.value).toBe(3)
      const teleports = match.effects(2).filter((effect) => effect.kind === 'teleport')
      expect(teleports.length).toBe(1)
      const shakes = SLOTS.map(
        (slot, index) => match.seat(slot).window.shakes() - shakesBefore[index]!,
      )
      expect(shakes).toEqual([0, 1, 0, 0])
      // A reação do acerto instantâneo é outra que a da bala.
      expect(match.seat(3).window.hostHud()).toMatch(/Acerto instantâneo!|Pontos: 3/)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

  test('efeito duplicado: o mesmo estado e os mesmos efeitos aplicados de novo não apresentam outra vez', async () => {
    const match = await open('competitive-action')
    try {
      await loadedAll(match)
      await match.step(3)
      for (let zap = 0; zap < 3; zap++) {
        match.seat(1).window.key('KeyF', 'keydown')
        await match.step(16)
      }
      const seat = match.seat(2)
      const shakes = seat.window.shakes()
      const current = seat.view.current()
      const { encodeParticipantState } = await import('../adapter-runtime-contract')
      seat.window.hud('')
      seat.adapter!.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      seat.adapter!.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      expect(seat.window.shakes()).toBe(shakes)
      expect(seat.window.hostHud()).toBe('')
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

  test('coleta concorrente: um aceite; a moeda sai de todas as telas', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const coin = LAYOUT.coins[0]!.id
      // A referência da moeda no formato do contrato: entidade, geração e posição na lista.
      const values = [coin, 0, 1, 0]
      const first = match.action(1, 'collect', values, coin)
      const second = match.action(2, 'collect', values, coin)
      await match.step(4)
      const states = [match.actionState(1, first), match.actionState(2, second)]
      expect(states.filter((state) => state === 'accepted')).toHaveLength(1)
      expect(states.filter((state) => state === 'refused')).toHaveLength(1)
      for (const slot of SLOTS) {
        expect(match.entity(slot, coin)).toBeNull()
        expect(match.seat(slot).bridge.findBoundEntity(coin)).toBeNull()
      }
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

  test('posse: quem chega ao carrinho o toma; o anel muda de cor só na tela do novo dono', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      const ringColor = (slot: PlayerSlot) => {
        const handle = match.seat(slot).bridge.findBoundEntity(LAYOUT.kart.id)!
        expect(handle).not.toBeNull()
        const kart = match.entity(slot, LAYOUT.kart.id)!
        const root = group(match, slot).children.find(
          (child) =>
            poseKey(child.position.toArray(), child.quaternion.toArray()) ===
            poseKey(kart.position, kart.rotation),
        )!
        return (
          root.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
        ).material.color.getHexString()
      }
      await match.step(2)
      expect(match.entity(1, LAYOUT.kart.id)!.ownerSlot).toBe(4)
      expect(ringColor(4)).toBe('facc15')
      expect(ringColor(3)).toBe('94a3b8')
      // O herói 3 anda até o carrinho (o teste dirige pela direção até ele).
      for (let i = 0; i < 300 && match.entity(1, LAYOUT.kart.id)!.ownerSlot !== 3; i++) {
        const hero = match.entity(3, 3)!.position
        const kart = match.entity(3, LAYOUT.kart.id)!.position
        const dx = kart[0] - hero[0]
        const dz = kart[2] - hero[2]
        const length = Math.hypot(dx, dz) || 1
        match.move(3, [dx / length, dz / length, 0])
        await match.step()
      }
      expect(match.entity(1, LAYOUT.kart.id)!.ownerSlot).toBe(3)
      expect(match.effects(3).some((effect) => effect.kind === 'ownership')).toBe(true)
      await match.step(2)
      expect(ringColor(3)).toBe('facc15')
      expect(ringColor(4)).toBe('94a3b8')
    } finally {
      await match.close()
    }
  })

  test('privado: a ficha só na vista da janela do dono; nenhuma outra tela recebe nem mostra', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(32)
      for (const viewer of SLOTS)
        for (const owner of SLOTS) {
          const keys = Object.keys(match.view(viewer, owner)!.presentation)
          expect(keys.includes('private.token')).toBe(viewer === owner)
        }
      for (const slot of SLOTS) {
        const ownPrivate = match.state(slot).privateState.entities
        expect(ownPrivate.every((entity) => entity.ownerSlot === slot)).toBe(true)
        expect(match.seat(slot).window.hostHud()).not.toMatch(/Ficha/)
      }
    } finally {
      await match.close()
    }
  })

  test('asset-delay-same-state: modelos chegando em tempos diferentes não mudam o kernel nem as telas', async () => {
    const windows = new Map<PlayerSlot, KitWindow>([
      [1, createKitWindow()],
      [2, createKitWindow({ holdModels: true })],
      [3, createKitWindow({ holdModels: true })],
      [
        4,
        createKitWindow({
          gated: [],
          assets3d: {
            moeda: { kind: 'model3d', dataUrl: 'data:model/gltf-binary;base64,Z2xURgIAAAAMAAAA' },
          },
        }),
      ],
    ])
    const match = await open('cooperative', { windows: (slot) => windows.get(slot)! })
    try {
      await loadedAll(match, [1, 4])
      match.seat(1).window.key('KeyD', 'keydown')
      for (let tick = 0; tick < 30; tick++) {
        await match.step()
        if (tick === 10) {
          await windows.get(2)!.releaseModels()
          await windows.get(2)!.loaded()
        }
        const hashes = await Promise.all(
          SLOTS.map((slot) => publicHash(match.state(slot).publicState)),
        )
        expect(new Set(hashes).size).toBe(1)
        expectScreensMatchKernel(match)
      }
      // A tela 3 nunca recebeu o modelo e mostra as mesmas transformações.
      expect(windows.get(3)!.heldModels()).toBeGreaterThan(0)
      expect(windows.get(3)!.api.state()).toBe('carregando')
    } finally {
      await match.close()
    }
  })

  test('pausa de quem hospeda: nenhuma tecla anda; o contato com o herói 2 ainda se desfaz no kernel', async () => {
    // O caso do e2e (CI 47880474423): o herói 1 chega encostado no herói 2 e a tecla solta.
    const match = await open('competitive-action')
    try {
      await loadedAll(match)
      await match.step(3)
      const window1 = match.seat(1).window
      const x = () => match.entity(1, 1)!.position[0]
      window1.key('ArrowLeft', 'keydown')
      while (x() > -5.2) await match.step()
      window1.key('ArrowLeft', 'keyup')
      window1.key('ArrowRight', 'keydown')
      while (x() < -2.75) await match.step()
      window1.key('ArrowRight', 'keyup')
      // Logo depois de soltar, as duas cápsulas ainda se separam (a correção de contato do kernel,
      // umas trinta voltas): é movimento do mundo compartilhado, não entrada do jogador.
      await match.step()
      window1.api.pause()
      await settle()
      const atPause = x()
      // Pausado, a seta PARA o herói 2 não chega ao kernel: o herói só se afasta dele.
      window1.key('ArrowRight', 'keydown')
      for (let index = 0; index < 10; index++) await match.step()
      expect(x()).toBeLessThan(atPause)
      let previous = Number.NaN
      for (let index = 0; index < 60 && x() !== previous; index++) {
        previous = x()
        await match.step()
      }
      // Em repouso, pausado e com a seta segurada, nada anda.
      const resting = x()
      for (let index = 0; index < 30; index++) await match.step()
      expect(x()).toBe(resting)
      window1.key('ArrowRight', 'keyup')
    } finally {
      await match.close()
    }
  })

  test('pausa, partida nova do jogo e recomeço da sala: telas iguais ao kernel', async () => {
    const match = await open('cooperative')
    try {
      await loadedAll(match)
      await match.step(3)
      const window1 = match.seat(1).window
      window1.key('KeyD', 'keydown')
      await match.step(5)
      window1.api.pause()
      await settle()
      const x = match.entity(1, 1)!.position[0]
      await match.step(10)
      // Na pausa a entrada zerou: o herói 1 parou (o atrito zero do kernel o segura no lugar).
      expect(match.entity(1, 1)!.position[0]).toBeCloseTo(x, 1)
      window1.api.resume()
      await settle()
      // Partida nova na tela 2 (a criança apertou Jogar): a camada volta igual ao kernel.
      match.seat(2).window.api.setState('jogando')
      await settle()
      await match.step(2)
      expectScreensMatchKernel(match)
      match.seat(3).window.api.restart()
      await settle()
      await match.step(2)
      expectScreensMatchKernel(match)
      await match.reset()
      await match.step(3)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })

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
        if (variant !== 'turn-based') match.seat(3).window.key('KeyF', 'keydown')
        await match.step(variant === 'hybrid' ? 100 : 30)
        if (variant === 'hybrid') {
          expect(match.state(1).publicState.phaseId).toBe('action')
          match.seat(1).window.key('KeyF', 'keydown')
          await match.step(20)
        }
        const hashes = await Promise.all(
          SLOTS.map((slot) => publicHash(match.state(slot).publicState)),
        )
        expect(new Set(hashes).size).toBe(1)
        expectScreensMatchKernel(match)
      } finally {
        await match.close()
      }
    })

  test('replay competitivo sob atraso e perda: depois de acalmar, telas iguais ao kernel', async () => {
    const match = await open('competitive-action', { network: NETWORK_PRESETS['bad-wifi'] })
    try {
      await loadedAll(match)
      await match.step(5)
      match.seat(1).window.key('KeyD', 'keydown')
      match.seat(2).window.key('KeyA', 'keydown')
      for (let i = 0; i < 20; i++) {
        if (i % 5 === 0) match.seat(1).window.key('KeyF', 'keydown')
        await match.step()
      }
      match.seat(1).window.key('KeyD', 'keyup')
      match.seat(2).window.key('KeyA', 'keyup')
      match.room.injectNetwork(NETWORK_PRESETS.ideal)
      await match.step(60)
      const hashes = await Promise.all(
        SLOTS.map((slot) => publicHash(match.state(slot).publicState)),
      )
      expect(new Set(hashes).size).toBe(1)
      expectScreensMatchKernel(match)
    } finally {
      await match.close()
    }
  })
})
