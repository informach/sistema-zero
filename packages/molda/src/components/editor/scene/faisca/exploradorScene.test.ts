import { describe, expect, test } from 'bun:test'
import { EXPLORADOR_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import {
  casaDaMesaPresa,
  casasDaMesaPresa,
  casasDaPecaNaMesaPresa,
  centroDaCasaPresa,
  nomeDaCasaPresa,
} from '../../../../scene/casasDaMesa'
import { transformSceneNodes } from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { addScenePrimitiveStacked, stretchSceneNodes } from '../../../../scene/placement'
import {
  exploradorLengthAxis,
  exploradorLonger,
  exploradorMesaHalf,
  exploradorOnde,
  exploradorShorter,
  exploradorThumbnails,
} from './exploradorScene'
import { EXPLORADOR_PIECES, FAISCA_PIECES, faiscaPieceOf } from './faiscaScene'

const empty = () => createSceneProject({ kind: 'empty', name: 'Ponte' })
const lastId = (document: MoldaSceneDocument) => document.nodes.at(-1)!.id

/** Um bloco no meio da mesa e uma bola em cima dele. */
function blockAndBall() {
  let document = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
  const block = lastId(document)
  document = addScenePrimitiveStacked(document, 'sphere', 'Bola', [block])
  return { document, block, ball: lastId(document) }
}

describe('as casas da mesa presa do Explorador', () => {
  test('cinco casas de 2 de lado, letra pela coluna (x) e número pela fileira (z)', () => {
    expect(casasDaMesaPresa(5)).toBe(5)
    expect(casasDaMesaPresa(7)).toBe(7)
    expect([0, 1, 2, 3, 4].map((i) => centroDaCasaPresa(i, 5))).toEqual([-4, -2, 0, 2, 4])
    expect(casaDaMesaPresa(-5, 5)).toBe(0)
    expect(casaDaMesaPresa(-1, 5)).toBe(2)
    expect(casaDaMesaPresa(0.99, 5)).toBe(2)
    // Fora da mesa, presa às bordas.
    expect(casaDaMesaPresa(40, 5)).toBe(4)
    expect(nomeDaCasaPresa(0, 0, 5)).toBe('C3')
    expect(nomeDaCasaPresa(-4, 4, 5)).toBe('A5')
    expect(casasDaPecaNaMesaPresa({ min: [-1, 0, -1], max: [3, 1, 1] }, 5)).toEqual({
      de: 'C3',
      ate: 'D3',
    })
  })

  test('"Onde está": a casa, a peça e o apoio (o chão ou as peças logo embaixo)', () => {
    const { document, block, ball } = blockAndBall()
    expect(exploradorMesaHalf(document)).toBe(5)
    const base = exploradorOnde(document, [block])!
    expect(base.piece).toBe('bloco')
    expect(base.casas).toEqual({ de: 'C3', ate: 'C3' })
    expect(base.apoio).toEqual({ kind: 'chao' })
    const top = exploradorOnde(document, [ball])!
    expect(top.piece).toBe('bola')
    expect(top.apoio).toEqual({ kind: 'em-cima', of: ['bloco'] })
    expect(EXPLORADOR_SCENE_COPY.onde(top.casas, top.apoio)).toBe('Na casa C3, em cima do bloco')
    expect(exploradorOnde(document, [])).toBeNull()
  })

  test('a Rampa e o Anel são peças do Explorador; na Faísca continuam "a peça"', () => {
    let document = addScenePrimitiveStacked(empty(), 'wedge', 'Rampa', [])
    const ramp = lastId(document)
    document = addScenePrimitiveStacked(document, 'torus', 'Anel', [])
    const ring = lastId(document)
    expect(faiscaPieceOf(document, ramp, EXPLORADOR_PIECES)).toBe('rampa')
    expect(faiscaPieceOf(document, ring, EXPLORADOR_PIECES)).toBe('anel')
    expect(faiscaPieceOf(document, ramp, FAISCA_PIECES)).toBeNull()
    expect(faiscaPieceOf(document, ring)).toBeNull()
  })
})

describe('o Tamanho do Explorador', () => {
  test('comprida e curta andam uma casa; abaixo de uma casa, ×1,25', () => {
    expect(exploradorLonger(2)).toBe(4)
    expect(exploradorLonger(4)).toBe(6)
    expect(exploradorLonger(1.6)).toBeCloseTo(2, 9)
    expect(exploradorShorter(6)).toBe(4)
    expect(exploradorShorter(4)).toBe(2)
    expect(exploradorShorter(2)).toBeCloseTo(1.6, 9)
    expect(exploradorLengthAxis({ min: [0, 0, 0], max: [2, 1, 2] })).toBe(0)
    expect(exploradorLengthAxis({ min: [0, 0, 0], max: [2, 1, 4] })).toBe(2)
  })

  test('esticar numa direção só deixa a ponta menor e a base no lugar', () => {
    const { document, block } = blockAndBall()
    const next = stretchSceneNodes(document, [block], 1, 3)
    const where = exploradorOnde(next, [block])!
    expect(where.bounds.min[1]).toBeCloseTo(0, 9)
    expect(where.bounds.max[1]).toBeCloseTo(3, 9)
    expect(where.bounds.max[0] - where.bounds.min[0]).toBeCloseTo(2, 9)
  })
})

describe('as miniaturas do "Ver de 3 jeitos"', () => {
  test('frente, lado e cima com uma figura por peça, a bola redonda e a de cima por último', () => {
    const { document, block, ball } = blockAndBall()
    const thumbs = exploradorThumbnails(document)
    expect(thumbs.map((thumb) => thumb.view)).toEqual(['front', 'right', 'top'])
    const [front, side, top] = thumbs as [
      (typeof thumbs)[number],
      (typeof thumbs)[number],
      (typeof thumbs)[number],
    ]
    for (const thumb of thumbs) {
      expect(thumb.shapes.map((shape) => shape.kind).sort()).toEqual(['ellipse', 'rect'])
      for (const shape of thumb.shapes) {
        expect(shape.x >= 0 && shape.x + shape.w <= thumb.width + 1e-9).toBe(true)
        expect(shape.y >= 0 && shape.y + shape.h <= thumb.height + 1e-9).toBe(true)
      }
    }
    const of = (thumb: (typeof thumbs)[number], id: string) =>
      thumb.shapes.find((shape) => shape.id === id)!
    // De frente e de lado: a bola em cima do bloco, o bloco no chão.
    for (const thumb of [front, side]) {
      expect(of(thumb, ball).y + of(thumb, ball).h).toBeCloseTo(of(thumb, block).y, 6)
      expect(of(thumb, block).y + of(thumb, block).h).toBeCloseTo(thumb.ground!.y, 6)
      expect(thumb.table).toBeNull()
    }
    // De cima: a mesa no meio, a bola (mais alta) desenhada por cima do bloco, no mesmo lugar.
    expect(top.ground).toBeNull()
    expect(top.table !== null).toBe(true)
    expect(top.shapes.at(-1)!.id).toBe(ball)
    expect(of(top, ball).x).toBeCloseTo(of(top, block).x, 6)
  })

  test('de lado a direita da tela é o −z (a vista `right` do palco)', () => {
    let document = addScenePrimitiveStacked(empty(), 'box', 'A', [])
    const near = lastId(document)
    document = addScenePrimitiveStacked(document, 'box', 'B', [])
    const far = lastId(document)
    const delta = identityMatrix()
    delta[14] = -4
    document = transformSceneNodes(document, [far], delta)
    const [front, side] = exploradorThumbnails(document) as [
      ReturnType<typeof exploradorThumbnails>[number],
      ReturnType<typeof exploradorThumbnails>[number],
    ]
    const x = (thumb: typeof side, id: string) => thumb.shapes.find((shape) => shape.id === id)!.x
    // O de trás (−z) fica à direita de lado; de frente ele é desenhado primeiro (atrás).
    expect(x(side, far) > x(side, near)).toBe(true)
    expect(front.shapes[0]!.id).toBe(far)
  })

  test('sem peças: só a mesa e o chão', () => {
    const thumbs = exploradorThumbnails(empty())
    expect(thumbs.every((thumb) => thumb.shapes.length === 0)).toBe(true)
    expect(thumbs[0]!.ground !== null).toBe(true)
  })
})

describe('as frases do Explorador', () => {
  const say = EXPLORADOR_SCENE_COPY.say
  test('gênero, plural, a casa e o "em cima de"', () => {
    expect(say.longer('bloco')).toBe('Ficou mais comprido.')
    expect(say.longer('bola')).toBe('Ficou mais comprida.')
    expect(say.thinner(null)).toBe('Ficou mais fina.')
    expect(say.moved('B3', { kind: 'em-cima', of: ['bloco'] }, false)).toBe(
      'Foi para a casa B3, em cima do bloco.',
    )
    expect(say.moved('B3', { kind: 'em-cima', of: ['bloco', 'bloco'] }, false)).toBe(
      'Foi para a casa B3, em cima dos blocos.',
    )
    expect(say.moved('B3', { kind: 'em-cima', of: ['bloco', 'bola'] }, false)).toBe(
      'Foi para a casa B3, em cima de outras peças.',
    )
    expect(say.moved('A1', { kind: 'chao' }, true)).toBe('Foi para a casa A1 e desceu até o chão.')
    expect(say.moved('A1', { kind: 'chao' }, false)).toBe('Foi para a casa A1.')
    expect(say.copied('A1', { kind: 'chao' })).toBe('A cópia foi para a casa A1, no chão.')
    expect(say.where('anel', { de: 'A1', ate: 'B1' }, { kind: 'em-cima', of: ['rampa'] })).toBe(
      'O anel está nas casas A1 a B1, em cima da rampa.',
    )
    expect(
      EXPLORADOR_SCENE_COPY.onde(
        { de: 'A3', ate: 'C3' },
        { kind: 'em-cima', of: ['anel', 'anel'] },
      ),
    ).toBe('Nas casas A3 a C3, em cima dos anéis')
  })
})
