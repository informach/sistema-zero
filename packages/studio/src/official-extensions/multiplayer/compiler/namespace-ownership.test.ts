import { expect, test } from 'bun:test'
import cooperative from '../../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import {
  compilePython,
  pythonFixtureSource,
} from '../../../python/extensions/multiplayer/__tests__/harness'

const rules = pythonFixtureSource(cooperative)
for (const [label, local] of [
  [
    'own method',
    'class Biblioteca:\n    def import_module(self, nome):\n        return nome\nbiblioteca = Biblioteca()\nbiblioteca.import_module("sz")',
  ],
  ['own function', 'def import_module(nome):\n    return nome\nimport_module("sz")'],
  ['shadowed import builtin', 'def __import__(nome):\n    return nome\n__import__("sz")'],
  ['shadowed imported module', 'import builtins as b\ndef consultar(b):\n    return b.sz'],
] as const)
  test(label, async () => {
    expect((await compilePython(`${rules}\n${local}\n`, 'python-pygame')).ok).toBe(true)
  })
for (const [label, imported] of [
  [
    'importlib function alias',
    'from importlib import import_module as carregar\nr = carregar("sz")',
  ],
  ['builtins function alias', 'from builtins import __import__ as carregar\nr = carregar("sz")'],
] as const)
  test(label, async () => {
    expect((await compilePython(`${rules}\n${imported}\n`, 'python-pygame')).ok).toBe(false)
  })
