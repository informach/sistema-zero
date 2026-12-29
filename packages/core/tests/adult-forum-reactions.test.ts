import { describe, expect, test } from 'bun:test'
import {
  ADULT_FORUM_REACTION_LABELS,
  ADULT_FORUM_REACTIONS,
  isAdultForumReaction,
} from '../src/creations'

describe('reações do fórum adulto (lote 5)', () => {
  test('as três chaves cabem no limite de 16 caracteres do Hub e todas têm rótulo', () => {
    expect([...ADULT_FORUM_REACTIONS]).toEqual(['ajudou', 'obrigado', 'tambem-passo'])
    for (const key of ADULT_FORUM_REACTIONS) {
      expect(key.length).toBeLessThanOrEqual(16)
      expect(ADULT_FORUM_REACTION_LABELS[key].length).toBeGreaterThan(0)
    }
    expect(ADULT_FORUM_REACTION_LABELS['tambem-passo']).toBe('Também passo por isso')
  })

  test('só as chaves curadas passam', () => {
    expect(isAdultForumReaction('ajudou')).toBe(true)
    expect(isAdultForumReaction('👍')).toBe(false)
    expect(isAdultForumReaction('Ajudou')).toBe(false)
  })
})
