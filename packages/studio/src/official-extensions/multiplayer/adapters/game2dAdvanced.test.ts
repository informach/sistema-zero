import { afterAll, describe, expect, test } from 'bun:test'
import type { PlayerSlot } from '@sistemazero/core/multiplayer'
import { PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { LocalRoomError, NETWORK_PRESETS } from '../simulator/types'
import { restoreGameKitCanvas } from './__fixtures__/game2dAdvanced/gameKitWindow'
import {
  type AdvancedMatch,
  type AdvancedSeat,
  expectedPixel,
  openAdvancedMatch,
  SLOTS,
} from './__fixtures__/game2dAdvanced/match'
import {
  ADVANCED_LAYOUT,
  type AdvancedRulesVariant,
  compileAdvancedRules,
} from './__fixtures__/game2dAdvanced/rules'
import { GAME_2D_ADVANCED_KERNEL_PHYSICS } from './game2dAdvancedPhysics'

afterAll(restoreGameKitCanvas)

const compiled = new Map<AdvancedRulesVariant, unknown>()
async function open(
  variant: AdvancedRulesVariant = 'competitive-action',
  bad: boolean | 'unstable-mobile' = false,
) {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant))
    compiled.set(variant, (await compileAdvancedRules(variant, kernel.hash)).rules)
  return openAdvancedMatch({
    rules: compiled.get(variant),
    kernel,
    network: bad ? NETWORK_PRESETS[bad === true ? 'bad-wifi' : bad] : undefined,
  })
}

/**
 * O que vale em todo tick, em toda janela: uma réplica por entidade do kernel, na geração atual,
 * com o dono certo, no lugar que o kernel decidiu (previsto ou confirmado), desenhada uma vez;
 * moeda escondida só quando o kernel diz; privado só na janela do dono; nenhum erro do adaptador.
 */
function checkSeat(seat: AdvancedSeat) {
  if (!seat.state || !seat.adapter) return
  const at = `vaga ${seat.slot}, tick ${seat.state.publicState.tick}`
  expect(seat.record.errors, at).toEqual([])
  const entities = seat.state.publicState.entities
  expect(
    [...seat.record.bound.keys()].sort((a, b) => a - b),
    at,
  ).toEqual(entities.map((entity) => entity.entityId).sort((a, b) => a - b))
  const drawn = seat.window.drawnCharacters()
  for (const entity of entities) {
    const bound = seat.record.bound.get(entity.entityId)!
    expect(bound.generation, `${at}: geração da ${entity.entityId}`).toBe(entity.generation)
    expect(seat.host.findBoundEntity(entity.entityId), at).toBe(bound.handle)
    const view = seat.record.views.get(entity.entityId)!
    expect(view.ownerSlot, at).toBe(entity.ownerSlot)
    expect(view.presentation.owned, at).toBe(entity.ownerSlot === seat.slot)
    const expected = expectedPixel(seat, entity.entityId)!
    expect(
      Math.abs(expected.character.x - expected.x),
      `${at}: x da ${entity.entityId}`,
    ).toBeLessThan(1e-6)
    expect(
      Math.abs(expected.character.y - expected.y),
      `${at}: y da ${entity.entityId}`,
    ).toBeLessThan(1e-6)
    expect(
      drawn.filter((character) => character === bound.character),
      at,
    ).toHaveLength(1)
    const taken = entity.fields.find((field) => field.fieldId === 'taken')
    if (taken) expect(bound.character.opacity, at).toBe(taken.value === true ? 0 : 1)
    const privateKeys = Object.keys(view.presentation).filter((key) => key.startsWith('private.'))
    if (entity.ownerSlot !== seat.slot) expect(privateKeys, at).toEqual([])
  }
  const ids = seat.record.presented
  expect(new Set(ids).size, `${at}: efeito repetido`).toBe(ids.length)
}

async function run(match: AdvancedMatch, ticks: number, each?: () => void) {
  for (let index = 0; index < ticks; index++) {
    await match.advance()
    for (const seat of match.seats.values()) checkSeat(seat)
    each?.()
  }
}

function finish(match: AdvancedMatch) {
  for (const seat of match.seats.values()) {
    // Nenhum efeito confirmado ficou sem aparecer.
    for (const id of seat.seen) expect(seat.record.presented).toContain(id)
  }
}

const entity = (match: AdvancedMatch, id: number, viewer: PlayerSlot = 2) =>
  match.seat(viewer).state!.publicState.entities.find((item) => item.entityId === id)!

describe('adaptador do Jogo 2D Avançado com o kernel real e quatro janelas', () => {
  test('plataforma móvel: a réplica segue o kernel e leva o herói que está nela', async () => {
    const match = await open()
    try {
      await run(match, 3)
      const xs: number[] = []
      const rides: number[] = []
      const heights: number[] = []
      await run(match, 150, () => {
        xs.push(entity(match, 50).position[0])
        rides.push(entity(match, 4).position[0] - entity(match, 50).position[0])
        heights.push(entity(match, 4).position[1])
      })
      const range = GAME_2D_ADVANCED_KERNEL_PHYSICS.movingPlatform.range
      // A plataforma vai e volta ao redor do início, dentro do alcance do catálogo.
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(range)
      expect(Math.max(...xs)).toBeLessThan(ADVANCED_LAYOUT.platform.start[0] + range + 0.5)
      // O herói 4 começa sobre ela e, pelo atrito que o kernel decide, anda junto: escorrega um
      // pouco na virada (o kernel não "carrega" como a campanha), mas nunca sai de cima dela.
      const reach = 28 / 16 / 2 + 12 / 16 / 2
      expect(Math.max(...rides.map(Math.abs))).toBeLessThan(reach)
      expect(Math.min(...heights)).toBeGreaterThan(2.5)
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('salto pelo teclado: sobe e volta pelo kernel, na altura da física da campanha', async () => {
    const match = await open()
    try {
      await run(match, 5)
      const ground = entity(match, 1).position[1]
      const before = entity(match, 2).position
      let apex = ground
      let highestOnScreen = Number.POSITIVE_INFINITY
      match.seat(1).window.key(' ', 'keydown')
      await run(match, 40, () => {
        apex = Math.max(apex, entity(match, 1).position[1])
        // Na janela do Jogador 3 o herói 1 sobe na tela (y do canvas diminui).
        highestOnScreen = Math.min(highestOnScreen, match.seat(3).record.bound.get(1)!.character.y)
      })
      match.seat(1).window.key(' ', 'keyup')
      expect(Math.abs(apex - ground - GAME_2D_ADVANCED_KERNEL_PHYSICS.jumpHeight)).toBeLessThan(0.1)
      expect(entity(match, 1).position[1]).toBeCloseTo(ground, 2)
      const landed = match.seat(3).record.bound.get(1)!.character.y
      expect(landed - highestOnScreen).toBeCloseTo((apex - ground) * 16, 0)
      // Só o herói 1 pulou.
      expect(entity(match, 2).position[0]).toBeCloseTo(before[0], 3)
      expect(entity(match, 2).position[1]).toBeCloseTo(before[1], 2)
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('andar com a tecla segurada e parar na parede: a colisão é do kernel', async () => {
    const match = await open()
    try {
      await run(match, 3)
      match.seat(1).window.key('ArrowLeft', 'keydown')
      await run(match, 30)
      const wallFace = ADVANCED_LAYOUT.walls.left + 0.5
      const hero = entity(match, 1)
      // Parou encostado na parede (meio herói = 6 px = 0,375 tile), sem atravessar.
      expect(hero.position[0]).toBeCloseTo(wallFace + 0.375, 2)
      match.seat(1).window.key('ArrowLeft', 'keyup')
      await run(match, 5)
      // Soltou: o kernel recebeu andar zero e o herói ficou parado.
      const stopped = entity(match, 1).position[0]
      await run(match, 5)
      expect(entity(match, 1).position[0]).toBe(stopped)
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('celular instável: soltar a tecla em chão livre para o herói, mesmo com pacote perdido', async () => {
    const match = await open('competitive-action', 'unstable-mobile')
    try {
      await run(match, 3)
      for (let tap = 0; tap < 10; tap++) {
        // Andadas para a direita: sem a soltura, o herói correria sem parar (e voltaria pelos
        // espinhos em laço). A rede instável atrasa o estado confirmado em mais de um segundo,
        // por isso as esperas vão até três segundos; a tecla fica segurada o bastante para o
        // andar chegar ao kernel.
        match.seat(3).window.key('ArrowRight', 'keydown')
        await run(match, 12)
        match.seat(3).window.key('ArrowRight', 'keyup')
        // Primeiro o estado confirmado mostra o toque (andando); depois, a soltura (parado).
        let waited = 0
        while (entity(match, 3).velocity[0] === 0 && waited < 90) {
          await run(match, 1)
          waited++
        }
        expect(entity(match, 3).velocity[0], `toque ${tap}: o toque não chegou`).not.toBe(0)
        waited = 0
        while (entity(match, 3).velocity[0] !== 0 && waited < 90) {
          await run(match, 1)
          waited++
        }
        expect(entity(match, 3).velocity[0], `toque ${tap}: ainda andando`).toBe(0)
        await run(match, 6)
        expect(entity(match, 3).velocity[0], `toque ${tap}: voltou a andar`).toBe(0)
      }
      finish(match)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('a ponte limpa com o adaptador ligado: ele troca os handles e segue apresentando', async () => {
    const match = await open()
    try {
      await run(match, 3)
      // Uma troca de execução sem aviso: os handles do adaptador morrem.
      match.seat(2).host.clear()
      await run(match, 3)
      expect(match.seat(2).record.errors).toEqual([])
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('coleta concorrente: um aceite, a moeda some quando o kernel decide, um ponto por janela', async () => {
    const match = await open()
    try {
      await run(match, 3)
      const coin = ADVANCED_LAYOUT.coins[0]!
      const values = [coin.id, 0, 1, 0]
      const one = match.seat(1).view!.sendAction({ action: 'collect', entityId: coin.id, values })
      const two = match.seat(2).view!.sendAction({ action: 'collect', entityId: coin.id, values })
      await run(match, 10)
      const states = [
        match
          .seat(1)
          .view!.current()
          .actions.find((action) => action.operationId === one),
        match
          .seat(2)
          .view!.current()
          .actions.find((action) => action.operationId === two),
      ]
      expect(states.filter((action) => action?.state === 'accepted')).toHaveLength(1)
      expect(states.filter((action) => action?.state === 'refused')).toHaveLength(1)
      expect(match.seat(2).state!.publicState.teams[0]!.score).toBe(1)
      for (const slot of SLOTS) {
        const seat = match.seat(slot)
        expect(seat.record.presentedKinds.filter((kind) => kind === 'score')).toHaveLength(1)
        expect(seat.record.bound.get(coin.id)!.character.opacity).toBe(0)
      }
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('espinhos e respawn: volta ao início, teleporte aparece uma vez, câmera treme só na própria janela', async () => {
    const match = await open()
    try {
      await run(match, 3)
      match.seat(3).window.key('ArrowRight', 'keydown')
      await run(match, 120, () => {
        if (entity(match, 3).transformEpoch > 1) match.seat(3).window.key('ArrowRight', 'keyup')
      })
      const hero = entity(match, 3)
      expect(hero.transformEpoch).toBe(2)
      expect(hero.position[0]).toBeCloseTo(ADVANCED_LAYOUT.respawn[0], 0)
      for (const slot of SLOTS) {
        const seat = match.seat(slot)
        expect(seat.record.presentedKinds.filter((kind) => kind === 'teleport')).toHaveLength(1)
        expect(seat.window.shakes()).toBe(slot === 3 ? 1 : 0)
      }
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('rede ruim: o privado do herói chega só à janela do dono e a tela segue o kernel', async () => {
    const match = await open('competitive-action', true)
    try {
      await run(match, 45)
      for (const slot of SLOTS) {
        const own = match.seat(slot).record.views.get(slot)!
        expect(Object.keys(own.presentation)).toContain('private.token')
      }
      finish(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('pausa, restart pela prévia, restart do projeto e recomeço da sala', async () => {
    const match = await open()
    try {
      await run(match, 3)
      // Pausa com a seta apertada: passo recusado e, na volta, o herói para.
      match.seat(1).window.key('ArrowRight', 'keydown')
      await run(match, 3)
      match.room.pause()
      for (const seat of match.seats.values()) seat.host.stop()
      let refused = false
      try {
        await match.room.step()
      } catch (error) {
        refused = error instanceof LocalRoomError && error.code === 'PAUSED'
      }
      expect(refused).toBe(true)
      match.seat(1).window.key('ArrowRight', 'keyup')
      match.room.resume()
      for (const seat of match.seats.values()) seat.host.resume()
      await run(match, 6)
      const parked = entity(match, 1).position[0]
      await run(match, 4)
      expect(entity(match, 1).position[0]).toBe(parked)

      // Restart do próprio projeto na janela 3: a partida é do kernel, as réplicas ficam.
      const before = match.seat(3).record.bound.get(1)!.handle
      match.seat(3).window.api.restartGame()
      await run(match, 2)
      expect(match.seat(3).record.bound.get(1)!.handle).toBe(before)

      // Restart da execução pela prévia na janela 2: handle antigo recusado, réplicas novas.
      const old = match.seat(2).record.bound.get(1)!.handle
      const oldView = match.seat(2).record.views.get(1)!
      match.seat(2).host.restart()
      expect(() => match.seat(2).host.applyReplica(old, oldView)).toThrow(PresentationError)
      await run(match, 2)
      expect(match.seat(2).record.bound.get(1)!.handle.generation).toBe(old.generation + 1)

      // Recomeço da sala: nada duplicado e o handle da rodada anterior não vale.
      const previous = match.seat(1).record.bound.get(1)!.handle
      const previousView = match.seat(1).record.views.get(1)!
      // Seta segurada durante o recomeço: o adaptador novo já recebe o andar.
      match.seat(1).window.key('ArrowRight', 'keydown')
      await match.resetRoom()
      await run(match, 3)
      expect(() => match.seat(1).host.applyReplica(previous, previousView)).toThrow(
        'execução anterior',
      )
      const startX = entity(match, 1).position[0]
      await run(match, 6)
      expect(entity(match, 1).position[0]).toBeGreaterThan(startX + 0.5)
      match.seat(1).window.key('ArrowRight', 'keyup')
      finish(match)
    } finally {
      await match.close()
    }
    // Fim da sala: nada ficou ligado nas janelas.
    for (const seat of match.seats.values()) {
      expect(seat.record.subscriptions).toBe(0)
      expect(() => seat.host.findBoundEntity(1)).toThrow('descartada')
    }
  }, 120_000)

  for (const variant of ['cooperative', 'turn-based', 'competitive-action'] as const)
    test(`modo ${variant}: andar, pular e coletar seguem o kernel`, async () => {
      const match = await open(variant)
      try {
        await run(match, 3)
        match.seat(1).window.key('ArrowRight', 'keydown')
        match.seat(1).window.key(' ', 'keydown')
        await run(match, 6)
        match.seat(1).window.key('ArrowRight', 'keyup')
        const coin = ADVANCED_LAYOUT.coins[0]!
        match.seat(1).view!.sendAction({
          action: 'collect',
          entityId: coin.id,
          values: [coin.id, 0, 1, 0],
        })
        await run(match, 20)
        expect(entity(match, 1).position[0]).toBeGreaterThan(ADVANCED_LAYOUT.heroes[1][0])
        finish(match)
      } finally {
        await match.close()
      }
    }, 120_000)
})
