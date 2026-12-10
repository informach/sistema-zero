import { describe, expect, test } from 'bun:test'
import {
  STUDIO_RECORDED_VOICE,
  STUDIO_RECORDED_VOICE_REFUSAL,
  STUDIO_RECORDED_VOICE_TEAM_REFUSAL,
  STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
  studioProjectHasRecordedVoice,
} from './recorded-voice'

const sound = (name: string, extra: Record<string, unknown> = {}) => ({
  id: name,
  name,
  kind: 'audio',
  source: 'upload',
  dataUrl: 'data:audio/webm;base64,AAAA',
  ...extra,
})

describe('fala gravada pela criança', () => {
  test('código próprio e uma frase para quem publica, outra para quem vê e outra para a equipe', () => {
    expect(STUDIO_RECORDED_VOICE).toBe('STUDIO_RECORDED_VOICE')
    expect(STUDIO_RECORDED_VOICE_REFUSAL).toBe(
      'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
    )
    expect(STUDIO_RECORDED_VOICE_VIEWER_REFUSAL).toBe('Este jogo não pode ser aberto aqui.')
    // Quem só vê o jogo nunca lê "a sua voz".
    expect(STUDIO_RECORDED_VOICE_VIEWER_REFUSAL).not.toContain('voz')
    expect(STUDIO_RECORDED_VOICE_TEAM_REFUSAL).toContain('modelo, exemplo ou desafio')
  })

  test('reconhece a marca do microfone, com qualquer nome e em qualquer linguagem', () => {
    for (const project of [
      { assets: [sound('fala-1', { capture: 'microphone' })] },
      { assets: [sound('musica'), sound('oi-gato', { capture: 'microphone' })] },
      { programmingLanguage: 'python', assets: [sound('voz', { capture: 'microphone' })] },
      { kind: 'pro', assets: [sound('voz', { capture: 'microphone' })] },
    ])
      expect(studioProjectHasRecordedVoice(project)).toBe(true)
  })

  test('o nome sozinho não conta: o som `fala-1` enviado do computador é um som qualquer', () => {
    for (const name of ['fala-1', 'fala-27', 'Fala-3', 'musica'])
      expect(studioProjectHasRecordedVoice({ assets: [sound(name)] })).toBe(false)
    expect(
      studioProjectHasRecordedVoice({
        assets: [{ ...sound('fala-1'), kind: 'image', capture: 'microphone' }],
      }),
    ).toBe(false)
    expect(studioProjectHasRecordedVoice({ assets: [sound('pulo', { capture: 'upload' })] })).toBe(
      false,
    )
    expect(studioProjectHasRecordedVoice({ assets: [] })).toBe(false)
  })

  test('formato inválido conta como "não tem"', () => {
    for (const value of [
      null,
      undefined,
      'fala-1',
      42,
      {},
      { assets: 'microphone' },
      { assets: [null, 7, 'microphone', { kind: 'audio', capture: 9 }] },
    ])
      expect(studioProjectHasRecordedVoice(value)).toBe(false)
  })
})
