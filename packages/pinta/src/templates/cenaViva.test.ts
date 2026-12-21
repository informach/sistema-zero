import { describe, expect, test } from 'bun:test'
import { cenaReadyArtById } from '@sistemazero/core/cena-art'
import { sanitizePintaAsset } from '../core/project'
import { parsePathD, shapeBounds } from '../vector/geometry'
import { sanitizeVectorShape, type VectorShape } from '../vector/model'
import {
  CENA_VIVA_CENARIO,
  CENA_VIVA_MODELO_IDS,
  CENA_VIVA_PERSONAGEM_LADO,
  montarModeloDaCenaViva,
  svgParaFormas,
} from './cenaViva'

function formasDe(asset: ReturnType<typeof montarModeloDaCenaViva>): VectorShape[][] {
  if (asset.kind === 'vector-sprite') return asset.animations.flatMap((a) => a.frames)
  if (asset.kind === 'vector-background') return [asset.shapes]
  throw new Error(`tipo inesperado: ${asset.kind}`)
}

describe('as figuras da Cena Viva como modelos do Pinta', () => {
  for (const id of CENA_VIVA_MODELO_IDS) {
    test(`${id}: volta igual do sanitize, com os caminhos no formato do Pinta`, () => {
      const asset = montarModeloDaCenaViva(id)
      // A gravação descarta desenho malformado em silêncio: ele precisa voltar inteiro.
      const volta = sanitizePintaAsset(structuredClone(asset))
      expect(volta !== null).toBe(true)
      const quadros = formasDe(asset)
      const largura = asset.kind === 'vector-sprite' ? asset.frameWidth : CENA_VIVA_CENARIO.largura
      const altura = asset.kind === 'vector-sprite' ? asset.frameHeight : CENA_VIVA_CENARIO.altura
      for (const formas of quadros) {
        expect(formas.length > 2).toBe(true)
        for (const forma of formas) {
          expect(sanitizeVectorShape(structuredClone(forma))).toEqual(forma)
          if (forma.type === 'path') expect(parsePathD(forma.d) !== null).toBe(true)
          // Dentro da folha (com a folga de um traço).
          const caixa = shapeBounds(forma)
          expect(caixa.x >= -4 && caixa.y >= -4).toBe(true)
          expect(caixa.x + caixa.width <= largura + 4).toBe(true)
          expect(caixa.y + caixa.height <= altura + 4).toBe(true)
        }
      }
    })
  }

  test('o personagem traz os dois desenhos do palco e o cenário a proporção dele', () => {
    const gato = montarModeloDaCenaViva('gato')
    expect(gato.kind).toBe('vector-sprite')
    if (gato.kind === 'vector-sprite') {
      expect(gato.frameWidth).toBe(CENA_VIVA_PERSONAGEM_LADO)
      expect(gato.animations[0]?.frames.length).toBe(2)
    }
    const praia = montarModeloDaCenaViva('praia')
    expect(praia.kind).toBe('vector-background')
    if (praia.kind === 'vector-background') {
      expect(praia.width).toBe(590)
      expect(praia.height).toBe(300)
      expect(praia.shapes[0]?.type).toBe('rect')
      expect(praia.shapes[0]?.fill).toBe('#9fdcff')
    }
  })

  test('o círculo do gato vira a elipse do Pinta no lugar certo do quadro', () => {
    const arte = cenaReadyArtById('gato')
    const [corpo] = svgParaFormas(arte?.svg ?? '', 80, 80)
    // O corpo é o círculo de raio 30 em (0, 6) num quadro de -40 a 40.
    expect(corpo?.type).toBe('ellipse')
    if (corpo?.type === 'ellipse') {
      expect(corpo.cx).toBe(40)
      expect(corpo.cy).toBe(46)
      expect(corpo.rx).toBe(30)
      expect(corpo.fill).toBe('#ffb347')
    }
  })

  test('o espelho do peixe e o caminho relativo viram pontos absolutos', () => {
    const [corpo] = svgParaFormas(
      '<svg viewBox="-40 -40 80 80"><g transform="scale(-1 1)"><path d="M-30 0l10 0z" fill="#4fc3f7"/></g></svg>',
      80,
      80,
    )
    expect(corpo?.type === 'path' ? corpo.d : '').toBe('M 70 40 L 60 40 Z')
  })

  test('caminho sem contorno na arte fica sem contorno (o pincel poria um traço preto)', () => {
    const [orelha, borda] = svgParaFormas(
      '<svg viewBox="0 0 10 10"><path d="M0 0L5 5Z" fill="#ffb347"/><path d="M0 0L5 5Z" fill="none" stroke="#3b2b1a" stroke-width="2"/></svg>',
      10,
      10,
    )
    expect(orelha?.stroke).toBeNull()
    expect(orelha?.fill).toBe('#ffb347')
    expect(borda?.stroke?.color).toBe('#3b2b1a')
  })

  test('elemento que o conversor não entende avisa, nunca vira desenho torto', () => {
    expect(() =>
      svgParaFormas('<svg viewBox="0 0 10 10"><polyline points="0 0 1 1"/></svg>', 10, 10),
    ).toThrow()
  })
})
