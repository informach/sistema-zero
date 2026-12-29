import { describe, expect, test } from 'bun:test'
import { parse } from '@babel/parser'
import {
  catalogOperation,
  dedentSnippet,
  lit,
  parseRuleLit,
  printRuleLit,
  type RuleLit,
} from './ruleLit'

/** Lê o primeiro argumento de `f(<valor>)` do jeito que o parser da Ponte lê. */
function read(value: string): RuleLit {
  const source = `f(${value})`
  const ast = parse(source, { sourceType: 'script' })
  const statement = ast.program.body[0] as { expression: { arguments: unknown[] } }
  return parseRuleLit(statement.expression.arguments[0], {
    snippet: (node) => {
      const { start, end } = node as { start: number; end: number }
      return dedentSnippet(source.slice(start, end))
    },
  })
}

const print = (value: RuleLit) => printRuleLit(value, '', { expression: () => 'undefined' })

describe('valor estático de regra', () => {
  test('literais, listas, objetos e builders voltam ao mesmo texto', () => {
    for (const text of [
      '"a \\"citação\\""',
      '-3',
      '-0',
      '1.5',
      'true',
      'null',
      '[]',
      '{}',
      '[1, 2, 3]',
      '{ kind: "literal", value: 3 }',
      '{ "id-com-traco": 1 }',
      'mp.rules.myPlayer()',
      'mp.rules.isConnected({ player: mp.rules.currentPlayer() })',
    ]) {
      expect(print(read(text)), text).toBe(text)
    }
  })

  test('o que não tem forma estrutural fica como código, palavra por palavra', () => {
    for (const text of [
      'TESOURO',
      '`modelo`',
      '+1',
      '-(1)',
      '{ a }',
      '{ [chave]: 1 }',
      '{ ...base }',
      '{ a: 1, a: 2 }',
      '[1, , 3]',
      '[...itens]',
      'mp.rules.inventado()',
      'mp.rules.whenStarted(() => {})',
      'mp.rules.myPlayer?.()',
      'mp.rules.setShared({}, {})',
      'mp.myPlayer()',
      '() => 1',
    ]) {
      const value = read(text)
      expect(value.t, text).toBe('code')
      expect(print(value), text).toBe(text)
    }
  })

  test('chaves e builders aninhados guardam a ordem e os argumentos posicionais', () => {
    const value = read(
      '{ when: true, id: "b", effects: [mp.rules.startRound(), mp.rules.endRound()] }',
    )
    expect(value).toEqual(
      lit.obj([
        { key: 'when', value: lit.bool(true) },
        { key: 'id', value: lit.str('b') },
        {
          key: 'effects',
          value: lit.arr([lit.call('start_round', null), lit.call('end_round', null)]),
        },
      ]),
    )
  })

  test('objetos longos quebram em linhas e são relidos iguais', () => {
    const text = read(
      '{ kind: "binary", op: "and", left: { kind: "my-turn" }, right: { kind: "literal", value: true } }',
    )
    const printed = printRuleLit(text, '  ', { expression: () => 'undefined' })
    expect(printed.split('\n').length).toBeGreaterThan(1)
    expect(read(printed)).toEqual(text)
  })

  test('aceita camelCase e snake_case e recusa nomes fora do catálogo', () => {
    expect(catalogOperation('setTeamScore')).toBe('set_team_score')
    expect(catalogOperation('set_team_score')).toBe('set_team_score')
    expect(catalogOperation('SetTeamScore')).toBeNull()
    expect(catalogOperation('configure')).toBeNull()
    expect(catalogOperation('__proto__')).toBeNull()
  })
})
