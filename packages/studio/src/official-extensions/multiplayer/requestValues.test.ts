import { expect, test } from 'bun:test'
import { hasBlockingParseDiagnostics, parseProjectFilesFromParts } from '../../parsers/project'
import { generateScript, parseScript, withComposition } from './__tests__/harness'

for (const [source, preserved] of [
  ["function pedir() { return mp.requestAction('go', []); }", "return mp.requestAction('go', []);"],
  [
    'function pedir(nome) { return mp.requestAction(nome, []); }',
    'return mp.requestAction(nome, []);',
  ],
  ["function passar() { return mp.submitTurn('pass', []); }", "return mp.submitTurn('pass', []);"],
  ["var pedido = mp.requestAction('go', []);", "var pedido = mp.requestAction('go', []);"],
] as const)
  test(`a request used as a value stays advanced code without inventing an undeclared mp: ${source}`, () => {
    const ir = withComposition(parseScript(source), 'game-2d')
    expect(generateScript(ir)).toContain(preserved)
  })

test('a shadowed mp remains a normal object and an unknown free method keeps its diagnostic', () => {
  const shadowed = parseProjectFilesFromParts({
    html: [],
    cssSource: '',
    jsSource: "function pedir(mp) { return mp.requestAction('go', []); }",
  })
  expect(hasBlockingParseDiagnostics(shadowed.diagnostics)).toBe(false)
  const unknown = parseProjectFilesFromParts({
    html: [],
    cssSource: '',
    jsSource: 'function pedir() { return mp.other(); }',
  })
  expect(
    unknown.diagnostics.some((d) => d.kind === 'semanticError' && d.message.includes('“mp”')),
  ).toBe(true)
})
