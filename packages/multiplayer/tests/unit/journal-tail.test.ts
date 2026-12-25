import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  type KernelSeed,
  type PlayerSlot,
  validateRules,
} from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  type JournalBlobRow,
  type JournalStore,
  RoomJournalWriter,
  type SealedBlobRow,
} from '../../src/application/recovery/checkpoint.service'
import { loadJournal } from '../../src/application/recovery/replay-journal.service'
import { RoomAuthority } from '../../src/application/rooms/room-authority'
import type { JournalRows } from '../../src/application/rooms/room-runtime.store'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
import { JournalCipher, parseJournalKeys } from '../../src/infrastructure/storage/journal-cipher'
import { inProcessKernels } from '../helpers/in-process-kernel'
import { journalRing } from '../helpers/journal-keys'

/**
 * MP-58: a cauda do diário mora no banco (cifrada, na mesma transação da posse) e o armazenamento
 * privado só recebe checkpoints. A prova que importa: o processo morre (kill -9) entre ações já
 * confirmadas e o checkpoint seguinte, e nenhuma ação confirmada some na retomada.
 */
const SEED: KernelSeed = { public: [3, 5, 7, 9], private: [2, 4, 6, 8, 10, 12, 14, 16] }
const ROOM = 'b0000000-0000-4000-8000-000000000058'
const PROFILE = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const OPERATION = (n: number) => `d0000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const RULES_HASH = (() => {
  const parsed = validateRules(race2d)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
})()
/** O ritmo da sala de verdade: descarga a cada 30 ticks (1 s) e checkpoint a cada 150 (5 s). */
const FLUSH_EVERY_TICKS = 30
const CHECKPOINT_EVERY_TICKS = 150

async function authority() {
  const kernels = await inProcessKernels()
  return new RoomAuthority({
    rules: race2d,
    rulesHash: RULES_HASH,
    kernelHash: kernels.kernelHash,
    simulationId: ROOM,
    minimumPlayers: 2,
    processGeneration: 1,
    kernels,
    seed: () => SEED,
  })
}

/** O banco como o `RoomRuntimeStore` o deixa: lotes em ordem, sem buraco, e os checkpoints. */
class MemoryJournal implements JournalStore {
  batches: (JournalBlobRow & { generation: number; firstSeq: number; lastSeq: number })[] = []
  checkpoints: (SealedBlobRow & { generation: number; seq: number })[] = []
  operations: { profileId: string; operationId: string }[] = []
  durable = 0
  /** Só testes: a transação seguinte "cai" antes do commit (nada dela fica). */
  failNext = false

  async appendJournal(input: Parameters<JournalStore['appendJournal']>[0]) {
    if (this.failNext) {
      this.failNext = false
      throw new Error('o processo caiu no meio da transação')
    }
    if (input.firstSeq !== this.durable + 1) throw new Error('buraco no diário')
    this.batches.push({
      ...input.blob,
      generation: input.generation,
      firstSeq: input.firstSeq,
      lastSeq: input.lastSeq,
    })
    for (const command of input.commands)
      this.operations.push({ profileId: command.profileId, operationId: command.operationId })
    this.durable = input.lastSeq
  }

  async recordCheckpoint(input: Parameters<JournalStore['recordCheckpoint']>[0]) {
    this.checkpoints.push({ ...input.blob, generation: input.generation, seq: input.seq })
    this.durable = Math.max(this.durable, input.seq)
  }

  /** O que a retomada lê (`journalRows`): o checkpoint mais novo e os lotes depois dele. */
  rows(): JournalRows {
    const checkpoint = this.checkpoints.at(-1) ?? null
    const after = checkpoint?.seq ?? 0
    return {
      checkpoint,
      batches: this.batches.filter((batch) => batch.lastSeq > after),
      operations: [...this.operations],
      durableAt: null,
    }
  }
}

/** O armazenamento privado contando o que recebe (o R2 cobra por gravação e leitura). */
function countedBlobs() {
  const objects = new Map<string, Uint8Array>()
  const counts = { put: 0, get: 0, down: false }
  const blobs: CheckpointBlobStore = {
    async put(key, bytes) {
      if (counts.down) throw new Error('armazenamento fora')
      counts.put++
      objects.set(key, bytes)
    },
    async get(key) {
      counts.get++
      return objects.get(key) ?? null
    },
    async delete(key) {
      objects.delete(key)
    },
  }
  return { blobs, objects, counts }
}

/**
 * Joga como a sala do Colyseus (`AuthoritativeRoom`): tick com ação espera o diário antes do ACK;
 * movimento desce a cada 30 ticks; checkpoint a cada 150. Para no tick `crashAt` sem descarregar
 * nada (kill -9): o que estava só na memória some.
 */
async function playUntilCrash(crashAt: number) {
  const room = await authority()
  room.occupy(1, `${PROFILE(1)}:1`)
  room.occupy(2, `${PROFILE(2)}:1`)
  await room.start()
  const db = new MemoryJournal()
  const storage = countedBlobs()
  let clock = 0
  const writer = new RoomJournalWriter({
    roomId: ROOM,
    generation: 1,
    rulesHash: RULES_HASH,
    kernelHash: (await inProcessKernels()).kernelHash,
    store: db,
    blobs: storage.blobs,
    cipher: new JournalCipher(parseJournalKeys(journalRing('k-cauda'))),
    durableSeq: 0,
    now: () => clock,
  })
  await writer.checkpoint(() => room.capture(), true)
  const acked: { operationId: string; seq: number; occupant: string }[] = []
  const hashes = new Map<number, string>()
  let operation = 0
  for (let n = 1; n < crashAt; n++) {
    clock += 1000 / 30
    const tick = room.tick + 1
    for (const slot of [1, 2] as PlayerSlot[])
      room.receiveInput(slot, 1, {
        seq: tick,
        tick,
        action: 'move',
        values: [Math.sin(n / 9) * (slot === 1 ? 1 : -1), Math.cos(n / 13)],
      })
    // Uma ação a cada 7 ticks, alternando quem joga.
    if (n % 7 === 0)
      room.receiveCommand((n / 7) % 2 === 0 ? 2 : 1, 1, {
        operationId: OPERATION(++operation),
        expectedRevision: room.state!.revision,
        action: 'fire',
        entityId: null,
        values: [],
        viewTick: room.tick,
      })
    const report = await room.step()
    if (!report?.journal) continue
    hashes.set(report.journal.seq, report.journal.publicHash)
    writer.record(report.journal)
    if (report.irreversible) {
      await writer.commit()
      room.markDurable(writer.durableSeq)
      // ACK: só depois do commit do banco.
      for (const command of report.commands)
        acked.push({
          operationId: command.operationId,
          seq: report.journal.seq,
          occupant: command.occupant,
        })
    } else if (n % FLUSH_EVERY_TICKS === 0) await writer.commit()
    if (n % CHECKPOINT_EVERY_TICKS === 0) await writer.checkpoint(() => room.capture())
  }
  // kill -9: o processo some aqui. O `writer` e a sala nunca mais gravam.
  const lost = room.seq - writer.durableSeq
  await room.dispose()
  return { db, storage, acked, hashes, durableSeq: writer.durableSeq, lost, writer }
}

async function until(check: () => boolean) {
  for (let n = 0; n < 200 && !check(); n++) await Bun.sleep(5)
  if (!check()) throw new Error('prazo')
}

async function recover(db: MemoryJournal, blobs: CheckpointBlobStore) {
  const loaded = await loadJournal({
    roomId: ROOM,
    rulesHash: RULES_HASH,
    kernelHash: (await inProcessKernels()).kernelHash,
    rows: db.rows(),
    blobs,
    cipher: new JournalCipher(parseJournalKeys(journalRing('k-cauda'))),
  })
  const resumed = await authority()
  if (!loaded.snapshot) throw new Error('sem checkpoint')
  // A retomada confere o hash público de cada quadro repetido contra o gravado.
  await resumed.restoreFrom(loaded.snapshot, loaded.kernel, loaded.frames)
  return { resumed, loaded }
}

describe('MP-58: cauda do diário no banco', () => {
  test('o diário não grava objeto no armazenamento: só os checkpoints vão ao R2', async () => {
    const played = await playUntilCrash(301)
    // 2 checkpoints periódicos (150 e 300) + o da abertura; nenhum lote do diário virou objeto.
    expect(played.storage.counts.put).toBe(3)
    expect([...played.storage.objects.keys()].every((key) => key.includes('/checkpoint/'))).toBe(
      true,
    )
    // Cada checkpoint é relido uma vez para conferência; o diário nunca é lido do R2 na gravação.
    expect(played.storage.counts.get).toBe(3)
    // Os lotes estão no banco, cifrados, com o mesmo lacre de um objeto (hash, chave, nonce, tag).
    expect(played.db.batches.length).toBeGreaterThan(40)
    for (const batch of played.db.batches) {
      expect(batch.inline?.byteLength).toBe(batch.storedBytes)
      expect(batch.blobRef).toContain(`rooms/${ROOM}/g1/journal/`)
    }
  })

  test('kill -9 no meio do bloco: nenhuma ação confirmada some e o estado volta igual', async () => {
    // Quedas em pontos diferentes entre dois checkpoints (5 s = 150 ticks): logo depois de uma
    // ação confirmada, no meio de uma descarga de movimento e perto do checkpoint seguinte.
    for (const crashAt of [158, 213, 236, 299, 337, 448]) {
      const played = await playUntilCrash(crashAt)
      const lastCheckpoint = played.db.checkpoints.at(-1)!.seq
      const tail = played.acked.filter((ack) => ack.seq > lastCheckpoint)
      // A prova só vale se houver ação confirmada que SÓ a cauda do banco guarda.
      expect({ crashAt, tail: tail.length > 0 }).toEqual({ crashAt, tail: true })
      const { resumed, loaded } = await recover(played.db, played.storage.blobs)
      // A sala volta exatamente na última posição durável, com o mesmo hash daquele quadro.
      expect(resumed.seq).toBe(played.durableSeq)
      expect(loaded.frames.at(-1)?.publicHash).toBe(played.hashes.get(played.durableSeq))
      // Toda ação confirmada está no diário repetido e na deduplicação.
      const replayed = new Set(
        loaded.frames.flatMap((frame) => frame.frame.commands.map((c) => c.operationId)),
      )
      const deduped = new Set(loaded.operations.map((item) => item.operationId))
      for (const ack of played.acked) expect(deduped.has(ack.operationId)).toBe(true)
      for (const ack of tail) expect(replayed.has(ack.operationId)).toBe(true)
      // A mesma ação reenviada depois da volta não entra de novo.
      resumed.markDurable(resumed.seq)
      const last = tail.at(-1)!
      expect(
        resumed.receiveCommand(last.occupant.startsWith(PROFILE(1)) ? 1 : 2, 1, {
          operationId: last.operationId,
          expectedRevision: resumed.state!.revision,
          action: 'fire',
          entityId: null,
          values: [],
          viewTick: resumed.tick,
        }),
      ).toBe('confirmed')
      await resumed.dispose()
    }
  }, 120_000)

  test('a transação que cai antes do commit não confirma: a ação não tem ACK e pode voltar', async () => {
    const played = await playUntilCrash(170)
    const before = played.db.durable
    played.db.failNext = true
    // Um quadro com ação a mais, cujo commit morre: nada dele fica, o prefixo durável não anda.
    played.writer.record({
      seq: before + 1,
      round: 1,
      frame: {
        version: 1,
        tick: 9_999,
        hostSlot: 1,
        inputs: [],
        commands: [],
        events: [],
      },
      occupants: [],
      owners: [],
      publicHash: 'a'.repeat(64),
    })
    await expect(played.writer.commit()).rejects.toThrow('caiu')
    expect(played.db.durable).toBe(before)
    expect(played.writer.durableSeq).toBe(before)
    const { resumed } = await recover(played.db, played.storage.blobs)
    expect(resumed.seq).toBe(before)
    await resumed.dispose()
  }, 60_000)

  test('R2 lento não segura o diário: o commit sai enquanto o checkpoint periódico ainda envia', async () => {
    const room = await authority()
    room.occupy(1, `${PROFILE(1)}:1`)
    room.occupy(2, `${PROFILE(2)}:1`)
    await room.start()
    const objects = new Map<string, Uint8Array>()
    const gate: { release: (() => void) | null } = { release: null }
    let slow = false
    let puts = 0
    const blobs: CheckpointBlobStore = {
      async put(key, bytes) {
        puts++
        if (slow)
          await new Promise<void>((resolve) => {
            gate.release = resolve
          })
        objects.set(key, bytes)
      },
      get: async (key) => objects.get(key) ?? null,
      delete: async (key) => {
        objects.delete(key)
      },
    }
    const db = new MemoryJournal()
    const writer = new RoomJournalWriter({
      roomId: ROOM,
      generation: 1,
      rulesHash: RULES_HASH,
      kernelHash: (await inProcessKernels()).kernelHash,
      store: db,
      blobs,
      cipher: new JournalCipher(parseJournalKeys(journalRing('k-cauda'))),
      durableSeq: 0,
      now: () => 0,
    })
    await writer.checkpoint(() => room.capture(), true)
    const step = async () => {
      const report = await room.step()
      if (report?.journal) writer.record(report.journal)
    }
    await step()
    slow = true
    const periodic = writer.checkpoint(() => room.capture())
    // Um por vez: o segundo pedido é o mesmo envio em curso (não empilha capturas).
    expect(writer.checkpoint(() => room.capture())).toBe(periodic)
    await until(() => gate.release !== null)
    // Com o envio parado, o diário segue durável no banco.
    await step()
    await writer.commit()
    expect(writer.durableSeq).toBe(room.seq)
    expect(db.checkpoints.length).toBe(1)
    gate.release?.()
    await periodic
    expect(db.checkpoints.length).toBe(2)
    expect(puts).toBe(2)
    await room.dispose()
  }, 60_000)

  test('sem checkpoint novo, a cauda envelhece; o checkpoint que a cobre zera a idade', async () => {
    const room = await authority()
    room.occupy(1, `${PROFILE(1)}:1`)
    room.occupy(2, `${PROFILE(2)}:1`)
    await room.start()
    const storage = countedBlobs()
    let clock = 1_000
    const writer = new RoomJournalWriter({
      roomId: ROOM,
      generation: 1,
      rulesHash: RULES_HASH,
      kernelHash: (await inProcessKernels()).kernelHash,
      store: new MemoryJournal(),
      blobs: storage.blobs,
      cipher: new JournalCipher(parseJournalKeys(journalRing('k-cauda'))),
      durableSeq: 0,
      now: () => clock,
    })
    await writer.checkpoint(() => room.capture(), true)
    expect(writer.tailSince).toBeNull()
    const step = async () => {
      const report = await room.step()
      if (report?.journal) writer.record(report.journal)
      await writer.commit()
    }
    await step()
    // O primeiro quadro durável depois do checkpoint marca o começo da cauda.
    expect(writer.tailSince).toBe(1_000)
    clock = 20_000
    await step()
    expect(writer.tailSince).toBe(1_000)
    // R2 fora: o checkpoint periódico falha e a cauda segue contando (a sala decide o que fazer).
    storage.counts.down = true
    await expect(writer.checkpoint(() => room.capture())).rejects.toThrow('armazenamento fora')
    expect(writer.tailSince).toBe(1_000)
    storage.counts.down = false
    clock = 40_000
    await writer.checkpoint(() => room.capture())
    expect(writer.tailSince).toBeNull()
    await room.dispose()
  }, 60_000)
})
