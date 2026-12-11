import { describe, expect, it } from 'bun:test'
import { origensDoProjeto, semOrigem } from './projectOrigin'

describe('De onde veio', () => {
  it('conta cada recurso pela origem guardada nele, na ordem fixa', () => {
    expect(
      origensDoProjeto([
        { source: 'upload', capture: 'microphone' },
        { source: 'library', libOrigin: 'molda' },
        { source: 'library', libOrigin: 'pinta' },
        { source: 'library', libOrigin: 'pinta' },
        { source: 'lesson-art' },
        { source: 'upload', license: { name: 'CC BY' } },
        { source: 'upload' },
        { source: 'library' },
      ] as never),
    ).toEqual([
      { chave: 'share.origin.pinta', count: 2 },
      { chave: 'share.origin.molda', count: 1 },
      { chave: 'share.origin.lesson', count: 1 },
      { chave: 'share.origin.library', count: 1 },
      { chave: 'share.origin.licensed', count: 1 },
      { chave: 'share.origin.upload', count: 1 },
      { chave: 'share.origin.recorded', count: 1 },
    ])
    expect(origensDoProjeto(undefined)).toEqual([])
  })

  it('ao atualizar, tira o "De onde veio" que o diálogo juntou da outra vez', () => {
    expect(semOrigem('Meu jogo.\n\nDe onde veio: x (1)', 'De onde veio:')).toBe('Meu jogo.')
    expect(semOrigem('Meu jogo.', 'De onde veio:')).toBe('Meu jogo.')
  })
})
