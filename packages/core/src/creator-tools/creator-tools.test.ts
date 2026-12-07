import { describe, expect, test } from 'bun:test'
import {
  CreatorCapabilitySetSchema,
  missingCapabilityDependencies,
  normalizeCapabilities,
  unionWithEarned,
} from './index'

describe('capacidades das ferramentas', () => {
  test('a soma nunca retira o que foi ganho e põe em ordem canônica', () => {
    expect(unionWithEarned(['studio', 'molda'], ['pro', 'studio'])).toEqual([
      'studio',
      'molda',
      'pro',
    ])
  })

  test('o Pinta ganho na Jornada continua completo', () => {
    expect(unionWithEarned(['studio'], ['pinta'])).toEqual(['studio', 'pinta', 'pinta-complete'])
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
