import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { HostingDecision, HostingPolicy } from '../../src/domain/ports/hosting-policy.port'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import {
  key,
  publicationBinding,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

/** A regra da equipe com o prazo dos direitos que a regra de verdade (Members) daria. */
function policyEndingAt(accessEnd: () => Date): HostingPolicy {
  const team = new ConstructionTeamPolicy()
  const withEnd = async (decision: Promise<HostingDecision>) => {
    const d = await decision
    return d.allowed
      ? {
          ...d,
          policyVersion: 2,
          accessEnd: accessEnd(),
          recheckAt: new Date(accessEnd().getTime() - 60_000),
        }
      : d
  }
  return {
    authorizeRoom: (input) => withEnd(team.authorizeRoom(input)),
    authorizeContinuation: () => withEnd(team.authorizeContinuation()),
    authorizeSeat: (input) => team.authorizeSeat(input),
    authorizeParticipation: (input) => team.authorizeParticipation(input),
    authorizeParticipationContinuation: () => team.authorizeParticipationContinuation(),
  }
}

async function setup() {
  const rig = await createMultiplayerRig()
  rigs.push(rig)
  const end = new Date(rig.clock.now().getTime() + 120_000)
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const rooms = roomService(rig, {
    publications,
    policy: policyEndingAt(() => end),
    processId,
  })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  const binding = publications.register(publicationBinding())
  const created = await rooms.create(teamActor(), {
    origin: { kind: 'publication', publicationId: binding.publicationId },
    idempotencyKey: key(),
  })
  return { rig, rooms, store, created, end, processId }
}

/** As duas datas dos direitos da sala, em ms (o cliente do rig devolve o instante como texto). */
async function accessEnd(rig: MultiplayerRig, roomId: string) {
  const [row] = await rig.db.sql<
    { access_end: string | Date | null; rights_recheck_at: string | Date | null }[]
  >`select access_end, rights_recheck_at from multiplayer.rooms where id=${roomId}`
  const ms = (value: string | Date | null | undefined) =>
    value === null || value === undefined ? null : new Date(value).getTime()
  return { accessEnd: ms(row?.access_end), recheckAt: ms(row?.rights_recheck_at) }
}

dbTest('o prazo dos direitos nasce com a sala e chega à sala aberta', async () => {
  const { rig, store, created, end } = await setup()
  expect((await accessEnd(rig, created.roomId)).accessEnd).toBe(end.getTime())
  const opened = await store.open(created.roomId)
  expect(opened.accessEnd?.getTime()).toBe(end.getTime())
  // A reconferência guardada também chega (a sala retomada herda as duas datas).
  expect(opened.recheckAt?.getTime()).toBe(end.getTime() - 60_000)
})

dbTest('a renovação grava o prazo novo só pela dona da sala e nunca no passado', async () => {
  const { rig, store, created } = await setup()
  const opened = await store.open(created.roomId)
  const renewed = new Date(rig.clock.now().getTime() + 30 * 86_400_000)
  const recheck = new Date(rig.clock.now().getTime() + 3_600_000)
  const decision = { accessEnd: renewed, recheckAt: recheck, rightsEpoch: 1, policyVersion: 2 }
  // Outro processo (a sala não é dele) não grava nada.
  const stranger = new RoomRuntimeStore({
    db: rig.db.orm,
    clock: rig.clock.now,
    processId: randomUUID(),
  })
  expect(await stranger.extendAccess(created.roomId, opened.generation, decision)).toBe(false)
  // Geração velha também não.
  expect(await store.extendAccess(created.roomId, opened.generation + 1, decision)).toBe(false)
  expect(await store.extendAccess(created.roomId, opened.generation, decision)).toBe(true)
  const stored = await accessEnd(rig, created.roomId)
  expect(stored.accessEnd).toBe(renewed.getTime())
  expect(stored.recheckAt).toBe(recheck.getTime())
  // Prazo no passado é recusado (a reconferência nunca grava um direito já vencido).
  await expect(
    store.extendAccess(created.roomId, opened.generation, {
      ...decision,
      accessEnd: new Date(rig.clock.now().getTime() - 1),
    }),
  ).rejects.toThrow()
})

dbTest('depois do prazo sem renovação, ninguém novo entra nem recebe o jogo da sala', async () => {
  const { rig, rooms, store, created, end } = await setup()
  await store.open(created.roomId)
  const player = teamActor()
  await rooms.reserveSeat(player, { roomId: created.roomId, generation: created.generation })
  rig.clock.set(new Date(end.getTime()).toISOString())
  expect(
    await refusalCode(
      rooms.reserveSeat(teamActor(), { roomId: created.roomId, generation: created.generation }),
    ),
  ).toBe('HOSTING_UNAVAILABLE')
  expect(await refusalCode(rooms.seatedOrigin(player, created.roomId))).toBe('HOSTING_UNAVAILABLE')
})
