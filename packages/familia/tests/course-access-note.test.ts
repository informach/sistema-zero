import { describe, expect, test } from 'bun:test'
import { courseAccessNote } from '../src/components/community/course-access-note'

describe('a nota de acesso do curso (sem a Jornada)', () => {
  test('o avulso, o presente e o acesso guardado têm frase; o resto, nenhuma', () => {
    expect(courseAccessNote('direct-purchase')).toBe('Seu curso avulso está liberado.')
    expect(courseAccessNote('gift')).toBe('Este curso foi liberado como presente.')
    expect(courseAccessNote('retained')).toContain('continua liberado')
    expect(courseAccessNote('journey')).toBeNull()
    expect(courseAccessNote(undefined)).toBeNull()
    for (const reason of ['direct-purchase', 'gift', 'retained'] as const)
      expect(courseAccessNote(reason)?.toLowerCase().includes('jornada')).toBe(false)
  })
})
