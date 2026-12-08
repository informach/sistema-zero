import { describe, expect, test } from 'bun:test'
import { cohortSectionsFreeOrder } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'

describe('ordem das partes na aula de turma', () => {
  test('ao vivo sempre livre; gravado marcado livre só depois de dado no encontro', () => {
    expect(cohortSectionsFreeOrder('live', undefined)).toBe(true)
    expect(cohortSectionsFreeOrder('recorded', undefined)).toBe(false)
    expect(cohortSectionsFreeOrder('recorded', new Set())).toBe(false)
    expect(cohortSectionsFreeOrder('recorded', new Set(['parte-2']))).toBe(true)
    expect(cohortSectionsFreeOrder(null, new Set(['parte-2']))).toBe(false)
  })
})
