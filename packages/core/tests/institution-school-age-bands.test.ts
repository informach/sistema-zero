import { describe, expect, test } from 'bun:test'
import {
  allowedSchoolClassAgeBands,
  INSTITUTION_GRADES,
  isAllowedSchoolClassAgeBand,
  SCHOOL_CLASS_AGE_BANDS,
  suggestedSchoolClassAgeBand,
} from '../src/institutions'

/**
 * Proteção do menor (decisão de 07/12/2026): a escola marca a turma até UMA faixa acima da
 * sugerida pelo ano escolar (a sugerida, qualquer uma abaixo ou a imediatamente acima).
 */
describe('as faixas que cabem na turma de cada ano escolar', () => {
  test('a sugerida, as de baixo e só a logo acima', () => {
    expect(allowedSchoolClassAgeBands('ef1')).toEqual(['faisca', 'explorador'])
    expect(allowedSchoolClassAgeBands('ef2')).toEqual(['faisca', 'explorador', 'construtor'])
    expect(allowedSchoolClassAgeBands('ef3')).toEqual(['faisca', 'explorador', 'construtor'])
    expect(allowedSchoolClassAgeBands('ef5')).toEqual([
      'faisca',
      'explorador',
      'construtor',
      'inventor',
    ])
    expect(allowedSchoolClassAgeBands('ef9')).toEqual([
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
    ])
    // O ensino médio já é a última faixa de turma: todas cabem (o Realizador não existe em turma).
    for (const grade of ['em1', 'em2', 'em3'] as const)
      expect(allowedSchoolClassAgeBands(grade)).toEqual(SCHOOL_CLASS_AGE_BANDS)
  })

  test('nunca duas ou mais acima da sugerida, em todo ano escolar', () => {
    for (const grade of INSTITUTION_GRADES) {
      const suggested = SCHOOL_CLASS_AGE_BANDS.indexOf(suggestedSchoolClassAgeBand(grade))
      for (const [index, band] of SCHOOL_CLASS_AGE_BANDS.entries())
        expect(isAllowedSchoolClassAgeBand(grade, band)).toBe(index <= suggested + 1)
      expect(isAllowedSchoolClassAgeBand(grade, suggestedSchoolClassAgeBand(grade))).toBe(true)
    }
    // O caso da revisão: uma turma do 1º ano (crianças de 5 e 6 anos) não vira Construtor.
    expect(isAllowedSchoolClassAgeBand('ef1', 'construtor')).toBe(false)
    expect(isAllowedSchoolClassAgeBand('ef3', 'inventor')).toBe(false)
  })
})
