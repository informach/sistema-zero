import { describe, expect, test } from 'bun:test'
import { apoiosDeUso, apoiosParaFerramenta } from './apoios'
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

describe('apoios de uso: um menu só para a plataforma e as ferramentas (12/12/2026)', () => {
  test('as palavras e o ouvir são guardados no namespace da plataforma, junto dos outros', () => {
    const platform = {
      version: 1 as const,
      largeControls: true,
      reducedMotion: false,
      words: false,
      listen: true,
    }
    expect(KidsPlatformPreferencePatchSchema.parse({ platform })).toEqual({ platform })
    expect(readKidsPlatformPreferences({ version: 1, tools: {}, platform })).toEqual(platform)
    // O que já estava gravado antes (sem os dois campos novos) continua lido igual.
    expect(
      readKidsPlatformPreferences({ version: 1, platform: { version: 1, largeControls: true } }),
    ).toEqual({ version: 1, largeControls: true })
  })

  test('o perfil vence a preferência antiga da ferramenta, que vence o padrão da faixa', () => {
    expect(apoiosDeUso(undefined, 'construtor')).toEqual({
      largeControls: false,
      reducedMotion: false,
      words: true,
      listen: false,
    })
    // O Ouvir já vem ligado na Faísca e no Explorador.
    expect(apoiosDeUso(undefined, 'faisca').listen).toBe(true)
    expect(apoiosDeUso(undefined, 'explorador').listen).toBe(true)
    expect(apoiosDeUso(undefined, null).listen).toBe(false)
    const legado = { reducedMotion: true, narration: false, words: false }
    expect(apoiosDeUso(undefined, 'faisca', legado)).toEqual({
      largeControls: false,
      reducedMotion: true,
      words: false,
      listen: false,
    })
    expect(
      apoiosDeUso({ version: 1, reducedMotion: false, listen: true }, 'inventor', legado),
    ).toEqual({ largeControls: false, reducedMotion: false, words: false, listen: true })
  })

  test('para as ferramentas, Botões maiores desligado não diminui o tamanho de base da faixa', () => {
    const base = apoiosDeUso(undefined, 'faisca')
    expect(apoiosParaFerramenta(base)).toEqual({
      words: true,
      reducedMotion: false,
      narration: true,
    })
    expect(apoiosParaFerramenta({ ...base, largeControls: true }).largeControls).toBe(true)
  })
})
