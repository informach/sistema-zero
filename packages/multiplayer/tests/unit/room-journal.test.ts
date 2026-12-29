import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import {
  canonicalRulesBytes,
  type KernelSeed,
  type PlayerSlot,
  validateRules,
} from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  decodeCheckpoint,
  decodeJournalBatch,
  encodeCheckpoint,
  encodeJournalBatch,
  type JournalStore,
  RecoveryRefusal,
  RoomJournalWriter,
} from '../../src/application/recovery/checkpoint.service'
import { loadJournal, planReplay } from '../../src/application/recovery/replay-journal.service'
import {
  type JournalFrame,
  RecoveryMismatch,
  RoomAuthority,
} from '../../src/application/rooms/room-authority'
import type { CheckpointBlobStore } from '../../src/domain/ports/checkpoint-blob-store.port'
import { RoomKernelError } from '../../src/domain/ports/room-kernel.port'
import { loadEnv } from '../../src/infrastructure/config/env'
import {
  JournalCipher,
  parseJournalKeys,
  SealedBlobRefused,
} from '../../src/infrastructure/storage/journal-cipher'
import { inProcessKernels } from '../helpers/in-process-kernel'
import { journalRing } from '../helpers/journal-keys'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const ROOM = 'b0000000-0000-4000-8000-000000000001'
const PROFILE = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const RULES_HASH = (() => {
  const parsed = validateRules(race2d)
  if (!parsed.ok) throw new Error('regras de teste inválidas')
  return createHash('sha256').update(canonicalRulesBytes(parsed.value)).digest('hex')
})()

async function authority() {
  const kernels = await inProcessKernels()
  return new RoomAuthority({
    rules: race2d,
    rulesHash: RULES_HASH,
    kernelHash: kernels.kernelHash,
    // A mesma sala nas duas autoridades: o checkpoint do kernel é preso à sala.
    simulationId: ROOM,
    minimumPlayers: 2,
    processGeneration: 1,
    kernels,
    seed: () => SEED,
  })
}

const refusalOf = (work: () => unknown): string => {
  try {
    work()
  } catch (error) {
    if (error instanceof RecoveryRefusal || error instanceof SealedBlobRefused) return error.reason
    throw error
  }
  throw new Error('aceitou o que devia recusar')
}

/** Uma partida de verdade no kernel: dois jogadores, movimento e uma coleta, com o diário. */
async function played(ticks: number, checkpointAt: number) {
  const room = await authority()
  room.occupy(1, `${PROFILE(1)}:1`)
  room.occupy(2, `${PROFILE(2)}:1`)
  await room.start()
  let captured: Awaited<ReturnType<RoomAuthority['capture']>> | null = null
  const frames: JournalFrame[] = []
  for (let n = 1; n <= ticks; n++) {
    const tick = room.tick + 1
    for (const slot of [1, 2] as PlayerSlot[])
      room.receiveInput(slot, 1, {
        seq: tick,
        tick,
        action: 'move',
        values: [slot === 1 ? 1 : -1, 0],
      })
    if (n === 7)
      room.receiveCommand(1, 1, {
        operationId: PROFILE(99),
        expectedRevision: room.state!.revision,
        action: 'collect',
        entityId: 10,
        values: [10, 0, 1, 0],
        viewTick: room.tick,
      })
    const report = await room.step()
    if (captured && report?.journal) frames.push(report.journal)
    if (n === checkpointAt) captured = await room.capture()
  }
  if (!captured) throw new Error('sem checkpoint')
  return { room, captured, frames }
}

describe('diário e checkpoint da retomada (6.5)', () => {
  test('objeto truncado, de outra chave ou de outro lugar é recusado antes de decifrar', () => {
    const cipher = new JournalCipher(parseJournalKeys(journalRing('k-a')))
    const sealed = cipher.seal(new Uint8Array([1, 2, 3, 4, 5]), 'rooms/a/g1/journal/1-1-x')
    const truncated = sealed.stored.slice(0, 3)
    expect(refusalOf(() => cipher.open(truncated, sealed, 'rooms/a/g1/journal/1-1-x'))).toBe(
      'blob-hash',
    )
    const other = new JournalCipher(parseJournalKeys(journalRing('k-b')))
    expect(refusalOf(() => other.open(sealed.stored, sealed, 'rooms/a/g1/journal/1-1-x'))).toBe(
      'blob-key',
    )
    // O mesmo objeto noutra chave (outra sala, geração ou posição) não autentica.
    expect(refusalOf(() => cipher.open(sealed.stored, sealed, 'rooms/b/g1/journal/1-1-x'))).toBe(
      'blob-auth',
    )
    expect(cipher.open(sealed.stored, sealed, 'rooms/a/g1/journal/1-1-x')).toEqual(
      new Uint8Array([1, 2, 3, 4, 5]),
    )
  })

  test('rotação: a chave atual cifra, a anterior ainda decifra; chave fora do anel é recusa', async () => {
    expect(() => parseJournalKeys('sem-separador')).toThrow()
    expect(() => parseJournalKeys(`k-a:${Buffer.alloc(16).toString('base64')}`)).toThrow()
    expect(() => parseJournalKeys(`${journalRing('k-a')},${journalRing('k-a')}`)).toThrow()
    const key = 'rooms/a/g1/checkpoint/5-x'
    const old = new JournalCipher(parseJournalKeys(journalRing('k-old')))
    const sealed = old.seal(new Uint8Array([9, 8, 7]), key)
    expect(sealed.keyId).toBe('k-old')
    // Girou: a nova cifra o que vem depois, a antiga continua no anel para as salas abertas.
    const rotated = new JournalCipher(
      parseJournalKeys(`${journalRing('k-new')},${journalRing('k-old')}`),
    )
    expect(rotated.open(sealed.stored, sealed, key)).toEqual(new Uint8Array([9, 8, 7]))
    expect(rotated.seal(new Uint8Array([1]), key).keyId).toBe('k-new')
    // A antiga saiu do anel: o lote dela não abre, e a retomada fecha com o motivo.
    const dropped = new JournalCipher(parseJournalKeys(journalRing('k-new')))
    expect(refusalOf(() => dropped.open(sealed.stored, sealed, key))).toBe('blob-key')
    const objects = new Map([[key, sealed.stored]])
    const blobs: CheckpointBlobStore = {
      put: async () => {},
      get: async (name) => objects.get(name) ?? null,
      delete: async () => {},
    }
    const { blobRef: _ref, stored: _stored, ...meta } = { ...sealed, blobRef: key }
    expect(
      await loadJournal({
        roomId: ROOM,
        rulesHash: RULES_HASH,
        kernelHash: 'b'.repeat(64),
        rows: {
          checkpoint: { ...meta, blobRef: key, generation: 1, seq: 5 },
          batches: [],
          operations: [],
          durableAt: null,
        },
        blobs,
        cipher: dropped,
      }).then(
        () => 'aceitou',
        (error) => (error instanceof RecoveryRefusal ? error.reason : String(error)),
      ),
    ).toBe('key-unknown')
  })

  test('configuração: o bucket exige o anel próprio; `pendente` conta como ausente', () => {
    const base = { MP_DATABASE_URL: 'postgres://teste', NODE_ENV: 'test' }
    const r2 = {
      MP_CHECKPOINT_R2_BUCKET: 'mp-checkpoints',
      R2_ACCOUNT_ID: 'conta',
      R2_ACCESS_KEY_ID: 'id',
      R2_SECRET_ACCESS_KEY: 'segredo',
    }
    expect(() => loadEnv({ ...base, ...r2 })).toThrow('MP_JOURNAL_KEYS')
    expect(() => loadEnv({ ...base, ...r2, MP_JOURNAL_KEYS: 'k-a:curta' })).toThrow(
      'MP_JOURNAL_KEYS',
    )
    expect(loadEnv({ ...base, ...r2, MP_JOURNAL_KEYS: journalRing('k-a') }).MP_JOURNAL_KEYS).toBe(
      journalRing('k-a'),
    )
    const pending = loadEnv({
      ...base,
      MP_CHECKPOINT_R2_BUCKET: 'pendente',
      R2_ACCOUNT_ID: 'pendente',
      R2_ACCESS_KEY_ID: '',
      R2_SECRET_ACCESS_KEY: 'pendente',
      MP_JOURNAL_KEYS: 'pendente',
    })
    expect([pending.MP_CHECKPOINT_R2_BUCKET, pending.MP_JOURNAL_KEYS]).toEqual([
      undefined,
      undefined,
    ])
  })

  test('checkpoint truncado, de versão incompatível ou de outra sala é recusado', async () => {
    const { room, captured } = await played(12, 10)
    const expected = {
      roomId: ROOM,
      seq: captured.snapshot.seq,
      rulesHash: RULES_HASH,
      kernelHash: (await inProcessKernels()).kernelHash,
    }
    const bytes = encodeCheckpoint({
      roomId: ROOM,
      rulesHash: expected.rulesHash,
      kernelHash: expected.kernelHash,
      snapshot: captured.snapshot,
      kernel: captured.kernel,
    })
    expect(refusalOf(() => decodeCheckpoint(bytes.slice(0, bytes.length - 9), expected))).toBe(
      'checkpoint-truncated',
    )
    // Um contêiner inteiro, mas com o checkpoint do kernel cortado.
    const raw = Buffer.from(gunzipSync(bytes))
    const cut = new Uint8Array(gzipSync(raw.subarray(0, raw.length - 5)))
    expect(refusalOf(() => decodeCheckpoint(cut, expected))).toBe('checkpoint-truncated')
    const length = raw.readUInt32BE(0)
    const header = JSON.parse(raw.subarray(4, 4 + length).toString('utf8'))
    const future = Buffer.from(JSON.stringify({ ...header, version: 2 }))
    const prefix = Buffer.alloc(4)
    prefix.writeUInt32BE(future.length)
    const newer = new Uint8Array(
      gzipSync(Buffer.concat([prefix, future, raw.subarray(4 + length)])),
    )
    expect(refusalOf(() => decodeCheckpoint(newer, expected))).toBe('checkpoint-version')
    expect(refusalOf(() => decodeCheckpoint(bytes, { ...expected, roomId: PROFILE(5) }))).toBe(
      'checkpoint-mismatch',
    )
    expect(refusalOf(() => decodeCheckpoint(bytes, { ...expected, seq: expected.seq + 1 }))).toBe(
      'checkpoint-mismatch',
    )
    expect(decodeCheckpoint(bytes, expected).kernel).toEqual(captured.kernel)
    await room.dispose()
  })

  test('diário repetido ou com buraco é recusado; lote de versão incompatível também', async () => {
    const { room, frames } = await played(14, 6)
    const [a, b, c] = [frames.slice(0, 3), frames.slice(3, 6), frames.slice(6)]
    const start = frames[0]!.seq - 1
    expect(() => planReplay(start, [a, b, c])).not.toThrow()
    // O mesmo lote gravado duas vezes (por duas gerações, por exemplo).
    expect(refusalOf(() => planReplay(start, [a, b, b, c]))).toBe('journal-repeated')
    expect(refusalOf(() => planReplay(start, [a, c]))).toBe('journal-gap')
    const batch = encodeJournalBatch(ROOM, b)
    const range = { roomId: ROOM, firstSeq: b[0]!.seq, lastSeq: b.at(-1)!.seq }
    expect(decodeJournalBatch(batch, range)).toEqual(b)
    const body = JSON.parse(Buffer.from(gunzipSync(batch)).toString('utf8'))
    const newer = new Uint8Array(gzipSync(Buffer.from(JSON.stringify({ ...body, version: 9 }))))
    expect(refusalOf(() => decodeJournalBatch(newer, range))).toBe('journal-version')
    expect(refusalOf(() => decodeJournalBatch(batch.slice(0, 20), range))).toBe('journal-truncated')
    expect(
      refusalOf(() => decodeJournalBatch(batch, { ...range, firstSeq: range.firstSeq + 1 })),
    ).toBe('journal-mismatch')
    await room.dispose()
  })

  test('retomada: checkpoint + diário dão o MESMO estado que a sala teria sem a queda', async () => {
    const { room, captured, frames } = await played(40, 5)
    expect(frames.length).toBe(35)
    const resumed = await authority()
    await resumed.restoreFrom(captured.snapshot, captured.kernel, frames)
    expect(resumed.seq).toBe(room.seq)
    expect(resumed.state).toEqual(room.state)
    expect(resumed.state!.objectives.find((o) => o.objectiveId === 'coins')?.progress).toBe(1)
    // A coleta confirmada antes da queda, reenviada depois, não entra de novo.
    resumed.markDurable(resumed.seq)
    expect(
      resumed.receiveCommand(1, 1, {
        operationId: PROFILE(99),
        expectedRevision: resumed.state!.revision,
        action: 'collect',
        entityId: 10,
        values: [10, 0, 1, 0],
        viewTick: resumed.tick,
      }),
    ).toBe('confirmed')
    // E as duas seguem iguais quadro a quadro.
    const live = await room.step()
    const back = await resumed.step()
    expect(back?.journal?.publicHash).toBe(live?.journal?.publicHash)
    await room.dispose()
    await resumed.dispose()
  })

  test('diário adulterado ou checkpoint do kernel cortado: a retomada é recusada', async () => {
    const { room, captured, frames } = await played(12, 4)
    const tampered = frames.map((frame, index) =>
      index === 3 ? { ...frame, publicHash: 'f'.repeat(64) } : frame,
    )
    const first = await authority()
    expect(
      await first.restoreFrom(captured.snapshot, captured.kernel, tampered).then(
        () => 'aceitou',
        (error) => (error instanceof RecoveryMismatch ? error.reason : String(error)),
      ),
    ).toBe('journal-hash')
    const second = await authority()
    const cut = captured.kernel!.slice(0, captured.kernel!.length - 16)
    expect(
      await second.restoreFrom(captured.snapshot, cut, frames).then(
        () => 'aceitou',
        (error) => (error instanceof RoomKernelError ? 'kernel' : String(error)),
      ),
    ).toBe('kernel')
    await room.dispose()
  })

  test('falha do armazenamento: nada é registrado, os quadros esperam e o checkpoint obrigatório vai antes', async () => {
    const { room, captured, frames } = await played(10, 3)
    const objects = new Map<string, Uint8Array>()
    let down = true
    const blobs: CheckpointBlobStore = {
      async put(key, bytes) {
        if (down) throw new Error('armazenamento fora')
        objects.set(key, bytes)
      },
      async get(key) {
        return objects.get(key) ?? null
      },
      async delete(key) {
        objects.delete(key)
      },
    }
    const written: string[] = []
    const store: JournalStore = {
      async appendJournal(input) {
        written.push(`journal:${input.firstSeq}-${input.lastSeq}:${input.commands.length}`)
      },
      async recordCheckpoint(input) {
        written.push(`checkpoint:${input.seq}`)
      },
    }
    let clock = 1_000
    const writer = new RoomJournalWriter({
      roomId: ROOM,
      generation: 1,
      rulesHash: RULES_HASH,
      kernelHash: (await inProcessKernels()).kernelHash,
      store,
      blobs,
      cipher: new JournalCipher(parseJournalKeys(journalRing('k-a'))),
      durableSeq: 0,
      now: () => clock,
    })
    await expect(writer.checkpoint(async () => captured, true)).rejects.toThrow(
      'armazenamento fora',
    )
    for (const frame of frames) writer.record(frame)
    clock = 9_000
    await expect(writer.commit()).rejects.toThrow('armazenamento fora')
    expect(written).toEqual([])
    expect(writer.durableSeq).toBe(0)
    // O atraso conta do primeiro pendente (o checkpoint obrigatório).
    expect(writer.pendingSince).toBe(1_000)
    down = false
    await writer.commit()
    expect(written).toEqual([
      `checkpoint:${captured.snapshot.seq}`,
      `journal:${frames[0]!.seq}-${frames.at(-1)!.seq}:1`,
    ])
    expect(writer.durableSeq).toBe(frames.at(-1)!.seq)
    expect(writer.pendingSince).toBeNull()
    await room.dispose()
  })
})
