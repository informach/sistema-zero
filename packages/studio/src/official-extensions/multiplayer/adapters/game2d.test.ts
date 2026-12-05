import { describe, expect, test } from 'bun:test'
import type { KernelEffect } from '@sistemazero/core/multiplayer'
import fixture from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  createGame2dWindow,
  FAMILY_GAME_SCRIPT,
  observeRuntime,
} from '../../../../tests/multiplayer/game2dWindow'
import {
  type AuthorizedEntityView,
  encodeParticipantState,
  encodePredictionRender,
  type Game2dRuntimeBridge,
} from '../adapter-runtime-contract'
import { roomConfig } from '../simulator/__tests__/scenarios'
import { createLocalRoom } from '../simulator/controller'
import { simulatorControls } from '../simulator/rulesControls'
import type { LocalRoomController, PlayerView } from '../simulator/types'
import { createGame2dAdapter, GAME_2D_PRESENTATION } from './game2d'
import { createGame2dRuntimeBridge, type Game2dReplicaAppearance } from './game2dRuntimeBridge'

const APPEARANCE: Game2dReplicaAppearance[] = [
  { w: 16, h: 16, color: '#38bdf8', ownColor: '#facc15' },
  { w: 10, h: 10, color: '#fbbf24', hiddenWhen: 'field.taken' },
  { w: 4, h: 4, color: '#f472b6' },
  { w: 400, h: 4, color: '#334155' },
  { w: 10, h: 10, color: '#a3e635' },
]

function seat(room: LocalRoomController, slot: 1 | 2) {
  const window = createGame2dWindow(FAMILY_GAME_SCRIPT)
  const observed = observeRuntime(window.api)
  const host = createGame2dRuntimeBridge({
    api: observed.api,
    events: window.events,
    context: () => window.context,
    appearance: APPEARANCE,
    descriptor: GAME_2D_PRESENTATION,
    controls: simulatorControls(fixture),
  })
  const presented: KernelEffect[] = []
  const views: AuthorizedEntityView[] = []
  let subscriptions = 0
  // Só observa: o adaptador recebe a ponte real, com a apresentação gravada ao passar.
  const bridge: Game2dRuntimeBridge = {
    ...host,
    createReplica: (view) => {
      views.push(view)
      return host.createReplica(view)
    },
    applyReplica: (handle, view) => {
      views.push(view)
      host.applyReplica(handle, view)
    },
    presentEffect: (effect) => {
      presented.push(effect)
      host.presentEffect(effect)
    },
    subscribeInput: (listener) => {
      subscriptions++
      const stop = host.subscribeInput(listener)
      return () => {
        subscriptions--
        stop()
      }
    },
    subscribeLifecycle: (listener) => {
      subscriptions++
      const stop = host.subscribeLifecycle(listener)
      return () => {
        subscriptions--
        stop()
      }
    },
  }
  const adapter = createGame2dAdapter(bridge)
  const view = room.view(slot)
  return {
    slot,
    window,
    observed,
    host,
    adapter,
    view,
    presented,
    views,
    subscriptions: () => subscriptions,
  }
}

type Seat = ReturnType<typeof seat>

function present(seat: Seat) {
  const state = seat.view.current()
  if (!state.confirmed) return
  seat.adapter.applyConfirmed(encodeParticipantState(state.confirmed), state.effects)
  if (state.render) seat.adapter.applyPredicted(encodePredictionRender(state.render))
  seat.window.frame()
}

async function tick(room: LocalRoomController, seats: Seat[], count = 1) {
  for (let index = 0; index < count; index++) {
    for (const each of seats) {
      for (const input of each.adapter.collectInput(room.stats().tick + 1))
        each.view.sendInput({ action: input.action, values: input.values })
    }
    await room.step()
    for (const each of seats) present(each)
  }
}

const entitiesOf = (view: PlayerView) => view.current().confirmed!.publicState.entities

test('uma partida longa não reapresenta um efeito confirmado antigo após 1.024 efeitos', async () => {
  const base = structuredClone(fixture)
  const rules = {
    ...base,
    actions: [
      ...base.actions,
      {
        id: 'continuous-score',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [{ kind: 'score', teamId: 'family', value: { kind: 'literal', value: 1 } }],
      },
    ],
  }
  const room = await createLocalRoom(await roomConfig(rules))
  let current: Seat | undefined
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    current = seat(room, 1)
    await current.adapter.attach({ playerSlot: 1, rules })
    await tick(room, [current], 1_050)
    const scores = current.presented.filter((effect) => effect.kind === 'score')
    expect(scores.length).toBeGreaterThan(1_024)
    const first = scores[0]
    if (!first) throw new Error('O kernel não emitiu o efeito da prova')
    const before = current.presented.length
    const state = current.view.current().confirmed
    if (!state) throw new Error('Sem estado confirmado')
    current.adapter.applyConfirmed(encodeParticipantState(state), [first])
    expect(current.presented).toHaveLength(before)
    const epoch = state.privateState.seatEpoch + 1
    const adapter = current.adapter
    expect(() =>
      adapter.applyConfirmed(encodeParticipantState(state), [
        {
          ...first,
          recipient: 1,
          seatEpoch: epoch,
          effectId: `${first.tick}:p1.${epoch}:1`,
        },
      ]),
    ).toThrow('Os efeitos desta partida são inválidos.')
    expect(current.presented).toHaveLength(before)
    await tick(room, [current])
    expect(current.presented.length).toBeGreaterThan(before)
  } finally {
    current?.adapter.detach()
    current?.host.dispose()
    await room.dispose()
  }
}, 60_000)

describe('adaptador do Jogo 2D com o kernel real', () => {
  test('mostra o que o kernel decidiu, uma vez, e sai limpo', async () => {
    const room = await createLocalRoom(await roomConfig(fixture))
    try {
      await room.join(1)
      await room.join(2)
      await room.start()
      const seats = [seat(room, 1), seat(room, 2)]
      for (const each of seats) await each.adapter.attach({ playerSlot: each.slot, rules: fixture })
      await tick(room, seats, 3)

      for (const each of seats) {
        // Uma réplica por entidade do kernel, sem duplicata.
        expect(each.observed.liveReplicas()).toHaveLength(entitiesOf(each.view).length)
      }

      // Coleta da moeda 10 pelo jogador 1: o kernel decide e as duas telas escondem a moeda.
      seats[0]!.view.sendAction({ action: 'collect', entityId: 10, values: [10, 0, 1, 0] })
      await tick(room, seats, 10)
      for (const each of seats) {
        const coin = each.views.filter((view) => view.entityId === 10).at(-1)!
        expect(coin.presentation['field.taken']).toBe(true)
        const scores = each.presented.filter((effect) => effect.kind === 'score')
        // A sala reenvia a mesma janela de efeitos a cada passo; o ponto aparece uma vez.
        expect(scores).toHaveLength(1)
      }

      // Teclado na janela 1 move só o herói 1, pelo kernel.
      const before = entitiesOf(seats[0]!.view).find((entity) => entity.entityId === 1)!
      seats[0]!.window.key('ArrowRight', 'keydown')
      await tick(room, seats, 15)
      seats[0]!.window.key('ArrowRight', 'keyup')
      const after = entitiesOf(seats[1]!.view).find((entity) => entity.entityId === 1)!
      expect(after.position[0]).toBeGreaterThan(before.position[0])

      // O privado do herói 1 só passa pela janela 1.
      const privateKeys = (each: Seat) =>
        each.views.filter((view) =>
          Object.keys(view.presentation).some((k) => k.startsWith('private.')),
        )
      expect(privateKeys(seats[0]!).every((view) => view.ownerSlot === 1)).toBe(true)
      expect(privateKeys(seats[1]!).every((view) => view.ownerSlot === 2)).toBe(true)

      // Restart do jogo na janela 1: réplicas novas (o HUD da ponte sai junto), cenário intacto.
      seats[0]!.window.api.restart()
      expect(seats[0]!.observed.liveReplicas()).toHaveLength(entitiesOf(seats[0]!.view).length)
      expect(seats[0]!.window.global('cenario')).toBeTruthy()

      for (const each of seats) {
        each.adapter.detach()
        // O HUD de placar é da ponte; o adaptador tirou as réplicas e as assinaturas.
        expect(each.observed.liveReplicas()).toHaveLength(0)
        expect(each.subscriptions()).toBe(0)
        each.host.dispose()
        expect(each.observed.liveSprites()).toHaveLength(0)
        expect(each.window.errors).toEqual([])
      }
    } finally {
      await room.dispose()
    }
  }, 60_000)
})
