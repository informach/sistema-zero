// Copia o kernel qualificado do Multiplayer para o `public/` do app (build dos apps que embutem o
// Estúdio). Recusa destino fora do `public/`, arquivo cujo conteúdo não bate com o hash do nome e
// hash diferente do qualificado em `packages/multiplayer/compatibility.lock.json`.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const kernelDirectory = fileURLToPath(new URL('../kernel/', import.meta.url))
const lockFile = fileURLToPath(
  new URL('../../multiplayer/compatibility.lock.json', import.meta.url),
)
const publicDirectory = resolve(process.cwd(), 'public')
const target = resolve(process.cwd(), process.argv[2] ?? 'public/multiplayer')
const withinPublic = relative(publicDirectory, target)
if (!withinPublic || withinPublic.startsWith('..') || isAbsolute(withinPublic))
  throw new Error('O kernel do Multiplayer precisa ir para uma pasta dentro do public do app.')

const { wasmHash } = JSON.parse(await readFile(lockFile, 'utf8'))
if (typeof wasmHash !== 'string' || !/^[a-f0-9]{64}$/.test(wasmHash))
  throw new Error('O compatibility.lock.json não declara um kernel qualificado.')
const name = `multiplayer_sim-${wasmHash}.wasm`
const files = (await readdir(kernelDirectory)).filter((file) => file.endsWith('.wasm'))
if (files.length !== 1 || files[0] !== name)
  throw new Error(`O kernel versionado precisa ser exatamente ${name}.`)
const bytes = await readFile(join(kernelDirectory, name))
if (createHash('sha256').update(bytes).digest('hex') !== wasmHash)
  throw new Error('O kernel versionado não corresponde ao hash qualificado.')

await mkdir(target, { recursive: true })
// Kernels qualificados antes deste ficam fora: o app serve só o do lock.
for (const file of await readdir(target))
  if (/^multiplayer_sim-[a-f0-9]{64}\.wasm$/.test(file) && file !== name)
    await rm(join(target, file))
await writeFile(join(target, name), bytes)
console.log(`Multiplayer: kernel ${wasmHash.slice(0, 12)} copiado para ${withinPublic}.`)
