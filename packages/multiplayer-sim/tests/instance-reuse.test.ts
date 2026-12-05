import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  instantiateKernelArtifact,
  KERNEL_INSTANCE_POOL_LIMIT,
  releaseKernelInstance,
} from '../src/abi'
import { createSimulation } from '../src/session'
import { load2dFixture, replay2dInputs } from './fixtures/replay-2d'

const artifact = resolve(import.meta.dir, '../../../.cache/multiplayer-sim/multiplayer_sim.wasm')

function memoryOf(instance: WebAssembly.Instance) {
  const memory = instance.exports.memory
  if (!(memory instanceof WebAssembly.Memory)) throw new Error('O kernel precisa de memória.')
  return new Uint8Array(memory.buffer)
}

/** Drena o estoque deste realm para que cada teste comece de instâncias conhecidas. */
async function drain(bytes: Uint8Array) {
  const taken: WebAssembly.Instance[] = []
  for (let i = 0; i < KERNEL_INSTANCE_POOL_LIMIT + 1; i++)
    taken.push(await instantiateKernelArtifact(bytes))
  return taken
}

test('a instância devolvida volta com a memória exata de uma instância nova', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  await drain(bytes)
  const fresh = await instantiateKernelArtifact(bytes)
  const image = memoryOf(fresh).slice()
  const used = await instantiateKernelArtifact(bytes)
  // Simula uma partida anterior: estado e dados privados espalhados pela memória.
  memoryOf(used).fill(0xa5, 0, 4 * 1024 * 1024)
  memoryOf(used)[memoryOf(used).length - 1] = 7
  releaseKernelInstance(used)
  const reused = await instantiateKernelArtifact(bytes)
  expect(reused).toBe(used)
  expect(Buffer.compare(memoryOf(reused), image)).toBe(0)
})

test('instância não devolvida nunca é reaproveitada', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  await drain(bytes)
  const kept = await instantiateKernelArtifact(bytes)
  const next = await instantiateKernelArtifact(bytes)
  expect(next).not.toBe(kept)
})

test('devolver duas vezes ou além do limite não duplica nem acumula instâncias', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  const taken = await drain(bytes)
  for (const instance of taken) {
    releaseKernelInstance(instance)
    releaseKernelInstance(instance)
  }
  const again = new Set<WebAssembly.Instance>()
  for (let i = 0; i < KERNEL_INSTANCE_POOL_LIMIT + 1; i++)
    again.add(await instantiateKernelArtifact(bytes))
  expect(again.size).toBe(KERNEL_INSTANCE_POOL_LIMIT + 1)
  const reused = [...again].filter((instance) => taken.includes(instance))
  expect(reused).toHaveLength(KERNEL_INSTANCE_POOL_LIMIT)
})

test('instância estranha ao kernel é ignorada', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  await drain(bytes)
  const foreign = await WebAssembly.instantiate(
    await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])),
  )
  releaseKernelInstance(foreign)
  expect(await instantiateKernelArtifact(bytes)).not.toBe(foreign)
})

test('a partida numa instância reaproveitada é idêntica à de uma instância nova', async () => {
  const config = await load2dFixture()
  await drain(new Uint8Array(config.kernelBytes))
  const frames = replay2dInputs.slice(0, 400)
  const first = await createSimulation(config)
  const reference = frames.map((frame) => first.stepFrame(frame))
  const checkpoint = first.checkpoint()
  first.dispose()
  // A sessão encerrada normalmente devolve a instância; a próxima a reaproveita.
  const second = await createSimulation(config)
  try {
    expect(frames.map((frame) => second.stepFrame(frame))).toEqual(reference)
    expect(second.checkpoint()).toEqual(checkpoint)
  } finally {
    second.dispose()
  }
})
