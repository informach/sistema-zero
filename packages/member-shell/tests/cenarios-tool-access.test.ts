import { describe, expect, test } from 'bun:test'
import { familiasDasFaixas } from '@sistemazero/molda-cenarios-core/v2'
import {
  cenariosBasicToolAccess,
  cenariosToolAccessFromBands,
} from '../src/lib/cenarios-tool-access'

describe('faixas da oficina de cenários', () => {
  test('com as três faixas, nada a restringir; com algumas, a lista fechada e o que vem depois', () => {
    expect(
      cenariosToolAccessFromBands(['basic', 'intermediate', 'professional'], []),
    ).toBeUndefined()
    expect(
      cenariosToolAccessFromBands(
        ['basic'],
        [
          { when: 'Depois', bands: ['intermediate', 'basic'] },
          { when: 'Nunca', bands: [] },
        ],
      ),
    ).toEqual({
      allow: familiasDasFaixas(['basic']),
      upcoming: [{ when: 'Depois', families: familiasDasFaixas(['intermediate']) }],
    })
    expect(cenariosBasicToolAccess()).toEqual({ allow: familiasDasFaixas(['basic']), upcoming: [] })
  })

  // A tradução das ferramentas da faixa (criança e adulto) mora em `learner-tools.test.ts`.
})
