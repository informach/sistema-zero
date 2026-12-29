import { describe, expect, test } from 'bun:test'
import { parsePathD, shapeBounds } from '../../../vector/geometry'
import { sanitizeVectorShape } from '../../../vector/model'
import { construirForma, construirPeca, FAISCA_FORMAS, FAISCA_PECAS, mapeadorNoMeio } from './pecas'

const FOLHA = { width: 480, height: 360 }

describe('as formas e as peças da Faísca', () => {
  test('o quadrado de nascer fica no meio, com um terço do lado menor', () => {
    const m = mapeadorNoMeio(FOLHA)
    expect(m.ponto(0, 0)).toEqual({ x: 180, y: 120 })
    expect(m.ponto(24, 24)).toEqual({ x: 300, y: 240 })
  })

  for (const forma of FAISCA_FORMAS) {
    test(`a forma ${forma} passa pelo sanitize, na cor pedida e dentro da folha`, () => {
      const shape = construirForma(forma, FOLHA, '#ff5a4e')
      // A gravação descarta forma malformada em silêncio: a forma precisa voltar IGUAL.
      expect(sanitizeVectorShape(structuredClone(shape))).toEqual(shape)
      // Só o contorno, na cor pedida (17/12/2026): quem enche é o Balde.
      expect(shape.fill).toBe('none')
      expect(shape.stroke?.color).toBe('#ff5a4e')
      if (shape.type === 'path') expect(parsePathD(shape.d) !== null).toBe(true)
      const box = shapeBounds(shape)
      expect(box.x >= 0 && box.y >= 0).toBe(true)
      expect(box.x + box.width <= FOLHA.width && box.y + box.height <= FOLHA.height).toBe(true)
    })
  }

  test('o quadrado nasce com os cantos retos', () => {
    const shape = construirForma('quadrado', FOLHA, '#ff5a4e')
    expect(shape.type === 'rect' ? shape.rx : -1).toBe(0)
    expect(shape.type === 'rect' ? shape.corners : 'x').toBe(undefined)
  })

  for (const peca of FAISCA_PECAS) {
    test(`a peça ${peca} passa pelo sanitize e nasce num grupo só`, () => {
      const partes = construirPeca(peca, FOLHA)
      expect(partes.length > 1).toBe(true)
      for (const parte of partes) {
        expect(sanitizeVectorShape(structuredClone(parte))).toEqual(parte)
        if (parte.type === 'path') expect(parsePathD(parte.d) !== null).toBe(true)
      }
      expect(new Set(partes.map((p) => p.groupId)).size).toBe(1)
      expect(partes[0]?.groupId !== undefined).toBe(true)
    })
  }
})
