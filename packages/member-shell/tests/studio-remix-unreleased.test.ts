import { describe, expect, test } from 'bun:test'
import { studioRemixCovered } from '../src/lib/studio-tier'

describe('remix de projeto com extensão ainda em construção', () => {
  test('nenhuma capacidade cobre, nem a que libera todas as extensões', () => {
    const everything = {
      pro: true,
      javascript: true,
      allowedExtensions: ['game-2d', 'multiplayer'],
    }
    expect(
      studioRemixCovered(everything, { pro: false, extensions: ['game-2d', 'multiplayer'] }),
    ).toBe(false)
    expect(studioRemixCovered(everything, { pro: false, extensions: ['game-2d'] })).toBe(true)
  })
})
