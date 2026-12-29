/**
 * `controller-parity` dos inimigos da aventura (MP-35, parte 2, 28/12/2026): com os inimigos, o
 * guardião e a saída que pede o guardião, a trajetória do herói E a de cada inimigo no kernel são as
 * da campanha individual do motor real, com as mesmas fases e as mesmas entradas, a menos de 1 px
 * da fase em todos os ticks dos dez trechos, nos três modos; e cada inimigo sai da fase (pisado,
 * derrotado ou caído) no mesmo tick nas duas pontas. Ver `ENEMY_PARITY_SEGMENTS` em
 * `controllerParity.ts`. A tolerância é a dos outros trechos (1 px), decidida antes da medida.
 */

import { describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import {
  CONTROLLER_PARITY_TOLERANCE_PX,
  ENEMY_PARITY_SEGMENTS,
  measureControllerParity,
} from './controllerParity'

if (!globalThis.document)
  GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })

/** Quantos inimigos cada trecho tira da fase até o fim (nas duas pontas). */
const DEFEATED: Readonly<Record<string, number>> = {
  pisada: 1,
  dano: 0,
  espinhoso: 0,
  casco: 1,
  beirada: 0,
  voador: 1,
  guardiao: 1,
  'saida-do-guardiao': 0,
  estrela: 1,
  cogumelo: 0,
}

describe('controller-parity dos inimigos do Jogo 2D Avançado', () => {
  for (const mode of ['cooperative', 'turn-based', 'competitive-action'] as const)
    test(`o herói e os inimigos do kernel andam como na campanha (${mode})`, async () => {
      const report = await measureControllerParity(
        await qualifiedKernel(),
        mode,
        ENEMY_PARITY_SEGMENTS,
      )
      for (const segment of report.segments) {
        const { samples, ...summary } = segment
        console.log(JSON.stringify({ mode, ...summary }))
        if (process.env.SZ_PARITY_TRACE === segment.name)
          for (const sample of samples)
            console.log(
              sample.tick,
              sample.campaign.map((n) => n.toFixed(2)).join(','),
              sample.kernel.map((n) => n.toFixed(2)).join(','),
            )
      }
      expect(report.segments.map((segment) => segment.name)).toEqual(Object.keys(DEFEATED))
      for (const segment of report.segments) {
        expect(segment.travelledPx, segment.name).toBeGreaterThan(16)
        expect(segment.maxDx, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        expect(segment.maxDy, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        expect(segment.enemyMaxDx, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        expect(segment.enemyMaxDy, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        expect(segment.enemyPresenceMismatches, segment.name).toBe(0)
        const defeated = DEFEATED[segment.name] ?? -1
        expect(segment.defeated, segment.name).toEqual({ campaign: defeated, kernel: defeated })
        expect(segment.coins, segment.name).toEqual({ campaign: 0, kernel: 0 })
      }
      expect(report.passed).toBe(true)
    }, 120_000)
})
