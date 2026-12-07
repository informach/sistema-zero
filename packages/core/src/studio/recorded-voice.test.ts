import { describe, expect, test } from 'bun:test'
import {
  STUDIO_RECORDED_VOICE,
  STUDIO_RECORDED_VOICE_REFUSAL,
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
  test('código e frase próprios, uma frase só para a criança e a família', () => {
    expect(STUDIO_RECORDED_VOICE).toBe('STUDIO_RECORDED_VOICE')
    expect(STUDIO_RECORDED_VOICE_REFUSAL).toBe(
      'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
    )
  })

  test('reconhece a marca do microfone, mesmo depois de renomear a fala', () => {
    expect(
      studioProjectHasRecordedVoice({ assets: [sound('oi-gato', { capture: 'microphone' })] }),
    ).toBe(true)
  })

  test('reconhece o nome que o gravador dá, nos projetos gravados antes da marca', () => {
    for (const name of ['fala-1', 'fala-27', 'fala-999', 'Fala-3'])
      expect(studioProjectHasRecordedVoice({ assets: [sound(name)] })).toBe(true)
    expect(
      studioProjectHasRecordedVoice({
        programmingLanguage: 'python',
        assets: [sound('musica'), sound('fala-2')],
      }),
    ).toBe(true)
    expect(studioProjectHasRecordedVoice({ kind: 'pro', assets: [sound('fala-4')] })).toBe(true)
  })

  test('outros sons, imagens com o mesmo nome e nomes parecidos não contam', () => {
    for (const name of ['fala', 'fala-', 'fala-1000', 'fala-1a', 'minha-fala-1', 'falar-1'])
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
      { assets: 'fala-1' },
      { assets: [null, 7, 'fala-1', { kind: 'audio', name: 9 }] },
    ])
      expect(studioProjectHasRecordedVoice(value)).toBe(false)
  })
})
