/**
 * O Prever do Construtor (`prever.ts`) e as réguas puras da tela (`construtor.ts`): a pergunta
 * antes de girar ⅛, espelhar e crescer, a resposta certa que conta os giros de antes, a fala do
 * Zappy depois, e o que a ferramenta confere sozinha.
 */
import { describe, expect, test } from 'bun:test'
import { COPY } from '../../../core/copy'
import { createVectorSpriteAsset, type VectorSpriteAsset } from '../../../core/project'
import type { VectorShape } from '../../../vector/model'
import { DEFAULT_STYLE, makeRect } from '../../../vector/shapes'
import {
  animacaoVoltaAoComeco,
  guardarCorDoProjeto,
  planoComPartes,
  proximaEtapa,
  versaoDeHoje,
} from './construtor'
import {
  type ContextoDoPrever,
  espelharOrientacao,
  falaDepois,
  girarOrientacao,
  ladoDe,
  ORIENTACAO_INICIAL,
  preverAcao,
} from './prever'

const P = COPY.construtor.prever

function ctx(extra: Partial<ContextoDoPrever> = {}): ContextoDoPrever {
  return {
    alvo: { tipo: 'tudo' },
    orientacao: ORIENTACAO_INICIAL,
    caixa: { x: 200, y: 100, width: 80, height: 120 },
    folha: { width: 480, height: 360 },
    ...extra,
  }
}

describe('a orientação do escolhido', () => {
  test('⅛ para a direita leva a parte de cima para a direita; dois para o lado', () => {
    const um = girarOrientacao(ORIENTACAO_INICIAL, 45)
    expect(ladoDe(um.cima)).toBe('direita')
    const quatro = girarOrientacao(girarOrientacao(um, 45), 90)
    // Quatro oitavos: de cabeça para baixo, a parte de cima volta ao meio.
    expect(ladoDe(quatro.cima)).toBe('meio')
  })

  test('espelhar troca a frente de lado; de ponta não', () => {
    expect(ladoDe(espelharOrientacao(ORIENTACAO_INICIAL, 'h').frente)).toBe('esquerda')
    expect(ladoDe(espelharOrientacao(ORIENTACAO_INICIAL, 'v').frente)).toBe('direita')
  })
})

describe('a pergunta antes de mudar', () => {
  test('girar ⅛: três respostas, e a certa conta os giros de antes', () => {
    const p = preverAcao('girarDir', ctx())
    expect(p?.pergunta).toBe(P.perguntaGirar(null))
    expect(p?.opcoes.map((o) => o.id)).toEqual(['direita', 'esquerda', 'meio'])
    expect(p?.certo).toBe('direita')
    expect(preverAcao('girarEsq', ctx())?.certo).toBe('esquerda')
    // Já girado ⅛ para a esquerda: mais um ⅛ para a direita volta a parte de cima ao meio.
    const girado = girarOrientacao(ORIENTACAO_INICIAL, -45)
    expect(preverAcao('girarDir', ctx({ orientacao: girado }))?.certo).toBe('meio')
  })

  test('espelhar o todo: a frente vai para o outro lado; numa camada, o todo não vira', () => {
    const todo = preverAcao('espelhar', ctx())
    expect(todo?.pergunta).toBe(P.perguntaEspelhar('direita'))
    expect(todo?.certo).toBe('esquerda')
    const camada = preverAcao('espelhar', ctx({ alvo: { tipo: 'camada', nome: 'Braço' } }))
    expect(camada?.pergunta).toBe(P.perguntaEspelharCamada('Braço'))
    expect(camada?.certo).toBe('mesmo')
  })

  test('maior: cabe ou passa da folha, pela caixa crescida em volta do centro', () => {
    expect(preverAcao('maior', ctx())?.certo).toBe('cabe')
    const grande = ctx({ caixa: { x: 20, y: 20, width: 440, height: 300 } })
    expect(preverAcao('maior', grande)?.certo).toBe('passa')
  })
})

describe('a fala do Zappy depois', () => {
  const p = preverAcao('girarDir', ctx())
  if (!p) throw new Error('sem pergunta')
  test('acertou, errou ou pulou', () => {
    expect(falaDepois(p, 'direita')).toBe(`${P.previuCerto} ${P.explicaGirar('direita')}`)
    expect(falaDepois(p, 'esquerda')).toBe(
      `${P.voceDisse('mais para a esquerda')} ${P.explicaGirar('direita')} ${P.porQue}`,
    )
    expect(falaDepois(p, null)).toBe(`${P.explicaGirar('direita')} ${P.proximaVez}`)
  })
})

describe('as réguas da tela', () => {
  function quadro(x: number): VectorShape[] {
    return [{ ...makeRect({ x, y: 10 }, { x: x + 10, y: 20 }, DEFAULT_STYLE), id: `r${x}` }]
  }
  function personagem(frames: VectorShape[][]): VectorSpriteAsset {
    const asset = createVectorSpriteAsset({ name: 'heroi', frameSize: 64 })
    const [base] = asset.animations
    if (!base) throw new Error('sem animação')
    return { ...asset, animations: [{ ...base, frames }] }
  }

  test('a animação volta ao começo: o último perto do primeiro; um quadro só passa', () => {
    expect(animacaoVoltaAoComeco(personagem([quadro(10), quadro(30), quadro(12)]))).toBe(true)
    expect(animacaoVoltaAoComeco(personagem([quadro(0), quadro(40)]))).toBe(false)
    expect(animacaoVoltaAoComeco(personagem([quadro(0)]))).toBe(true)
  })

  test('versão de hoje, cores do projeto e o plano', () => {
    const agora = new Date(2026, 11, 17, 15, 0).getTime()
    const ontem = new Date(2026, 11, 16, 15, 0).getTime()
    const versao = (createdAt: number) => ({
      id: 'v',
      name: 'v',
      createdAt,
      snapshot: { kind: 'vector-background' as const, width: 1, height: 1, shapes: [] },
    })
    expect(versaoDeHoje([versao(ontem)], agora)).toBe(false)
    expect(versaoDeHoje([versao(ontem), versao(agora)], agora)).toBe(true)
    expect(guardarCorDoProjeto(['#111111'], '#1B5CF3')).toEqual(['#111111', '#1b5cf3'])
    expect(
      guardarCorDoProjeto(
        ['#a', '#b', '#c', '#d'].map((c) => c.padEnd(7, '0')),
        '#ffffff',
      ),
    ).toHaveLength(4)
    expect(
      planoComPartes(
        [{ id: 'heroi', nome: 'velho', etapa: 2 }],
        [
          { id: 'heroi', name: 'Herói' },
          { id: 'fundo', name: 'Fundo' },
        ],
      ),
    ).toEqual([
      { id: 'heroi', nome: 'Herói', etapa: 2 },
      { id: 'fundo', nome: 'Fundo', etapa: 0 },
    ])
    expect(proximaEtapa(2)).toBe(0)
  })
})
