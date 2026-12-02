import { describe, expect, test } from 'bun:test'
import {
  canonicalVimeoDomains,
  parseSafeEmbedUrl,
  parseWhitelistDomains,
  pickTranscriptTrack,
} from '../src/lib/vimeo-helpers'

describe('parseWhitelistDomains', () => {
  test('o alias www normalizado pelo Vimeo não vira um domínio excedente ou ausente', () => {
    expect(
      canonicalVimeoDomains([
        'www.sistemazero.com.br',
        'sistemazero.com.br',
        'Kids.SistemaZero.com.br',
      ]),
    ).toEqual(['kids.sistemazero.com.br', 'sistemazero.com.br'])
    expect(canonicalVimeoDomains(['outro.sistemazero.com.br'])).not.toEqual(
      canonicalVimeoDomains(['sistemazero.com.br']),
    )
  })
  test('normaliza protocolo/path/espaços e descarta vazios', () => {
    expect(
      parseWhitelistDomains('https://sistemazero.com.br/app, www.x.com , ,localhost:3000'),
    ).toEqual(['sistemazero.com.br', 'www.x.com', 'localhost:3000'])
  })

  test('CSV vazio → lista vazia', () => {
    expect(parseWhitelistDomains('')).toEqual([])
    expect(parseWhitelistDomains(' , ,')).toEqual([])
  })
})

describe('pickTranscriptTrack', () => {
  const t = (language: string, type: string, active = false) => ({ language, type, active })

  test('usa a legenda PT ativa da versão nova, mesmo com uma caption antiga antes dela', () => {
    const oldCaption = t('pt-BR', 'captions')
    const oldSubtitles = t('pt-x-autogen', 'subtitles')
    const current = t('pt-x-autogen', 'subtitles', true)

    expect(pickTranscriptTrack([oldCaption, oldSubtitles, current])).toBe(current)
    expect(pickTranscriptTrack([oldSubtitles, current])).toBe(current)
  })

  test('prefere captions entre faixas PT ativas e mantém fallback sem PT ativo', () => {
    const oldPt = t('pt', 'captions')
    const activeEn = t('en', 'captions', true)
    const activeSub = t('pt', 'subtitles', true)
    const activeCaption = t('pt-BR', 'captions', true)

    expect(pickTranscriptTrack([oldPt, activeSub, activeCaption])).toBe(activeCaption)
    expect(pickTranscriptTrack([activeEn, oldPt])).toBe(oldPt)
  })

  test('prioriza captions PT > qualquer PT > ativo > primeiro', () => {
    const ptCaption = t('pt-BR', 'captions')
    const ptSub = t('pt', 'subtitles')
    const enActive = t('en', 'captions', true)
    const first = t('es', 'subtitles')

    expect(pickTranscriptTrack([first, enActive, ptSub, ptCaption])).toBe(ptCaption)
    expect(pickTranscriptTrack([first, enActive, ptSub])).toBe(ptSub)
    expect(pickTranscriptTrack([first, enActive])).toBe(enActive)
    expect(pickTranscriptTrack([first])).toBe(first)
    expect(pickTranscriptTrack([])).toBeNull()
  })
})

describe('parseSafeEmbedUrl', () => {
  test('aceita só https', () => {
    expect(parseSafeEmbedUrl('https://player.vimeo.com/video/123?h=abc')?.host).toBe(
      'player.vimeo.com',
    )
    expect(parseSafeEmbedUrl('http://player.vimeo.com/video/123')).toBeNull()
  })

  test('rejeita esquemas executáveis e lixo', () => {
    expect(parseSafeEmbedUrl('javascript:alert(1)')).toBeNull()
    expect(parseSafeEmbedUrl('data:text/html,<script>1</script>')).toBeNull()
    expect(parseSafeEmbedUrl('não é url')).toBeNull()
    expect(parseSafeEmbedUrl('')).toBeNull()
  })
})
