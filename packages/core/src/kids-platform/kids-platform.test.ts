import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { kidsHomeState, kidsPlatformPresentation, kidsRankingEligible } from './index'

describe('apresentação da plataforma Kids', () => {
  test('as sete faixas têm convites de começo e retomada distintos', () => {
    for (const band of AGE_BANDS) {
      const view = kidsPlatformPresentation(band)
      expect(view.band).toBe(band)
      expect(view.startTitle.length).toBeGreaterThan(0)
      expect(view.resumeTitle).not.toBe(view.startTitle)
    }
    expect(new Set(AGE_BANDS.map((band) => kidsPlatformPresentation(band).startTitle)).size).toBe(7)
  })
  test('idade desconhecida não vira Faísca nem abre participação social', () => {
    expect(kidsPlatformPresentation(null).band).toBeNull()
    expect(kidsPlatformPresentation(null).showCommunity).toBe(false)
    expect(kidsRankingEligible(null)).toBe(false)
  })
  test('entradas iniciais são diretas e Oficinas ganha entrada a partir de Inventor', () => {
    expect(kidsPlatformPresentation('faisca').showCommunity).toBe(false)
    expect(kidsPlatformPresentation('explorador').communityLabel).toBe('Mural')
    expect(kidsPlatformPresentation('construtor').showWorkshops).toBe(false)
    expect(kidsPlatformPresentation('inventor').showWorkshops).toBe(true)
    expect(kidsPlatformPresentation('realizador').directNavigation).toBe(false)
  })
  test('atividade existente permite retomar mesmo com outra leitura indisponível', () => {
    expect(kidsHomeState(['started', 'unavailable'])).toBe('resume')
  })
  test('falha e falta de fontes não são primeira visita', () => {
    expect(kidsHomeState([])).toBe('unavailable')
    expect(kidsHomeState(['empty', 'unavailable'])).toBe('unavailable')
    expect(kidsHomeState(['complete', 'unavailable'])).toBe('unavailable')
  })
  test('começo e revisão dependem de leituras confirmadas', () => {
    expect(kidsHomeState(['empty', 'empty'])).toBe('start')
    expect(kidsHomeState(['complete', 'empty'])).toBe('review')
  })
  test('ranking só tem elegibilidade a partir de Inventor', () => {
    for (const band of ['faisca', 'explorador', 'construtor'] as const)
      expect(kidsRankingEligible(band)).toBe(false)
    for (const band of ['inventor', 'arquiteto', 'visionario', 'realizador'] as const)
      expect(kidsRankingEligible(band)).toBe(true)
  })
})
