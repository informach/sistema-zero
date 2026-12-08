import { expect, test } from 'bun:test'

/**
 * Virada das criações (lote V7b-admin): "Confirme a sua identidade" manda a prova ao Auth uma vez
 * só, sem o refresh-on-401 do gateway, e regrava só o cookie do access. Num processo próprio: o
 * fixture troca o `fetch`, os cookies e o ambiente do módulo de verdade.
 */
// O processo filho sobe um `bun test` inteiro: numa máquina ocupada passa dos 5 s do prazo padrão.
test('a confirmação de identidade do Admin não repete a prova e mantém o refresh', () => {
  const result = Bun.spawnSync(
    [process.execPath, 'test', './tests/fixtures/session-step-up-no-retry.fixture.ts'],
    { cwd: import.meta.dir.replace(/[\\/]tests$/, ''), stdout: 'pipe', stderr: 'pipe' },
  )
  const output = `${new TextDecoder().decode(result.stdout)}\n${new TextDecoder().decode(result.stderr)}`
  expect(result.exitCode, output).toBe(0)
}, 60_000)
