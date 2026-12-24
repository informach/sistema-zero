/** Os tipos do `sync-kernel.mjs` (que roda no Node, sem TypeScript, no build dos apps). */
export interface KernelRelease {
  readonly version: string
  readonly kernelHashes: { readonly current: string; readonly retained: readonly string[] }
}

/** O manifesto de versão mais alta em `releasesDirectory` (o lançamento atual), como está no JSON. */
export function readCurrentRelease(releasesDirectory: string): Promise<KernelRelease>

/** Copia os kernels que o lançamento serve, conferidos pelo hash; devolve os hashes (o atual primeiro). */
export function syncKernels(options: {
  readonly release: KernelRelease
  readonly lockWasmHash: string
  readonly kernelDirectory: string
  readonly target: string
}): Promise<string[]>
