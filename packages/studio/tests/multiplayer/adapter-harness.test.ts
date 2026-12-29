import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseRunnerArguments, RunnerUsageError } from '../../scripts/test-multiplayer-adapters'
import { bunEnvironment, MODES, verifyAdapter } from './adapter-harness'
import type { AdapterCheck } from './contract'
import { verifyFixtureAdapter } from './defective-adapters'
import { runAdapterVerification } from './harness-core'

const failedNames = (checks: readonly AdapterCheck[]) =>
  [...new Set(checks.filter((check) => !check.passed).map((check) => check.name))].sort()
const describeFailures = (checks: readonly AdapterCheck[]) =>
  checks
    .filter((check) => !check.passed)
    .map((check) => `${check.scenario}/${check.name}: ${check.detail}`)
    .join('\n')

describe('harness de adaptadores: caminho positivo com o Jogo 2D real', () => {
  test('game-2d confirma a moeda uma vez nos três modos', async () => {
    for (const mode of MODES) {
      const evidence = await verifyAdapter('game-2d', mode, 'browser')
      expect(describeFailures(evidence.checks)).toBe('')
      expect(evidence.passed).toBe(true)
      expect(evidence).toMatchObject({
        engineId: 'game-2d',
        mode,
        target: 'browser',
        environment: 'bun-window-falsa',
        scope: 'local',
        adapter: 'official',
      })
      // Cada checagem do contrato foi exercida por algum cenário do modo.
      const names = new Set(evidence.checks.map((check) => check.name))
      for (const name of [
        'entity-binding',
        'entity-generation',
        'ownership',
        'spawn-despawn',
        'transform',
        'unique-effect',
        'private-isolation',
        'stale-reference',
        'concurrent-collect',
        'invalid-turn',
        'action-values',
        'collision-authority',
        'reconnect',
        'pause',
        'reset',
        'room-closed',
        'dispose',
        'input',
        'solo-intact',
        'deterministic-replay',
        'checks-complete',
      ] as const)
        expect(names.has(name)).toBe(true)
      expect(Object.keys(evidence.stateHashes)).toContain('hibrido')
      for (const hashes of Object.values(evidence.stateHashes)) {
        expect(hashes.kernel).toMatch(/^[0-9a-f]{64}$/)
        expect(hashes.presentation).toMatch(/^[0-9a-f]{64}$/)
      }
      expect(evidence.artifactHashes.kernel).toMatch(/^[0-9a-f]{64}$/)
      expect(Object.keys(evidence.artifactHashes).sort()).toEqual([
        'game-2d-adapter',
        'game-2d-runtime',
        'kernel',
        'rules:competitive-action',
        'rules:cooperative',
        'rules:hybrid',
        'rules:turn-based',
      ])
      expect(evidence.pending.length).toBeGreaterThan(0)
    }
  }, 300_000)
})

describe('harness de adaptadores: os defeitos de fixture são pegos', () => {
  test('o harness detecta prêmio duplicado e descarte incompleto', async () => {
    const evidence = await verifyFixtureAdapter('duplicates-effect-and-leaks')
    expect(evidence.passed).toBe(false)
    expect(evidence.adapter).toBe('fixture:duplicates-effect-and-leaks')
    expect(evidence.checks.filter((c) => !c.passed).map((c) => c.name)).toEqual(
      expect.arrayContaining(['unique-effect', 'dispose']),
    )
  }, 120_000)

  test('estado privado de outra vaga na tela reprova o isolamento', async () => {
    const evidence = await verifyFixtureAdapter('leaks-private-state', { scenarios: ['coleta'] })
    expect(failedNames(evidence.checks)).toEqual(['private-isolation'])
  }, 120_000)

  test('handle de antes do restart do jogo reprova a referência antiga', async () => {
    const evidence = await verifyFixtureAdapter('keeps-stale-references', {
      scenarios: ['pausa-reinicio-recomeco'],
    })
    expect(failedNames(evidence.checks)).toEqual(
      expect.arrayContaining(['stale-reference', 'entity-binding']),
    )
  }, 120_000)

  test('assinatura esquecida no detach reprova o descarte', async () => {
    const evidence = await verifyFixtureAdapter('incomplete-dispose', { scenarios: ['coleta'] })
    expect(failedNames(evidence.checks)).toEqual(['dispose'])
  }, 120_000)
})

describe('harness de adaptadores: fronteiras', () => {
  test('motor sem adaptador e alvo sem harness reprovam sem rodar nada', async () => {
    // Os dez motores têm adaptador oficial no harness (MP-33): sem adaptador, nada roda.
    const missing = await runAdapterVerification({
      engineId: 'game-2d',
      mode: 'cooperative',
      target: 'browser',
      adapter: null,
      environment: await bunEnvironment('game-2d'),
    })
    expect(missing.passed).toBe(false)
    expect(failedNames(missing.checks)).toEqual(['adapter-registered'])
    expect(missing.stateHashes).toEqual({})

    // MP-44: o alvo `pro` tem harness próprio (`adapter-harness-pro.test.ts`) e o export web
    // também (MP-50, `adapter-harness-web-export.test.ts`); o Python nativo continua sem (MP-49).
    const native = await verifyAdapter('game-2d', 'cooperative', 'native-python')
    expect(native.passed).toBe(false)
    expect(failedNames(native.checks)).toEqual(['target-supported'])
  }, 60_000)

  test('o runner recusa fixtures e não alcança os adaptadores defeituosos', () => {
    expect(() => parseRunnerArguments(['--engine=game-2d', '--all-modes', '--fixture=x'])).toThrow(
      RunnerUsageError,
    )
    expect(() => parseRunnerArguments(['--engine=game-2d', '--adapter=fixture:x'])).toThrow(
      'só verifica o adaptador oficial',
    )
    expect(() => parseRunnerArguments(['--engine=motor', '--all-modes'])).toThrow(RunnerUsageError)
    expect(() => parseRunnerArguments(['--engine=game-2d'])).toThrow('--all-modes')
    expect(parseRunnerArguments(['--engine=game-2d', '--all-modes'])).toEqual({
      engine: 'game-2d',
      modes: MODES,
      target: 'browser',
      out: null,
    })
    const studio = resolve(import.meta.dir, '../..')
    for (const path of [
      'scripts/test-multiplayer-adapters.ts',
      'tests/multiplayer/adapter-harness.ts',
    ])
      expect(readFileSync(resolve(studio, path), 'utf8')).not.toMatch(
        /from\s+['"][^'"]*defective-adapters['"]/,
      )
  })

  test('o runner sai com 1 quando uma checagem reprova e com 2 para argumento inválido', () => {
    const studio = resolve(import.meta.dir, '../..')
    const run = (...args: string[]) =>
      spawnSync('bun', ['--no-env-file', 'scripts/test-multiplayer-adapters.ts', ...args], {
        cwd: studio,
        encoding: 'utf8',
        windowsHide: true,
      })
    // O Python nativo é da MP-49: o alvo reprova sem rodar nada, e o runner sai com 1.
    const missing = run('--engine=python-turtle', '--mode=cooperative', '--target=native-python')
    expect(missing.status).toBe(1)
    const report = JSON.parse(missing.stdout) as { passed: boolean; scope: string }
    expect(report).toMatchObject({ passed: false, scope: 'local' })
    expect(
      run('--engine=game-2d', '--all-modes', '--fixture=duplicates-effect-and-leaks').status,
    ).toBe(2)
  }, 120_000)
})
