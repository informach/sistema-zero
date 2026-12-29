import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits, type RulesArtifact } from '@sistemazero/core/multiplayer'
import { projectRoomOutput } from '@sistemazero/core/multiplayer/output-projection'
import { createSimulation, type SimulationConfig } from '../src/session'
import { load2dFixture, replay2dInputs } from './fixtures/replay-2d'
import { load3dFixture, replay3dInputs } from './fixtures/replay-3d'

const decoder = new TextDecoder()
const encoder = new TextEncoder()

/**
 * MP-58: a projeção de saída (`projectRoomOutput`, Core) contra o retrato REAL que a sala online
 * manda (o envelope, o estado público e o privado de cada pessoa, como `projectRecipients`), tick a
 * tick, com o kernel qualificado. Em cada tick, a projeção das regras com as instâncias vivas daquele
 * tick nunca fica abaixo da entrega real às quatro pessoas: a conta não subestima o que a sala manda.
 */
async function measure(config: SimulationConfig, frames: Iterable<unknown>) {
  const rules = config.rules as RulesArtifact
  const simulation = await createSimulation(config)
  let ticks = 0
  let below = 0
  let worstRatio = Number.POSITIVE_INFINITY
  let ratioSum = 0
  let largestRound = 0
  try {
    for (const frame of frames) {
      const step = simulation.stepFrame(frame)
      const publicState = JSON.parse(decoder.decode(step.publicState))
      const alive = new Map<string, number>()
      for (const entity of publicState.entities as { definitionId: string }[])
        alive.set(entity.definitionId, (alive.get(entity.definitionId) ?? 0) + 1)
      let round = 0
      for (const bytes of step.privateStates.values())
        round += encoder.encode(
          JSON.stringify({
            version: 1,
            simulationId: config.simulationId,
            processGeneration: 1,
            kernelHash: config.kernelHash,
            rulesHash: config.kernelHash,
            publicState,
            privateState: JSON.parse(decoder.decode(bytes)),
            effects: [],
            outcomes: [],
          }),
        ).length
      // Quatro pessoas na sala: a projeção conta o retrato de cada uma.
      expect(step.privateStates.size).toBe(limits.playersPerRoom)
      const projected =
        projectRoomOutput({
          ...rules,
          entities: rules.entities.map((definition) => ({
            ...definition,
            maxInstances: alive.get(definition.id) ?? 0,
          })),
        }).bytesPerSecond / limits.deltaHz
      ticks++
      if (projected < round) below++
      worstRatio = Math.min(worstRatio, projected / round)
      ratioSum += projected / round
      largestRound = Math.max(largestRound, round)
    }
  } finally {
    simulation.dispose()
  }
  return { ticks, below, worstRatio, meanRatio: ratioSum / ticks, largestRound, rules }
}

test('2D: a projeção nunca fica abaixo do retrato real em dez mil ticks da corrida', async () => {
  const result = await measure(await load2dFixture(), replay2dInputs)
  expect(result.ticks).toBe(replay2dInputs.length)
  expect(result.below).toBe(0)
  expect(result.worstRatio).toBeGreaterThanOrEqual(1)
  // E não é uma conta solta: em média, no máximo o dobro do real.
  expect(result.meanRatio).toBeLessThan(2)
  // O retrato real já passa do teto no ritmo normal, como a projeção com tudo vivo.
  expect((result.largestRound * limits.deltaHz) / 1024).toBeGreaterThan(200)
  expect(projectRoomOutput(result.rules).fits).toBe(false)
}, 120_000)

test('3D: a projeção nunca fica abaixo do retrato real em dez mil ticks da corrida', async () => {
  const result = await measure(await load3dFixture(), replay3dInputs)
  expect(result.ticks).toBe(replay3dInputs.length)
  expect(result.below).toBe(0)
  expect(result.worstRatio).toBeGreaterThanOrEqual(1)
  expect(result.meanRatio).toBeLessThan(2)
  expect(result.largestRound * limits.deltaHz).toBeGreaterThan(limits.roomOutputBytesPerSecond)
}, 120_000)
