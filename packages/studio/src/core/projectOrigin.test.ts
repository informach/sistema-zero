import { describe, expect, it } from 'bun:test'
import {
  FRASES_DA_ORIGEM,
  ORIGEM_NADA_DE_FORA,
  ORIGEM_PREFIXO,
} from '@sistemazero/core/mural/origem'
import { INVENTOR_COPY } from '../components/inventor/inventorCopy'
import { ptBR } from './i18n/shared/pt-BR'
import {
  juntarTestei,
  origemParaOPost,
  origensDoProjeto,
  semOrigem,
  separarTestei,
} from './projectOrigin'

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

  it('vira o dado do post com o tipo de cada chave, e a lista vazia continua vazia', () => {
    expect(
      origemParaOPost([
        { chave: 'share.origin.pinta', count: 2 },
        { chave: 'share.origin.recorded', count: 1 },
      ]),
    ).toEqual([
      { tipo: 'pinta', quantidade: 2 },
      { tipo: 'recorded', quantidade: 1 },
    ])
    expect(origemParaOPost([])).toEqual([])
  })

  it('o Mural mostra as mesmas frases do diálogo de publicar', () => {
    for (const [tipo, frase] of Object.entries(FRASES_DA_ORIGEM))
      expect(frase(3)).toBe(
        // Os blocos do Zappy são só do Inventor: o texto mora fora do dicionário comum.
        tipo === 'zappy'
          ? INVENTOR_COPY.mural.zappy(3)
          : String(ptBR[`share.origin.${tipo}`]).replace('{count}', '3'),
      )
    expect(ptBR['share.origin.prefix']).toBe(ORIGEM_PREFIXO)
    expect(ptBR['share.origin.none']).toBe(ORIGEM_NADA_DE_FORA)
  })
})

describe('o "testei" do Inventor no texto do post', () => {
  it('junta numa linha só quando há texto e separa de volta', () => {
    expect(juntarTestei('Setas para andar.', '')).toBe('Setas para andar.')
    const junto = juntarTestei(' Setas para andar. ', ' Testei a velocidade 6. ')
    expect(junto).toBe('Setas para andar.\nTestei: Testei a velocidade 6.')
    expect(separarTestei(junto)).toEqual({
      comoJogar: 'Setas para andar.',
      testei: 'Testei a velocidade 6.',
    })
    expect(separarTestei('Só o como jogar.')).toEqual({ comoJogar: 'Só o como jogar.', testei: '' })
  })
})
