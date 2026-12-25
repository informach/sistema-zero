import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  RoomJournalWriter,
  type SealedBlobRow,
} from '../../src/application/recovery/checkpoint.service'
import { loadJournal } from '../../src/application/recovery/replay-journal.service'
import type { CheckpointCapture } from '../../src/domain/ports/checkpoint.port'
import { JournalCipher, parseJournalKeys } from '../../src/infrastructure/storage/journal-cipher'
import { R2CheckpointStore } from '../../src/infrastructure/storage/r2-checkpoint-store'
import { journalRing } from '../helpers/journal-keys'

/**
 * MP-23 no R2 DE VERDADE (opt-in, nunca no CI): o checkpoint da sala gravado, relido e conferido
 * pelo hash, lido pelo caminho da retomada (`loadJournal`), listado e apagado pelo prefixo da sala
 * (o que a retenção faz), e a falha do R2 (credencial recusada) sem perder o último checkpoint bom.
 *
 * Roda só com `MP_TEST_R2_ACCOUNT_ID`, `MP_TEST_R2_BUCKET`, `MP_TEST_R2_ACCESS_KEY_ID` e
 * `MP_TEST_R2_SECRET_ACCESS_KEY` (o token do bucket de staging, só nele). Cada execução usa uma sala
 * inventada (`rooms/<uuid novo>/`) e apaga tudo o que gravou; nada de sala real é tocado.
 */
const config = {
  accountId: process.env.MP_TEST_R2_ACCOUNT_ID ?? '',
  bucket: process.env.MP_TEST_R2_BUCKET ?? '',
  accessKeyId: process.env.MP_TEST_R2_ACCESS_KEY_ID ?? '',
  secretAccessKey: process.env.MP_TEST_R2_SECRET_ACCESS_KEY ?? '',
}
const enabled = Object.values(config).every(Boolean)

const RULES = 'a'.repeat(64)
const KERNEL = 'b'.repeat(64)

function captured(seq: number): Awaited<ReturnType<CheckpointCapture>> {
  return {
    snapshot: {
      status: 'running',
      round: 1,
      seq,
      roster: [],
      pendingJoins: [],
      pendingLeaves: [],
      rejoin: [],
      occupants: [],
      seats: [],
      seatOwner: [],
      epochs: [],
      cursor: seq,
      lastServerSeq: [],
      lastTimeout: null,
      seed: null,
      players: [],
      hostSlot: null,
      state: null,
    },
    kernel: new Uint8Array([1, 2, 3, seq % 256]),
  }
}

function writer(
  roomId: string,
  blobs: R2CheckpointStore,
  cipher: JournalCipher,
  recorded: (SealedBlobRow & { seq: number })[],
) {
  return new RoomJournalWriter({
    roomId,
    generation: 1,
    rulesHash: RULES,
    kernelHash: KERNEL,
    durableSeq: 0,
    now: () => Date.now(),
    cipher,
    blobs,
    store: {
      async appendJournal() {},
      async recordCheckpoint(input) {
        recorded.push({ ...input.blob, seq: input.seq })
      },
    },
  })
}

describe.skipIf(!enabled)('MP-23: checkpoint no R2 de verdade', () => {
  test('grava, relê, a retomada lê, lista e apaga; com o R2 recusando, o último bom fica', async () => {
    const roomId = randomUUID()
    const prefix = `rooms/${roomId}/`
    const blobs = new R2CheckpointStore(config)
    const cipher = new JournalCipher(parseJournalKeys(journalRing('k-r2-real')))
    const recorded: (SealedBlobRow & { seq: number })[] = []
    const timings: Record<string, number> = {}
    try {
      // 1. Dois checkpoints periódicos: cada um gravado e relido (hash conferido) antes do registro.
      const room = writer(roomId, blobs, cipher, recorded)
      let started = performance.now()
      await room.checkpoint(async () => captured(30))
      timings.checkpoint1Ms = Math.round(performance.now() - started)
      started = performance.now()
      await room.checkpoint(async () => captured(60))
      timings.checkpoint2Ms = Math.round(performance.now() - started)
      expect(recorded.map((row) => row.seq)).toEqual([30, 60])
      for (const row of recorded)
        expect(row.blobRef.startsWith(`${prefix}g1/checkpoint/`)).toBe(true)

      // 2. A retomada (outro processo) lê o checkpoint mais novo do R2 pelo mesmo caminho da sala.
      const latest = recorded.at(-1)!
      started = performance.now()
      const journal = await loadJournal({
        roomId,
        rulesHash: RULES,
        kernelHash: KERNEL,
        rows: {
          checkpoint: { ...latest, generation: 1 },
          batches: [],
          operations: [],
          durableAt: null,
        },
        blobs: new R2CheckpointStore(config),
        cipher,
      })
      timings.recoveryReadMs = Math.round(performance.now() - started)
      expect(journal.snapshot?.seq).toBe(60)
      expect(journal.snapshot?.cursor).toBe(60)
      expect([...(journal.kernel ?? [])]).toEqual([1, 2, 3, 60])

      // 3. O R2 recusando (credencial errada, como um token girado): o checkpoint falha, nada é
      // registrado, e o último bom continua legível.
      const refusing = writer(
        roomId,
        new R2CheckpointStore({ ...config, secretAccessKey: 'x'.repeat(64) }),
        cipher,
        recorded,
      )
      await expect(refusing.checkpoint(async () => captured(90))).rejects.toBeDefined()
      expect(recorded.map((row) => row.seq)).toEqual([30, 60])
      expect(await blobs.get(latest.blobRef)).not.toBeNull()

      // 4. A retenção: lista o prefixo da sala e apaga tudo; depois, nada sobra.
      const keys = await blobs.list(prefix, 100)
      expect(keys.sort()).toEqual(recorded.map((row) => row.blobRef).sort())
      started = performance.now()
      for (const key of keys) await blobs.delete(key)
      timings.deleteMs = Math.round(performance.now() - started)
      expect(await blobs.list(prefix, 100)).toEqual([])
      expect(await blobs.get(latest.blobRef)).toBeNull()
      // Apagar de novo é idempotente (duas réplicas na mesma volta da retenção).
      await blobs.delete(latest.blobRef)
      process.stderr.write(`${JSON.stringify({ event: 'mp23.r2_real', roomId, timings })}\n`)
    } finally {
      for (const key of await blobs.list(prefix, 100).catch(() => [] as string[]))
        await blobs.delete(key).catch(() => undefined)
    }
  }, 120_000)
})
