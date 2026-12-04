import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { instantiateKernelArtifact, prepareKernelArtifact } from '../src/abi'

const artifact = resolve(import.meta.dir, '../../../.cache/multiplayer-sim/multiplayer_sim.wasm')

test('o mesmo artefato usa um módulo compilado, inclusive em pedidos concorrentes', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  const modules = await Promise.all([
    prepareKernelArtifact(bytes),
    prepareKernelArtifact(bytes.slice()),
    prepareKernelArtifact(bytes.slice()),
  ])
  expect(modules[0]).toBeInstanceOf(WebAssembly.Module)
  expect(modules[1]).toBe(modules[0])
  expect(modules[2]).toBe(modules[0])
})

test('cada instância conserva sua própria memória apesar de compartilhar código compilado', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  const first = await instantiateKernelArtifact(bytes)
  const second = await instantiateKernelArtifact(bytes)
  const a = first.exports.memory
  const b = second.exports.memory
  if (!(a instanceof WebAssembly.Memory) || !(b instanceof WebAssembly.Memory))
    throw new Error('O kernel precisa de memória própria.')
  expect(a).not.toBe(b)
  expect(a.buffer).not.toBe(b.buffer)
  const viewA = new Uint8Array(a.buffer)
  const viewB = new Uint8Array(b.buffer)
  const previous = viewB[0]!
  viewA[0] = previous ^ 255
  expect(viewB[0]).toBe(previous)
})

test('a preparação captura os bytes antes da primeira espera', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  const expected = await prepareKernelArtifact(bytes)
  const input = bytes.slice()
  const pending = prepareKernelArtifact(input)
  input.fill(0)
  expect(await pending).toBe(expected)
  await expect(prepareKernelArtifact(input)).rejects.toThrow()
})

test('o cache tem uma única entrada e não confunde artefatos diferentes', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  const previous = await prepareKernelArtifact(bytes)
  const emptyModule = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])
  const other = await prepareKernelArtifact(emptyModule)
  expect(other).not.toBe(previous)
  expect(await prepareKernelArtifact(emptyModule.slice())).toBe(other)
  const restored = await prepareKernelArtifact(bytes)
  expect(restored).not.toBe(previous)
  expect(restored).not.toBe(other)
  await expect(instantiateKernelArtifact(emptyModule)).rejects.toThrow('Contrato de funções')
})

test('módulo com import de host nunca fica disponível para preparação ou execução', async () => {
  const importing = new Uint8Array([
    0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 2, 7, 1, 1, 120, 1, 121, 0, 0,
  ])
  expect(WebAssembly.validate(importing)).toBe(true)
  await expect(prepareKernelArtifact(importing)).rejects.toThrow('importar capacidades')
  await expect(prepareKernelArtifact(importing.slice())).rejects.toThrow('importar capacidades')
})
