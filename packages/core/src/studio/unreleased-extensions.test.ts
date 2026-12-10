import { describe, expect, test } from 'bun:test'
import {
  STUDIO_UNRELEASED_EXTENSION_IDS,
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from './unreleased-extensions'

describe('extensões ainda em construção', () => {
  test('o Multiplayer está na lista (a Cena Viva saiu no C7b-a), que não muda em tempo de execução', () => {
    expect(STUDIO_UNRELEASED_EXTENSION_IDS).toEqual(['multiplayer'])
    expect(
      studioProjectUsesUnreleasedExtension({ installedExtensions: [{ id: 'cena-viva' }] }),
    ).toBe(false)
    expect(Object.isFrozen(STUDIO_UNRELEASED_EXTENSION_IDS)).toBe(true)
    expect(STUDIO_UNRELEASED_EXTENSION_REFUSAL).toContain('preservado')
  })

  test('reconhece o projeto que declara a extensão, em qualquer linguagem', () => {
    const multiplayer = { id: 'multiplayer', version: '1.0.0', installedAt: 1 }
    const game2d = { id: 'game-2d', version: '2.1.0', installedAt: 1 }
    expect(
      studioProjectUsesUnreleasedExtension({ installedExtensions: [game2d, multiplayer] }),
    ).toBe(true)
    expect(
      studioProjectUsesUnreleasedExtension({
        programmingLanguage: 'python',
        installedExtensions: [multiplayer],
      }),
    ).toBe(true)
    expect(
      studioProjectUsesUnreleasedExtension({ kind: 'pro', installedExtensions: [multiplayer] }),
    ).toBe(true)
    expect(studioProjectUsesUnreleasedExtension({ installedExtensions: [game2d] })).toBe(false)
    expect(studioProjectUsesUnreleasedExtension({ installedExtensions: [] })).toBe(false)
  })

  test('formato inválido conta como "não usa"', () => {
    for (const value of [
      null,
      undefined,
      'multiplayer',
      42,
      {},
      { installedExtensions: 'multiplayer' },
      { installedExtensions: [null, 7, 'multiplayer', { id: 9 }] },
    ])
      expect(studioProjectUsesUnreleasedExtension(value)).toBe(false)
  })
})
