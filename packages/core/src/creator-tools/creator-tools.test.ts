import { describe, expect, test } from 'bun:test'
import {
  CreatorCapabilitySetSchema,
  effectiveCapabilities,
  missingCapabilityDependencies,
  normalizeCapabilities,
} from './index'

describe('capacidades das ferramentas', () => {
  test('a soma nunca retira o que foi guardado e põe em ordem canônica', () => {
    expect(
      effectiveCapabilities({
        band: ['studio', 'molda'],
        retained: ['pro', 'studio'],
        legacyJourney: [],
      }),
    ).toEqual(['studio', 'molda', 'pro'])
  })

  test('o Pinta ganho na Jornada continua completo; o Pinta da faixa é o essencial', () => {
    expect(
      effectiveCapabilities({ band: ['studio'], retained: [], legacyJourney: ['pinta'] }),
    ).toEqual(['studio', 'pinta', 'pinta-complete'])
    expect(
      effectiveCapabilities({ band: ['studio', 'pinta'], retained: ['pinta'], legacyJourney: [] }),
    ).toEqual(['studio', 'pinta'])
  })

  test('as dependências são conferidas', () => {
    expect(missingCapabilityDependencies(['pensa'])).toEqual([
      { capability: 'pensa', requires: 'ai' },
    ])
    expect(missingCapabilityDependencies(['pinta', 'pinta-complete'])).toEqual([])
    expect(CreatorCapabilitySetSchema.safeParse(['studio', 'bridge']).success).toBe(true)
    expect(CreatorCapabilitySetSchema.safeParse(['bridge']).success).toBe(false)
    expect(CreatorCapabilitySetSchema.safeParse(['studio', 'studio']).success).toBe(false)
  })

  test('normalizar tira repetidas', () => {
    expect(normalizeCapabilities(['pro', 'studio', 'pro'])).toEqual(['studio', 'pro'])
  })
})
