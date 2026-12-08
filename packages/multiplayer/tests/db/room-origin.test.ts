import { expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import { sqlRejection } from '../helpers/sql-error'

/** A sala do projeto salvo: sem publicação, sem espaço, com o projeto e o hash da cópia selada. */
const savedProjectRoom = (overrides: Parameters<typeof roomFixture>[0] = {}) =>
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
    ...overrides,
  })

dbTest(
  'a origem da sala é um dos dois tipos, com a forma inteira de cada um',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      await rig.db.insertRoom(savedProjectRoom())
      await rig.db.insertRoom(roomFixture({ originKind: 'publication' }))
      for (const broken of [
        // Projeto salvo fingindo publicação.
        savedProjectRoom({ publicationId: randomUUID() }),
        savedProjectRoom({ ownershipVersion: 1 }),
        savedProjectRoom({ spaceKind: 'public' }),
        // Projeto salvo sem o projeto ou sem o hash da cópia.
        savedProjectRoom({ projectId: null }),
        savedProjectRoom({ sourceHash: 'nao-e-hash' }),
        savedProjectRoom({ projectId: '../outro' }),
        // Publicação sem o vínculo dela, ou com campos do projeto salvo.
        roomFixture({ originKind: 'publication', publicationId: null }),
        roomFixture({ originKind: 'publication', projectId: 'p1' }),
        roomFixture({ originKind: 'publication', spaceKind: null }),
      ])
        expect(await sqlRejection(rig.db.insertRoom(broken))).toEqual({
          code: '23514',
          constraint: 'rooms_origin_shape',
        })
      expect(
        await sqlRejection(
          rig.db
            .sql`update multiplayer.rooms set origin_kind='remix' where origin_kind='publication'`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)

dbTest(
  'a origem do projeto salvo é imutável como o vínculo da publicação',
  async () => {
    const rig = await createMultiplayerRig()
    try {
      const roomId = await rig.db.insertRoom(savedProjectRoom()),
        sql = rig.db.sql
      for (const change of [
        sql`update multiplayer.rooms set project_id='01JF8ZQ2V3X4Y5Z6A7B8C9D0XX' where id=${roomId}`,
        sql`update multiplayer.rooms set source_hash=${'f'.repeat(64)} where id=${roomId}`,
        sql`update multiplayer.rooms set revision='8' where id=${roomId}`,
      ])
        expect(await sqlRejection(change)).toEqual({
          code: '23514',
          constraint: 'room_binding_immutable',
        })
      expect(
        await sqlRejection(
          sql`update multiplayer.rooms set origin_kind='publication', publication_id=${randomUUID()} where id=${roomId}`,
        ),
      ).toEqual({ code: '23514', constraint: 'room_binding_immutable' })
    } finally {
      await rig.dispose()
    }
  },
  30_000,
)
