import { resolve } from 'node:path'
import type { KernelFrame, MultiplayerErrorCode, PublicState } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_ERRORS, parsePublicStateShape } from '@sistemazero/core/multiplayer'
import {
  type RoomKernel,
  RoomKernelError,
  type RoomKernelFactory,
  type RoomKernelOpen,
  type RoomKernelRestore,
  type RoomKernelStep,
} from '../../domain/ports/room-kernel.port'
import {
  CheckpointResultSchema,
  chunks,
  encodeFrame,
  FrameReader,
  IPC_VERSION,
  type KernelReply,
  KernelReplySchema,
  type KernelRequest,
  MAX_CHECKPOINT_BYTES,
  MAX_REPLY_FRAME_BYTES,
  MAX_REQUEST_FRAME_BYTES,
  MAX_ROOMS_PER_PROCESS,
  MAX_STEP_REQUEST_FRAME_BYTES,
  OpenResultSchema,
  StepResultSchema,
} from './ipc-protocol'
import {
  createStepJudge,
  exceedsSetupBudget,
  KERNEL_CONTROL_DEADLINE_MS,
  KERNEL_SETUP_DEADLINE_MS,
  type StepJudge,
} from './watchdog'

const DEFAULT_ENTRY = resolve(import.meta.dir, 'kernel-process.ts')
const STDERR_TAIL_BYTES = 2048

export type KernelPoolEvent =
  | { type: 'process-started'; process: number }
  | { type: 'process-lost'; process: number; reason: 'hung' | 'exited' | 'protocol' }
  | { type: 'work-exceeded'; room: string; setupMs: number; stepMs: number; overruns: number }
  /** Passo acima de `kernelDeadlineMs` que ainda não acaba a sala (estouro isolado). */
  | { type: 'work-overrun'; room: string; stepMs: number; overruns: number }

/**
 * Processos de kernel por nó (o limite explícito do pool). Faz parte do escopo do certificado de
 * carga (MP-60): mudar este número invalida a capacidade certificada.
 */
export const KERNEL_PROCESSES_PER_NODE = 4

export interface KernelPoolOptions {
  kernelPath: string
  kernelHash: string
  /** Só testes trocam o programa do processo (por exemplo, um kernel que trava de propósito). */
  entry?: string
  maxRoomsPerProcess?: number
  maxProcesses?: number
  onEvent?: (event: KernelPoolEvent) => void
}

/**
 * Ambiente do processo do kernel: nenhuma variável do serviço (banco, token, segredo) passa para
 * ele. No Windows ficam só as do sistema que o runtime exige para iniciar.
 */
export function kernelProcessEnvironment(
  source: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const env: Record<string, string> = { NODE_ENV: 'production' }
  if (process.platform === 'win32')
    for (const name of ['SystemRoot', 'WINDIR'])
      if (source[name]) env[name] = source[name] as string
  return env
}

/**
 * Quem perdeu o processo: `culprit` é a rodada cujo pedido estava em voo quando o processo travou,
 * saiu ou respondeu fora do protocolo (ela acaba). As outras rodadas do mesmo processo são vizinhas:
 * não fizeram nada de errado e podem ser retomadas pela sala (MP-18).
 */
export type KernelLostListener = (code: MultiplayerErrorCode, culprit: boolean) => void

interface Pending {
  request: KernelRequest
  resolve: (reply: KernelReply) => void
  reject: (error: RoomKernelError) => void
}

const knownCode = (code: string): MultiplayerErrorCode =>
  code in MULTIPLAYER_ERRORS ? (code as MultiplayerErrorCode) : 'SERVICE_UNAVAILABLE'

const encoder = new TextEncoder()

/** Um processo do kernel: um pedido em voo por vez, com o prazo de parede contado do envio. */
class KernelProcess {
  readonly rooms = new Set<string>()
  #queue: Pending[] = []
  #active: (Pending & { timer: ReturnType<typeof setTimeout> }) | null = null
  #seq = 0
  #lost = false
  #stderr = ''
  readonly #child: ReturnType<typeof Bun.spawn>
  /** Cada ouvinte com a rodada dele (`sala:rodada`), para dizer quem estava em voo. */
  readonly #lostListeners = new Map<KernelLostListener, string>()

  constructor(
    readonly id: number,
    options: KernelPoolOptions,
    private readonly onLost: (reason: 'hung' | 'exited' | 'protocol') => void,
  ) {
    this.#child = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        options.entry ?? DEFAULT_ENTRY,
        options.kernelPath,
        options.kernelHash,
      ],
      {
        stdin: 'pipe',
        stdout: 'pipe',
        stderr: 'pipe',
        env: kernelProcessEnvironment(),
      },
    )
    void this.#read()
    void this.#drainStderr()
    void this.#child.exited.then(() => this.#lose('exited'))
  }

  get lost(): boolean {
    return this.#lost
  }
  /** O processo do sistema (a medição de capacidade lê o consumo dele, MP-54). */
  get pid(): number {
    return this.#child.pid
  }
  get inFlight(): number {
    return (this.#active ? 1 : 0) + this.#queue.length
  }

  onRoomLost(room: string, listener: KernelLostListener): () => void {
    this.#lostListeners.set(listener, room)
    return () => this.#lostListeners.delete(listener)
  }

  request(input: Omit<KernelRequest, 'v' | 'seq'>): Promise<KernelReply> {
    if (this.#lost) return Promise.reject(new RoomKernelError('SERVICE_UNAVAILABLE'))
    this.#seq = (this.#seq + 1) % 0x1_0000_0000
    const request = { v: IPC_VERSION, seq: this.#seq, ...input } as KernelRequest
    return new Promise<KernelReply>((resolvePending, rejectPending) => {
      this.#queue.push({ request, resolve: resolvePending, reject: rejectPending })
      this.#dispatch()
    })
  }

  #dispatch() {
    if (this.#active || this.#lost) return
    const next = this.#queue.shift()
    if (!next) return
    let frame: Uint8Array
    try {
      frame = encodeFrame(
        next.request,
        next.request.op === 'step' ? MAX_STEP_REQUEST_FRAME_BYTES : MAX_REQUEST_FRAME_BYTES,
      )
    } catch {
      next.reject(new RoomKernelError('RULES_BUDGET_EXCEEDED'))
      this.#dispatch()
      return
    }
    const deadline =
      next.request.op === 'step' ? KERNEL_CONTROL_DEADLINE_MS : KERNEL_SETUP_DEADLINE_MS
    const timer = setTimeout(() => this.#lose('hung'), deadline)
    this.#active = { ...next, timer }
    const stdin = this.#child.stdin as import('bun').FileSink
    stdin.write(frame)
    stdin.flush()
  }

  async #read() {
    const frames = new FrameReader(MAX_REPLY_FRAME_BYTES)
    try {
      for await (const chunk of chunks(this.#child.stdout as ReadableStream<Uint8Array>)) {
        for (const frame of frames.push(chunk)) this.#settle(frame)
      }
    } catch {
      this.#lose('protocol')
    }
  }

  async #drainStderr() {
    try {
      for await (const chunk of chunks(this.#child.stderr as ReadableStream<Uint8Array>)) {
        this.#stderr = (this.#stderr + new TextDecoder().decode(chunk)).slice(-STDERR_TAIL_BYTES)
      }
    } catch {
      /* o processo saiu */
    }
  }

  #settle(frame: unknown) {
    const parsed = KernelReplySchema.safeParse(frame)
    const active = this.#active
    if (
      !parsed.success ||
      !active ||
      parsed.data.seq !== active.request.seq ||
      parsed.data.room !== active.request.room ||
      parsed.data.generation !== active.request.generation
    ) {
      // Resposta sem pedido em voo, de outra sala ou de outra geração: o processo saiu do trilho.
      this.#lose('protocol')
      return
    }
    clearTimeout(active.timer)
    this.#active = null
    active.resolve(parsed.data)
    this.#dispatch()
  }

  #lose(reason: 'hung' | 'exited' | 'protocol') {
    if (this.#lost) return
    this.#lost = true
    try {
      this.#child.kill('SIGKILL')
    } catch {
      /* já saiu */
    }
    const active = this.#active
    this.#active = null
    // A rodada em voo é a culpada (travou, saiu ou respondeu fora do trilho); sem pedido em voo,
    // ninguém é culpado e todas as rodadas do processo são vizinhas.
    const culprit = active?.request.room ?? null
    const culpritCode: MultiplayerErrorCode =
      reason === 'hung' ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE'
    if (active) {
      clearTimeout(active.timer)
      // Só a chamada travada leva o código do orçamento; as outras perdem o processo.
      active.reject(
        new RoomKernelError(reason === 'hung' ? 'RUNTIME_BUDGET_EXCEEDED' : 'SERVICE_UNAVAILABLE'),
      )
    }
    for (const pending of this.#queue.splice(0))
      pending.reject(new RoomKernelError('SERVICE_UNAVAILABLE'))
    for (const [listener, room] of [...this.#lostListeners])
      if (room === culprit) listener(culpritCode, true)
      else listener('SERVICE_UNAVAILABLE', false)
    this.#lostListeners.clear()
    this.onLost(reason)
  }

  kill() {
    this.#lose('exited')
  }

  get stderrTail(): string {
    return this.#stderr
  }
  get exited(): Promise<number> {
    return this.#child.exited
  }
}

/** A rodada de uma sala no processo dela: uma chamada por vez, nunca reentrante. */
class PooledKernel implements RoomKernel {
  #inFlight: Promise<KernelReply> | null = null
  #disposing: Promise<void> | null = null
  #closed = false
  #state: PublicState

  constructor(
    private readonly owner: KernelProcess,
    private readonly room: string,
    private readonly generation: number,
    state: PublicState,
    private readonly onEvent: KernelPoolOptions['onEvent'],
    private readonly release: () => void,
    /** Um juiz por rodada da sala: a janela de estouros começa na abertura. */
    private readonly steps: StepJudge,
  ) {
    this.#state = state
  }

  get state(): PublicState {
    return structuredClone(this.#state)
  }

  async #call(op: 'step' | 'checkpoint' | 'dispose', payload: object): Promise<KernelReply> {
    if (this.#closed) throw new RoomKernelError('STALE_GENERATION')
    if (this.#inFlight) throw new RoomKernelError('RUNTIME_BUDGET_EXCEEDED')
    const call = this.owner.request({
      room: this.room,
      generation: this.generation,
      op,
      payload,
    } as Omit<KernelRequest, 'v' | 'seq'>)
    this.#inFlight = call
    try {
      return await call
    } finally {
      this.#inFlight = null
    }
  }

  async step(frame: KernelFrame): Promise<RoomKernelStep> {
    let reply: KernelReply
    try {
      reply = await this.#call('step', { frame })
    } catch (error) {
      // Com o processo de pé (pedido recusado antes de sair, por exemplo), a sessão sai dele pelo
      // descarte; só o processo perdido leva a sessão junto.
      if (this.owner.lost) this.#retire()
      else await this.dispose()
      throw error instanceof RoomKernelError ? error : new RoomKernelError('SERVICE_UNAVAILABLE')
    }
    const verdict = this.steps.judge(reply.work.stepMs)
    if (exceedsSetupBudget(reply.work) || verdict === 'repeated' || verdict === 'ceiling') {
      this.onEvent?.({
        type: 'work-exceeded',
        room: this.room,
        ...reply.work,
        overruns: this.steps.overruns,
      })
      await this.dispose()
      throw new RoomKernelError('RUNTIME_BUDGET_EXCEEDED')
    }
    if (verdict === 'overrun')
      this.onEvent?.({
        type: 'work-overrun',
        room: this.room,
        stepMs: reply.work.stepMs,
        overruns: this.steps.overruns,
      })
    if (!reply.ok) {
      // O processo ainda pode guardar a sessão (frame recusado): ela sai junto com a sala.
      await this.dispose()
      throw new RoomKernelError(knownCode(reply.code))
    }
    const result = StepResultSchema.safeParse(reply.result)
    if (!result.success) {
      await this.dispose()
      throw new RoomKernelError('PROTOCOL_MISMATCH')
    }
    const wire = result.data
    const state = parsePublicStateShape(JSON.parse(wire.publicState))
    if (!state.ok) {
      await this.dispose()
      throw new RoomKernelError('PROTOCOL_MISMATCH')
    }
    this.#state = state.value
    return {
      tick: wire.tick,
      publicState: encoder.encode(wire.publicState),
      privateStates: new Map(
        wire.privateStates.map(([slot, json]) => [slot as 1 | 2 | 3 | 4, encoder.encode(json)]),
      ),
      effects: wire.effects as RoomKernelStep['effects'],
      outcomes: wire.outcomes as RoomKernelStep['outcomes'],
      eventOutcomes: wire.eventOutcomes as RoomKernelStep['eventOutcomes'],
      diagnostics: wire.diagnostics as RoomKernelStep['diagnostics'],
      publicHash: wire.publicHash,
      workMs: reply.work.stepMs,
      ...(reply.work.stepCpuMs === undefined ? {} : { cpuMs: reply.work.stepCpuMs }),
    }
  }

  /**
   * O checkpoint da rodada. Falha do pedido não derruba a rodada (o último checkpoint bom continua
   * valendo); só o processo perdido ou o estouro de orçamento acabam com ela, como no passo.
   */
  async checkpoint(): Promise<Uint8Array> {
    let reply: KernelReply
    try {
      reply = await this.#call('checkpoint', {})
    } catch (error) {
      if (this.owner.lost) this.#retire()
      throw error instanceof RoomKernelError ? error : new RoomKernelError('SERVICE_UNAVAILABLE')
    }
    // O checkpoint é operação da preparação (`sz_checkpoint` em `KERNEL_SETUP_OPERATIONS`): só o
    // prazo da preparação vale, e ele nunca entra no juiz dos passos de jogo.
    if (exceedsSetupBudget(reply.work)) {
      this.onEvent?.({
        type: 'work-exceeded',
        room: this.room,
        ...reply.work,
        overruns: this.steps.overruns,
      })
      await this.dispose()
      throw new RoomKernelError('RUNTIME_BUDGET_EXCEEDED')
    }
    if (!reply.ok) throw new RoomKernelError(knownCode(reply.code))
    const result = CheckpointResultSchema.safeParse(reply.result)
    if (!result.success) throw new RoomKernelError('PROTOCOL_MISMATCH')
    return new Uint8Array(Buffer.from(result.data.checkpoint, 'base64'))
  }

  #retire() {
    if (this.#closed) return
    this.#closed = true
    this.release()
  }

  /**
   * Tira a sessão do processo. Com um passo em voo, espera ele voltar (o processo atende um pedido
   * por vez) e só então descarta: a vaga do pool nunca é liberada com a sessão ainda no processo.
   */
  dispose(): Promise<void> {
    if (this.#closed) return Promise.resolve()
    this.#disposing ??= (async () => {
      try {
        await this.#inFlight?.catch(() => undefined)
        if (!this.#closed && !this.owner.lost) await this.#call('dispose', {})
      } catch {
        /* o processo perdido já levou a sala junto */
      } finally {
        this.#retire()
      }
    })()
    return this.#disposing
  }
}

/**
 * Pool de processos do kernel (MP-18): no máximo oito salas por processo, espalhadas entre os
 * processos antes de dividir a fila (MP-58), afinidade (a sala fica no processo onde abriu) e uma
 * chamada em voo por sala. A thread do Colyseus nunca roda WASM.
 * Processo travado é morto: a sala travada acaba por orçamento, as outras do mesmo processo
 * perdem o processo (o aviso diz que são vizinhas, e a sala retoma a rodada num processo novo pelo
 * diário), e resposta tardia não existe (o processo não volta).
 */
export class KernelProcessPool {
  readonly kernelHash: string
  #processes: KernelProcess[] = []
  #nextId = 1
  #disposed = false
  readonly #maxRooms: number
  readonly #maxProcesses: number

  constructor(private readonly options: KernelPoolOptions) {
    this.kernelHash = options.kernelHash
    this.#maxRooms = Math.min(
      options.maxRoomsPerProcess ?? MAX_ROOMS_PER_PROCESS,
      MAX_ROOMS_PER_PROCESS,
    )
    this.#maxProcesses = options.maxProcesses ?? KERNEL_PROCESSES_PER_NODE
  }

  /** Quantas salas cabem neste processo do serviço (o registro anuncia a capacidade livre). */
  get capacity(): number {
    return this.#maxRooms * this.#maxProcesses
  }

  /**
   * Onde a rodada nova abre (MP-58). Cada processo atende UM pedido por vez: as salas do mesmo
   * processo dividem a fila, e o tick de cada uma espera os passos das outras. Encher um processo
   * até oito salas antes de abrir outro fez oito salas 2D andarem a 12 Hz no runner AMD (MP-54)
   * enquanto os outros processos nem existiam. Por isso a sala nova vai a um processo vazio ou a um
   * processo novo enquanto houver vaga de processo; só com todos os processos abertos ela divide a
   * fila, sempre com o processo menos ocupado.
   */
  #pick(): KernelProcess {
    const open = this.#processes.filter((item) => !item.lost)
    const candidate = open
      .filter((item) => item.rooms.size < this.#maxRooms)
      .sort((a, b) => a.rooms.size - b.rooms.size)[0]
    if (candidate && (candidate.rooms.size === 0 || open.length >= this.#maxProcesses))
      return candidate
    if (open.length >= this.#maxProcesses) throw new RoomKernelError('CAPACITY_REACHED')
    const id = this.#nextId++
    const started = new KernelProcess(id, this.options, (reason) => {
      this.#processes = this.#processes.filter((item) => item !== started)
      this.options.onEvent?.({ type: 'process-lost', process: id, reason })
    })
    this.#processes.push(started)
    this.options.onEvent?.({ type: 'process-started', process: id })
    return started
  }

  /** A fábrica de rodadas de uma sala, presa à geração dela. */
  forRoom(input: { roomId: string; generation: number }): RoomKernelFactory & {
    onLost(listener: KernelLostListener): () => void
  } {
    let round = 0
    const lostListeners = new Set<KernelLostListener>()
    const pool = this
    return {
      kernelHash: this.kernelHash,
      onLost(listener) {
        lostListeners.add(listener)
        return () => lostListeners.delete(listener)
      },
      open(open: RoomKernelOpen): Promise<RoomKernel> {
        return start(open, null)
      },
      restore(input: RoomKernelRestore): Promise<RoomKernel> {
        if (input.checkpoint.byteLength < 1 || input.checkpoint.byteLength > MAX_CHECKPOINT_BYTES)
          return Promise.reject(new RoomKernelError('RULES_BUDGET_EXCEEDED'))
        return start(input, input.checkpoint)
      },
    }
    async function start(open: RoomKernelOpen, checkpoint: Uint8Array | null): Promise<RoomKernel> {
      if (pool.#disposed) throw new RoomKernelError('SERVICE_UNAVAILABLE')
      round++
      const room = `${input.roomId.toLowerCase()}:${round}`
      const owner = pool.#pick()
      owner.rooms.add(room)
      const stopListening = owner.onRoomLost(room, (code, culprit) => {
        for (const listener of [...lostListeners]) listener(code, culprit)
      })
      const release = () => {
        owner.rooms.delete(room)
        stopListening()
      }
      let reply: KernelReply
      try {
        const payload = {
          rules: open.rules,
          kernelHash: pool.kernelHash,
          seed: open.seed,
          simulationId: open.simulationId,
          players: [...open.players],
          hostSlot: open.hostSlot,
        }
        reply = await owner.request(
          checkpoint
            ? {
                room,
                generation: input.generation,
                op: 'restore',
                payload: { ...payload, checkpoint: Buffer.from(checkpoint).toString('base64') },
              }
            : { room, generation: input.generation, op: 'open', payload },
        )
      } catch (error) {
        release()
        throw error
      }
      const parsed = reply.ok ? OpenResultSchema.safeParse(reply.result) : null
      const state = parsed?.success
        ? parsePublicStateShape(JSON.parse(parsed.data.publicState))
        : null
      // A abertura (e a retomada) só chama operações do arranque; uma chamada de jogo que apareça
      // nela entra na janela do juiz, como na sala local.
      const steps = createStepJudge()
      const overBudget =
        reply.ok &&
        (exceedsSetupBudget(reply.work) ||
          (reply.work.stepMs > 0 && steps.judge(reply.work.stepMs) === 'ceiling'))
      if (!reply.ok || !state?.ok || overBudget) {
        if (reply.ok)
          await owner
            .request({ room, generation: input.generation, op: 'dispose', payload: {} })
            .catch(() => undefined)
        release()
        throw new RoomKernelError(
          !reply.ok
            ? knownCode(reply.code)
            : overBudget
              ? 'RUNTIME_BUDGET_EXCEEDED'
              : 'PROTOCOL_MISMATCH',
        )
      }
      return new PooledKernel(
        owner,
        room,
        input.generation,
        state.value,
        pool.options.onEvent,
        release,
        steps,
      )
    }
  }

  stats() {
    return {
      processes: this.#processes.filter((item) => !item.lost).length,
      rooms: this.#processes.reduce((total, item) => total + item.rooms.size, 0),
      roomsPerProcess: this.#processes.map((item) => item.rooms.size),
      inFlight: this.#processes.reduce((total, item) => total + item.inFlight, 0),
      pids: this.#processes.filter((item) => !item.lost).map((item) => item.pid),
    }
  }

  async dispose(): Promise<void> {
    this.#disposed = true
    const processes = this.#processes
    this.#processes = []
    for (const item of processes) item.kill()
    await Promise.all(processes.map((item) => item.exited.catch(() => 0)))
  }
}
