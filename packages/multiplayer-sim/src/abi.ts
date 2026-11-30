import { KERNEL_ABI } from './bindings'
export const MULTIPLAYER_ABI_VERSION = KERNEL_ABI.version
export const MULTIPLAYER_MEMORY_BYTES = KERNEL_ABI.memoryBytes

export async function instantiateKernelArtifact(bytes: Uint8Array): Promise<WebAssembly.Instance> {
  const module = await WebAssembly.compile(bytes)
  if (WebAssembly.Module.imports(module).length !== 0) {
    throw new Error('O kernel não pode importar capacidades do host.')
  }
  const instance = await WebAssembly.instantiate(module)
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
}
export async function verifyKernelArtifact(bytes: Uint8Array): Promise<void> {
  await instantiateKernelArtifact(bytes)
}
