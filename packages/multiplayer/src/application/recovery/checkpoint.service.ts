import { createHash } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import { parseKernelFrameShape, parsePublicStateShape } from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import type {
  AuthoritySnapshot,
  CheckpointCapture,
  JournalFrame,
  RoomDurability,
} from '../../domain/ports/checkpoint.port'
import type { CheckpointBlobStore } from '../../domain/ports/checkpoint-blob-store.port'
import type { JournalCipher, SealedBlob } from '../../infrastructure/storage/journal-cipher'

/**
 * Formato dos objetos da retomada (6.5, MP-23). Mudou o formato, sobe a versão: a retomada recusa
 * versão que não conhece em vez de adivinhar.
 */
export const CHECKPOINT_FORMAT_VERSION = 1
export const JOURNAL_FORMAT_VERSION = 1
/**
 * Onde o diário mora (MP-58): 1 = um objeto por lote no armazenamento privado; 2 = a cauda no banco
 * (`room_input_batches.inline_blob`) e só os checkpoints no armazenamento. O conteúdo do lote não
 * mudou (`JOURNAL_FORMAT_VERSION`): o nó novo lê os lotes antigos. O registro dos nós anuncia esta
 * versão, e a drenagem só passa sala a um nó que leia o mesmo diário (o nó antigo não lê a cauda).
 */
export const JOURNAL_STORAGE_VERSION = 2
/** O checkpoint inteiro (retrato da autoridade e estado interno do solver), comprimido: 2 MiB. */
export const MAX_CHECKPOINT_PLAIN_BYTES = 2 * 1024 * 1024
/** Descomprimido, nenhum objeto da retomada passa disto (o kernel limita o checkpoint a 2 MiB). */
const MAX_INFLATED_BYTES = 8 * 1024 * 1024
const MAGIC_CHECKPOINT = 'SZCP'
const MAGIC_JOURNAL = 'SZJL'

export class RecoveryRefusal extends Error {
  constructor(
    readonly reason:
      | 'checkpoint-truncated'
      | 'checkpoint-version'
      | 'checkpoint-mismatch'
      | 'checkpoint-budget'
      | 'journal-truncated'
      | 'journal-version'
      | 'journal-mismatch'
      | 'journal-repeated'
      | 'journal-gap'
      | 'key-unknown',
  ) {
    super(reason)
    this.name = 'RecoveryRefusal'
  }
}

const slot = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
const uint = z.number().int().min(0).max(4294967295)
const sha = z.string().regex(/^[a-f0-9]{64}$/)
const pairs = <T extends z.ZodType>(value: T) => z.array(z.tuple([slot, value])).max(4)
const SnapshotSchema = z.strictObject({
  status: z.enum(['lobby', 'running', 'paused']),
  round: uint,
  seq: uint,
  roster: z.array(slot).max(4),
  pendingJoins: z.array(slot).max(4),
  pendingLeaves: z.array(slot).max(4),
  rejoin: z.array(slot).max(4),
  occupants: pairs(z.string().min(1).max(128)),
  seats: pairs(uint),
  seatOwner: pairs(z.string().min(1).max(128)),
  epochs: pairs(uint),
  cursor: uint,
  lastServerSeq: pairs(uint),
  lastTimeout: z.string().max(64).nullable(),
  seed: z
    .strictObject({
      public: z.tuple([uint, uint, uint, uint]),
      private: z.tuple([uint, uint, uint, uint, uint, uint, uint, uint]),
    })
    .nullable(),
  players: z.array(slot).max(4),
  hostSlot: slot.nullable(),
  state: z.unknown(),
})
const CheckpointHeaderSchema = z.strictObject({
  format: z.literal(MAGIC_CHECKPOINT),
  version: z.number().int(),
  roomId: z.uuid(),
  seq: uint,
  rulesHash: sha,
  kernelHash: sha,
  kernelBytes: uint,
  snapshot: z.unknown(),
})
const JournalFrameSchema = z.strictObject({
  seq: uint,
  round: uint,
  frame: z.unknown(),
  occupants: pairs(z.string().min(1).max(128)),
  owners: pairs(z.string().min(1).max(128)),
  publicHash: sha,
})
const JournalHeaderSchema = z.strictObject({
  format: z.literal(MAGIC_JOURNAL),
  version: z.number().int(),
  roomId: z.uuid(),
  firstSeq: uint,
  lastSeq: uint,
  frames: z.array(z.unknown()).min(1).max(100_000),
})

function inflate(bytes: Uint8Array, refusal: RecoveryRefusal['reason']): Buffer {
  try {
    return gunzipSync(bytes, { maxOutputLength: MAX_INFLATED_BYTES })
  } catch {
    throw new RecoveryRefusal(refusal)
  }
}

/** Retrato da autoridade + checkpoint do kernel, num contêiner binário comprimido. */
export function encodeCheckpoint(input: {
  roomId: string
  rulesHash: string
  kernelHash: string
  snapshot: AuthoritySnapshot
  kernel: Uint8Array | null
}): Uint8Array {
  const kernel = input.kernel ?? new Uint8Array(0)
  const header = Buffer.from(
    JSON.stringify({
      format: MAGIC_CHECKPOINT,
      version: CHECKPOINT_FORMAT_VERSION,
      roomId: input.roomId,
      seq: input.snapshot.seq,
      rulesHash: input.rulesHash,
      kernelHash: input.kernelHash,
      kernelBytes: kernel.byteLength,
      snapshot: input.snapshot,
    }),
  )
  const length = Buffer.alloc(4)
  length.writeUInt32BE(header.byteLength)
  const plain = gzipSync(Buffer.concat([length, header, kernel]))
  if (plain.byteLength > MAX_CHECKPOINT_PLAIN_BYTES) throw new RecoveryRefusal('checkpoint-budget')
  return new Uint8Array(plain)
}

export function decodeCheckpoint(
  bytes: Uint8Array,
  expected: { roomId: string; seq: number; rulesHash: string; kernelHash: string },
): { snapshot: AuthoritySnapshot; kernel: Uint8Array | null } {
  const raw = inflate(bytes, 'checkpoint-truncated')
  if (raw.byteLength < 4) throw new RecoveryRefusal('checkpoint-truncated')
  const length = raw.readUInt32BE(0)
  if (4 + length > raw.byteLength) throw new RecoveryRefusal('checkpoint-truncated')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw.subarray(4, 4 + length).toString('utf8'))
  } catch {
    throw new RecoveryRefusal('checkpoint-truncated')
  }
  const header = CheckpointHeaderSchema.safeParse(parsed)
  if (!header.success) throw new RecoveryRefusal('checkpoint-truncated')
  if (header.data.version !== CHECKPOINT_FORMAT_VERSION)
    throw new RecoveryRefusal('checkpoint-version')
  const kernelBytes = raw.subarray(4 + length)
  if (kernelBytes.byteLength !== header.data.kernelBytes)
    throw new RecoveryRefusal('checkpoint-truncated')
  if (
    header.data.roomId !== expected.roomId.toLowerCase() ||
    header.data.seq !== expected.seq ||
    header.data.rulesHash !== expected.rulesHash ||
    header.data.kernelHash !== expected.kernelHash
  )
    throw new RecoveryRefusal('checkpoint-mismatch')
  const snapshot = SnapshotSchema.safeParse(header.data.snapshot)
  if (!snapshot.success || snapshot.data.seq !== expected.seq)
    throw new RecoveryRefusal('checkpoint-mismatch')
  const state = snapshot.data.state === null ? null : parsePublicStateShape(snapshot.data.state)
  if (state !== null && !state.ok) throw new RecoveryRefusal('checkpoint-mismatch')
  const restored: AuthoritySnapshot = {
    ...snapshot.data,
    state: state?.ok ? state.value : null,
  }
  return {
    snapshot: restored,
    kernel: kernelBytes.byteLength ? new Uint8Array(kernelBytes) : null,
  }
}

export function encodeJournalBatch(roomId: string, frames: readonly JournalFrame[]): Uint8Array {
  const plain = Buffer.from(
    JSON.stringify({
      format: MAGIC_JOURNAL,
      version: JOURNAL_FORMAT_VERSION,
      roomId,
      firstSeq: frames[0]!.seq,
      lastSeq: frames.at(-1)!.seq,
      frames,
    }),
  )
  return new Uint8Array(gzipSync(plain))
}

export function decodeJournalBatch(
  bytes: Uint8Array,
  expected: { roomId: string; firstSeq: number; lastSeq: number },
): JournalFrame[] {
  const raw = inflate(bytes, 'journal-truncated')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw.toString('utf8'))
  } catch {
    throw new RecoveryRefusal('journal-truncated')
  }
  const header = JournalHeaderSchema.safeParse(parsed)
  if (!header.success) throw new RecoveryRefusal('journal-truncated')
  if (header.data.version !== JOURNAL_FORMAT_VERSION) throw new RecoveryRefusal('journal-version')
  if (
    header.data.roomId !== expected.roomId.toLowerCase() ||
    header.data.firstSeq !== expected.firstSeq ||
    header.data.lastSeq !== expected.lastSeq
  )
    throw new RecoveryRefusal('journal-mismatch')
  const frames: JournalFrame[] = []
  for (const item of header.data.frames) {
    const entry = JournalFrameSchema.safeParse(item)
    const frame = entry.success ? parseKernelFrameShape(entry.data.frame) : null
    if (!entry.success || !frame?.ok) throw new RecoveryRefusal('journal-mismatch')
    frames.push({ ...entry.data, frame: frame.value })
  }
  if (frames[0]!.seq !== expected.firstSeq || frames.at(-1)!.seq !== expected.lastSeq)
    throw new RecoveryRefusal('journal-mismatch')
  return frames
}

const payloadHash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex')

/** Onde mora cada objeto: sala, geração, posição e hash (chave imutável). */
export const blobKeys = {
  journal: (roomId: string, generation: number, first: number, last: number, hash: string) =>
    `rooms/${roomId}/g${generation}/journal/${first}-${last}-${hash.slice(0, 16)}`,
  checkpoint: (roomId: string, generation: number, seq: number, hash: string) =>
    `rooms/${roomId}/g${generation}/checkpoint/${seq}-${hash.slice(0, 16)}`,
}

export interface JournalCommandRow {
  profileId: string
  playerSlot: number
  seatEpoch: number
  operationId: string
  tick: number
  payloadHash: string
}

export type SealedBlobRow = Omit<SealedBlob, 'stored'> & { blobRef: string }
/**
 * Um lote do diário como o banco o guarda (MP-58): os metadados do lacre e, na cauda, os próprios
 * bytes cifrados (`inline`). `null`: lote antigo, cujo objeto mora no armazenamento privado.
 */
export type JournalBlobRow = SealedBlobRow & { inline?: Uint8Array | null }

/** O que o diário grava no banco (o `RoomRuntimeStore`), sempre com a posse conferida. */
export interface JournalStore {
  appendJournal(input: {
    roomId: string
    generation: number
    firstSeq: number
    lastSeq: number
    blob: JournalBlobRow
    commands: JournalCommandRow[]
  }): Promise<void>
  recordCheckpoint(input: {
    roomId: string
    generation: number
    seq: number
    blob: SealedBlobRow
  }): Promise<void>
}

/** Ocupante `perfil:época` (a sala do Colyseus sempre identifica assim) → perfil e época. */
function occupantOf(owner: string | undefined): { profileId: string; seatEpoch: number } {
  const match = owner ? /^([0-9a-f-]{36}):(\d+)$/.exec(owner) : null
  if (!match) throw new Error('Ação sem ocupante identificado no diário.')
  return { profileId: match[1]!, seatEpoch: Number(match[2]) }
}

function commandsOf(frames: readonly JournalFrame[]): JournalCommandRow[] {
  const rows: JournalCommandRow[] = []
  for (const entry of frames) {
    const owners = new Map(entry.owners)
    for (const command of entry.frame.commands) {
      const owner = occupantOf(owners.get(command.playerSlot))
      rows.push({
        profileId: owner.profileId,
        playerSlot: command.playerSlot,
        seatEpoch: command.seatEpoch,
        operationId: command.operationId,
        tick: entry.frame.tick,
        payloadHash: payloadHash(command),
      })
    }
  }
  return rows
}

/**
 * O diário durável de UMA sala nesta geração (6.5, MP-23; cauda no banco desde a MP-58). Os quadros
 * ficam na memória até o `commit` (antes de qualquer confirmação) ou a descarga periódica; cada lote
 * é cifrado e gravado NO BANCO (a cauda), com as ações confirmadas, na mesma transação que confere a
 * posse e sobe a posição durável: o commit do Postgres é a durabilidade do ACK. O armazenamento
 * privado (R2) recebe só os checkpoints (gravados, RELIDOS e conferidos pelo hash antes do registro);
 * a compactação depois de cada checkpoint apaga a cauda que ele cobre. O checkpoint nunca passa na
 * frente do diário. Um checkpoint de troca de rodada que falhou fica pendente: os quadros depois
 * dele esperam por ele (a rodada sempre tem o próprio ponto de partida).
 *
 * Por que não um objeto por lote (como até a MP-54): cada tick com efeito virava uma gravação e
 * uma releitura no R2 (81% do custo de uma sala) e o tick seguinte esperava a ida e volta ao R2.
 * A medição da escolha está em `docs/qa/multiplayer/MP-58-CARGA-20261224.md`.
 */
export class RoomJournalWriter implements RoomDurability {
  readonly durable = true
  #frames: JournalFrame[] = []
  #durableSeq: number
  #pendingSince: number | null = null
  /** Checkpoints obrigatórios que falharam, na ordem: cada um antes dos quadros depois dele. */
  #required: {
    capture: CheckpointCapture
    captured: Awaited<ReturnType<CheckpointCapture>> | null
    since: number
  }[] = []
  #chain: Promise<unknown> = Promise.resolve()
  /**
   * Os lotes duráveis que nenhum checkpoint cobre ainda: a última posição de cada um e quando ficou
   * durável (a idade da cauda conta do mais antigo).
   */
  #tail: { lastSeq: number; at: number }[] = []
  /** O checkpoint periódico em curso (um por vez: o R2 lento não empilha capturas). */
  #periodic: Promise<void> | null = null

  constructor(
    private readonly deps: {
      roomId: string
      generation: number
      rulesHash: string
      kernelHash: string
      store: JournalStore
      blobs: CheckpointBlobStore
      cipher: JournalCipher
      durableSeq: number
      now: () => number
      /** Depois de cada checkpoint gravado (6.5b: a compactação da sala, no próprio nó dono). */
      afterCheckpoint?: (roomId: string) => void
    },
  ) {
    this.#durableSeq = deps.durableSeq
  }

  get durableSeq(): number {
    return this.#durableSeq
  }

  get tailSince(): number | null {
    return this.#tail[0]?.at ?? null
  }

  get pendingSince(): number | null {
    const required = this.#required[0]?.since ?? null
    if (required === null) return this.#pendingSince
    return this.#pendingSince === null ? required : Math.min(required, this.#pendingSince)
  }

  record(frame: JournalFrame): void {
    this.#frames.push(frame)
    this.#pendingSince ??= this.deps.now()
  }

  #serialized<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#chain.then(task, task)
    this.#chain = run.catch(() => undefined)
    return run
  }

  /** Os obrigatórios pendentes, na ordem, cada um depois do diário até ele. */
  async #drainRequired() {
    while (this.#required.length) {
      const next = this.#required[0]!
      next.captured ??= await next.capture()
      await this.#flush(next.captured.snapshot.seq)
      await this.#writeCheckpoint(next.captured)
      this.#required.shift()
    }
  }

  commit(): Promise<void> {
    return this.#serialized(async () => {
      await this.#drainRequired()
      await this.#flush(Number.POSITIVE_INFINITY)
    })
  }

  checkpoint(capture: CheckpointCapture, required = false): Promise<void> {
    // A barreira nasce antes do primeiro await: commit nenhum pode ultrapassar uma captura
    // obrigatória ainda em voo. Se capturar falhar, a própria captura continua pendente.
    if (required) {
      this.#required.push({ capture, captured: null, since: this.deps.now() })
      return this.#serialized(() => this.#drainRequired())
    }
    // MP-58: o periódico só passa pela fila do diário para capturar e descarregar até a posição
    // dele; o envio ao armazenamento (R2) corre FORA da fila, para o R2 lento não segurar os ACKs
    // (eles dependem só do banco). Um por vez: enquanto um voa, o seguinte não nasce.
    this.#periodic ??= (async () => {
      const captured = await this.#serialized(async () => {
        await this.#drainRequired()
        const taken = await capture()
        await this.#flush(taken.snapshot.seq)
        return taken
      })
      const blob = await this.#uploadCheckpoint(captured)
      // O registro volta à fila: nunca cruza com uma gravação do diário da mesma sala.
      await this.#serialized(() => this.#recordCheckpoint(captured, blob))
    })().finally(() => {
      this.#periodic = null
    })
    return this.#periodic
  }

  async settle(): Promise<void> {
    await this.#periodic?.catch(() => undefined)
  }

  async #upload(key: (hash: string) => string, plain: Uint8Array) {
    const hash = createHash('sha256').update(plain).digest('hex')
    const blobRef = key(hash)
    const sealed = this.deps.cipher.seal(plain, blobRef)
    await this.deps.blobs.put(blobRef, sealed.stored)
    // Objeto imutável conferido ANTES do registro no banco: o que foi lido é o que vale.
    const read = await this.deps.blobs.get(blobRef)
    if (!read) throw new Error('Objeto do diário não foi encontrado depois de gravado.')
    this.deps.cipher.open(read, sealed, blobRef)
    const { stored: _stored, ...meta } = sealed
    return { ...meta, blobRef }
  }

  async #flush(limit: number) {
    // Nenhum quadro passa na frente de um checkpoint obrigatório pendente.
    const barrier = this.#required[0]?.captured?.snapshot.seq ?? Number.POSITIVE_INFINITY
    const ready = this.#frames.filter((frame) => frame.seq <= Math.min(limit, barrier))
    if (!ready.length) return
    const { roomId, generation } = this.deps
    // A cauda vai ao banco, cifrada com a chave lógica do lote como dado autenticado (o mesmo lacre
    // de um objeto do armazenamento): nenhuma ida ao R2 antes do ACK.
    const plain = encodeJournalBatch(roomId, ready)
    const hash = createHash('sha256').update(plain).digest('hex')
    const blobRef = blobKeys.journal(roomId, generation, ready[0]!.seq, ready.at(-1)!.seq, hash)
    const { stored, ...meta } = this.deps.cipher.seal(plain, blobRef)
    const blob: JournalBlobRow = { ...meta, blobRef, inline: stored }
    await this.deps.store.appendJournal({
      roomId,
      generation,
      firstSeq: ready[0]!.seq,
      lastSeq: ready.at(-1)!.seq,
      blob,
      commands: commandsOf(ready),
    })
    this.#durableSeq = ready.at(-1)!.seq
    this.#tail.push({ lastSeq: this.#durableSeq, at: this.deps.now() })
    this.#frames = this.#frames.filter((frame) => frame.seq > this.#durableSeq)
    this.#pendingSince = this.#frames.length ? this.deps.now() : null
  }

  async #writeCheckpoint(captured: { snapshot: AuthoritySnapshot; kernel: Uint8Array | null }) {
    await this.#recordCheckpoint(captured, await this.#uploadCheckpoint(captured))
  }

  #uploadCheckpoint(captured: { snapshot: AuthoritySnapshot; kernel: Uint8Array | null }) {
    const { roomId, generation } = this.deps
    return this.#upload(
      (hash) => blobKeys.checkpoint(roomId, generation, captured.snapshot.seq, hash),
      encodeCheckpoint({
        roomId,
        rulesHash: this.deps.rulesHash,
        kernelHash: this.deps.kernelHash,
        snapshot: captured.snapshot,
        kernel: captured.kernel,
      }),
    )
  }

  async #recordCheckpoint(
    captured: { snapshot: AuthoritySnapshot; kernel: Uint8Array | null },
    blob: SealedBlobRow,
  ) {
    const { roomId, generation } = this.deps
    await this.deps.store.recordCheckpoint({
      roomId,
      generation,
      seq: captured.snapshot.seq,
      blob,
    })
    this.#durableSeq = Math.max(this.#durableSeq, captured.snapshot.seq)
    // O checkpoint cobre a cauda até ele; o que ficou durável depois dele continua contando.
    this.#tail = this.#tail.filter((entry) => entry.lastSeq > captured.snapshot.seq)
    this.deps.afterCheckpoint?.(roomId)
  }
}

/** Sem armazenamento privado configurado: nada é durável e a sala não volta depois da queda. */
export class VolatileDurability implements RoomDurability {
  readonly durable = false
  #seq = 0
  get durableSeq(): number {
    return this.#seq
  }
  get pendingSince(): number | null {
    return null
  }
  get tailSince(): number | null {
    return null
  }
  record(frame: JournalFrame): void {
    this.#seq = frame.seq
  }
  async commit(): Promise<void> {}
  async settle(): Promise<void> {}
  async checkpoint(capture: CheckpointCapture): Promise<void> {
    const captured = await capture()
    this.#seq = Math.max(this.#seq, captured.snapshot.seq)
  }
}
