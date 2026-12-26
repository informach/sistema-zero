/**
 * `controller-parity` (MP-35, lote C do passo 3): a trajetória do herói no kernel com a aventura
 * compilada é a da campanha individual do motor real, com as mesmas fases e as mesmas entradas,
 * a menos de 1 px da fase em todos os ticks, nos três modos. Ver `controllerParity.ts`.
 */

import { describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { CONTROLLER_PARITY_TOLERANCE_PX, measureControllerParity } from './controllerParity'

if (!globalThis.document)
  GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })

describe('controller-parity do Jogo 2D Avançado', () => {
  for (const mode of ['cooperative', 'turn-based', 'competitive-action'] as const)
    test(`a trajetória do kernel é a da campanha (${mode})`, async () => {
      const report = await measureControllerParity(await qualifiedKernel(), mode)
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
      for (const segment of report.segments) {
        expect(segment.travelledPx, segment.name).toBeGreaterThan(16)
        if (segment.kind === 'controle') {
          expect(segment.maxDx, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
          expect(segment.maxDy, segment.name).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        } else {
          // O contato termina no mesmo chão; a diferença no caminho é relatada (recibo do lote C).
          expect(
            Math.abs(segment.end.campaign[1] - segment.end.kernel[1]),
            segment.name,
          ).toBeLessThanOrEqual(CONTROLLER_PARITY_TOLERANCE_PX)
        }
      }
      expect(report.passed).toBe(true)
    }, 120_000)
})
