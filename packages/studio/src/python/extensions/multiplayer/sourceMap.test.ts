import { describe, expect, test } from 'bun:test'
import cooperative from '../../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { compileMultiplayerProject } from '../../../official-extensions/multiplayer/compiler'
import { descriptor, pythonDocument, pythonFixtureSource, pythonParser } from './__tests__/harness'

/**
 * O mapa de fonte Python do compilador (MP-08), com o CPython real. Cada entrada aponta para o
 * arquivo certo e recorta EXATAMENTE a chamada escrita. As posições são UTF-16, como as do editor:
 * o emoji ocupa duas e o "ã" uma, mas no Python cada um é um caractere e em UTF-8 são 4 e 2 bytes.
 */
const PREFIX = 'legenda = "🧩 não"\n'
const SHARED =
  'sz.rules.define_shared(id="placar", scope="public", valueType={"kind": "number", "minimum": 0, "maximum": 9}, initialValue=0)'
const OBJECTIVE = 'sz.rules.define_objective(id="extra", target=3, initialProgress=0)'
const BUILDER = 'sz.rules.set_shared(fieldId="placar", value={"kind": "literal", "value": 1})'
const ACTION = `sz.rules.action(id="marcar", trigger="input", allowedRoles=["player"], phaseIds=[], arguments=[], when={"kind": "literal", "value": True}, effects=[${BUILDER}])`
const LOCAL = 'sz.request_action("marcar", [])'
const [CONFIGURE, COLLECT] = pythonFixtureSource(cooperative).split('\n') as [string, string]

function compileFiles(files: Record<string, string>) {
  return compileMultiplayerProject(
    {
      project: { ...pythonDocument('', 'python-pgzero', 'bridge'), files },
      descriptor: descriptor('python-pgzero'),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    { pythonParser },
  )
}

describe('mapa de fonte Python', () => {
  test('cada entrada recorta a chamada exata, no arquivo certo', async () => {
    const files: Record<string, string> = {
      'main.py': `${PREFIX}${CONFIGURE}\n${COLLECT}\n${SHARED}\ndef apertar():\n    ${LOCAL}\n`,
      'regras.py': `${PREFIX}${OBJECTIVE}\n${ACTION}\n`,
    }
    const result = await compileFiles(files)
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    const entries = result.sourceMap.map((entry) => ({
      path: entry.path,
      blockId: entry.blockId,
      rulePath: entry.rulePath,
      code: files[entry.path]!.slice(entry.start, entry.end),
    }))
    const expected = [
      { path: 'main.py', blockId: null, rulePath: '$', code: CONFIGURE },
      {
        path: 'main.py',
        blockId: 'multiplayer_define_action_rule',
        rulePath: '$.actions[0]',
        code: COLLECT,
      },
      {
        path: 'main.py',
        blockId: 'multiplayer_define_shared',
        rulePath: '$.globals[0]',
        code: SHARED,
      },
      {
        path: 'main.py',
        blockId: 'multiplayer_request_action',
        rulePath: null,
        code: LOCAL,
      },
      {
        path: 'regras.py',
        blockId: 'multiplayer_define_objective',
        rulePath: '$.objectives[1]',
        code: OBJECTIVE,
      },
      {
        path: 'regras.py',
        blockId: 'multiplayer_define_action_rule',
        rulePath: '$.actions[1]',
        code: ACTION,
      },
      {
        path: 'regras.py',
        blockId: 'multiplayer_set_shared',
        rulePath: null,
        code: BUILDER,
      },
    ] as const
    for (const entry of expected) expect(entries).toContainEqual(entry)
    expect(entries).toHaveLength(expected.length)
    // Os caminhos apontam para as regras compiladas, não só para uma posição parecida.
    expect(result.rules.actions[1]?.id).toBe('marcar')
    expect(result.rules.globals[0]?.id).toBe('placar')
    expect(result.rules.objectives[1]?.id).toBe('extra')
  })

  for (const [label, files] of [
    [
      'com a configuração antes',
      { 'main.py': `${PREFIX}${CONFIGURE}\n`, 'regras.py': `${PREFIX}@REGRA@\n` },
    ],
    [
      'com a configuração depois',
      { 'main.py': `${PREFIX}@REGRA@\n`, 'regras.py': `${PREFIX}${CONFIGURE}\n` },
    ],
  ] as const) {
    test(`um erro de regra aponta para a chamada certa, ${label}`, async () => {
      const broken = OBJECTIVE.replace('target=3', 'target=-1')
      const sources = Object.fromEntries(
        Object.entries(files).map(([path, text]) => [path, text.replace('@REGRA@', broken)]),
      )
      const result = await compileFiles(sources)
      if (result.ok) throw new Error('O objetivo inválido foi aceito.')
      const location = result.diagnostics[0]?.location
      if (!location) throw new Error(JSON.stringify(result.diagnostics))
      expect(sources[location.path]!.slice(location.start, location.end)).toBe(broken)
    })
  }
})
