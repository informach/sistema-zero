import { describe, expect, test } from 'bun:test'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import { bandNamesFrom, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'
import { zappyArrives } from '../src/app/(app)/minha-familia/_components/child-limits'
import { childBandLine } from '../src/lib/child-band'

// A autoria renomeou a Explorador e liberou o Zappy (`ai`) já nela.
const catalog: AgeBandsCatalog = {
  bands: [
    {
      band: 'explorador',
      displayName: 'Exploradores',
      ageLabel: '7 e 8 anos',
      minAge: 7,
      maxAge: 8,
      color: '#123456',
      phrase: '',
      suggestedGrades: [],
      guideCourseId: null,
      capabilities: ['studio', 'pinta', 'molda', 'pensa', 'ai'],
    },
  ],
  areas: [],
}

describe('as faixas como a autoria editou (revisão do U2)', () => {
  test('o nome, a cor e as ferramentas vêm do catálogo; o que falta, do padrão do core', () => {
    const names = bandNamesFrom(catalog)
    expect(names.label('explorador')).toBe('Exploradores')
    expect(names.color('explorador')).toBe('#123456')
    expect(names.label('construtor')).toBe(DEFAULT_BAND_NAMES.label('construtor'))
    expect(names.firstWith('ai')).toBe('explorador')
    const line = childBandLine(
      { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
      null,
      '2026-12-07',
      names,
    )
    expect(line).toBe('Faixa Exploradores (7 e 8 anos).')
  })

  test('o recado do Zappy segue a política em vigor, não a régua fixa', () => {
    expect(zappyArrives('explorador', DEFAULT_BAND_NAMES)).toBe(
      'Na faixa Explorador o Zappy ainda não aparece nas ferramentas. Chega na faixa Construtor.',
    )
    // Com o Zappy liberado na Explorador pela autoria, nada a avisar.
    expect(zappyArrives('explorador', bandNamesFrom(catalog))).toBeNull()
    expect(zappyArrives('faisca', bandNamesFrom(catalog))).toBe(
      'Na faixa Faísca o Zappy ainda não aparece nas ferramentas. Chega na faixa Exploradores.',
    )
  })
})
