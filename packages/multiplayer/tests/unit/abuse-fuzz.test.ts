import { describe, expect, test } from 'bun:test'
import { ProfileRevocationSchema } from '@sistemazero/core/multiplayer/profile-revocation'
import { SubjectPurgeCommandSchema } from '@sistemazero/core/multiplayer/subject-purge'
import {
  parseRoomClientMessage,
  ROOM_CLIENT_MESSAGES,
} from '@sistemazero/multiplayer-client/room-protocol'
import { verifyKernelArtifact } from '@sistemazero/multiplayer-sim/abi'
import {
  encodeFrame,
  FrameError,
  FrameReader,
  KernelReplySchema,
  KernelRequestSchema,
  StepResultSchema,
} from '../../src/infrastructure/simulation/ipc-protocol'
import {
  SocketAdmission,
  UPGRADE_PROOF_HEADERS,
} from '../../src/infrastructure/socket/socket-admission'
import { readBody } from '../../src/interfaces/http/api'

// MP-55: fuzz dos analisadores que recebem bytes de fora (socket da sala, quadro do processo do
// kernel, corpo HTTP, bilhete do socket, contratos dos avisos e o artefato da ABI). Semente fixa e
// reprodutível; o CI roda uma volta longa (`MP_FUZZ_ITERATIONS`) num passo próprio. A propriedade é
// sempre a mesma: entrada hostil nunca derruba o serviço com exceção inesperada, nunca passa do
// teto de memória e nunca é aceita fora do formato.

const ITERATIONS = Math.max(1, Number(process.env.MP_FUZZ_ITERATIONS ?? 300))
const SEED = Number(process.env.MP_FUZZ_SEED ?? 0x55_2026)
const LONG = Math.max(30_000, ITERATIONS * 20)

/** mulberry32: pequeno, determinístico, sem dependência. */
function random(seed: number) {
  let state = seed >>> 0
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (max: number) => Math.floor(next() * max)
  const pick = <T>(items: readonly T[]): T => items[int(items.length)] as T
  const bytes = (length: number) => Uint8Array.from({ length }, () => int(256))
  const strings = [
    '',
    'mp.input',
    'mp.command',
    'mp.react',
    '__proto__',
    'constructor',
    'a'.repeat(5_000),
    '\u0000',
    '\ud800',
    '😀',
    '00000000-0000-0000-0000-000000000000',
    'DROP TABLE rooms;',
  ]
  const numbers = [
    0,
    -0,
    1,
    -1,
    4294967295,
    4294967296,
    Number.MAX_SAFE_INTEGER,
    Number.MAX_SAFE_INTEGER + 2,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    1e308,
    0.5,
  ]
  const value = (depth = 0): unknown => {
    const kind = int(depth > 3 ? 5 : 8)
    if (kind === 0) return null
    if (kind === 1) return next() < 0.5
    if (kind === 2) return pick(numbers)
    if (kind === 3) return pick(strings)
    if (kind === 4) return undefined
    if (kind === 5) return Array.from({ length: int(depth ? 6 : 70) }, () => value(depth + 1))
    const out: Record<string, unknown> = {}
    const keys = ['seq', 'tick', 'action', 'values', 'operationId', 'expectedRevision', 'entityId']
    for (let index = int(8); index > 0; index--)
      out[next() < 0.7 ? pick(keys) : pick(strings)] = value(depth + 1)
    if (next() < 0.1)
      Object.defineProperty(out, '__proto__', {
        value: { polluted: true },
        enumerable: true,
        writable: true,
        configurable: true,
      })
    return out
  }
  return { next, int, pick, bytes, value }
}

describe('fuzz dos analisadores de entrada (MP-55)', () => {
  test(
    'mensagem do socket da sala: nunca lança e só aceita os tipos do contrato',
    () => {
      const r = random(SEED)
      const types = [...Object.values(ROOM_CLIENT_MESSAGES), 'mp.unknown', 7, null, '']
      let accepted = 0
      for (let index = 0; index < ITERATIONS * 20; index++) {
        const type = r.pick(types)
        const payload = r.value()
        const parsed = parseRoomClientMessage(type, payload)
        if (!parsed.ok) continue
        accepted++
        expect(Object.values(ROOM_CLIENT_MESSAGES)).toContain(parsed.message.type)
        if (parsed.message.type === ROOM_CLIENT_MESSAGES.input) {
          const value = parsed.message.value as { seq: number; tick: number; values: unknown[] }
          expect(Number.isSafeInteger(value.seq) && value.seq >= 0).toBe(true)
          expect(Number.isSafeInteger(value.tick) && value.tick >= 0).toBe(true)
        }
      }
      // Os tipos sem corpo aparecem: a volta exercita os dois lados.
      expect(accepted).toBeGreaterThan(0)
      expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    },
    LONG,
  )

  test(
    'quadro do processo do kernel: pedaços aleatórios remontam igual; lixo só sai como FrameError',
    () => {
      const r = random(SEED + 1)
      const MAX = 4 * 1024
      for (let index = 0; index < ITERATIONS; index++) {
        const values = Array.from({ length: 1 + r.int(4) }, () => ({
          v: 1,
          seq: index,
          data: r.value(2),
        }))
        const frames = values.map((value) =>
          encodeFrame(JSON.parse(JSON.stringify(value) ?? 'null'), MAX * 64),
        )
        const stream = new Uint8Array(frames.reduce((sum, frame) => sum + frame.length, 0))
        let offset = 0
        for (const frame of frames) {
          stream.set(frame, offset)
          offset += frame.length
        }
        const reader = new FrameReader(MAX * 64)
        const out: unknown[] = []
        for (let at = 0; at < stream.length; ) {
          const size = 1 + r.int(64)
          out.push(...reader.push(stream.subarray(at, at + size)))
          at += size
        }
        expect(out).toEqual(values.map((value) => JSON.parse(JSON.stringify(value))))
        expect(reader.pending).toBe(0)
      }
      for (let index = 0; index < ITERATIONS; index++) {
        const reader = new FrameReader(MAX)
        try {
          for (let chunk = 0; chunk < 8; chunk++) reader.push(r.bytes(r.int(MAX)))
        } catch (error) {
          expect(error instanceof FrameError).toBe(true)
          continue
        }
        // Nunca guarda mais que um quadro inteiro e o tamanho na frente.
        expect(reader.pending).toBeLessThanOrEqual(MAX + 4)
      }
      // O tamanho declarado acima do teto é recusado antes de juntar o corpo.
      const huge = new Uint8Array(4)
      new DataView(huge.buffer).setUint32(0, 0xffffffff, false)
      expect(() => new FrameReader(MAX).push(huge)).toThrow(FrameError)
    },
    LONG,
  )

  test(
    'pedidos e respostas do kernel: o esquema nunca lança e recusa o fora do formato',
    () => {
      const r = random(SEED + 2)
      for (let index = 0; index < ITERATIONS * 10; index++) {
        const value = r.value()
        for (const schema of [KernelRequestSchema, KernelReplySchema, StepResultSchema])
          expect(typeof schema.safeParse(value).success).toBe('boolean')
      }
      expect(
        KernelReplySchema.safeParse({
          v: 1,
          seq: 1,
          room: 'r',
          generation: 1,
          ok: false,
          work: { setupMs: 0, stepMs: 0 },
          code: 'lower case',
        }).success,
      ).toBe(false)
    },
    LONG,
  )

  test(
    'corpo HTTP: tamanho mentido, UTF-8 inválido e JSON que não é objeto não passam',
    async () => {
      const r = random(SEED + 3)
      const LIMIT = 4 * 1024
      for (let index = 0; index < ITERATIONS; index++) {
        const size = r.int(LIMIT * 2)
        const kind = r.int(4)
        const bytes =
          kind === 0
            ? new TextEncoder().encode(JSON.stringify(r.value()) ?? '')
            : kind === 1
              ? r.bytes(size)
              : kind === 2
                ? new TextEncoder().encode(`{"a":"${'x'.repeat(size)}"}`)
                : Uint8Array.from([0x7b, 0x22, 0x61, 0x22, 0x3a, 0x22, 0xc3, 0x28, 0x22, 0x7d])
        const declared = r.int(3)
        const headers = new Headers()
        if (declared === 1) headers.set('content-length', String(bytes.length))
        if (declared === 2) headers.set('content-length', String(r.int(LIMIT)))
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            for (let at = 0; at < bytes.length; at += 512)
              controller.enqueue(bytes.subarray(at, at + 512))
            controller.close()
          },
        })
        const result = await readBody(
          new Request('http://mp/v1/rooms', {
            method: 'POST',
            headers,
            body,
            duplex: 'half',
          } as RequestInit),
          LIMIT,
          1_000,
        )
        if (result === null) continue
        expect(typeof result).toBe('object')
        expect(Array.isArray(result)).toBe(false)
        expect(bytes.length).toBeLessThanOrEqual(LIMIT)
      }
    },
    LONG,
  )

  test(
    'bilhete e prova do socket: qualquer cabeçalho forjado volta null, nunca lança',
    () => {
      const r = random(SEED + 4)
      const admission = new SocketAdmission('s'.repeat(32))
      const real = admission.issue({
        jti: crypto.randomUUID(),
        sub: crypto.randomUUID(),
        room: crypto.randomUUID(),
        gen: 1,
        node: crypto.randomUUID(),
        sid: 'abc',
      })
      for (let index = 0; index < ITERATIONS * 5; index++) {
        const headers = new Headers()
        const mutate = (text: string) => {
          const chars = [...text]
          for (let flip = 1 + r.int(4); flip > 0; flip--)
            chars[r.int(chars.length)] = String.fromCharCode(33 + r.int(90))
          return chars.join('')
        }
        // Só caracteres que um cabeçalho HTTP carrega (o resto a borda nem repassa).
        const printable = (text: string) => text.replace(/[^\x21-\x7e]/g, '?').slice(0, 4_096)
        headers.set(
          UPGRADE_PROOF_HEADERS.ticket,
          r.next() < 0.5
            ? mutate(real)
            : printable(JSON.stringify(r.value()) ?? 'undefined') || '?',
        )
        headers.set(UPGRADE_PROOF_HEADERS.origin, r.next() < 0.5 ? 'https://kids.test' : 'null')
        headers.set(UPGRADE_PROOF_HEADERS.at, String(r.next() < 0.5 ? Date.now() : r.int(1e9)))
        headers.set(UPGRADE_PROOF_HEADERS.proof, mutate('p'.repeat(43)))
        expect(admission.verify(headers)).toBeNull()
      }
    },
    LONG,
  )

  test(
    'contratos do aviso e da exclusão: corpo aleatório nunca é aceito',
    () => {
      const r = random(SEED + 5)
      for (let index = 0; index < ITERATIONS * 10; index++) {
        const value = r.value()
        expect(ProfileRevocationSchema.safeParse(value).success).toBe(false)
        expect(SubjectPurgeCommandSchema.safeParse(value).success).toBe(false)
      }
    },
    LONG,
  )

  test(
    'artefato da ABI: bytes aleatórios, cabeçalho mutado e kernel que importa do host são recusados',
    async () => {
      const r = random(SEED + 6)
      const header = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]
      const rejects = async (bytes: Uint8Array) => {
        try {
          await verifyKernelArtifact(bytes)
        } catch (error) {
          return error instanceof Error
        }
        return false
      }
      const rounds = Math.min(ITERATIONS, 200)
      for (let index = 0; index < rounds; index++) {
        const random = r.bytes(r.int(256))
        expect(await rejects(random)).toBe(true)
        const mutated = Uint8Array.from([...header, ...r.bytes(r.int(64))])
        expect(await rejects(mutated)).toBe(true)
      }
      // `(module (import "env" "f" (func)))`: válido para o WebAssembly, proibido para o kernel.
      const importing = Uint8Array.from([
        ...header,
        0x01,
        0x04,
        0x01,
        0x60,
        0x00,
        0x00,
        0x02,
        0x09,
        0x01,
        0x03,
        0x65,
        0x6e,
        0x76,
        0x01,
        0x66,
        0x00,
        0x00,
      ])
      expect(await WebAssembly.validate(importing)).toBe(true)
      expect(await rejects(importing)).toBe(true)
    },
    LONG,
  )
})
