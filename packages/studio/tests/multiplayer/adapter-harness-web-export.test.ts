import { describe, expect, test } from 'bun:test'
import type { EngineId } from '@sistemazero/core/multiplayer'
import { verifyAdapter } from './adapter-harness'
import { WEB_EXPORT_JS_CHECKS, WEB_EXPORT_PYTHON_CHECKS } from './webExportTarget'

/**
 * O alvo `web-export` (MP-50) no CI: o Jogo 2D nos três modos e os outros motores no cooperativo;
 * o runner (`test:multiplayer-adapters --target=web-export --all-modes`) cobre os dez nos três.
 */
const names = (evidence: Awaited<ReturnType<typeof verifyAdapter>>) =>
  evidence.checks.filter((check) => check.name.startsWith('export-')).map((check) => check.name)

function failures(evidence: Awaited<ReturnType<typeof verifyAdapter>>) {
  return evidence.checks.filter((check) => !check.passed)
}

describe('harness web-export (MP-50)', () => {
  test('Jogo 2D nos três modos: cópia, Pro, origem externa e janela bloqueada', async () => {
    for (const mode of ['cooperative', 'turn-based', 'competitive-action'] as const) {
      const evidence = await verifyAdapter('game-2d', mode, 'web-export')
      expect(failures(evidence)).toEqual([])
      expect(evidence.passed).toBe(true)
      expect(names(evidence).sort()).toEqual([...WEB_EXPORT_JS_CHECKS].sort())
      expect(evidence.stateHashes).toEqual({})
    }
  }, 180_000)

  for (const engine of ['game-2d-advanced', 'game-3d', 'game-3d-advanced', 'world-3d'] as const)
    test(`${engine} no cooperativo`, async () => {
      const evidence = await verifyAdapter(engine, 'cooperative', 'web-export')
      expect(failures(evidence)).toEqual([])
      expect(names(evidence).sort()).toEqual([...WEB_EXPORT_JS_CHECKS].sort())
    }, 180_000)

  test('motores Python: a cópia web é recusada com a frase, sem pacote', async () => {
    const engines: EngineId[] = [
      'python-turtle',
      'python-pgzero',
      'python-pygame',
      'python-raylib-2d',
      'python-raylib-3d',
    ]
    for (const engine of engines) {
      const evidence = await verifyAdapter(engine, 'cooperative', 'web-export')
      expect(failures(evidence)).toEqual([])
      expect(names(evidence)).toEqual([...WEB_EXPORT_PYTHON_CHECKS])
    }
  }, 60_000)
})
