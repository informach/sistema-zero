import { afterEach, expect } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ROOM_CLIENT_MESSAGES } from '@sistemazero/multiplayer-client/room-protocol'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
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

let harness: RoomsHarness | null = null
let directory: string | null = null
afterEach(async () => {
  await harness?.dispose()
  harness = null
  if (directory) await rm(directory, { recursive: true, force: true })
  directory = null
})

dbTest(
  'primeiro estado da rodada só chega depois da captura E persistência do checkpoint',
  async () => {
    directory = await mkdtemp(join(tmpdir(), 'mp-fase-checkpoint-'))
    harness = await startRooms({
      checkpoints: new FileCheckpointStore(directory),
      kernel: { entry: resolve(import.meta.dir, '../fixtures/kernel-checkpoint-wait-process.ts') },
    })
    const manifest = manifestFor(race2d, harness.kernelHash)
    harness.artifacts.register(manifest.rulesHash, race2d)
    const publication = harness.publications.register(manifest)
    const host = new Player(harness)
    const created = await post<{ room: { roomId: string } }>(
      harness,
      '/v1/rooms',
      host.actor,
      { origin: { kind: 'publication', publicationId: publication.publicationId } },
      { 'idempotency-key': key() },
    )
    expect(created.status).toBe(201)
    const { roomId } = created.body.room
    const other = new Player(harness)
    for (const player of [host, other]) await player.join(roomId, 1)
    for (const player of [host, other]) player.send(ROOM_CLIENT_MESSAGES.ready)
    await until(() => host.info?.ready.length === 2, 'jogadores prontos')
    host.send(ROOM_CLIENT_MESSAGES.start)
    await until(() => host.snapshots.length > 0, 'primeiro estado confirmado')
    const [persisted] = await harness.rig.db.sql<{ count: number }[]>`
    select count(*)::integer as count from multiplayer.room_checkpoints where room_id=${roomId}`
    expect(persisted?.count).toBeGreaterThan(0)
    // O primeiro estado recebido cobre uma rodada recuperável, mesmo com a captura atrasada.
    expect(host.latest?.publicState.round).toBe(1)
  },
  30_000,
)
