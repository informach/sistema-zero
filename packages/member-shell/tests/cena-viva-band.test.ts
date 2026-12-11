import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import {
  cenaVivaEditorSetup,
  cenaVivaModeForBand,
  projectUsesCenaViva,
} from '../src/lib/cena-viva-band'

describe('a Cena Viva na faixa (C7b-a)', () => {
  test('só a Faísca e a Explorador têm o jeito da Cena Viva', () => {
    expect(AGE_BANDS.map((band) => [band, cenaVivaModeForBand(band)])).toEqual([
      ['faisca', 'faisca'],
      ['explorador', 'explorador'],
      ['construtor', null],
      ['inventor', null],
      ['arquiteto', null],
      ['visionario', null],
      ['realizador', null],
    ])
    expect(cenaVivaModeForBand(null)).toBeNull()
    expect(cenaVivaModeForBand(undefined)).toBeNull()
  })

  test('reconhece o projeto da Cena Viva sem confiar no formato', () => {
    expect(
      projectUsesCenaViva({ installedExtensions: [{ id: 'game-2d' }, { id: 'cena-viva' }] }),
    ).toBe(true)
    for (const value of [
      null,
      'cena-viva',
      {},
      { installedExtensions: 'cena-viva' },
      { installedExtensions: [null, 'cena-viva', { id: 7 }, { id: 'game-2d' }] },
    ])
      expect(projectUsesCenaViva(value)).toBe(false)
  })

  test('a Faísca só fica no jeito dela (e só em Blocos) num projeto da Cena Viva', () => {
    const cena = { installedExtensions: [{ id: 'cena-viva' }] }
    const other = { installedExtensions: [{ id: 'game-2d' }] }
    expect(cenaVivaEditorSetup('faisca', cena)).toEqual({
      faisca: true,
      blockWords: false,
      explorador: false,
      blocksOnly: true,
    })
    expect(cenaVivaEditorSetup('faisca', other)).toEqual({
      faisca: false,
      blockWords: false,
      explorador: false,
      blocksOnly: false,
    })
    expect(cenaVivaEditorSetup('explorador', cena)).toEqual({
      faisca: false,
      blockWords: true,
      explorador: true,
      blocksOnly: false,
    })
    // O jeito do Explorador (gavetas com nome) só num projeto da Cena Viva; as palavras ficam.
    expect(cenaVivaEditorSetup('explorador', other)).toEqual({
      faisca: false,
      blockWords: true,
      explorador: false,
      blocksOnly: false,
    })
    expect(cenaVivaEditorSetup(undefined, cena)).toEqual({
      faisca: false,
      blockWords: false,
      explorador: false,
      blocksOnly: false,
    })
  })
})
