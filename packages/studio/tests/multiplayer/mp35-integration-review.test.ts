import { afterAll, expect, test } from 'bun:test'
import {
  createGameKitWindow,
  restoreGameKitCanvas,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/gameKitWindow'
import { openAdvancedMatch } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/match'
import { compileAdvancedRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/rules'
import { createGame2dAdvancedAdapter } from '../../src/official-extensions/multiplayer/adapters/game2dAdvanced'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { bunEnvironment, MODES, OFFICIAL_ADAPTERS, verifyAdapter } from './adapter-harness'
import { runAdapterVerification } from './harness-core'

afterAll(restoreGameKitCanvas)

test('o runner comum confere o Avançado nos três modos, com híbrido e checagens completas', async () => {
  for (const mode of MODES) {
    const evidence = await verifyAdapter('game-2d-advanced', mode, 'browser')
    expect(evidence.passed, JSON.stringify(evidence.checks.filter((check) => !check.passed))).toBe(
      true,
    )
    expect(evidence.engineId).toBe('game-2d-advanced')
    expect(evidence.stateHashes.hibrido?.kernel).toMatch(/^[a-f0-9]{64}$/)
    expect(evidence.checks.find((check) => check.name === 'checks-complete')?.passed).toBe(true)
    expect(evidence.artifactHashes['game-2d-advanced-adapter']).toMatch(/^[a-f0-9]{64}$/)
  }
}, 120_000)

// O teste do plano (05-adaptadores-javascript.md, MP-35): a evidência do Avançado traz a
// `controller-parity`, a trajetória do kernel com a aventura compilada contra a da campanha.
test('o adapter avançado conserva o resultado do replay canônico', async () => {
  const evidence = await verifyAdapter('game-2d-advanced', 'competitive-action', 'browser')
  expect(evidence.passed).toBe(true)
  expect(evidence.checks.find((c) => c.name === 'controller-parity')?.passed).toBe(true)
}, 120_000)

test('encerrar durante o tick espera o passo e recusa novos avanços', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileAdvancedRules('competitive-action', kernel.hash)
  const match = await openAdvancedMatch({ rules, kernel })
  try {
    const pending = match.advance()
    const closing = match.close()
    expect(await pending).toBeUndefined()
    expect(await closing).toBeUndefined()
    expect(match.close()).toBe(closing)
    await expect(match.advance()).rejects.toThrow()
    for (const seat of match.seats.values()) {
      expect(seat.record.subscriptions).toBe(0)
      expect(seat.record.errors).toEqual([])
    }
  } finally {
    await match.close()
  }
}, 60_000)

test('falha ao ligar o adaptador limpa as quatro pontes preparadas', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileAdvancedRules('cooperative', kernel.hash)
  const solo = createGameKitWindow()
  await solo.run()
  const baseline = solo.listenerCount()
  const windows: ReturnType<typeof createGameKitWindow>[] = []
  await expect(
    openAdvancedMatch({
      rules,
      kernel,
      windows() {
        const window = createGameKitWindow()
        windows.push(window)
        return window
      },
      adapter(bridge) {
        const adapter = createGame2dAdvancedAdapter(bridge)
        return {
          ...adapter,
          async attach(context) {
            await adapter.attach(context)
            throw new Error('falha de attach')
          },
        }
      },
    }),
  ).rejects.toThrow('falha de attach')
  expect(windows).toHaveLength(4)
  for (const window of windows) expect(window.listenerCount()).toBe(baseline)
}, 60_000)

test('falha da fábrica antes de ligar o adaptador também limpa a ponte recém-criada', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileAdvancedRules('cooperative', kernel.hash)
  const window = createGameKitWindow()
  const baseline = window.listenerCount()
  await expect(
    openAdvancedMatch({
      rules,
      kernel,
      windows: () => ({
        ...window,
        run: () => Promise.reject(new Error('falha ao executar a fábrica')),
      }),
    }),
  ).rejects.toThrow('falha ao executar a fábrica')
  expect(window.listenerCount()).toBe(baseline)
}, 60_000)

test('botões do teclado usam ações confirmadas nos dois motores, nos três modos', async () => {
  for (const engine of ['game-2d', 'game-2d-advanced'] as const)
    for (const mode of MODES) {
      const result = await verifyAdapter(engine, mode, 'browser', { scenarios: ['botoes'] })
      expect(result.passed, JSON.stringify(result.checks.filter((check) => !check.passed))).toBe(
        true,
      )
    }
}, 120_000)

test('o harness recusa um driver que envia o botão como movimento descartável', async () => {
  const environment = await bunEnvironment('game-2d-advanced')
  const create = environment.createPresentation
  const adapter = OFFICIAL_ADAPTERS['game-2d-advanced']
  if (!create || !adapter) throw new Error('Driver avançado indisponível.')
  const result = await runAdapterVerification({
    engineId: 'game-2d-advanced',
    mode: 'cooperative',
    target: 'browser',
    adapter: { name: 'fixture:wrong-input-channel', create: adapter },
    scenarios: ['botoes'],
    environment: {
      ...environment,
      async createPresentation(slot, rules) {
        return { ...(await create(slot, rules)), controlAction: 'fire' }
      },
    },
  })
  expect(result.passed).toBe(false)
  expect(result.checks.some((check) => check.name === 'input' && !check.passed)).toBe(true)
}, 60_000)
