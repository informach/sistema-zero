import { KERNEL_ABI } from './bindings'
import {
  captureKernelSupervision,
  type KernelSupervision,
  runKernelInvocation,
} from './kernelSupervision'
export const MULTIPLAYER_ABI_VERSION = KERNEL_ABI.version
export const MULTIPLAYER_MEMORY_BYTES = KERNEL_ABI.memoryBytes

/** Code only: never retain an Instance, Memory, player state or private snapshot here. */
let prepared: { hash: string; module: Promise<WebAssembly.Module> } | null = null

/**
 * Reuse the most recently prepared artifact in this realm. Starting another prediction for
 * that artifact must not recompile beside a live tick's external 100 ms watchdog. The single
 * cache entry is content addressed, shares concurrent preparation, and retains no game state.
 */
export async function prepareKernelArtifact(bytes: Uint8Array): Promise<WebAssembly.Module> {
  const captured = Uint8Array.from(bytes)
  const digest = await crypto.subtle.digest('SHA-256', captured)
  const hash = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('')
  if (prepared?.hash === hash) return prepared.module
  const module = WebAssembly.compile(captured).then((compiled) => {
    if (WebAssembly.Module.imports(compiled).length !== 0)
      throw new Error('O kernel não pode importar capacidades do host.')
    return compiled
  })
  const entry = { hash, module }
  prepared = entry
  try {
    return await module
  } catch (error) {
    if (prepared === entry) prepared = null
    throw error
  }
}

export async function instantiateKernelArtifact(
  bytes: Uint8Array,
  observer?: KernelSupervision,
): Promise<WebAssembly.Instance> {
  const supervision = captureKernelSupervision(observer)
  const module = await prepareKernelArtifact(bytes)
  const instance = await WebAssembly.instantiate(module)
  return runKernelInvocation(supervision, 'sz_abi_check', () => {
    for (const [name, parameters] of KERNEL_ABI.exports) {
      const exported = instance.exports[name]
      if (typeof exported !== 'function' || exported.length !== parameters.length)
        throw new Error('Contrato de funções do kernel incompatível.')
    }
    const version = instance.exports.sz_abi_version
    if (typeof version !== 'function' || version() !== MULTIPLAYER_ABI_VERSION) {
      throw new Error('Versão ABI do kernel incompatível.')
    }
    const dimensions = instance.exports.sz_dimension_mask
    if (typeof dimensions !== 'function' || dimensions() !== 12) {
      throw new Error('Os backends compilados não correspondem às dimensões 2D e 3D.')
    }
    const memory = instance.exports.memory
    if (
      !(memory instanceof WebAssembly.Memory) ||
      memory.buffer.byteLength !== MULTIPLAYER_MEMORY_BYTES
    ) {
      throw new Error('Memória inicial do kernel incompatível.')
    }
    try {
      memory.grow(1)
    } catch (error) {
      if (error instanceof RangeError) return instance
      throw error
    }
    throw new Error('O kernel permitiu crescer memória durante a execução.')
  })
}
export async function verifyKernelArtifact(bytes: Uint8Array): Promise<void> {
  await instantiateKernelArtifact(bytes)
}
