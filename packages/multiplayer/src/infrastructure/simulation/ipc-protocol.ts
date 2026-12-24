import { z } from 'zod'

/**
 * Protocolo entre o serviço de salas e o processo do kernel (MP-18). Cada mensagem vai num
 * quadro com o tamanho na frente (4 bytes, big-endian) e JSON em UTF-8. O pedido carrega versão,
 * sequência, sala e a geração da sala; a resposta repete os três, e uma resposta que não casa
 * com o pedido em voo é descartada. Nada de credencial passa por aqui: o processo nasce sem as
 * variáveis do serviço e lê só o kernel pelo caminho e o hash que recebe na linha de comando.
 */
export const IPC_VERSION = 1
/**
 * O maior pedido é a retomada (6.5): regras (até 256 KiB) mais o checkpoint (até 2 MiB, em
 * base64) e o envelope. O contrato admite até 4 MiB por quadro na abertura, retomada e checkpoint.
 */
export const MAX_REQUEST_FRAME_BYTES = 4 * 1024 * 1024
/**
 * O passo é bem menor: o frame do kernel tem até 64 KiB (`maxKernelStepBytes`) e o envelope cabe
 * no mesmo teto do contrato ("até 64 KiB para step"); o maior não sai do serviço.
 */
export const MAX_STEP_REQUEST_FRAME_BYTES = 64 * 1024 + 1024
/** O checkpoint completo do kernel (estado interno do solver incluído) tem até 2 MiB. */
export const MAX_CHECKPOINT_BYTES = 2 * 1024 * 1024
/** O passo devolve o estado público e o privado das quatro vagas (o kernel limita a 2 MiB). */
export const MAX_REPLY_FRAME_BYTES = 4 * 1024 * 1024
/** Uma sala por pedido; o processo atende até oito salas. */
export const MAX_ROOMS_PER_PROCESS = 8

const roomKey = z.string().regex(/^[a-z0-9:-]{1,96}$/)
const uint32 = z.number().int().min(0).max(4294967295)
const base64 = z
  .string()
  .max(Math.ceil(MAX_CHECKPOINT_BYTES / 3) * 4)
  .regex(/^[A-Za-z0-9+/]*={0,2}$/)
const openPayload = {
  rules: z.unknown(),
  kernelHash: z.string().regex(/^[a-f0-9]{64}$/),
  seed: z.unknown(),
  simulationId: z.string().min(1).max(64),
  players: z.array(z.number().int().min(1).max(4)).min(1).max(4),
  hostSlot: z.number().int().min(1).max(4),
}

export const KernelRequestSchema = z.discriminatedUnion('op', [
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    op: z.literal('open'),
    payload: z.strictObject(openPayload),
  }),
  // A retomada (6.5): abre com as mesmas regras e semente e restaura o checkpoint autenticado.
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    op: z.literal('restore'),
    payload: z.strictObject({ ...openPayload, checkpoint: base64 }),
  }),
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    op: z.literal('checkpoint'),
    payload: z.strictObject({}),
  }),
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    op: z.literal('step'),
    payload: z.strictObject({ frame: z.unknown() }),
  }),
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    op: z.literal('dispose'),
    payload: z.strictObject({}),
  }),
])
export type KernelRequest = z.infer<typeof KernelRequestSchema>

/** Trabalho medido em volta de cada chamada da ABI, separado entre arranque e passo de jogo. */
const work = z.strictObject({
  setupMs: z.number().finite().min(0),
  stepMs: z.number().finite().min(0),
  /**
   * MP-58: a CPU que o passo de jogo gastou no processo do kernel (o `stepMs` é tempo de parede,
   * que sobe quando a máquina está disputada). É a "CPU por tick" da certificação de carga.
   */
  stepCpuMs: z.number().finite().min(0).optional(),
})

export const KernelReplySchema = z.union([
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    ok: z.literal(true),
    work,
    result: z.unknown(),
  }),
  z.strictObject({
    v: z.literal(IPC_VERSION),
    seq: uint32,
    room: roomKey,
    generation: uint32,
    ok: z.literal(false),
    work,
    code: z.string().regex(/^[A-Z_]{1,40}$/),
  }),
])
export type KernelReply = z.infer<typeof KernelReplySchema>

export const StepResultSchema = z.strictObject({
  tick: uint32,
  publicState: z.string().max(MAX_REPLY_FRAME_BYTES),
  privateStates: z.array(z.tuple([z.number().int().min(1).max(4), z.string()])).max(4),
  effects: z.array(z.unknown()),
  outcomes: z.array(z.unknown()),
  eventOutcomes: z.array(z.unknown()),
  diagnostics: z.array(z.unknown()),
  publicHash: z.string().regex(/^[a-f0-9]{64}$/),
})
export type StepResultWire = z.infer<typeof StepResultSchema>

export const OpenResultSchema = z.strictObject({ publicState: z.string() })
export const CheckpointResultSchema = z.strictObject({ checkpoint: base64.min(1) })

export class FrameError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FrameError'
  }
}

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

export function encodeFrame(value: unknown, maxBytes: number): Uint8Array {
  const body = encoder.encode(JSON.stringify(value))
  if (body.length > maxBytes) throw new FrameError('Quadro acima do limite.')
  const frame = new Uint8Array(4 + body.length)
  new DataView(frame.buffer).setUint32(0, body.length, false)
  frame.set(body, 4)
  return frame
}

/**
 * Junta os pedaços do fluxo e devolve quadros completos. Um tamanho acima do limite é violação de
 * protocolo: quem lê derruba o outro lado em vez de esperar um quadro gigante.
 */
export class FrameReader {
  #buffer = new Uint8Array(0)
  constructor(private readonly maxBytes: number) {}

  push(chunk: Uint8Array): unknown[] {
    const joined = new Uint8Array(this.#buffer.length + chunk.length)
    joined.set(this.#buffer, 0)
    joined.set(chunk, this.#buffer.length)
    this.#buffer = joined
    const out: unknown[] = []
    while (this.#buffer.length >= 4) {
      const length = new DataView(
        this.#buffer.buffer,
        this.#buffer.byteOffset,
        this.#buffer.byteLength,
      ).getUint32(0, false)
      if (length > this.maxBytes) throw new FrameError('Quadro acima do limite.')
      if (this.#buffer.length < 4 + length) break
      const body = this.#buffer.subarray(4, 4 + length)
      let value: unknown
      try {
        value = JSON.parse(decoder.decode(body))
      } catch {
        throw new FrameError('Quadro fora do formato.')
      }
      out.push(value)
      this.#buffer = this.#buffer.slice(4 + length)
    }
    return out
  }

  get pending(): number {
    return this.#buffer.length
  }
}

/** Lê um fluxo em pedaços até o fim (o leitor explícito vale em qualquer runtime). */
export async function* chunks(stream: ReadableStream<Uint8Array>): AsyncGenerator<Uint8Array> {
  const reader = stream.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return
      if (value) yield value
    }
  } finally {
    reader.releaseLock()
  }
}
