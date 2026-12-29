import { describe, expect, test } from 'bun:test'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'
import { OFFICIAL_CATALOG } from '../official-extensions'

describe('extensões ocultas do catálogo e a lista do Core', () => {
  test('toda extensão fora da loja está na lista das que ainda não saem do projeto', () => {
    const unlisted = OFFICIAL_CATALOG.filter((e) => e.catalogVisibility === 'unlisted').map(
      (e) => e.manifest.id,
    )
    expect(unlisted.length).toBeGreaterThan(0)
    for (const id of unlisted) expect(STUDIO_UNRELEASED_EXTENSION_IDS).toContain(id)
    // E o contrário: um id da lista que já está na loja seria um bloqueio esquecido.
    for (const id of STUDIO_UNRELEASED_EXTENSION_IDS) expect(unlisted).toContain(id)
  })
})
