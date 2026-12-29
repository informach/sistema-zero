import { describe, expect, test } from 'bun:test'
import { bunEnvironment, MODES, OFFICIAL_ADAPTERS, verifyAdapter } from './adapter-harness'
import { type AdapterCheck, PRO_TARGET_CHECKS } from './contract'
import { runAdapterVerification } from './harness-core'

/**
 * MP-44: o alvo `pro` do harness. O projeto da família é convertido para o Pro de verdade; os
 * cenários rodam com a cópia do motor que ficou na árvore e com as regras compiladas dela. Aqui
 * roda o Jogo 2D nos três modos e os outros quatro motores no cooperativo; o runner
 * (`test:multiplayer-adapters -- --target=pro --all-modes`) cobre os cinco nos três modos.
 */

const describeFailures = (checks: readonly AdapterCheck[]) =>
  checks
    .filter((check) => !check.passed)
    .map((check) => `${check.scenario}/${check.name}: ${check.detail}`)
    .join('\n')

describe('alvo pro do harness', () => {
  test('um ambiente do navegador não vale como evidência do alvo pro', async () => {
    const create = OFFICIAL_ADAPTERS['game-2d']
    if (!create) throw new Error('Sem o adaptador do Jogo 2D.')
    const evidence = await runAdapterVerification({
      engineId: 'game-2d',
      mode: 'cooperative',
      target: 'pro',
      adapter: { name: 'official', create },
      environment: await bunEnvironment('game-2d', 'browser'),
    })
    expect(evidence.passed).toBe(false)
    expect(evidence.checks.filter((check) => !check.passed).map((check) => check.name)).toEqual([
      'target-supported',
    ])
    expect(evidence.stateHashes).toEqual({})
  }, 120_000)

  test('o Jogo 2D no Pro passa nos três modos, com os mesmos hashes do navegador', async () => {
    for (const mode of MODES) {
      const pro = await verifyAdapter('game-2d', mode, 'pro')
      expect(describeFailures(pro.checks)).toBe('')
      expect(pro.passed).toBe(true)
      const names = new Set(pro.checks.map((check) => check.name))
      for (const name of PRO_TARGET_CHECKS) expect(names.has(name)).toBe(true)
      expect(pro.artifactHashes['pro-engine-copy']).toBe(pro.artifactHashes['game-2d-runtime'])
      expect(pro.pending.join(' ')).toContain('MP-50')
      // A cópia do Pro do Jogo 2D é o próprio runtime individual: a partida é a mesma.
      const browser = await verifyAdapter('game-2d', mode, 'browser')
      expect(pro.stateHashes).toEqual(browser.stateHashes)
    }
  }, 300_000)

  for (const engine of ['game-2d-advanced', 'game-3d', 'game-3d-advanced', 'world-3d'] as const)
    test(`${engine} no Pro passa no cooperativo com a cópia do projeto`, async () => {
      const pro = await verifyAdapter(engine, 'cooperative', 'pro')
      expect(describeFailures(pro.checks)).toBe('')
      expect(pro.passed).toBe(true)
      expect(pro.artifactHashes['pro-engine-copy']).toBe(pro.artifactHashes[`${engine}-runtime`])
      for (const name of PRO_TARGET_CHECKS)
        expect(pro.checks.some((check) => check.name === name && check.passed)).toBe(true)
    }, 300_000)
})
