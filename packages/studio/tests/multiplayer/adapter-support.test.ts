/**
 * O harness comum nos dez motores e o `adapter-support.json` (MP-33, MP-34 a MP-43).
 *
 * Cada motor roda os cenários comuns (partida com rede ruim, botões, coleta concorrente, vez
 * inválida, valores `choice` e `entity-ref`, nascer e sumir, reconexão, pausa/reinício/recomeço e
 * híbrido), a reprodução com as mesmas sementes e o fechamento, nos três modos, com o adaptador
 * OFICIAL, o runtime ou a camada reais e as regras da família compiladas pelo compilador real (no
 * Python, o analisador em CPython 3.14.2). Nos motores Python as vagas pares jogam numa janela maior
 * que as ímpares: a resolução de cada pessoa não muda a partida (MP-42).
 *
 * O resumo de cada evidência precisa ser o do `adapter-support.json`: mudou um artefato ou um
 * resultado, o arquivo precisa ser gerado de novo (`gen:adapter-support`). A mensagem da falha traz a
 * entrada que o harness calculou.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import { type EngineId, MULTIPLAYER_ENGINE_LANGUAGES } from '@sistemazero/core/multiplayer'
import committed from '../../src/official-extensions/multiplayer/adapter-support.json'
import { readAdapterSupport } from '../../src/official-extensions/multiplayer/adapterSupport'
import { MODES, verifyAdapter } from './adapter-harness'
import { adapterSupportEntry } from './adapterSupportManifest'
import type { AdapterCheck } from './contract'
import { isPythonFamilyEngine, restorePythonCanvas } from './pythonHarness'

afterAll(() => restorePythonCanvas())

const support = readAdapterSupport(committed)
const describeFailures = (checks: readonly AdapterCheck[]) =>
  checks
    .filter((check) => !check.passed)
    .map((check) => `${check.scenario}/${check.name}: ${check.detail}`)
    .join('\n')

// Os motores JavaScript antes dos Python: o canvas de prova dos renderizadores Python troca o
// `getContext` da janela do happy-dom até o fim do arquivo.
const ENGINES = (Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as EngineId[]).sort(
  (a, b) => Number(isPythonFamilyEngine(a)) - Number(isPythonFamilyEngine(b)),
)

describe('harness comum nos dez motores e o adapter-support.json', () => {
  for (const engine of ENGINES)
    test(`${engine}: os cenários comuns passam nos três modos e conferem com o adapter-support.json`, async () => {
      for (const mode of MODES) {
        const evidence = await verifyAdapter(engine, mode, 'browser', {
          // Cada partida usa várias instâncias WASM. Após fechar a anterior, deixar
          // terminar as tarefas pendentes e liberar a memória antes de abrir a próxima.
          async beforeScenario() {
            await Bun.sleep(0)
            Bun.gc(true)
          },
        })
        expect(`${mode}:\n${describeFailures(evidence.checks)}`).toBe(`${mode}:\n`)
        expect(evidence).toMatchObject({
          engineId: engine,
          mode,
          target: 'browser',
          passed: true,
          environment: 'bun-window-falsa',
          scope: 'local',
          adapter: 'official',
        })
        const names = new Set(evidence.checks.map((check) => check.name))
        for (const name of [
          'action-values',
          'concurrent-collect',
          'reconnect',
          'deterministic-replay',
          'transform',
          'private-isolation',
          'checks-complete',
        ] as const)
          expect(names.has(name)).toBe(true)
        expect(Object.keys(evidence.stateHashes)).toContain('hibrido')
        expect(Object.keys(evidence.stateHashes)).toContain('valores')
        if (isPythonFamilyEngine(engine))
          expect(Object.keys(evidence.artifactHashes).sort()).toEqual(
            [
              `${engine}-adapter`,
              `${engine}-runtime`,
              'kernel',
              'rules:competitive-action',
              'rules:cooperative',
              'rules:hybrid',
              'rules:turn-based',
            ].sort(),
          )
        const entry = adapterSupportEntry(evidence)
        const recorded = support.engines[engine]?.browser[mode]
        expect(
          recorded?.evidence === entry.evidence
            ? 'confere'
            : `regenere o adapter-support.json: ${JSON.stringify({ engine, mode, entry })}`,
        ).toBe('confere')
        expect(recorded?.artifacts).toEqual(entry.artifacts)
      }
    }, 900_000)
})
