import { describe, expect, test } from 'bun:test'
import race2d from '../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import hybrid3d from '../../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import cards from '../../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import race3d from '../../../../multiplayer-sim/tests/fixtures/rules/race-3d.json'
import {
  blockTypesIn,
  fixtureSource,
  generateScript,
  irThroughBlocks,
  type JavaScriptEngine,
  parseScript,
  rulesBytesOf,
  statementsOf,
  withComposition,
  workspaceStateOf,
} from './__tests__/harness'

/**
 * MP-29: Código → Ponte → Blocos → Ponte → Código com as regras REAIS da simulação
 * (`multiplayer-sim/tests/fixtures`), nos três modos de jogo e no híbrido. Em cada volta o
 * compilador de servidor da MP-08 precisa produzir os MESMOS bytes canônicos.
 */
const FIXTURES: readonly (readonly [string, unknown, JavaScriptEngine])[] = [
  ['cooperação (corrida 2D)', race2d, 'game-2d'],
  ['cooperação (coleta)', cooperative, 'game-2d-advanced'],
  ['turnos (cartas ocultas)', cards, 'game-2d'],
  ['ação competitiva (corrida 3D)', race3d, 'game-3d'],
  ['híbrido (cooperação, turnos e ação)', hybrid3d, 'game-3d-advanced'],
  ['híbrido no Mundo 3D com mapa publicado', hybrid3d, 'world-3d'],
]

describe('ida e volta das regras reais', () => {
  for (const [name, fixture, engine] of FIXTURES) {
    test(`${name}: Código, Ponte e Blocos produzem as mesmas regras`, async () => {
      const handwritten = fixtureSource(fixture)
      const expected = await rulesBytesOf(handwritten, engine)

      // Código → Ponte: nada vira código avançado nem se perde.
      const parsed = withComposition(parseScript(handwritten), engine)
      const statements = statementsOf(parsed)
      expect(statements.every((statement) => statement.type === 'mp:declaration')).toBe(true)
      const bridge = generateScript(parsed)
      expect(await rulesBytesOf(bridge, engine)).toEqual(expected)

      // Ponte → Blocos → Ponte: a mesma IR e o mesmo texto.
      const state = workspaceStateOf(parsed)
      const types = blockTypesIn(state)
      expect(types).toContain('multiplayer_configure')
      expect(types.filter((type) => type === 'multiplayer_define_action_rule').length).toBe(
        (fixture as { actions: unknown[] }).actions.length,
      )
      expect(types).not.toContain('multiplayer_code')
      const throughBlocks = irThroughBlocks(parsed, engine)
      expect(statementsOf(throughBlocks)).toEqual(statements)
      const fromBlocks = generateScript(throughBlocks)
      expect(fromBlocks).toBe(bridge)
      expect(await rulesBytesOf(fromBlocks, engine, 'blocks')).toEqual(expected)

      // A Ponte é ponto fixo: gerar → ler → gerar não muda nada.
      expect(generateScript(withComposition(parseScript(fromBlocks), engine))).toBe(fromBlocks)
    })
  }
})
