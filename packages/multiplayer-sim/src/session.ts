import {
  canonicalRulesBytes,
  KERNEL_ABI,
  KERNEL_STATUS,
  type KernelCommand,
  type KernelInput,
  type KernelSeed,
  type KernelStepResult,
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerErrorCode,
  type PlayerSlot,
  type PrivateState,
  type PublicState,
  parseKernelFrameShape,
  parseKernelInitShape,
  parseKernelStepResultShape,
  parsePrivateStateShape,
  parsePublicStateShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { instantiateKernelArtifact, releaseKernelInstance } from './abi'
import {
  captureKernelSupervision,
  type KernelSupervision,
  runKernelInvocation,
} from './kernelSupervision'

export interface SimulationConfig {
  rules: unknown
  kernelHash: string
  kernelBytes: Uint8Array
  seed: KernelSeed
  simulationId: string
  players: readonly PlayerSlot[]
  hostSlot: PlayerSlot
}
export interface SimulationStepResult {
  /** Trusted authority output, including every recipient's private state. Never broadcast. */
  authoritativeFrame: Uint8Array
  tick: number
  publicState: Uint8Array
  privateStates: ReadonlyMap<PlayerSlot, Uint8Array>
  effects: KernelStepResult['effects']
  outcomes: KernelStepResult['outcomes']
  eventOutcomes: KernelStepResult['eventOutcomes']
  diagnostics: KernelStepResult['diagnostics']
  publicHash: string
}
export class SimulationError extends Error {
  constructor(readonly code: MultiplayerErrorCode) {
    super(code)
    this.name = 'SimulationError'
  }
}
const encoder = new TextEncoder(),
  decoder = new TextDecoder('utf-8', { fatal: true })
function encode(value: unknown): Uint8Array {
  return encoder.encode(JSON.stringify(value))
}
function decode(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(decoder.decode(bytes))
  } catch {
    throw new SimulationError('PROTOCOL_MISMATCH')
  }
}
async function hash(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
}
function statusCode(status: number): MultiplayerErrorCode {
  switch (status) {
    case KERNEL_STATUS.RULES_INVALID:
      return 'RULES_INVALID'
    case KERNEL_STATUS.RULES_BUDGET_EXCEEDED:
      return 'RULES_BUDGET_EXCEEDED'
    case KERNEL_STATUS.RUNTIME_BUDGET_EXCEEDED:
      return 'RUNTIME_BUDGET_EXCEEDED'
    case KERNEL_STATUS.PROTOCOL_MISMATCH:
      return 'PROTOCOL_MISMATCH'
    case KERNEL_STATUS.STALE_GENERATION:
      return 'STALE_GENERATION'
    case KERNEL_STATUS.ADMISSION_PENDING:
      return 'ADMISSION_PENDING'
    default:
      throw new SimulationError('PROTOCOL_MISMATCH')
  }
}
export interface SimulationSession {
  readonly state: PublicState
  readonly disposed: boolean
  step(inputs: readonly KernelInput[], commands: readonly KernelCommand[]): SimulationStepResult
  stepFrame(input: unknown): SimulationStepResult
  readPrivateState(slot: PlayerSlot): PrivateState
  checkpoint(): Uint8Array
  restore(bytes: Uint8Array): void
  dispose(): void
}
class WasmSimulation implements SimulationSession {
  #instance: WebAssembly.Instance | undefined
  #memory: WebAssembly.Memory | undefined
  #supervision: KernelSupervision | undefined
  #busy = false
  #state: PublicState
  #host: PlayerSlot
  constructor(
    instance: WebAssembly.Instance,
    init: Uint8Array,
    host: PlayerSlot,
    supervision?: KernelSupervision,
  ) {
    this.#supervision = supervision
    const memory = instance.exports.memory
    if (!(memory instanceof WebAssembly.Memory)) throw new SimulationError('PROTOCOL_MISMATCH')
    this.#memory = memory
    this.#instance = instance
    this.#host = host
    const result = parsePublicStateShape(decode(this.#call('sz_init', init)))
    if (!result.ok) {
      this.dispose()
      throw new SimulationError('PROTOCOL_MISMATCH')
    }
    this.#state = result.value
  }
  get state(): PublicState {
    return structuredClone(this.#state)
  }
  get disposed(): boolean {
    return this.#instance === undefined
  }
  #number(name: string, args: readonly number[] = []): number {
    const exported = this.#instance?.exports[name]
    if (typeof exported !== 'function') throw new SimulationError('PROTOCOL_MISMATCH')
    const result: unknown = exported(...args)
    if (
      typeof result !== 'number' ||
      !Number.isInteger(result) ||
      result < 0 ||
      result > limits.maxUint32
    )
      throw new SimulationError('PROTOCOL_MISMATCH')
    return result
  }
  #range(pointer: number, length: number): Uint8Array {
    const memory = this.#memory
    if (
      !memory ||
      !Number.isSafeInteger(pointer) ||
      !Number.isSafeInteger(length) ||
      pointer < 0 ||
      length < 0 ||
      length > KERNEL_ABI.bufferBytes ||
      pointer + length > memory.buffer.byteLength
    )
      throw new SimulationError('PROTOCOL_MISMATCH')
    return new Uint8Array(memory.buffer, pointer, length)
  }
  #retire(): void {
    this.#instance = undefined
    this.#memory = undefined
  }
  #call(name: string, input?: Uint8Array, args: readonly number[] = []): Uint8Array {
    return runKernelInvocation(this.#supervision, name, () => this.#invoke(name, input, args))
  }
  #invoke(name: string, input?: Uint8Array, args: readonly number[] = []): Uint8Array {
    if (!this.#instance) throw new SimulationError('RULES_INVALID')
    if (this.#busy) throw new SimulationError('RUNTIME_BUDGET_EXCEEDED')
    this.#busy = true
    try {
      if (input) {
        const capacity = this.#number('sz_buffer_capacity')
        if (input.length > capacity || capacity !== KERNEL_ABI.bufferBytes)
          throw new SimulationError('RULES_BUDGET_EXCEEDED')
        this.#range(this.#number('sz_buffer_ptr'), input.length).set(input)
      }
      const status = this.#number(name, input ? [input.length] : args)
      if (status !== KERNEL_STATUS.OK) {
        const code = statusCode(status)
        if (code === 'RUNTIME_BUDGET_EXCEEDED') this.#retire()
        throw new SimulationError(code)
      }
      return this.#range(this.#number('sz_output_ptr'), this.#number('sz_output_len')).slice()
    } catch (error) {
      if (!(error instanceof SimulationError)) {
        this.#retire()
        throw new SimulationError('RUNTIME_BUDGET_EXCEEDED')
      }
      if (error.code === 'PROTOCOL_MISMATCH') this.#retire()
      throw error
    } finally {
      this.#busy = false
    }
  }
  step(inputs: readonly KernelInput[], commands: readonly KernelCommand[]): SimulationStepResult {
    return this.stepFrame({
      version: 1,
      tick: this.#state.tick + 1,
      hostSlot: this.#host,
      inputs,
      commands,
      events: [],
    })
  }
  stepFrame(input: unknown): SimulationStepResult {
    const frame = parseKernelFrameShape(input)
    if (!frame.ok) throw new SimulationError('RULES_INVALID')
    const bytes = encode(frame.value)
    if (bytes.length > limits.maxKernelStepBytes) throw new SimulationError('RULES_BUDGET_EXCEEDED')
    const authoritativeFrame = this.#call('sz_step', bytes)
    const result = parseKernelStepResultShape(decode(authoritativeFrame))
    if (!result.ok) {
      this.#retire()
      throw new SimulationError('PROTOCOL_MISMATCH')
    }
    const wire = result.value
    this.#state = wire.publicState
    this.#host = wire.publicState.hostSlot ?? this.#host
    return {
      authoritativeFrame,
      tick: wire.publicState.tick,
      publicState: encode(wire.publicState),
      privateStates: new Map(wire.privateStates.map((state) => [state.playerSlot, encode(state)])),
      effects: wire.effects,
      outcomes: wire.outcomes,
      eventOutcomes: wire.eventOutcomes,
      diagnostics: wire.diagnostics,
      publicHash: wire.publicHash,
    }
  }
  readPrivateState(slot: PlayerSlot): PrivateState {
    const result = parsePrivateStateShape(decode(this.#call('sz_export_state', undefined, [slot])))
    if (!result.ok) throw new SimulationError('PROTOCOL_MISMATCH')
    return result.value
  }
  checkpoint(): Uint8Array {
    return this.#call('sz_checkpoint')
  }
  restore(bytes: Uint8Array): void {
    if (!(bytes instanceof Uint8Array)) throw new SimulationError('RULES_INVALID')
    const result = parsePublicStateShape(decode(this.#call('sz_restore', bytes)))
    if (!result.ok) {
      this.#retire()
      throw new SimulationError('PROTOCOL_MISMATCH')
    }
    this.#state = result.value
    this.#host = result.value.hostSlot ?? this.#host
  }
  dispose(): void {
    const instance = this.#instance
    if (!instance) return
    let clean = false
    try {
      runKernelInvocation(this.#supervision, 'sz_dispose', () => this.#number('sz_dispose'))
      clean = true
    } finally {
      this.#retire()
      // Só o encerramento normal devolve a instância; a memória é restaurada antes do reuso.
      if (clean) releaseKernelInstance(instance)
    }
  }
}
export async function createSimulation(
  config: SimulationConfig,
  observer?: KernelSupervision,
): Promise<SimulationSession> {
  const supervision = captureKernelSupervision(observer)
  const rules = validateRules(config.rules)
  if (!rules.ok) throw new SimulationError(rules.diagnostics[0]?.code ?? 'RULES_INVALID')
  const canonical = canonicalRulesBytes(rules.value),
    kernel = Uint8Array.from(config.kernelBytes)
  const init = parseKernelInitShape({
    version: 1,
    kernelHash: config.kernelHash,
    rulesHash: '0'.repeat(64),
    rules: decoder.decode(canonical),
    seed: config.seed,
    simulationId: config.simulationId,
    players: config.players,
    hostSlot: config.hostSlot,
  })
  if (!init.ok) throw new SimulationError('RULES_INVALID')
  if ((await hash(kernel)) !== init.value.kernelHash) throw new SimulationError('PROTOCOL_MISMATCH')
  const instance = await instantiateKernelArtifact(kernel, supervision)
  return new WasmSimulation(
    instance,
    encode({ ...init.value, rulesHash: await hash(canonical) }),
    init.value.hostSlot,
    supervision,
  )
}
