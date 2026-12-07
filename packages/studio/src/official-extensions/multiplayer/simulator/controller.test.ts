import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import voxel from '../../../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { roomConfig, SCENARIOS } from './__tests__/scenarios'
import { createLocalRoom, FRAME_COMMAND_LIMIT } from './controller'
import {
  type LocalRoomController,
  LocalRoomError,
  type LocalRoomErrorCode,
  NETWORK_PRESETS,
  type NetworkProfile,
  type PlayerViewState,
} from './types'

async function expectCode(action: () => unknown, code: LocalRoomErrorCode) {
  try {
    await action()
  } catch (error) {
    expect(error).toBeInstanceOf(LocalRoomError)
    expect((error as LocalRoomError).code).toBe(code)
    return
  }
  throw new Error(`esperava ${code}`)
}

async function opened(rules: unknown, slots: number[], network?: NetworkProfile) {
  const room = await createLocalRoom(await roomConfig(rules, network ? { network } : {}))
  for (const slot of slots) await room.join(slot)
  await room.start()
  return room
}

async function settle(room: LocalRoomController, max = 120) {
  for (let index = 0; index < max; index++) {
    const { queues } = room.stats()
    if (queues.commands === 0 && queues.pendingActions === 0) {
      if (Object.values(queues.downlinkMessages).every((n) => n === 0)) return
    }
    await room.step()
  }
}

const slow = (latencyMs: number, extra: Partial<NetworkProfile> = {}): NetworkProfile => ({
  ...NETWORK_PRESETS.ideal,
  latencyMs,
  ...extra,
})

describe('sala local: entrada e recusas', () => {
  test('quatro jogadores no máximo; vaga inválida, repetida e quinta são recusadas', async () => {
    const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
    try {
      await expectCode(() => room.start(), 'NOT_ENOUGH_PLAYERS')
      for (const slot of [1, 2, 3, 4]) await room.join(slot)
      for (const bad of [0, 5, 1.5, -1, Number.NaN])
        await expectCode(() => room.join(bad), 'INVALID_SLOT')
      await expectCode(() => room.join(4), 'ALREADY_JOINED')
      await room.start()
      expect(room.stats().players).toEqual([1, 2, 3, 4])
      // Na partida, ninguém entra numa vaga ocupada nem numa quinta.
      await expectCode(() => room.join(2), 'ALREADY_JOINED')
      await expectCode(() => room.join(5), 'INVALID_SLOT')
      await expectCode(() => room.start(), 'WRONG_STATUS')
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('entrada fora do protocolo é recusada sem chegar ao kernel', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      const view = room.view(1)
      await expectCode(() => view.sendInput({ action: 'Pular Alto', values: [] }), 'INVALID_INPUT')
      await expectCode(
        () => view.sendInput({ action: 'move', values: Array.from({ length: 17 }, () => 0) }),
        'INVALID_INPUT',
      )
      await expectCode(() => view.sendInput({ action: 'move', values: [2e6, 0] }), 'INVALID_INPUT')
      await expectCode(
        () => view.sendAction({ action: 'fire', operationId: 'nao-e-uuid' }),
        'INVALID_INPUT',
      )
      await expectCode(
        () => room.injectNetwork({ ...NETWORK_PRESETS.ideal, loss: 0.9 }),
        'INVALID_NETWORK',
      )
      await expectCode(() => room.step(0), 'INVALID_INPUT')
      await expectCode(() => room.step(31), 'INVALID_INPUT')
      await expectCode(() => room.view(3), 'NOT_JOINED')
      await room.step(3)
      expect(room.journal().every((frame) => frame.inputs.length === 0)).toBe(true)
    } finally {
      await room.dispose()
    }
  }, 30_000)
})

describe('sala local: isolamento dos dados privados', () => {
  test('cada jogador vê só a própria carta; segredos do servidor e da autoridade nunca saem', async () => {
    const room = await opened(SCENARIOS.turns2d.rules, [1, 2, 3, 4])
    try {
      const forbidden =
        /authoritativeFrame|checkpoint|privateStates|diagnostics|eventOutcomes|seed|deck-count/
      for (let tick = 0; tick < 40; tick++) {
        await room.step()
        for (const slot of [1, 2, 3, 4] as const) {
          const view = room.view(slot).current()
          const text = JSON.stringify(view)
          expect(forbidden.test(text)).toBe(false)
          // Os dados privados são só os da própria vaga.
          expect(view.confirmed!.privateState.playerSlot).toBe(slot)
          for (const entity of view.confirmed!.privateState.entities)
            expect(entity.ownerSlot).toBe(slot)
          // No estado público, a mão dos outros aparece sem a carta (campo do dono).
          for (const entity of view.confirmed!.publicState.entities)
            expect(entity.fields.some((field) => field.fieldId === 'card')).toBe(false)
        }
      }
      const card = (slot: 1 | 2 | 3 | 4) =>
        room
          .view(slot)
          .current()
          .confirmed!.privateState.entities[0]!.fields.find((field) => field.fieldId === 'card')
      for (const slot of [1, 2, 3, 4] as const) expect(card(slot)).toBeDefined()
    } finally {
      await room.dispose()
    }
  }, 30_000)
})

describe('sala local: rede simulada', () => {
  test('com atraso, o jogador se move na hora pela previsão e a confirmação chega depois', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2], slow(300))
    try {
      const view = room.view(1)
      const start = view.current()
      const x = (state: PlayerViewState) =>
        state.render!.entities.find((entity) => entity.entityId === 1)!.position[0]
      view.sendInput({ action: 'move', values: [1, 0] })
      await room.step()
      const sent = view.current()
      expect(x(sent)).toBeGreaterThan(x(start)) // previsto na hora
      expect(sent.confirmed!.privateState.lastInputSeq).toBeNull() // ainda sem confirmação
      let ticks = 1
      while (view.current().confirmed!.privateState.lastInputSeq === null) {
        await room.step()
        ticks++
      }
      // 300 ms de ida + 300 ms de volta, em ticks de 33,3 ms.
      expect(ticks).toBeGreaterThanOrEqual(Math.floor(600 / (1000 / 30)))
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('ação reenviada e duplicada vale uma vez só: um ponto, um efeito', async () => {
    // Ida de 1 s: a resposta passa da espera de reenvio (1,5 s) e a ação sai de novo.
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2], slow(1000, { duplicate: 0.5 }))
    try {
      const view = room.view(1)
      const id = view.sendAction({ action: 'collect', entityId: 10, values: [10, 0, 1, 0] })
      await room.step(30)
      await room.step(30)
      await settle(room)
      const state = view.current()
      const action = state.actions.find((item) => item.operationId === id)!
      expect(action.attempts).toBeGreaterThan(1)
      expect(action.state).toBe('accepted')
      expect(room.stats().network.duplicated).toBeGreaterThan(0)
      // O kernel deduplicou: a equipe tem um ponto, e o efeito de ponto veio uma vez.
      expect(state.confirmed!.publicState.teams[0]!.score).toBe(1)
      expect(state.effects.filter((effect) => effect.kind === 'score')).toHaveLength(1)
      const ids = state.effects.map((effect) => effect.effectId)
      expect(new Set(ids).size).toBe(ids.length)
      const accepted = room
        .journal()
        .flatMap((frame) => frame.commands)
        .filter((command) => command.operationId === id)
      expect(accepted.length).toBeGreaterThan(1) // chegou mais de uma vez ao kernel
    } finally {
      await room.dispose()
    }
  }, 60_000)

  test(`a sala recusa a ${limits.maxPendingCommandsPerRoom + 1}ª ação sem resposta`, async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2], slow(1000))
    try {
      for (let index = 0; index < limits.maxPendingCommandsPerRoom; index++)
        room.view(index % 2 ? 2 : 1).sendAction({ action: 'fire' })
      await expectCode(() => room.view(1).sendAction({ action: 'fire' }), 'COMMAND_QUEUE_FULL')
      expect(room.stats().queues.pendingActions).toBe(limits.maxPendingCommandsPerRoom)
      await settle(room, 200)
      expect(room.stats().queues.pendingActions).toBe(0)
      room.view(1).sendAction({ action: 'fire' })
    } finally {
      await room.dispose()
    }
  }, 60_000)

  test('na pior rede, a fila de controles de cada jogador fica dentro do limite', async () => {
    const worst: NetworkProfile = {
      latencyMs: 1000,
      jitterMs: 500,
      loss: 0.5,
      duplicate: 0.5,
      reorder: 0.5,
    }
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2, 3, 4], worst)
    try {
      let peak = 0
      for (let tick = 0; tick < 150; tick++) {
        for (const slot of [1, 2, 3, 4])
          room.view(slot).sendInput({ action: 'move', values: [1, 0] })
        await room.step()
        for (const value of Object.values(room.stats().queues.inputs)) peak = Math.max(peak, value)
      }
      expect(peak).toBeGreaterThan(0)
      expect(peak).toBeLessThanOrEqual(limits.maxQueuedInputsPerPlayer)
      // Um controle por vaga por frame, sempre.
      for (const frame of room.journal()) {
        const slots = frame.inputs.map((input) => input.playerSlot)
        expect(new Set(slots).size).toBe(slots.length)
      }
      expect(room.stats().network.staleInputs).toBeGreaterThan(0)
    } finally {
      await room.dispose()
    }
  }, 60_000)
})

describe('sala local: pausa, reset e descarte', () => {
  test('pausada, a sala não avança; retomada, continua do mesmo tick', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      await room.step(5)
      room.pause()
      expect(room.status).toBe('paused')
      await expectCode(() => room.step(), 'PAUSED')
      expect(room.stats().tick).toBe(6)
      await expectCode(() => room.pause(), 'WRONG_STATUS')
      room.resume()
      await room.step()
      expect(room.stats().tick).toBe(7)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('um movimento que chega com a sala pausada fica para o próximo tick, sem derrubar ninguém', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      await room.step(2)
      const view = room.view(1)
      const x = () =>
        view.current().confirmed!.publicState.entities.find((entity) => entity.entityId === 1)!
          .position[0]
      room.pause()
      const before = x()
      // O "soltar a tecla" ou o último movimento ainda a caminho quando a pausa entra.
      expect(() => view.sendInput({ action: 'move', values: [1, 0] })).not.toThrow()
      await expectCode(() => room.step(), 'PAUSED')
      expect(x()).toBe(before)
      room.resume()
      await room.step(3)
      expect(x()).toBeGreaterThan(before)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('uma ação que chega com a sala pausada espera na fila e o kernel decide depois de continuar', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      await room.step(2)
      const view = room.view(1)
      room.pause()
      // Espaço ou E no último tick antes da pausa: a ação sai depois de pause().
      let first = ''
      let second = ''
      expect(() => {
        first = view.sendAction({ action: 'fire' })
        second = view.sendAction({ action: 'fire' })
      }).not.toThrow()
      await expectCode(() => room.step(), 'PAUSED')
      // Pausada, nada é confirmado: as duas esperam na fila limitada da sala.
      expect(room.stats().queues.pendingActions).toBe(2)
      room.resume()
      await settle(room)
      const actions = view.current().actions
      const decided = [first, second].map((id) => {
        const item = actions.find((action) => action.operationId === id)
        return `${item?.state}:${item?.code}`
      })
      // As duas chegam ao kernel e têm resposta, como se a sala estivesse rodando: a primeira
      // vale; a segunda, enviada com a mesma revisão esperada, é recusada pelo kernel como velha
      // (a mesma regra de duas ações no mesmo tick). Nenhuma derruba a participação.
      expect(decided).toEqual(['accepted:null', 'refused:STALE_GENERATION'])
      expect(room.stats().queues.pendingActions).toBe(0)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('reset com mensagens a caminho: nada da rodada anterior chega na nova', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2], slow(800))
    try {
      room.view(1).sendInput({ action: 'move', values: [1, 0] })
      room.view(1).sendAction({ action: 'fire' })
      await room.step(5)
      expect(room.stats().queues.commands + room.stats().queues.inputs[1]).toBeGreaterThan(0)
      await room.reset()
      expect(room.status).toBe('lobby')
      const after = room.stats()
      expect(after.liveKernelInstances).toBe(0)
      expect(after.queues.commands).toBe(0)
      expect(after.queues.inputs[1]).toBe(0)
      expect(after.queues.pendingActions).toBe(0)
      expect(after.journal.frames).toBe(0)
      await room.start()
      await room.step(30)
      await room.step(30)
      const frames = room.journal()
      expect(
        frames.every((frame) => frame.inputs.length === 0 && frame.commands.length === 0),
      ).toBe(true)
      expect(room.view(1).current().actions).toEqual([])
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('visões, assinantes e passos de antes do reset nunca mexem na rodada nova', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      const old = room.view(1)
      let calls = 0
      old.subscribe(() => calls++)
      await room.step()
      expect(calls).toBe(1)
      const pending = room.step(10) // pedido antes do reset
      const reset = room.reset()
      await pending
      await reset
      expect(room.stats().tick).toBe(0)
      await room.start()
      await room.step(5)
      expect(calls).toBe(1)
      await expectCode(() => old.current(), 'STALE_VIEW')
      await expectCode(() => old.sendInput({ action: 'move', values: [1, 0] }), 'STALE_VIEW')
      await expectCode(() => old.subscribe(() => undefined), 'STALE_VIEW')
      expect(room.view(1).current().tick).toBe(6)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('descarte é idempotente e solta todas as instâncias', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2, 3])
    expect(room.stats().liveKernelInstances).toBe(4)
    await room.step(3)
    await Promise.all([room.dispose(), room.dispose()])
    await room.dispose()
    expect(room.status).toBe('disposed')
    expect(room.stats().liveKernelInstances).toBe(0)
    await expectCode(() => room.step(), 'DISPOSED')
    await expectCode(() => room.join(1), 'DISPOSED')
    await expectCode(() => room.view(1), 'DISPOSED')
  }, 30_000)

  test('sair e voltar: a vaga volta com época nova; fora da janela, o pedido espera sem ocupar vaga', async () => {
    // Voxel: fase cooperativa com entrada em ponto seguro (janela de 30 ticks).
    const room = await opened(voxel, [1, 2, 3])
    try {
      await room.leave(2)
      await room.step()
      expect(room.stats().players).toEqual([1, 3])
      await expectCode(() => room.view(2), 'NOT_JOINED')
      await room.join(2)
      await room.step()
      expect(room.stats().players).toEqual([1, 2, 3])
      expect(room.view(2).current().seatEpoch).toBe(2)
      // Depois da janela de admissão, quem entra fica esperando.
      await room.step(20)
      await room.step(20)
      await room.join(4)
      await room.step(5)
      expect(room.stats().pendingJoins).toEqual([4])
      expect(room.stats().players).toEqual([1, 2, 3])
      await room.leave(4) // desiste da espera
      expect(room.stats().pendingJoins).toEqual([])
    } finally {
      await room.dispose()
    }
  }, 30_000)
})

describe('sala local: achados da revisão', () => {
  test('muitas ações no mesmo tick não derrubam a sala: o frame leva no máximo 32', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      const id = 'a0000000-0000-4000-8000-0000000000aa'
      for (let index = 0; index < 33; index++)
        room.view(1).sendAction({ action: 'fire', operationId: id })
      await room.step(5)
      expect(room.status).toBe('running')
      expect(room.journal().every((frame) => frame.commands.length <= FRAME_COMMAND_LIMIT)).toBe(
        true,
      )
      // Repeated submission of the same logical request no longer allocates
      // unbounded copies. Wire duplication is exercised with distinct actions below.
      expect(room.journal().flatMap((frame) => frame.commands)).toHaveLength(1)
    } finally {
      await room.dispose()
    }
    // Com duplicatas da rede: 16 ações por vaga em duas vagas.
    const busy = await opened(SCENARIOS.cooperation2d.rules, [1, 2], slow(100, { duplicate: 0.5 }))
    try {
      for (let index = 0; index < 16; index++)
        for (const slot of [1, 2]) busy.view(slot).sendAction({ action: 'fire' })
      await busy.step(30)
      await settle(busy)
      expect(busy.status).toBe('running')
      expect(busy.stats().network.duplicated).toBeGreaterThan(0)
      expect(busy.journal().flatMap((frame) => frame.commands).length).toBeGreaterThan(
        FRAME_COMMAND_LIMIT,
      )
      expect(busy.journal().every((frame) => frame.commands.length <= FRAME_COMMAND_LIMIT)).toBe(
        true,
      )
      expect(busy.stats().queues.pendingActions).toBe(0)
    } finally {
      await busy.dispose()
    }
  }, 60_000)

  test('controle e ação fora das regras são recusados na hora e a sala continua', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      const view = room.view(1)
      for (const values of [[5, 5], [1], [0.5, 0.5, 0.5]])
        await expectCode(() => view.sendInput({ action: 'move', values }), 'INVALID_INPUT')
      await expectCode(
        () => view.sendInput({ action: 'acao-que-nao-existe', values: [] }),
        'INVALID_INPUT',
      )
      // UUID maiúsculo (36 caracteres) passa no formato do protocolo, mas não no do kernel.
      await expectCode(
        () =>
          view.sendAction({ action: 'fire', operationId: 'A0000000-0000-4000-8000-000000000001' }),
        'INVALID_INPUT',
      )
      await expectCode(() => view.sendAction({ action: 'fire', values: [1] }), 'INVALID_INPUT')
      view.sendInput({ action: 'move', values: [1, 0] })
      await room.step(5)
      expect(room.status).toBe('running')
      expect(room.stats().liveKernelInstances).toBe(3)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('quem entra no meio da partida não faz o passo esperar a previsão compilar', async () => {
    const room = await opened(voxel, [1, 3])
    try {
      await room.join(2)
      await room.step()
      expect(room.stats().players).toEqual([1, 2, 3])
      // O passo terminou antes da previsão do novo jogador ficar pronta.
      expect(room.view(2).current().connected).toBe(false)
      for (let tick = 0; tick < 60 && !room.view(2).current().connected; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 20))
        await room.step()
      }
      const view = room.view(2).current()
      expect(view.connected).toBe(true)
      expect(view.confirmed!.privateState.playerSlot).toBe(2)
      await room.step(3)
      expect(room.view(2).current().confirmed!.publicState.tick).toBe(room.stats().tick)
      expect(room.status).toBe('running')
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('recomeçar mantém a internet escolhida para cada jogador', async () => {
    const room = await opened(SCENARIOS.cooperation2d.rules, [1, 2])
    try {
      room.injectNetwork(NETWORK_PRESETS['bad-wifi'], 2)
      await room.reset()
      await room.start()
      expect(room.view(2).current().network).toEqual(NETWORK_PRESETS['bad-wifi'])
      expect(room.view(1).current().network).toEqual(NETWORK_PRESETS.ideal)
    } finally {
      await room.dispose()
    }
  }, 30_000)

  test('descartar durante o começo deixa a sala descartada, nunca parada por erro', async () => {
    const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
    await room.join(1)
    await room.join(2)
    const starting = room.start().catch(() => undefined)
    await room.dispose()
    await starting
    expect(room.status).toBe('disposed')
    expect(room.stats().failure).toBeNull()
    expect(room.stats().liveKernelInstances).toBe(0)
  }, 30_000)
})

describe('sala local: cem ciclos', () => {
  test('100 ciclos de começar, jogar e recomeçar, e 20 de criar e descartar, sem sobrar nada', async () => {
    const config = await roomConfig(SCENARIOS.cooperation2d.rules, {
      network: NETWORK_PRESETS['bad-wifi'],
    })
    Bun.gc(true)
    const before = process.memoryUsage().rss
    const room = await createLocalRoom(config)
    for (const slot of [1, 2, 3, 4]) await room.join(slot)
    for (let cycle = 0; cycle < 100; cycle++) {
      await room.start()
      room.view(1).sendInput({ action: 'move', values: [1, 0] })
      room.view(2).sendAction({ action: 'fire' })
      await room.step(3)
      await room.reset()
      const stats = room.stats()
      expect(stats.liveKernelInstances).toBe(0)
      expect(stats.queues.commands + stats.queues.pendingActions).toBe(0)
      expect(Object.values(stats.queues.inputs).every((n) => n === 0)).toBe(true)
      expect(Object.values(stats.queues.downlinkBytes).every((n) => n === 0)).toBe(true)
    }
    expect(room.stats().generation).toBe(101)
    await room.dispose()
    for (let cycle = 0; cycle < 20; cycle++) {
      const other = await createLocalRoom(config)
      await other.join(1)
      await other.join(2)
      await other.start()
      await other.step(2)
      await other.dispose()
      expect(other.stats().liveKernelInstances).toBe(0)
    }
    Bun.gc(true)
    const growth = process.memoryUsage().rss - before
    // 600 instâncias de 32 MiB passaram por aqui; o que sobra é bem menor que uma sala viva.
    expect(growth).toBeLessThan(5 * 32 * 1024 * 1024)
  }, 300_000)
})
