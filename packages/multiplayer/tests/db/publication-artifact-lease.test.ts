import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PublicationRoomRequest } from '@sistemazero/multiplayer-client/room-protocol'
import { ArtifactLeaseService } from '../../src/application/rooms/artifact-lease.service'
import type { RoomArtifactLeases } from '../../src/domain/ports/room-artifact-lease.port'
import type {
  RoomOriginResolution,
  RoomOriginResolver,
} from '../../src/domain/ports/room-origin-resolver.port'
import { watchClosedRoomsWithLease } from '../../src/infrastructure/persistence/drizzle/transaction'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import {
  key,
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  roomService,
  teamActor,
} from '../helpers/room-service'
import { sqlRejection } from '../helpers/sql-error'

const DAY = 24 * 60 * 60 * 1000
const LEASE = 'https://studio-runtime.test/v1/room-leases/'

/** A fonte de TESTE da publicação com o pin que o BFF mandou (a de verdade lê o studio-runtime). */
class PinnedPublications implements RoomOriginResolver {
  constructor(readonly inner = new RegisteredPublications()) {}
  async resolve(input: {
    origin: { kind: string; publicationId?: string; pin?: PublicationRoomRequest['pin'] }
  }): Promise<RoomOriginResolution> {
    const result = await this.inner.resolve(input)
    const pin = input.origin.pin
    if (!result.ok || !pin) return result
    return {
      ok: true,
      room: {
        ...result.room,
        artifactLease: {
          url: pin.leaseUrl,
          roomKey: pin.roomId,
          leaseUntil: new Date(pin.leaseUntil),
        },
      },
    }
  }
}

/** O Worker de TESTE: conta cada pedido e responde o que o teste mandar. */
class RecordingLeases implements RoomArtifactLeases {
  readonly released: string[] = []
  readonly renewed: string[] = []
  releaseAnswers: boolean[] = []
  renewTo: Date | null = null
  async release(url: string) {
    this.released.push(url)
    return this.releaseAnswers.shift() ?? true
  }
  async renew(url: string) {
    this.renewed.push(url)
    return this.renewTo
  }
}

/**
 * A linha do pin, lida em SQL cru: o postgres.js devolve `timestamptz` como texto aqui, então o
 * prazo e o solto voltam a `Date` (e na escrita crua o instante vai como ISO, nunca `Date`).
 */
async function leaseRow(rig: MultiplayerRig, roomId: string) {
  const rows = await rig.db.sql<
    {
      status: string
      url: string | null
      until: Date | string | null
      released: Date | string | null
    }[]
  >`select status, artifact_lease_url as url, artifact_lease_until as until, artifact_released_at as released from multiplayer.rooms where id = ${roomId}`
  const row = rows[0]
  if (!row) return undefined
  const instant = (value: Date | string | null) =>
    value === null ? null : value instanceof Date ? value : new Date(value)
  return { ...row, until: instant(row.until), released: instant(row.released) }
}

/** O instante como o SQL cru aceita no parâmetro (texto ISO; `Date` quebra o bind). */
const iso = (at: number) => new Date(at).toISOString()

function setup(rig: MultiplayerRig) {
  const publications = new PinnedPublications()
  const rooms = roomService(rig, { publications })
  const leases = new RecordingLeases()
  const service = new ArtifactLeaseService({ db: rig.db.orm, leases, clock: rig.clock.now })
  const closed: string[] = []
  const stop = watchClosedRoomsWithLease(rig.db.orm, (roomId) => closed.push(roomId))
  async function open(token = randomUUID().replaceAll('-', '')) {
    const host = teamActor()
    const binding = publications.inner.register(publicationBinding())
    const request = publicationRequest(binding)
    const leaseUrl = `${LEASE}${token.padEnd(24, 'x')}.${'Q'.repeat(43)}`
    const room = await rooms.create(host, {
      origin: {
        ...request,
        pin: { ...request.pin, leaseUrl, leaseUntil: rig.clock.now().getTime() + DAY },
      },
      idempotencyKey: key(),
    })
    return { host, room, leaseUrl }
  }
  return { rooms, leases, service, closed, stop, open }
}

dbTest(
  'o pin só existe na sala da publicação, com URL e prazo juntos; solto só depois do fim',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    try {
      const url = `${LEASE}${'a'.repeat(24)}.${'Q'.repeat(43)}`
      const until = new Date(Date.now() + DAY)
      await rig.db.insertRoom(roomFixture({ artifactLeaseUrl: url, artifactLeaseUntil: until }))
      for (const broken of [
        // Projeto salvo nunca tem pin.
        roomFixture({
          originKind: 'saved-project',
          projectId: '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF',
          sourceHash: 'e'.repeat(64),
          revision: '7',
          publicationId: null,
          ownershipVersion: null,
          ownershipReceiptHash: null,
          spaceKind: null,
          spaceId: null,
          artifactLeaseUrl: url,
          artifactLeaseUntil: until,
        }),
        roomFixture({ artifactLeaseUrl: url }),
        roomFixture({ artifactLeaseUntil: until }),
        roomFixture({ artifactLeaseUrl: 'x'.repeat(4097), artifactLeaseUntil: until }),
        // Solto com a sala aberta, ou solto sem pin.
        roomFixture({
          artifactLeaseUrl: url,
          artifactLeaseUntil: until,
          artifactReleasedAt: until,
        }),
        roomFixture({
          status: 'closed',
          closedAt: until,
          closeReason: 'host-closed',
          artifactReleasedAt: until,
        }),
      ])
        expect(await sqlRejection(rig.db.insertRoom(broken))).toEqual({
          code: '23514',
          constraint: 'rooms_artifact_lease_shape',
        })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'a guarda: o pin é imutável, o prazo só avança e a sala fechada só grava o solto, uma vez',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    try {
      const url = `${LEASE}${'b'.repeat(24)}.${'Q'.repeat(43)}`
      const until = new Date(Date.now() + DAY)
      const open = await rig.db.insertRoom(
        roomFixture({ artifactLeaseUrl: url, artifactLeaseUntil: until }),
      )
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set artifact_lease_url = ${`${url}x`} where id = ${open}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set artifact_lease_until = ${iso(until.getTime() - 1)} where id = ${open}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_durable_monotonic' })
      await rig.db
        .sql`update multiplayer.rooms set artifact_lease_until = ${iso(until.getTime() + 1)} where id = ${open}`

      const closedAt = new Date()
      const closed = await rig.db.insertRoom(
        roomFixture({
          status: 'closed',
          closedAt,
          closeReason: 'host-closed',
          artifactLeaseUrl: url,
          artifactLeaseUntil: until,
        }),
      )
      // Renovar a sala fechada, ou gravar o solto junto com outra coisa: recusado.
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set artifact_lease_until = ${iso(until.getTime() + 1)} where id = ${closed}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_closed_terminal' })
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set artifact_released_at = now(), title = 'outro' where id = ${closed}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_closed_terminal' })
      await rig.db
        .sql`update multiplayer.rooms set artifact_released_at = now() where id = ${closed}`
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set artifact_released_at = now() + interval '1 second' where id = ${closed}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_closed_terminal' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'a sala grava o pin com ela; fechar avisa uma vez, solta uma vez e a varredura não repete',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const { host, room, leaseUrl } = await s.open()
      expect(await leaseRow(rig, room.roomId)).toEqual({
        status: 'reserved',
        url: leaseUrl,
        until: new Date(rig.clock.now().getTime() + DAY),
        released: null,
      })
      await s.rooms.close(host, { roomId: room.roomId, generation: room.generation })
      // O aviso sai depois do commit, uma vez.
      expect(s.closed).toEqual([room.roomId])
      expect(await s.service.releaseRoom(room.roomId)).toBe(true)
      expect(s.leases.released).toEqual([leaseUrl])
      expect((await leaseRow(rig, room.roomId))?.released).not.toBeNull()
      // A varredura e o aviso repetido não pedem de novo.
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
      expect(await s.service.releaseRoom(room.roomId)).toBe(true)
      expect(s.leases.released).toEqual([leaseUrl])
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'DELETE falhando não impede fechar: a varredura repete (depois da espera) até soltar',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const { host, room, leaseUrl } = await s.open()
      s.leases.releaseAnswers = [false, false, true]
      await s.rooms.close(host, { roomId: room.roomId, generation: room.generation })
      expect((await leaseRow(rig, room.roomId))?.status).toBe('closed')
      expect(await s.service.releaseRoom(room.roomId)).toBe(false)
      expect((await leaseRow(rig, room.roomId))?.released).toBeNull()
      // Logo depois da falha, a varredura espera; passada a espera, repete.
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
      rig.clock.set(new Date(rig.clock.now().getTime() + 61_000).toISOString())
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 1 })
      rig.clock.set(new Date(rig.clock.now().getTime() + 61_000).toISOString())
      expect(await s.service.sweep()).toEqual({ released: 1, renewed: 0, failed: 0 })
      expect(s.leases.released).toEqual([leaseUrl, leaseUrl, leaseUrl])
      expect((await leaseRow(rig, room.roomId))?.released).not.toBeNull()
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'o DELETE que nunca passa termina quando o pin vence sozinho no Worker',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const { host, room } = await s.open()
      s.leases.releaseAnswers = [false, false]
      await s.rooms.close(host, { roomId: room.roomId, generation: room.generation })
      expect(await s.service.releaseRoom(room.roomId)).toBe(false)
      // Passado o prazo do pin (sem renovação, a sala fechada não renova), conta como solto.
      rig.clock.set(new Date(rig.clock.now().getTime() + DAY + 1).toISOString())
      expect(await s.service.sweep()).toEqual({ released: 1, renewed: 0, failed: 0 })
      expect((await leaseRow(rig, room.roomId))?.released).not.toBeNull()
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'todo fechamento avisa: a sala só reservada que venceu também solta o pin',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const { room, leaseUrl } = await s.open()
      rig.clock.set(new Date(rig.clock.now().getTime() + 5 * 60_000).toISOString())
      expect((await s.rooms.sweepAbandoned()).closed).toBe(1)
      expect(s.closed).toEqual([room.roomId])
      expect(await s.service.sweep()).toEqual({ released: 1, renewed: 0, failed: 0 })
      expect(s.leases.released).toEqual([leaseUrl])
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'a sala aberta renova o pin quando falta menos da metade do prazo, e o prazo só avança',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const { room, leaseUrl } = await s.open()
      const first = rig.clock.now().getTime()
      // Faltando mais da metade, nada.
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
      expect(s.leases.renewed).toEqual([])
      rig.clock.set(new Date(first + 13 * 60 * 60 * 1000).toISOString())
      // O Worker devolvendo um prazo que não avança não conta como renovado.
      s.leases.renewTo = new Date(first + DAY)
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 1 })
      rig.clock.set(new Date(first + 14 * 60 * 60 * 1000).toISOString())
      s.leases.renewTo = new Date(first + 14 * 60 * 60 * 1000 + DAY)
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 1, failed: 0 })
      expect(s.leases.renewed).toEqual([leaseUrl, leaseUrl])
      expect((await leaseRow(rig, room.roomId))?.until).toEqual(s.leases.renewTo)
      // Renovado, a próxima volta não pede de novo.
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'sala de projeto salvo e sala de publicação sem pin nunca entram na varredura do pin',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    const s = setup(rig)
    try {
      const publications = new RegisteredPublications()
      const plain = roomService(rig, { publications })
      const binding = publications.register(publicationBinding())
      const host = teamActor()
      const room = await plain.create(host, {
        origin: publicationRequest(binding),
        idempotencyKey: key(),
      })
      expect((await leaseRow(rig, room.roomId))?.url).toBeNull()
      await plain.close(host, { roomId: room.roomId, generation: room.generation })
      expect(s.closed).toEqual([])
      expect(await s.service.sweep()).toEqual({ released: 0, renewed: 0, failed: 0 })
      expect(s.leases.released).toEqual([])
    } finally {
      s.stop()
      await rig.dispose()
    }
  },
  30_000,
)
