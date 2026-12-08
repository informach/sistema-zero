import { afterEach, expect } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import type { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import { ROOM_CLOSE_CODES } from '../../src/infrastructure/colyseus/authoritative-room'
import { dbTest } from '../helpers/db-test'
import { key } from '../helpers/room-service'
import {
  manifestFor,
  Player,
  post,
  type RoomsHarness,
  startRooms,
  until,
} from '../helpers/rooms-app'

const harnesses: RoomsHarness[] = []
afterEach(async () => {
  for (const harness of harnesses.splice(0)) await harness.dispose()
})

/** O banco da posse passa a pendurar (nunca responde) ou a recusar, a partir do sinal. */
function faultyRenew(
  mode: { value: 'ok' | 'hang' | 'refuse' },
  calls: { inFlight: number; max: number },
) {
  return (store: RoomRuntimeStore): RoomRuntimeStore =>
    new Proxy(store, {
      get(target, property, receiver) {
        if (property !== 'renew') return Reflect.get(target, property, receiver)
        return async (roomId: string, generation: number) => {
          if (mode.value === 'ok') return target.renew(roomId, generation)
          calls.inFlight++
          calls.max = Math.max(calls.max, calls.inFlight)
          if (mode.value === 'hang') return new Promise<boolean>(() => {})
          calls.inFlight--
          throw new Error('banco recusou a conexão')
        }
      },
    })
}

async function playing(harness: RoomsHarness) {
  const host = new Player(harness)
  const manifest = manifestFor(race2d, harness.kernelHash)
  harness.artifacts.register(manifest.rulesHash, race2d)
  const binding = harness.publications.register(manifest)
  const created = await post<{ room: { roomId: string; generation: number } }>(
    harness,
    '/v1/rooms',
    host.actor,
    { origin: { kind: 'publication', publicationId: binding.publicationId } },
    { 'idempotency-key': key() },
  )
  const { roomId, generation } = created.body.room
  const two = new Player(harness)
  for (const player of [host, two]) await player.join(roomId, generation)
  for (const player of [host, two]) player.send(ROOM_CLIENT_MESSAGES.ready)
  await until(() => host.info?.ready.length === 2, 'prontos')
  host.send(ROOM_CLIENT_MESSAGES.start)
  await until(() => host.snapshots.length > 0 && two.snapshots.length > 0, 'partida')
  return { host, two, roomId }
}

for (const fault of ['hang', 'refuse'] as const) {
  dbTest(
    `banco da posse ${fault === 'hang' ? 'pendurado' : 'recusando'}: a sala para de confirmar antes de a posse vencer`,
    async () => {
      const mode = { value: 'ok' as 'ok' | 'hang' | 'refuse' }
      const calls = { inFlight: 0, max: 0 }
      const harness = await startRooms({ wrapRuntimeStore: faultyRenew(mode, calls) })
      harnesses.push(harness)
      const { host, two } = await playing(harness)
      const brokeAt = performance.now()
      mode.value = fault
      await until(
        () =>
          host.closedWith === ROOM_CLOSE_CODES.fenced && two.closedWith === ROOM_CLOSE_CODES.fenced,
        'sala cercada',
        limits.processLeaseMs + 5_000,
      )
      const fencedAfter = performance.now() - brokeAt
      // Nunca depois de a posse vencer no banco (contada do último pedido que deu certo).
      expect(fencedAfter).toBeLessThanOrEqual(limits.processLeaseMs + limits.processLeaseRenewMs)
      // Banco pendurado não empilha renovações: uma em voo por vez.
      expect(calls.max).toBeLessThanOrEqual(1)
      // A última confirmação de estado saiu antes do fim da posse.
      const lastTickAt = host.snapshotTimes.at(-1)! - brokeAt
      expect(lastTickAt).toBeLessThan(limits.processLeaseMs)
    },
    60_000,
  )
}
