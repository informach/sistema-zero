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

  test('o recado do Zappy segue o que o members diz das ferramentas, nos dois sentidos', () => {
    // A criança de 9 anos numa turma Explorador TEM o Zappy (pela idade): nada a avisar.
    expect(zappyArrives(true, DEFAULT_BAND_NAMES)).toBeNull()
    // A de 5 anos numa turma Construtor NÃO tem (a idade segura): o recado diz que chega com a idade.
    expect(zappyArrives(false, DEFAULT_BAND_NAMES)).toBe(
      'O Zappy ainda não aparece nas ferramentas. Chega com a idade, na faixa Construtor (9 e 10 anos).',
    )
    // A faixa em que chega segue a política em vigor (a autoria liberou na Explorador).
    expect(zappyArrives(false, bandNamesFrom(catalog))).toBe(
      'O Zappy ainda não aparece nas ferramentas. Chega com a idade, na faixa Exploradores (7 e 8 anos).',
    )
    // Sem saber (members antigo ou leitura que falhou), a tela não afirma nada.
    expect(zappyArrives(null, DEFAULT_BAND_NAMES)).toBeNull()
  })
})
