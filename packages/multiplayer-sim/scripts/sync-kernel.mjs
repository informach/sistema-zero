// Copia os kernels do lançamento atual do Multiplayer para o `public/` do app (build dos apps que
// embutem o Estúdio). O lançamento atual é o manifesto de versão mais alta em `releases/` (MP-53):
// o kernel atual (o do `compatibility.lock.json`, em `kernel/`) e os retidos de lançamentos
// anteriores (em `kernel/retidos/`), para que uma página aberta antes da atualização continue
// carregando o kernel dela. Recusa destino fora do `public/`, arquivo cujo conteúdo não bate com o
// hash do nome e kernel atual diferente do qualificado no lock.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const KERNEL_NAME = /^multiplayer_sim-([a-f0-9]{64})\.wasm$/
const SHA256 = /^[a-f0-9]{64}$/

function newer(left, right) {
  const a = left.split('.').map(Number)
  const b = right.split('.').map(Number)
  for (let index = 0; index < 3; index++)
    if (a[index] !== b[index]) return (a[index] ?? 0) > (b[index] ?? 0)
  return false
}

/** O manifesto de versão mais alta em `releasesDirectory` (o lançamento atual). */
export async function readCurrentRelease(releasesDirectory) {
  let current = null
  for (const file of (await readdir(releasesDirectory)).sort()) {
    const match = /^(\d+\.\d+\.\d+)\.json$/.exec(file)
    if (!match) continue
    const manifest = JSON.parse(await readFile(join(releasesDirectory, file), 'utf8'))
    if (manifest?.version !== match[1])
      throw new Error(`O manifesto ${file} declara outra versão (${manifest?.version}).`)
    if (!current || newer(manifest.version, current.version)) current = manifest
  }
  if (!current) throw new Error('Nenhum lançamento do Multiplayer em releases/.')
  return current
}

/**
 * Copia para `target` os kernels que o lançamento serve, conferindo cada um pelo hash, e apaga os
 * kernels que ele não serve mais. Devolve os hashes copiados (o atual primeiro).
 */
export async function syncKernels({ release, lockWasmHash, kernelDirectory, target }) {
  const current = release?.kernelHashes?.current
  const retained = release?.kernelHashes?.retained
  if (typeof current !== 'string' || !SHA256.test(current) || !Array.isArray(retained))
    throw new Error('O lançamento do Multiplayer não declara os kernels pelo hash.')
  if (current !== lockWasmHash)
    throw new Error(
      `O kernel atual do lançamento ${release.version} não é o qualificado no compatibility.lock.json.`,
    )
  const top = (await readdir(kernelDirectory)).filter((file) => file.endsWith('.wasm'))
  if (top.length !== 1 || top[0] !== `multiplayer_sim-${current}.wasm`)
    throw new Error(`O kernel versionado precisa ser exatamente multiplayer_sim-${current}.wasm.`)
  const sources = [[current, join(kernelDirectory, top[0])]]
  for (const hash of retained) {
    if (typeof hash !== 'string' || !SHA256.test(hash) || hash === current)
      throw new Error('Kernel retido fora do formato.')
    sources.push([hash, join(kernelDirectory, 'retidos', `multiplayer_sim-${hash}.wasm`)])
  }
  const copies = []
  for (const [hash, path] of sources) {
    let bytes
    try {
      bytes = await readFile(path)
    } catch {
      throw new Error(`Falta o kernel ${hash.slice(0, 12)} do lançamento ${release.version}.`)
    }
    if (createHash('sha256').update(bytes).digest('hex') !== hash)
      throw new Error(
        `O arquivo do kernel ${hash.slice(0, 12)} foi alterado: o conteúdo não bate com o hash do nome.`,
      )
    copies.push([hash, bytes])
  }
  await mkdir(target, { recursive: true })
  const served = new Set(copies.map(([hash]) => `multiplayer_sim-${hash}.wasm`))
  // Kernels que o lançamento não serve mais saem do public.
  for (const file of await readdir(target))
    if (KERNEL_NAME.test(file) && !served.has(file)) await rm(join(target, file))
  for (const [hash, bytes] of copies)
    await writeFile(join(target, `multiplayer_sim-${hash}.wasm`), bytes)
  return copies.map(([hash]) => hash)
}

async function main() {
  const kernelDirectory = fileURLToPath(new URL('../kernel/', import.meta.url))
  const releasesDirectory = fileURLToPath(new URL('../releases/', import.meta.url))
  const lockFile = fileURLToPath(
    new URL('../../multiplayer/compatibility.lock.json', import.meta.url),
  )
  const publicDirectory = resolve(process.cwd(), 'public')
  const target = resolve(process.cwd(), process.argv[2] ?? 'public/multiplayer')
  const withinPublic = relative(publicDirectory, target)
  if (!withinPublic || withinPublic.startsWith('..') || isAbsolute(withinPublic))
    throw new Error('O kernel do Multiplayer precisa ir para uma pasta dentro do public do app.')
  const { wasmHash } = JSON.parse(await readFile(lockFile, 'utf8'))
  if (typeof wasmHash !== 'string' || !SHA256.test(wasmHash))
    throw new Error('O compatibility.lock.json não declara um kernel qualificado.')
  const release = await readCurrentRelease(releasesDirectory)
  const copied = await syncKernels({ release, lockWasmHash: wasmHash, kernelDirectory, target })
  console.log(
    `Multiplayer ${release.version}: kernel ${copied[0].slice(0, 12)}${
      copied.length > 1 ? ` e ${copied.length - 1} retido(s)` : ''
    } copiado(s) para ${withinPublic}.`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
