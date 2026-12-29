import { describe, expect, test } from 'bun:test'
import race2d from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import hybrid3d from '../../../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import cards from '../../../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import cooperative from '../../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import race3d from '../../../../../multiplayer-sim/tests/fixtures/rules/race-3d.json'
import {
  type JavaScriptEngine,
  fixtureSource as javascriptFixtureSource,
  rulesBytesOf as javascriptRulesBytes,
} from '../../../official-extensions/multiplayer/__tests__/harness'
import {
  type PythonEngine,
  pythonFixtureSource,
  pythonRulesBytes,
  throughBlocks,
  visualSummary,
} from './__tests__/harness'

/**
 * MP-30: Código → Ponte → Blocos → Ponte com as regras REAIS da simulação, nos cinco motores
 * Python. Em cada volta o compilador da MP-08 dá os MESMOS bytes canônicos, que também são
 * os do JavaScript equivalente (MP-29): linguagem e localização não entram nas regras.
 */
const FIXTURES: readonly (readonly [string, unknown, PythonEngine, JavaScriptEngine])[] = [
  ['cooperação (corrida 2D)', race2d, 'python-pygame', 'game-2d'],
  ['cooperação (coleta)', cooperative, 'python-pgzero', 'game-2d'],
  ['turnos (cartas ocultas)', cards, 'python-turtle', 'game-2d'],
  ['turnos no Raylib 2D', cards, 'python-raylib-2d', 'game-2d'],
  ['ação competitiva (corrida 3D)', race3d, 'python-raylib-3d', 'game-3d'],
  ['híbrido (cooperação, turnos e ação)', hybrid3d, 'python-raylib-3d', 'game-3d-advanced'],
]

describe('ida e volta Python das regras reais', () => {
  for (const [name, fixture, engine, javascriptEngine] of FIXTURES) {
    test(`${name} em ${engine}`, async () => {
      // Código: a fonte escrita à mão.
      const handwritten = pythonFixtureSource(fixture)
      const expected = await pythonRulesBytes(handwritten, engine)

      // Igual ao JavaScript da MP-29 para as mesmas regras.
      expect(
        await javascriptRulesBytes(javascriptFixtureSource(fixture), javascriptEngine),
      ).toEqual(expected)

      // Blocos: a árvore volta idêntica e as declarações viram blocos Multiplayer.
      const first = await throughBlocks(handwritten, engine)
      expect(first.same).toBe(true)
      const { codecIds, opaque } = visualSummary(first.projection)
      expect(opaque).toEqual([])
      expect(codecIds).toContain('sz_py_multiplayer_configure')
      expect(codecIds.filter((id) => id === 'sz_py_multiplayer_define_action_rule').length).toBe(
        (fixture as { actions: unknown[] }).actions.length,
      )

      // Ponte: o texto renderizado compila igual, nos modos Ponte e Blocos.
      expect(await pythonRulesBytes(first.text, engine, 'bridge')).toEqual(expected)
      expect(await pythonRulesBytes(first.text, engine, 'blocks')).toEqual(expected)

      // Ponto fixo: ler o texto da Ponte e voltar pelos blocos não muda nada.
      const second = await throughBlocks(first.text, engine)
      expect(second.same).toBe(true)
      expect(second.text).toBe(first.text)
    })
  }
})
