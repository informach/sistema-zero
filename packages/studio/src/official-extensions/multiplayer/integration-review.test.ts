import { expect, test } from 'bun:test'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { parseJSWithDiagnostics } from '../../parsers/js'
import {
  compileScript,
  fixtureConfiguration,
  generateScript,
  parseScript,
  statementsOf,
  withComposition,
} from './__tests__/harness'

test('an ordinary object named mp with a catalogued method never installs the Multiplayer companion', () => {
  const source =
    'class Painel { myPlayer() { return 3; } }\nconst mp = new Painel();\nconsole.log(mp.myPlayer());'
  const ir = parseScript(source)
  expect(JSON.stringify(statementsOf(ir))).not.toContain('"mp:')
  expect(ir.extensions.some((extension) => extension.extensionId === 'multiplayer')).toBe(false)
  expect(generateScript(ir)).toContain('mp.myPlayer()')
})

test('a function parameter named mp does not become a Multiplayer dependency', () => {
  const ir = parseScript('function consultar(mp) { return mp.myPlayer(); }')
  expect(JSON.stringify(statementsOf(ir))).not.toContain('"mp:')
  expect(ir.extensions.some((extension) => extension.extensionId === 'multiplayer')).toBe(false)
  expect(generateScript(ir)).toContain('mp.myPlayer()')
})

test('an engine roundtrip keeps an ordinary mp binding shared between behavior sections', () => {
  const ir = parseScript(
    'class Painel { myPlayer() { return 3; } }\nlet mp = new Painel();\nfunction consultar() { return mp.myPlayer(); }',
  )
  expect(JSON.stringify(statementsOf(ir))).not.toContain('"mp:')
  const source = generateScript({ ...ir, extensions: [{ extensionId: 'game-2d' }] })
  const reopened = parseScript(source)
  expect(JSON.stringify(statementsOf(reopened))).not.toContain('"mp:')
  expect(reopened.extensions.some((extension) => extension.extensionId === 'multiplayer')).toBe(
    false,
  )
})

for (const [name, source] of [
  ['nested arrow parameter', 'function consultar() { return [1].map((mp) => mp.myPlayer()); }'],
  [
    'function-local lexical binding',
    'function consultar(valor) { const mp = valor; return mp.myPlayer(); }',
  ],
  [
    'function-local var hoisted from a block',
    'function consultar(valor) { if (valor) { var mp = valor; } return mp.myPlayer(); }',
  ],
  ['catch binding', 'try { throw 1; } catch (mp) { console.log(mp.myPlayer()); }'],
  [
    'loop binding',
    'function consultar(jogadores) { for (const mp of jogadores) { console.log(mp.myPlayer()); } }',
  ],
  ['class method parameter', 'class Painel { consultar(mp) { return mp.myPlayer(); } }'],
  ['namespace import', 'import * as mp from "biblioteca-do-aluno"; console.log(mp.myPlayer());'],
] as const) {
  test(`ordinary ${name} retains its own namespace`, () => {
    const parsed = parseJSWithDiagnostics(source)
    expect(JSON.stringify(parsed.statements)).not.toContain('"mp:')
  })
}

test('a shadowed local parameter does not disable an unrelated real API expression', () => {
  const parsed = parseJSWithDiagnostics(
    'function consultar(mp) { return mp.myPlayer(); }\nconst jogador = mp.myPlayer();',
  )
  const text = JSON.stringify(parsed.statements)
  expect(text.match(/"mp:expr"/g)).toHaveLength(1)
  expect(text).toContain('"params":["mp"]')
})

for (const comments of [
  '// __szMultiplayerNivelPrincipal',
  '// __szMultiplayerNivelPrincipal\n// __szMultiplayerNivelPrincipal_1',
]) {
  test(`a student boundary comment cannot lift a nested rule: ${comments}`, async () => {
    const source = generateScript(withComposition(parseScript('console.log("abrir");'), 'game-2d'))
    const end = '}, "__sz-project");'
    expect(source).toContain(end)
    const configure = `mp.rules.configure(${JSON.stringify(fixtureConfiguration(cooperative))});`
    const altered = `${source.replace(end, `${comments}\n${configure}\n${end}`)}\nconsole.log("fora");`
    const parsed = withComposition(parseScript(altered), 'game-2d')
    expect(statementsOf(parsed).some((statement) => statement.type === 'mp:declaration')).toBe(
      false,
    )
    expect((await compileScript(generateScript(parsed), 'game-2d')).ok).toBe(false)
  })
}
