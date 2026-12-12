import { describe, expect, test } from 'bun:test'
import { KidsPlatformPreferencePatchSchema, readKidsPlatformPreferences } from './preferences'

describe('preferências independentes da plataforma', () => {
  test('ausência, formato inválido e versão futura não são defaults persistidos', () => {
    for (const value of [
      null,
      {},
      { version: 2, platform: { version: 1 } },
      { version: 1, platform: { version: 2 } },
    ])
      expect(readKidsPlatformPreferences(value)).toBeUndefined()
  })
  test('projeta o namespace conhecido sem reinterpretar ferramentas e preserva o objeto recebido', () => {
    const value = {
      version: 1,
      tools: { studio: { custom: true } },
      platform: { version: 1, ranking: false, future: 'keep' },
    }
    const original = structuredClone(value)
    expect(readKidsPlatformPreferences(value)).toEqual({ version: 1, ranking: false })
    expect(value).toEqual(original)
  })
  test('recusa identidade, permissões, versão futura e mistura com patch de editor', () => {
    for (const value of [
      { platform: { version: 1, profileId: 'other' } },
      { platform: { version: 1, ageBand: 'realizador' } },
      { platform: { version: 1, capabilities: ['ai'] } },
      { platform: { version: 2 } },
      { platform: { version: 1 }, tool: 'studio' },
    ])
      expect(KidsPlatformPreferencePatchSchema.safeParse(value).success).toBe(false)
    expect(KidsPlatformPreferencePatchSchema.parse({ platform: null })).toEqual({ platform: null })
  })
  test('guarda o "já escrevi código" e as formas de receber ajuda do Inventor', () => {
    const platform = {
      version: 1 as const,
      priorBlocks: true,
      priorCode: true,
      helpExampleFirst: true,
      helpSpoken: false,
      helpPrivate: true,
      projectTheme: 'fundo-do-mar' as const,
    }
    expect(KidsPlatformPreferencePatchSchema.parse({ platform })).toEqual({ platform })
    expect(
      KidsPlatformPreferencePatchSchema.safeParse({ platform: { version: 1, projectTheme: 'lua' } })
        .success,
    ).toBe(false)
    expect(
      KidsPlatformPreferencePatchSchema.safeParse({ platform: { version: 1, helpPrivate: 'sim' } })
        .success,
    ).toBe(false)
  })
  test('guarda a resposta "já montou blocos?" e só aceita sim ou não', () => {
    expect(
      KidsPlatformPreferencePatchSchema.parse({ platform: { version: 1, priorBlocks: true } }),
    ).toEqual({ platform: { version: 1, priorBlocks: true } })
    expect(
      KidsPlatformPreferencePatchSchema.safeParse({ platform: { version: 1, priorBlocks: 'sim' } })
        .success,
    ).toBe(false)
  })
})
