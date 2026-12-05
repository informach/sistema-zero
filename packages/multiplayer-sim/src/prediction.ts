import {
  canonicalRulesBytes,
  KERNEL_ABI,
  KERNEL_STATUS,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  type PredictionRender,
  parsePredictionFrameShape,
  parsePredictionInitShape,
  parsePredictionRenderShape,
  parsePublicStateShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { instantiateKernelArtifact, releaseKernelInstance } from './abi'
import {
  captureKernelSupervision,
  type KernelSupervision,
  runKernelInvocation,
} from './kernelSupervision'
import { SimulationError } from './session'

export interface PublicPredictionConfig {
  rules: unknown
  kernelBytes: Uint8Array
  kernelHash: string
  playerSlot: PlayerSlot
  seatEpoch: number
  snapshot: unknown
}
export interface PublicPrediction {
  readonly rulesHash: string
  accept(snapshot: unknown): PredictionRender
  step(frame: unknown): PredictionRender
  readRenderBytes(): Uint8Array
  dispose(): void
}
const encoder = new TextEncoder(),
  decoder = new TextDecoder('utf-8', { fatal: true })
async function sha(bytes: Uint8Array) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.slice())), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
}
class Driver implements PublicPrediction {
  #supervision: KernelSupervision | undefined
  #last: Uint8Array = new Uint8Array()
  #instance: WebAssembly.Instance | undefined
  constructor(
    instance: WebAssembly.Instance,
    readonly rulesHash: string,
    init: unknown,
    supervision?: KernelSupervision,
  ) {
    this.#supervision = supervision
    this.#instance = instance
    try {
      this.#call('sz_prediction_init', init)
    } catch (error) {
      this.#instance = undefined
      throw error
    }
  }
  #call(name: string, value: unknown): PredictionRender {
    const instance = this.#instance
    if (!instance) throw new SimulationError('RULES_INVALID')
    const bytes = encoder.encode(JSON.stringify(value))
    if (bytes.length > KERNEL_ABI.bufferBytes) throw new SimulationError('RULES_BUDGET_EXCEEDED')
    const number = (name: string, args: number[] = []) => {
      const fn = instance.exports[name]
      if (typeof fn !== 'function') throw new SimulationError('PROTOCOL_MISMATCH')
      const result: unknown = fn(...args)
      if (
        typeof result !== 'number' ||
        !Number.isInteger(result) ||
        result < 0 ||
        result > limits.maxUint32
      )
        throw new SimulationError('PROTOCOL_MISMATCH')
      return result
    }
    try {
      const output = runKernelInvocation(this.#supervision, name, () => {
        const memory = instance.exports.memory
        if (!(memory instanceof WebAssembly.Memory)) throw new SimulationError('PROTOCOL_MISMATCH')
        const input = number('sz_buffer_ptr')
        if (input + bytes.length > memory.buffer.byteLength)
          throw new SimulationError('PROTOCOL_MISMATCH')
        new Uint8Array(memory.buffer, input, bytes.length).set(bytes)
        const status = number(name, [bytes.length])
        if (status !== KERNEL_STATUS.OK) {
          this.#instance = undefined
          if (status === KERNEL_STATUS.RUNTIME_BUDGET_EXCEEDED) {
            this.#instance = undefined
            throw new SimulationError('RUNTIME_BUDGET_EXCEEDED')
          }
          throw new SimulationError('RULES_INVALID')
        }
        const length = number('sz_output_len'),
          pointer = number('sz_output_ptr')
        if (length > KERNEL_ABI.bufferBytes || pointer + length > memory.buffer.byteLength)
          throw new SimulationError('PROTOCOL_MISMATCH')
        return new Uint8Array(memory.buffer, pointer, length).slice()
      })
      const parsed = parsePredictionRenderShape(JSON.parse(decoder.decode(output)))
      if (!parsed.ok) throw new SimulationError('PROTOCOL_MISMATCH')
      this.#last = output
      return parsed.value
    } catch (error) {
      if (!(error instanceof SimulationError) || error.code === 'PROTOCOL_MISMATCH')
        this.#instance = undefined
      if (error instanceof SimulationError) throw error
      throw new SimulationError('RUNTIME_BUDGET_EXCEEDED')
    }
  }
  accept(value: unknown) {
    const parsed = parsePublicStateShape(value)
    if (!parsed.ok) throw new SimulationError('RULES_INVALID')
    return this.#call('sz_prediction_accept', parsed.value)
  }
  step(value: unknown) {
    const parsed = parsePredictionFrameShape(value)
    if (!parsed.ok) throw new SimulationError('RULES_INVALID')
    return this.#call('sz_prediction_step', parsed.value)
  }
  readRenderBytes() {
    if (!this.#instance) throw new SimulationError('RULES_INVALID')
    return this.#last.slice()
  }
  dispose() {
    const instance = this.#instance
    this.#instance = undefined
    this.#last = new Uint8Array()
    const fn = instance?.exports.sz_dispose
    if (!instance || typeof fn !== 'function') return
    runKernelInvocation(this.#supervision, 'sz_dispose', () => fn())
    // Só o encerramento normal devolve a instância; a memória é restaurada antes do reuso.
    releaseKernelInstance(instance)
  }
}
export async function createPublicPrediction(
  config: PublicPredictionConfig,
  observer?: KernelSupervision,
): Promise<PublicPrediction> {
  const supervision = captureKernelSupervision(observer)
  const rules = validateRules(config.rules)
  if (!rules.ok) throw new SimulationError('RULES_INVALID')
  const kernel = Uint8Array.from(config.kernelBytes),
    canonical = canonicalRulesBytes(rules.value)
  const init = parsePredictionInitShape({
    version: 1,
    rules: decoder.decode(canonical),
    rulesHash: '0'.repeat(64),
    kernelHash: config.kernelHash,
    playerSlot: config.playerSlot,
    seatEpoch: config.seatEpoch,
    snapshot: config.snapshot,
  })
  if (!init.ok) throw new SimulationError('RULES_INVALID')
  if ((await sha(kernel)) !== init.value.kernelHash) throw new SimulationError('PROTOCOL_MISMATCH')
  const rulesHash = await sha(canonical)
  return new Driver(
    await instantiateKernelArtifact(kernel, supervision),
    rulesHash,
    {
      ...init.value,
      rulesHash,
    },
    supervision,
  )
}
