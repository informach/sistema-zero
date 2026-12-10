import { expect, test } from 'bun:test'
import { RoomJournalWriter } from '../../src/application/recovery/checkpoint.service'
import type { CheckpointCapture } from '../../src/domain/ports/checkpoint.port'
import { JournalCipher, parseJournalKeys } from '../../src/infrastructure/storage/journal-cipher'
import { journalRing } from '../helpers/journal-keys'

const captured: Awaited<ReturnType<CheckpointCapture>> = {
  snapshot: {
    status: 'lobby',
    round: 0,
    seq: 0,
    roster: [],
    pendingJoins: [],
    pendingLeaves: [],
    rejoin: [],
    occupants: [],
    seats: [],
    seatOwner: [],
    epochs: [],
    cursor: 0,
    lastServerSeq: [],
    lastTimeout: null,
    seed: null,
    players: [],
    hostSlot: null,
    state: null,
  },
  kernel: null,
}
function setup() {
  const objects = new Map<string, Uint8Array>()
  const events: string[] = []
  const writer = new RoomJournalWriter({
    roomId: 'b0000000-0000-4000-8000-000000000001',
    generation: 1,
    rulesHash: 'a'.repeat(64),
    kernelHash: 'b'.repeat(64),
    durableSeq: 0,
    now: () => 1234,
    cipher: new JournalCipher(parseJournalKeys(journalRing('k-test'))),
    blobs: {
      async put(key, value) {
        objects.set(key, value)
      },
      async get(key) {
        return objects.get(key) ?? null
      },
      async delete(key) {
        objects.delete(key)
      },
    },
    store: {
      async appendJournal() {
        events.push('journal')
      },
      async recordCheckpoint() {
        events.push('checkpoint')
      },
    },
  })
  return { writer, events }
}

test('commit aguarda a captura obrigatória desde o primeiro await, sem confirmar vazio', async () => {
  const { writer, events } = setup()
  const gate = Promise.withResolvers<typeof captured>()
  const entered = Promise.withResolvers<void>()
  const checkpoint = writer.checkpoint(() => {
    entered.resolve()
    return gate.promise
  }, true)
  await entered.promise
  const commit = writer.commit().then(() => {
    events.push('commit')
  })
  expect(writer.pendingSince).toBe(1234)
  expect(events).toEqual([])
  gate.resolve(captured)
  await Promise.all([checkpoint, commit])
  expect(events).toEqual(['checkpoint', 'commit'])
  expect(writer.pendingSince).toBeNull()
})

test('captura obrigatória que falha continua pendente e é retomada antes do commit', async () => {
  const { writer, events } = setup()
  let calls = 0
  await expect(
    writer.checkpoint(async () => {
      if (++calls === 1) throw new Error('captura indisponível')
      return captured
    }, true),
  ).rejects.toThrow('captura indisponível')
  expect(writer.pendingSince).toBe(1234)
  expect(events).toEqual([])
  await writer.commit()
  expect(calls).toBe(2)
  expect(events).toEqual(['checkpoint'])
  expect(writer.pendingSince).toBeNull()
})

test('captura periódica que falha não inventa checkpoint obrigatório', async () => {
  const { writer, events } = setup()
  await expect(
    writer.checkpoint(async () => {
      throw new Error('captura indisponível')
    }),
  ).rejects.toThrow('captura indisponível')
  await writer.commit()
  expect(events).toEqual([])
  expect(writer.pendingSince).toBeNull()
})
