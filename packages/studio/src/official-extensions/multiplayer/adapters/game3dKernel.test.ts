/**
 * Ponte do Jogo 3D com o kernel qualificado e a sala local da MP-32 (MP-36).
 *
 * Probes diretos da ponte; o adaptador sobre a base comum tem sua suíte de integração. Cada cenário chama a ponte em
 * passos explícitos com as vistas autorizadas da sala (criar, aplicar e remover pelas entidades que
 * o próprio teste nomeia). Não há reconciliação genérica, fila de entrada nem dedupe de efeitos.
 *
 * Prova de cena e transformações: o motor não renderiza aqui (os pixels são do Chromium).
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerInput, PlayerSlot } from '@sistemazero/core/multiplayer'
import type * as THREE from 'three'
import { type LocalEntityHandle, PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createGame3dWindow, settle } from './__fixtures__/game3d/game3dWindow'
import {
  GAME_3D_MODEL_NAMES,
  type Game3dRoom,
  openGame3dRoom,
  publicHash,
  SLOTS,
} from './__fixtures__/game3d/room'
import {
  compileGame3dRules,
  GAME_3D_LAYOUT,
  type Game3dRulesVariant,
} from './__fixtures__/game3d/rules'

/** As entidades do começo da partida, nomeadas pelo teste (não lidas de um diff do estado). */
const INITIAL = [1, 2, 3, 4, 50, 20, 21, 22, 60, 100, 101, 102, 70, 71] as const

interface Shown {
  readonly handle: LocalEntityHandle
  readonly root: THREE.Object3D
}
type Screen = Map<number, Shown>

const compiled = new Map<Game3dRulesVariant, Promise<unknown>>()
async function open(
  variant: Game3dRulesVariant = 'competitive-action',
  options: Partial<Parameters<typeof openGame3dRoom>[0]> = {},
): Promise<Game3dRoom> {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant))
    compiled.set(
      variant,
      compileGame3dRules(variant, kernel.hash).then((result) => result.rules),
    )
  return openGame3dRoom({
    rules: await compiled.get(variant)!,
    kernel,
    windows: () => createGame3dWindow({ glb: GAME_3D_MODEL_NAMES }),
    ...options,
  })
}

/** A camada de apresentação da cena vigente desta tela (onde a ponte põe as réplicas). */
function presentationGroup(match: Game3dRoom, slot: PlayerSlot): THREE.Object3D {
  const group = match.seat(slot).window.scene()?.scene.getObjectByName('sz-apresentacao')
  if (!group) throw new Error(`A tela ${slot} não tem camada de apresentação.`)
  return group
}

/** Cria, nesta tela, as réplicas das entidades pedidas. */
function show(
  match: Game3dRoom,
  slot: PlayerSlot,
  ids: readonly number[],
  screen: Screen = new Map(),
) {
  const seat = match.seat(slot)
  for (const id of ids) {
    const view = match.view(slot, id)
    if (!view) throw new Error(`A entidade ${id} não está no estado da vaga ${slot}.`)
    const handle = seat.bridge.createReplica(view)
    const root = presentationGroup(match, slot).children.at(-1)!
    screen.set(id, { handle, root })
  }
  return screen
}

/** Aplica, nesta tela, o estado confirmado atual de cada réplica mostrada. */
function refresh(match: Game3dRoom, slot: PlayerSlot, screen: Screen) {
  for (const [id, shown] of screen) {
    const view = match.view(slot, id)
    if (!view) throw new Error(`A entidade ${id} saiu do estado; o teste precisa removê-la.`)
    match.seat(slot).bridge.applyReplica(shown.handle, view)
  }
}

/** A tela mostra exatamente o que o kernel decidiu: posição e quaternion de cada réplica. */
function expectSame(match: Game3dRoom, slot: PlayerSlot, screen: Screen, label = '') {
  for (const [id, shown] of screen) {
    const entity = match.entity(slot, id)!
    expect(shown.root.position.toArray(), `${label} vaga ${slot} entidade ${id}`).toEqual([
      ...entity.position,
    ])
    // O giro passa pelo setQuaternion oficial, que normaliza: igual até a 12ª casa.
    const turn = shown.root.quaternion.toArray()
    for (let axis = 0; axis < 4; axis++)
      expect(turn[axis]!, `${label} vaga ${slot} entidade ${id}`).toBeCloseTo(
        entity.rotation[axis]!,
        12,
      )
    expect(shown.root.parent === presentationGroup(match, slot)).toBe(true)
  }
}

async function tick(match: Game3dRoom, screens: ReadonlyMap<PlayerSlot, Screen>, label = '') {
  await match.step()
  for (const [slot, screen] of screens) {
    refresh(match, slot, screen)
    expectSame(match, slot, screen, label)
  }
}

function showAll(match: Game3dRoom, ids: readonly number[] = INITIAL) {
  return new Map(SLOTS.map((slot) => [slot, show(match, slot, ids)] as const))
}

/**
 * O teclado de uma janela levado à sala em passos explícitos: o andar segurado é reenviado a cada
 * tick (o kernel só aplica a entrada do tick em que ela chega) e o pulo vale uma vez.
 */
function keyboard(match: Game3dRoom, slot: PlayerSlot) {
  let held: readonly number[] = [0, 0, 0]
  let jump: readonly number[] | null = null
  const buttons: string[] = []
  match.seat(slot).bridge.subscribeInput((input: PlayerInput) => {
    if (input.action !== 'move') buttons.push(input.action)
    else if (input.values[2] === 1) {
      jump = input.values
      held = [input.values[0]!, input.values[1]!, 0]
    } else held = input.values
  })
  return {
    send() {
      match.move(slot, jump ?? held)
      jump = null
      for (const action of buttons.splice(0)) match.action(slot, action)
    },
  }
}

const code = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'sem erro'
}

describe('ponte do Jogo 3D com o kernel qualificado e a sala local', () => {
  test('as quatro telas mostram o kernel tick a tick: bola rolando gira, plataforma vai e volta', async () => {
    const match = await open()
    try {
      await match.step()
      const screens = showAll(match)
      const ramp = match.entity(1, GAME_3D_LAYOUT.ramp.id)!
      // O kernel guarda a rotação inicial quantizada: igual à das regras até a 6ª casa.
      for (let axis = 0; axis < 4; axis++)
        expect(ramp.rotation[axis]!).toBeCloseTo(GAME_3D_LAYOUT.ramp.rotation[axis]!, 6)
      const xs: number[] = []
      let turned = 0
      for (let index = 0; index < 150; index++) {
        await tick(match, screens)
        xs.push(match.entity(1, GAME_3D_LAYOUT.platform.id)!.position[0])
        const ball = match.entity(1, GAME_3D_LAYOUT.ball.id)!
        turned = Math.max(turned, 2 * Math.acos(Math.min(1, Math.abs(ball.rotation[3]))))
      }
      // A bola girou pela física do kernel (e todas as telas mostram o mesmo quaternion).
      expect(turned).toBeGreaterThan(0.5)
      // A plataforma passou do limite e voltou.
      expect(Math.max(...xs)).toBeGreaterThan(GAME_3D_LAYOUT.platform.range - 0.2)
      expect(xs.at(-1)!).toBeLessThan(Math.max(...xs) - 0.5)
      // O herói 4 continua em cima dela.
      const hero = match.entity(1, 4)!
      const platform = match.entity(1, GAME_3D_LAYOUT.platform.id)!
      expect(hero.position[1]).toBeGreaterThan(platform.position[1])
      expect(Math.abs(hero.position[0] - platform.position[0])).toBeLessThan(1.6)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('teclado da janela 1: andar e pular movem só o herói 1, igual nas quatro telas', async () => {
    const match = await open()
    try {
      // Os heróis nascem a 1 bloco do chão: espera assentarem (y = 0,75) antes de medir.
      await match.step(20)
      const screens = showAll(match)
      const keys = keyboard(match, 1)
      const start = SLOTS.map((slot) => [...match.entity(1, slot)!.position])
      match.seat(1).window.key('ArrowLeft', 'keydown')
      for (let index = 0; index < 20; index++) {
        keys.send()
        await tick(match, screens, 'andando')
      }
      match.seat(1).window.key('ArrowLeft', 'keyup')
      for (let index = 0; index < 5; index++) {
        keys.send()
        await tick(match, screens, 'parando')
      }
      const walked = match.entity(1, 1)!.position
      expect(walked[0]).toBeLessThan(start[0]![0]! - 2)
      expect(walked[2]).toBeCloseTo(start[0]![2]!, 3)
      // Os outros heróis ficam onde estavam (só o assentamento da física, abaixo de 1 mm).
      for (const slot of [2, 3] as const)
        for (let axis = 0; axis < 3; axis++)
          expect(match.entity(1, slot)!.position[axis]!).toBeCloseTo(start[slot - 1]![axis]!, 3)
      const ground = walked[1]
      match.seat(1).window.key('Space', 'keydown')
      let top = ground
      for (let index = 0; index < 40; index++) {
        keys.send()
        await tick(match, screens, 'pulando')
        top = Math.max(top, match.entity(1, 1)!.position[1])
      }
      // v²/2g com o pulo de 6 e a gravidade do kernel: perto de 1,8 bloco.
      expect(top - ground).toBeGreaterThan(1.5)
      expect(top - ground).toBeLessThan(2.1)
      expect(match.entity(1, 1)!.position[1]).toBeCloseTo(ground, 2)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('coleta concorrente: um aceite; a moeda sai quando o kernel decide e cada tela a remove', async () => {
    const match = await open()
    try {
      await match.step(3)
      const screens = showAll(match)
      const coin = GAME_3D_LAYOUT.coins[0]!
      const values = [coin.id, 0, 1, 0]
      const one = match.action(1, 'collect', values, coin.id)
      const two = match.action(2, 'collect', values, coin.id)
      let gone = false
      for (let index = 0; index < 15 && !gone; index++) {
        await match.step()
        gone = SLOTS.every((slot) => match.entity(slot, coin.id) === null)
        for (const slot of SLOTS) {
          const screen = screens.get(slot)!
          const shown = screen.get(coin.id)
          // O kernel decidiu: esta tela tira a réplica (o passo que o adaptador fará).
          if (shown && match.entity(slot, coin.id) === null) {
            match.seat(slot).bridge.removeReplica(shown.handle)
            screen.delete(coin.id)
            expect(shown.root.parent === null).toBe(true)
          }
          refresh(match, slot, screen)
          expectSame(match, slot, screen)
        }
      }
      expect(gone).toBe(true)
      const states = [match.actionState(1, one), match.actionState(2, two)]
      expect(states.filter((state) => state === 'accepted')).toHaveLength(1)
      expect(states.filter((state) => state === 'refused')).toHaveLength(1)
      for (const slot of SLOTS) {
        expect(match.state(slot).publicState.teams[0]!.score).toBe(1)
        const scores = match.effects(slot).filter((effect) => effect.kind === 'score')
        expect(scores).toHaveLength(1)
        match.seat(slot).bridge.presentEffect(scores[0]!)
        expect(match.seat(slot).window.hostHud()).toBe('Pontos: 1')
      }

      // Enter na janela 3 devolve uma moeda: outra geração no kernel, outra réplica na tela.
      const keys = keyboard(match, 3)
      match.seat(3).window.key('Enter', 'keydown')
      keys.send()
      let spawned = null as ReturnType<Game3dRoom['entity']>
      for (let index = 0; index < 10 && !spawned; index++) {
        await match.step()
        spawned =
          match
            .state(1)
            .publicState.entities.find(
              (entity) => entity.definitionId === 'coin' && !screens.get(1)!.has(entity.entityId),
            ) ?? null
      }
      expect(spawned === null).toBe(false)
      expect([...spawned!.position]).toEqual([...GAME_3D_LAYOUT.restock])
      for (const slot of SLOTS) {
        const screen = screens.get(slot)!
        show(match, slot, [spawned!.entityId], screen)
        await settle()
        refresh(match, slot, screen)
        expectSame(match, slot, screen)
      }
      if (spawned!.entityId === coin.id) expect(spawned!.generation).toBeGreaterThan(1)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('respawn: os espinhos devolvem o herói 3; o teleporte treme só a câmera do dono', async () => {
    const match = await open()
    try {
      await match.step(3)
      const screens = showAll(match)
      const keys = keyboard(match, 3)
      match.seat(3).window.key('ArrowRight', 'keydown')
      match.seat(3).window.key('ArrowUp', 'keydown')
      let teleport = null as ReturnType<Game3dRoom['effects']>[number] | null
      for (let index = 0; index < 90 && !teleport; index++) {
        keys.send()
        await tick(match, screens)
        teleport =
          match.effects(3).find((effect) => effect.kind === 'teleport' && effect.entityId === 3) ??
          null
      }
      match.seat(3).window.key('ArrowRight', 'keyup')
      match.seat(3).window.key('ArrowUp', 'keyup')
      keys.send()
      expect(teleport === null).toBe(false)
      const hero = match.entity(3, 3)!
      expect(hero.transformEpoch).toBeGreaterThan(1)
      expect(hero.position[0]).toBeCloseTo(GAME_3D_LAYOUT.respawn[0], 0)
      for (const slot of SLOTS) {
        const effect = match.effects(slot).find((item) => item.effectId === teleport!.effectId)!
        match.seat(slot).bridge.presentEffect(effect)
        expect(match.seat(slot).window.shakes()).toBe(slot === 3 ? 1 : 0)
      }
      await tick(match, screens)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('privado: a ficha do herói chega só na vista da janela do dono, e a ponte a aceita', async () => {
    const match = await open()
    try {
      await match.step(31)
      for (const slot of SLOTS) {
        const own = match.view(slot, slot)!
        const other = match.view(slot, slot === 1 ? 2 : 1)!
        const token = match.state(slot).privateState.entities.find((item) => item.entityId === slot)
        expect(own.presentation['private.token']).toBe(
          (token!.fields[0]!.value as { id: number }).id,
        )
        expect(Object.keys(other.presentation).some((key) => key.startsWith('private.'))).toBe(
          false,
        )
        const screen = show(match, slot, [slot, slot === 1 ? 2 : 1])
        refresh(match, slot, screen)
        expectSame(match, slot, screen)
      }
    } finally {
      await match.close()
    }
  }, 180_000)

  test('asset-delay-same-state: modelos chegando em tempos diferentes não mudam o kernel nem as telas', async () => {
    const script = async (match: Game3dRoom, release: (tick: number) => Promise<void>) => {
      const hashes: string[] = []
      await match.step(2)
      const screens = showAll(match)
      const keys = keyboard(match, 1)
      for (let index = 0; index < 45; index++) {
        if (index === 0) match.seat(1).window.key('ArrowLeft', 'keydown')
        if (index === 20) match.seat(1).window.key('ArrowLeft', 'keyup')
        if (index === 25) match.seat(1).window.key('Space', 'keydown')
        await release(index)
        keys.send()
        await tick(match, screens)
        hashes.push(await publicHash(match.state(2).publicState))
      }
      return { hashes, screens }
    }
    const delayed = await open('competitive-action', {
      windows: () => {
        const window = createGame3dWindow({ glb: GAME_3D_MODEL_NAMES })
        window.holdModels()
        return window
      },
    })
    const prompt = await open('competitive-action')
    try {
      const late = await script(delayed, async (index) => {
        if (index === 0) await delayed.seat(1).window.releaseModels()
        if (index === 10) await delayed.seat(2).window.releaseModels()
        if (index === 30) await delayed.seat(3).window.releaseModels()
        // A janela 4 nunca recebe o modelo: fica no cubo de reserva até o fim.
      })
      const quick = await script(prompt, async (index) => {
        if (index === 0) await settle(12)
      })
      expect(late.hashes).toEqual(quick.hashes)
      const coin = GAME_3D_LAYOUT.coins[1]!.id
      const loaded = SLOTS.map(
        (slot) => late.screens.get(slot)!.get(coin)!.root.children[0]!.userData.sz.modelLoaded,
      )
      expect(loaded).toEqual([true, true, true, false])
      expect(delayed.seat(4).window.heldModels()).toBeGreaterThan(0)
      // Mesmo lugar e mesmo tamanho com ou sem o modelo: o encaixe segue a forma das regras.
      for (const slot of SLOTS) {
        const root = late.screens.get(slot)!.get(coin)!.root
        expect(root.position.toArray()).toEqual([...GAME_3D_LAYOUT.coins[1]!.at])
      }
    } finally {
      await delayed.close()
      await prompt.close()
    }
  }, 240_000)

  test('pausa, restart da prévia e recomeço da sala: handles velhos recusados, telas iguais ao kernel', async () => {
    const match = await open()
    try {
      await match.step(3)
      const screens = showAll(match)
      const events = new Map<PlayerSlot, string[]>(SLOTS.map((slot) => [slot, []]))
      for (const slot of SLOTS)
        match.seat(slot).bridge.subscribeLifecycle((event) => events.get(slot)!.push(event))

      // Pausa na janela 2 com a seta segurada: a entrada zera e o herói para.
      const keys = keyboard(match, 2)
      match.seat(2).window.key('ArrowDown', 'keydown')
      for (let index = 0; index < 6; index++) {
        keys.send()
        await tick(match, screens)
      }
      // A pausa é do jogo (pauseMethod do GAME_3D_LIFECYCLE); a ponte acompanha.
      match.seat(2).window.api.pause()
      for (let index = 0; index < 6; index++) {
        keys.send()
        await tick(match, screens)
      }
      expect(match.entity(2, 2)!.velocity[2]).toBeCloseTo(0, 4)
      expect(events.get(2)).toEqual(['stop'])
      match.seat(2).window.api.resume()
      match.seat(2).window.key('ArrowDown', 'keyup')

      // Restart da prévia na janela 3: cena nova, a tela recria as réplicas.
      const old = screens.get(3)!.get(1)!.handle
      match.seat(3).window.api.restart()
      await settle()
      expect(events.get(3)).toEqual(['restart'])
      expect(code(() => match.seat(3).bridge.applyReplica(old, match.view(3, 1)!))).toBe(
        'STALE_HANDLE',
      )
      screens.set(3, show(match, 3, INITIAL))
      await tick(match, screens, 'depois do restart')
      expect(presentationGroup(match, 3).children).toHaveLength(INITIAL.length)

      // Recomeço da sala: as quatro pontes limpam e a rodada nova volta ao começo.
      const before = screens.get(1)!.get(1)!.handle
      await match.reset()
      await match.step()
      expect(code(() => match.seat(1).bridge.applyReplica(before, match.view(1, 1)!))).toBe(
        'STALE_HANDLE',
      )
      const again = showAll(match)
      await tick(match, again, 'depois do recomeço')
      for (const slot of SLOTS)
        expect(presentationGroup(match, slot).children).toHaveLength(INITIAL.length)
      expect([...match.entity(1, 1)!.position].map((value) => Math.round(value))).toEqual(
        [...GAME_3D_LAYOUT.heroes[1]].map((value) => Math.round(value)),
      )
    } finally {
      await match.close()
    }
  }, 180_000)

  for (const variant of ['cooperative', 'turn-based', 'competitive-action'] as const)
    test(`modo ${variant}: telas iguais ao kernel${variant === 'turn-based' ? ' e vez passada pelo botão E' : ''}`, async () => {
      const match = await open(variant)
      try {
        await match.step(2)
        const screens = showAll(match)
        for (let index = 0; index < 10; index++) await tick(match, screens, variant)
        if (variant === 'turn-based') {
          const keys = keyboard(match, 1)
          match.seat(1).window.key('KeyE', 'keydown')
          keys.send()
          let turn = null as ReturnType<Game3dRoom['effects']>[number] | null
          for (let index = 0; index < 10 && !turn; index++) {
            await tick(match, screens, variant)
            turn = match.effects(1).find((effect) => effect.kind === 'turn') ?? null
          }
          expect(turn === null).toBe(false)
          for (const slot of SLOTS) {
            const effect = match.effects(slot).find((item) => item.effectId === turn!.effectId)!
            match.seat(slot).bridge.presentEffect(effect)
            expect(match.seat(slot).window.hostHud()).toBe('Vez do Jogador 2')
          }
        }
      } finally {
        await match.close()
      }
    }, 120_000)
})
