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
 * Uma sala local e suas previsões (um anfitrião e quatro jogadores) cabem no estoque. Cada
 * instância tem 32 MiB fixos; criar cinco novas a cada recomeço deixava memória à espera do coletor,
 * e o WebKit desacelerava a página inteira a cada ciclo.
 */
export const KERNEL_INSTANCE_POOL_LIMIT = 5

/**
 * Instâncias limpas deste realm, todas do mesmo artefato. A imagem é a memória de uma instância
 * recém-criada e conferida; a única global mutável do kernel é o ponteiro de pilha, que volta ao
 * valor inicial ao fim de cada chamada, e a tabela de funções não muda. Restaurar a memória deixa
 * a instância igual a uma nova: nada da partida, dos jogadores ou do estado privado anterior fica.
 */
let pool: { hash: string; image: Uint8Array; idle: WebAssembly.Instance[] } | null = null
const created = new WeakMap<WebAssembly.Instance, string>()

/**
 * Reuse the most recently prepared artifact in this realm. Starting another prediction for
 * that artifact must not recompile beside a live tick's external 100 ms watchdog. The single
 * cache entry is content addressed, shares concurrent preparation, and retains no game state.
 */
export async function prepareKernelArtifact(bytes: Uint8Array): Promise<WebAssembly.Module> {
  return (await prepareArtifact(bytes)).module
}

async function prepareArtifact(
  bytes: Uint8Array,
): Promise<{ hash: string; module: WebAssembly.Module }> {
  const captured = Uint8Array.from(bytes)
  const digest = await crypto.subtle.digest('SHA-256', captured)
  const hash = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('')
  if (prepared?.hash === hash) return { hash, module: await prepared.module }
  const module = WebAssembly.compile(captured).then((compiled) => {
    if (WebAssembly.Module.imports(compiled).length !== 0)
      throw new Error('O kernel não pode importar capacidades do host.')
    return compiled
  })
  const entry = { hash, module }
  prepared = entry
  try {
    return { hash, module: await module }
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
  const { hash, module } = await prepareArtifact(bytes)
  if (pool?.hash === hash) {
    const reused = pool.idle.pop()
    if (reused) return reused
  }
  const instance = await WebAssembly.instantiate(module)
  const checked = runKernelInvocation(supervision, 'sz_abi_check', () => {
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
  // A imagem é a memória depois da conferência: o estado com que toda instância nova é entregue.
  if (pool?.hash !== hash) {
    const memory = checked.exports.memory as WebAssembly.Memory
    pool = { hash, image: Uint8Array.from(new Uint8Array(memory.buffer)), idle: [] }
  }
  created.set(checked, hash)
  return checked
}

/**
 * Devolve ao estoque uma instância encerrada normalmente pelo seu dono (o `sz_dispose` retornou).
 * Quem teve armadilha, erro de protocolo ou estouro de orçamento já foi aposentado e nunca chega
 * aqui. Instâncias de outro artefato, repetidas ou além do limite são simplesmente descartadas.
 */
export function releaseKernelInstance(instance: WebAssembly.Instance): void {
  const hash = created.get(instance)
  if (!hash || !pool || pool.hash !== hash) return
  if (pool.idle.length >= KERNEL_INSTANCE_POOL_LIMIT || pool.idle.includes(instance)) return
  const memory = instance.exports.memory
  if (!(memory instanceof WebAssembly.Memory) || memory.buffer.byteLength !== pool.image.length)
    return
  new Uint8Array(memory.buffer).set(pool.image)
  pool.idle.push(instance)
}

export async function verifyKernelArtifact(bytes: Uint8Array): Promise<void> {
  releaseKernelInstance(await instantiateKernelArtifact(bytes))
}
