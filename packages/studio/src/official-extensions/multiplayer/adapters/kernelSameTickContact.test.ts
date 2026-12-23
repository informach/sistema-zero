/**
 * Kernel qualificado, regra "natural" da partida de naves do Pygame Zero (a fixture `pgzero`,
 * compilada pelo compilador real, sem marca de estrela já pega): as naves 1 e 2 chegam juntas,
 * espelhadas, à mesma estrela e encostam nela no mesmo tick.
 *
 * O contato vem da medição da física no começo das regras de tick. A vaga 1 leva a estrela para o
 * outro lado (`transform`); a estrela teleportada não está mais na pose medida, então a vaga 2 não
 * encosta nela naquele tick. Resultado: um ponto só, a estrela movida uma vez, e a sala segue viva.
 *
 * Antes da correção do kernel, a vaga 2 lia o mesmo contato velho: a estrela era espelhada de volta
 * ao lugar de partida, as duas naves continuavam encostadas, o objetivo subia 2 por tick e, ao
 * passar do alvo (6), a regra de tick falhava e a sala caía com RUNTIME_BUDGET_EXCEEDED.
 */
import { describe, expect, test } from 'bun:test'
import type { PublicState } from '@sistemazero/core/multiplayer'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createLocalRoom } from '../simulator/controller'
import { NETWORK_PRESETS } from '../simulator/types'
import { compilePgzeroRules, PGZERO_LAYOUT } from './__fixtures__/pgzero/rules'

const SLOTS = [1, 2, 3, 4] as const

async function hashOf(state: PublicState) {
  const bytes = new TextEncoder().encode(JSON.stringify(state))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

describe('Pygame Zero · duas naves na mesma estrela no mesmo tick', () => {
  test('um ponto só, a estrela movida uma vez, a sala viva e o mesmo estado nas quatro vagas', async () => {
    const kernel = await qualifiedKernel()
    const { rules } = await compilePgzeroRules('cooperative', kernel.hash)
    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-0000000040c1',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x40,
    })
    try {
      for (const slot of SLOTS) await room.join(slot)
      await room.start()
      await room.step()
      const state = (slot = 1) => room.view(slot).current().confirmed!.publicState
      const ship = (slot: number) => state().entities.find((entity) => entity.ownerSlot === slot)!
      const target = PGZERO_LAYOUT.stars[2]!
      const star = () => state().entities.find((entity) => entity.entityId === target.id)!
      const stars = (slot: number) =>
        ship(slot).fields.find((field) => field.fieldId === 'estrelas')?.value as number
      const progress = () => state().objectives[0]!.progress
      const drive = (slot: 1 | 2, x: number, y: number) =>
        room.view(slot).sendInput({ action: 'move', values: [slot === 1 ? x : -x, y] })

      // As naves 1 e 2 sobem pelas bordas até a altura da estrela do centro e vão juntas, em
      // espelho, para ela (a nave 2 faz sempre o espelho do que a 1 faz).
      expect(star().position).toEqual([target.at[0], target.at[1], 0])
      type Point = readonly [number, number, number]
      let atPoint: { one: Point; two: Point } | null = null
      for (let tick = 0; tick < 150 && progress() === 0; tick++) {
        const [x, y] = ship(1).position
        const up = y < target.at[1] - 0.05 ? 1 : 0
        const right = up ? 0 : x < target.at[0] - 0.5 ? 1 : 0
        drive(1, right, up)
        drive(2, right, up)
        await room.step()
        if (progress() > 0) atPoint = { one: ship(1).position, two: ship(2).position }
      }

      // No tick do ponto as duas naves estavam espelhadas e as duas em contato com a estrela.
      expect(atPoint).not.toBeNull()
      const { one, two } = atPoint!
      expect(one[0]).toBeCloseTo(-two[0], 6)
      expect(one[1]).toBeCloseTo(two[1]!, 6)
      const reach = PGZERO_LAYOUT.starRadius + PGZERO_LAYOUT.shipHalf[0]
      for (const position of [one, two]) {
        expect(Math.abs(position[0] - target.at[0])).toBeLessThan(reach)
        expect(Math.abs(position[1] - target.at[1])).toBeLessThan(
          PGZERO_LAYOUT.starRadius + PGZERO_LAYOUT.shipHalf[1],
        )
      }

      // Um ponto só para a dupla (a vaga 1 é avaliada antes), e a estrela foi para o outro lado
      // uma vez só (uma época de teleporte a mais).
      expect(progress()).toBe(1)
      expect(state().teams.find((team) => team.teamId === 'familia')!.score).toBe(1)
      expect([stars(1), stars(2)]).toEqual([1, 0])
      expect(star().position).toEqual([-target.at[0] + 0, -target.at[1], 0])
      expect(star().transformEpoch).toBe(2)

      // A sala segue viva e o placar para: as naves param e ninguém mais encosta na estrela.
      for (let tick = 0; tick < 30; tick++) {
        drive(1, 0, 0)
        drive(2, 0, 0)
        await room.step()
      }
      expect(room.stats().failure).toBeNull()
      expect(progress()).toBe(1)
      expect(star().position).toEqual([-target.at[0] + 0, -target.at[1], 0])
      expect(star().transformEpoch).toBe(2)
      const hashes = new Set<string>()
      for (const slot of SLOTS) hashes.add(await hashOf(state(slot)))
      expect(hashes.size).toBe(1)
    } finally {
      await room.dispose().catch(() => {})
    }
  }, 180_000)

  test('uma regra de tick que passaria do alvo do objetivo é recusada no tick e a sala segue viva', async () => {
    const kernel = await qualifiedKernel()
    const { declared } = await compilePgzeroRules('cooperative', kernel.hash)
    const lit = (value: unknown) => ({ kind: 'literal', value })
    // A mesma partida, com uma regra que soma uma estrela ao objetivo (alvo 6) a cada tick.
    const rules = {
      ...declared,
      actions: [
        ...declared.actions,
        {
          id: 'sempre-mais',
          trigger: 'tick',
          allowedRoles: [],
          phaseIds: [],
          arguments: [],
          condition: lit(true),
          effects: [
            { kind: 'objective', objectiveId: 'estrelas', value: lit(1) },
            { kind: 'score', teamId: 'familia', value: lit(1) },
          ],
        },
      ],
    }
    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
      simulationId: 'a0000000-0000-4000-8000-0000000040c2',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x41,
    })
    try {
      for (const slot of SLOTS) await room.join(slot)
      await room.start()
      for (let tick = 0; tick < 20; tick++) await room.step()
      // Antes, o sétimo ponto (objetivo acima do alvo) derrubava a sala com RUNTIME_BUDGET_EXCEEDED.
      // Agora a regra inteira é recusada naquele tick: nem o objetivo nem o placar passam de 6.
      expect(room.stats().failure).toBeNull()
      const state = room.view(1).current().confirmed!.publicState
      expect(state.objectives[0]!.progress).toBe(6)
      expect(state.teams.find((team) => team.teamId === 'familia')!.score).toBe(6)
      const hashes = new Set<string>()
      for (const slot of SLOTS)
        hashes.add(await hashOf(room.view(slot).current().confirmed!.publicState))
      expect(hashes.size).toBe(1)
    } finally {
      await room.dispose().catch(() => {})
    }
  }, 120_000)
})
