import { describe, expect, it } from 'bun:test'
import {
  alignShapes,
  boundsCenter,
  boundsIntersect,
  boundsUnion,
  canDistributeShapes,
  distributeShapes,
  parsePathD,
  resetRotationPivotPreservingAppearance,
  rotatePoint,
  rotateShapesAround,
  rotateShapeTo,
  rotationPivotOf,
  scaleShape,
  selectionRotationPivot,
  setRotationPivotPreservingAppearance,
  setTextAlign,
  shapeBounds,
  translateShape,
} from './geometry'
import type { VectorShape } from './model'

const base = { id: 's1', fill: '#ff0000', stroke: null, opacity: 1, rotation: 0 }

const rect: VectorShape = { ...base, type: 'rect', x: 10, y: 20, w: 30, h: 40, rx: 0 }
const ellipse: VectorShape = { ...base, type: 'ellipse', cx: 50, cy: 50, rx: 10, ry: 20 }
const line: VectorShape = { ...base, type: 'line', x1: 0, y1: 0, x2: 10, y2: 10 }
const polygon: VectorShape = {
  ...base,
  type: 'polygon',
  points: [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 5, y: 10 },
  ],
}
const path: VectorShape = { ...base, type: 'path', d: 'M 0 0 C 1 1 2 2 10 10' }
const text: VectorShape = { ...base, type: 'text', x: 5, y: 30, text: 'oi', fontSize: 20 }

describe('parsePathD', () => {
  it('aceita o NOSSO formato (M/L/C/Z absolutos)', () => {
    expect(parsePathD('M 0 0 L 5 5 Z')?.commands).toHaveLength(3)
  })

  it('o traço e o pingo já guardados pelo Pensa ganham caixa e se movem no Pinta', () => {
    const risco = { ...path, d: 'M8 16L65 27L120 100' }
    expect(shapeBounds(risco)).toEqual({ x: 8, y: 16, width: 112, height: 84 })
    expect(translateShape(risco, -5, 1)).toMatchObject({ d: 'M 3 17 L 60 28 L 115 101' })
    const ponto = { ...path, d: 'M64 40l.1 .1' }
    expect(translateShape(ponto, 2, 5)).toMatchObject({ d: 'M 66 45 L 66.1 45.1' })
    expect(parsePathD('M64 40l5 4')).toBeNull()
    expect(parsePathD('M64 40L80')).toBeNull()
    expect(parsePathD('M64 40L80 48Z')).toBeNull()
  })

  it('recusa comandos relativos/desconhecidos (fica quieto)', () => {
    expect(parsePathD('m 0 0 l 5 5')).toBeNull()
    expect(parsePathD('M 0 0 Q 1 1 2 2')).toBeNull()
  })
})

describe('shapeBounds', () => {
  it('caixa por tipo', () => {
    expect(shapeBounds(rect)).toEqual({ x: 10, y: 20, width: 30, height: 40 })
    expect(shapeBounds(ellipse)).toEqual({ x: 40, y: 30, width: 20, height: 40 })
    expect(shapeBounds(polygon)).toEqual({ x: 0, y: 0, width: 10, height: 10 })
    expect(shapeBounds(path)).toEqual({ x: 0, y: 0, width: 10, height: 10 })
    expect(boundsCenter(shapeBounds(rect))).toEqual({ x: 25, y: 40 })
  })
})

describe('translateShape', () => {
  it('move todos os tipos (inclusive o `d` do path)', () => {
    expect(translateShape(rect, 5, -5)).toMatchObject({ x: 15, y: 15 })
    expect(translateShape(ellipse, 1, 1)).toMatchObject({ cx: 51, cy: 51 })
    expect(translateShape(line, 2, 3)).toMatchObject({ x1: 2, y1: 3, x2: 12, y2: 13 })
    const movedPolygon = translateShape(polygon, 1, 1)
    expect(movedPolygon.type === 'polygon' && movedPolygon.points[0]).toEqual({ x: 1, y: 1 })
    const movedPath = translateShape(path, 10, 0)
    expect(movedPath.type === 'path' && movedPath.d).toBe('M 10 0 C 11 1 12 2 20 10')
    expect(translateShape(text, 5, 5)).toMatchObject({ x: 10, y: 35 })
  })
})

describe('scaleShape', () => {
  it('escala em torno da âncora', () => {
    const scaled = scaleShape(rect, { x: 10, y: 20 }, 2, 0.5)
    expect(scaled).toMatchObject({ x: 10, y: 20, w: 60, h: 20 })
    const scaledPath = scaleShape(path, { x: 0, y: 0 }, 2, 2)
    expect(scaledPath.type === 'path' && scaledPath.d).toBe('M 0 0 C 2 2 4 4 20 20')
  })

  it('fator degenerado não colapsa (mínimo 5%)', () => {
    const scaled = scaleShape(rect, { x: 10, y: 20 }, 0, 0)
    expect(scaled.type === 'rect' && scaled.w).toBeGreaterThan(0)
  })

  it('texto escala o fontSize com teto', () => {
    const scaled = scaleShape(text, { x: 0, y: 0 }, 100, 100)
    expect(scaled.type === 'text' && scaled.fontSize).toBe(200)
  })
})

describe('rotateShapeTo', () => {
  it('normaliza para 0–360', () => {
    expect(rotateShapeTo(rect, 370).rotation).toBe(10)
    expect(rotateShapeTo(rect, -90).rotation).toBe(270)
  })
})

describe('rotatePoint', () => {
  it('gira em torno do centro (90° leva (1,0)→(0,1) relativo)', () => {
    const p = rotatePoint({ x: 1, y: 0 }, { x: 0, y: 0 }, 90)
    expect(p.x).toBeCloseTo(0, 5)
    expect(p.y).toBeCloseTo(1, 5)
  })

  it('0° devolve cópia igual', () => {
    expect(rotatePoint({ x: 3, y: 4 }, { x: 1, y: 1 }, 0)).toEqual({ x: 3, y: 4 })
  })
})

describe('âncora de rotação livre', () => {
  const box = (rotation = 0): Extract<VectorShape, { type: 'rect' }> => ({
    ...base,
    type: 'rect',
    x: 20,
    y: 10,
    w: 20,
    h: 10,
    rx: 0,
    rotation,
  })
  const renderedPoint = (shape: VectorShape, point: { x: number; y: number }) =>
    rotatePoint(point, rotationPivotOf(shape), shape.rotation)

  it('desenho antigo continua girando pelo centro e a âncora pode ficar fora da forma', () => {
    expect(rotationPivotOf(box())).toEqual({ x: 30, y: 15 })
    const anchored = { ...box(), rotationPivot: { x: -20, y: 80 } }
    expect(rotationPivotOf(anchored)).toEqual({ x: -20, y: 80 })
  })

  it('mover a âncora não provoca salto visual em 0°, 45° ou 90°', () => {
    const point = { x: 25, y: 12 }
    for (const angle of [0, 45, 90]) {
      const original = box(angle)
      const anchored = setRotationPivotPreservingAppearance(original, { x: 20, y: 10 })
      const before = renderedPoint(original, point)
      const delta = geometryDelta(original, anchored)
      const localMoved = translateShape(pointShape(point), delta.x, delta.y)
      if (localMoved.type !== 'ellipse') throw new Error('fixture')
      const after = renderedPoint(anchored, { x: localMoved.cx, y: localMoved.cy })
      expect(after.x).toBeCloseTo(before.x, 6)
      expect(after.y).toBeCloseTo(before.y, 6)
      expect(rotationPivotOf(anchored)).toEqual({ x: 20, y: 10 })
    }
  })

  it('recentralizar remove a chave sem alterar a pose visível', () => {
    const original = box(90)
    const anchored = setRotationPivotPreservingAppearance(original, { x: 5, y: 50 })
    const reset = resetRotationPivotPreservingAppearance(anchored)
    expect('rotationPivot' in reset).toBe(false)
    const cornerBefore = renderedPoint(anchored, geometryPoint(anchored))
    const cornerAfter = renderedPoint(reset, geometryPoint(reset))
    expect(cornerAfter.x).toBeCloseTo(cornerBefore.x, 6)
    expect(cornerAfter.y).toBeCloseTo(cornerBefore.y, 6)
  })

  it('a seleção usa a âncora da forma única e o centro comum quando há várias', () => {
    const anchored = { ...box(), rotationPivot: { x: 2, y: 3 } }
    expect(selectionRotationPivot([anchored])).toEqual({ x: 2, y: 3 })
    expect(
      selectionRotationPivot([
        { ...box(), x: 0, y: 0, w: 10, h: 10 },
        { ...box(), x: 30, y: 20, w: 10, h: 10 },
      ]),
    ).toEqual({ x: 20, y: 15 })
  })

  it('uma seleção múltipla preserva uma âncora comum explícita', () => {
    const pivot = { x: -30, y: 75 }
    const first = { ...box(), id: 'a', rotationPivot: pivot }
    const second = { ...box(), id: 'b', x: 50, rotationPivot: pivot }
    expect(selectionRotationPivot([first, second])).toEqual(pivot)
  })

  it('mover, redimensionar e espelhar levam a âncora junto', async () => {
    const { flipShape } = await import('./geometry')
    const anchored = { ...box(), rotationPivot: { x: 10, y: 40 } }
    expect(translateShape(anchored, 5, -3).rotationPivot).toEqual({ x: 15, y: 37 })
    expect(scaleShape(anchored, { x: 0, y: 0 }, 2, 0.5).rotationPivot).toEqual({ x: 20, y: 20 })
    expect(flipShape(anchored, 'h', { x: 50, y: 0 }).rotationPivot).toEqual({ x: 90, y: 40 })
  })

  function pointShape(point: { x: number; y: number }): VectorShape {
    return { ...base, type: 'ellipse', cx: point.x, cy: point.y, rx: 0, ry: 0 }
  }

  function geometryPoint(shape: VectorShape): { x: number; y: number } {
    if (shape.type !== 'rect') throw new Error('fixture')
    return { x: shape.x, y: shape.y }
  }

  function geometryDelta(before: VectorShape, after: VectorShape): { x: number; y: number } {
    if (before.type !== 'rect' || after.type !== 'rect') throw new Error('fixture')
    return { x: after.x - before.x, y: after.y - before.y }
  }
})

describe('rotateShapesAround (girar a seleção inteira)', () => {
  /** Dois quadrados lado a lado: A em (0..20), B em (40..60), mesma altura. */
  const a: VectorShape = { ...base, id: 'a', type: 'rect', x: 0, y: 0, w: 20, h: 20, rx: 0 }
  const b: VectorShape = { ...base, id: 'b', type: 'rect', x: 40, y: 0, w: 20, h: 20, rx: 0 }
  const pair = [a, b]
  const pivot = boundsCenter(boundsUnion(pair.map(shapeBounds)))

  it('180° troca os dois de lugar e soma 180 na rotação de cada um', () => {
    const [ra, rb] = rotateShapesAround(pair, ['a', 'b'], pivot, 180) as [VectorShape, VectorShape]
    expect(boundsCenter(shapeBounds(ra))).toEqual(boundsCenter(shapeBounds(b)))
    expect(boundsCenter(shapeBounds(rb))).toEqual(boundsCenter(shapeBounds(a)))
    expect(ra.rotation).toBe(180)
    expect(rb.rotation).toBe(180)
  })

  it('cada centro vai parar exatamente onde o rotatePoint manda', () => {
    const out = rotateShapesAround(pair, ['a', 'b'], pivot, 90)
    for (const [i, shape] of out.entries()) {
      const original = pair[i]
      if (!original) throw new Error('fixture')
      const esperado = rotatePoint(boundsCenter(shapeBounds(original)), pivot, 90)
      const obtido = boundsCenter(shapeBounds(shape))
      expect(obtido.x).toBeCloseTo(esperado.x, 6)
      expect(obtido.y).toBeCloseTo(esperado.y, 6)
    }
  })

  it('COMPÕE com quem já estava girado (40 + 25 = 65)', () => {
    const girado: VectorShape = { ...a, rotation: 40 }
    const [out] = rotateShapesAround([girado, b], ['a'], pivot, 25) as [VectorShape]
    expect(out.rotation).toBe(65)
    // Folga de 0.01: o deslocamento é arredondado em 2 casas (round2), a mesma
    // régua do translateShape — meio centésimo de pixel não existe no desenho.
    const esperado = rotatePoint(boundsCenter(shapeBounds(girado)), pivot, 25)
    expect(boundsCenter(shapeBounds(out)).x).toBeCloseTo(esperado.x, 2)
  })

  it('com UMA forma é o rotateShapeTo de sempre: a geometria não é tocada', () => {
    // O pivô É o centro dela, então não há órbita — este é o caminho do giro
    // individual, que não pode ter mudado.
    const soA = boundsCenter(shapeBounds(a))
    const [out] = rotateShapesAround([a], ['a'], soA, 30) as [VectorShape]
    expect(out).toEqual(rotateShapeTo(a, 30))
    // Identidade preservada nos campos de geometria (nada foi re-serializado).
    if (out.type !== 'rect') throw new Error('tipo')
    expect([out.x, out.y, out.w, out.h]).toEqual([0, 0, 20, 20])
  })

  it('quem está fora da lista sai IDÊNTICO (mesma referência)', () => {
    const out = rotateShapesAround(pair, ['a'], pivot, 45)
    expect(out[1]).toBe(b)
  })

  it('0° não mexe em nada', () => {
    const out = rotateShapesAround(pair, ['a', 'b'], pivot, 0)
    expect(out[0]).toBe(a)
    expect(out[1]).toBe(b)
  })

  it('um traço continua no nosso dialeto depois de orbitar', () => {
    const p: VectorShape = { ...path, id: 'p' }
    const [out] = rotateShapesAround([p], ['p'], { x: 100, y: 100 }, 90) as [VectorShape]
    if (out.type !== 'path') throw new Error('tipo')
    expect(parsePathD(out.d)).not.toBeNull()
    expect(out.rotation).toBe(90)
  })

  it('orbita a âncora explícita de cada forma em torno do pivô comum', () => {
    const anchored: VectorShape = { ...a, rotationPivot: { x: -10, y: 10 } }
    const [out] = rotateShapesAround([anchored], ['a'], { x: 10, y: 10 }, 90) as [VectorShape]
    expect(rotationPivotOf(out).x).toBeCloseTo(10, 6)
    expect(rotationPivotOf(out).y).toBeCloseTo(-10, 6)
    expect(out.rotation).toBe(90)
  })
})

describe('flipShape', () => {
  it('espelha rect/linha em torno do centro e inverte a rotação', async () => {
    const { flipShape, shapeBounds, boundsCenter } = await import('./geometry')
    const rect = {
      id: 'r',
      type: 'rect' as const,
      x: 0,
      y: 0,
      w: 10,
      h: 4,
      rx: 0,
      fill: '#ff2121',
      stroke: null,
      opacity: 1,
      rotation: 30,
    }
    const center = boundsCenter(shapeBounds(rect))
    const flipped = flipShape(rect, 'h', center)
    // Em torno do próprio centro, o rect volta ao MESMO box; a rotação inverte.
    expect(shapeBounds(flipped)).toEqual(shapeBounds(rect))
    expect(flipped.rotation).toBe(330)

    const line = {
      id: 'l',
      type: 'line' as const,
      x1: 0,
      y1: 0,
      x2: 10,
      y2: 4,
      fill: 'none',
      stroke: { color: '#000000', width: 2 },
      opacity: 1,
      rotation: 0,
    }
    const flippedLine = flipShape(line, 'h', { x: 5, y: 2 })
    if (flippedLine.type !== 'line') throw new Error('linha esperada')
    expect(flippedLine.x1).toBe(10)
    expect(flippedLine.x2).toBe(0)
    expect(flippedLine.y1).toBe(0)
  })
})

describe('boundsUnion / boundsIntersect (seleção múltipla e laço)', () => {
  it('união envolve todas as caixas', () => {
    const union = boundsUnion([
      { x: 10, y: 20, width: 30, height: 40 },
      { x: 50, y: 0, width: 10, height: 10 },
    ])
    expect(union).toEqual({ x: 10, y: 0, width: 50, height: 60 })
  })

  it('união de lista vazia é a caixa nula', () => {
    expect(boundsUnion([])).toEqual({ x: 0, y: 0, width: 0, height: 0 })
  })

  it('intersecção detecta sobreposição e borda encostada; separadas não', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 }
    expect(boundsIntersect(a, { x: 5, y: 5, width: 10, height: 10 })).toBe(true)
    expect(boundsIntersect(a, { x: 10, y: 0, width: 5, height: 5 })).toBe(true)
    expect(boundsIntersect(a, { x: 11, y: 0, width: 5, height: 5 })).toBe(false)
  })
})

describe('alignShapes (alinhar seleção)', () => {
  const target = { x: 0, y: 0, width: 100, height: 100 }

  it('alinha duas formas na esquerda do alvo', () => {
    const a: VectorShape = { ...base, id: 'a', type: 'rect', x: 10, y: 0, w: 10, h: 10, rx: 0 }
    const b: VectorShape = { ...base, id: 'b', type: 'rect', x: 40, y: 20, w: 20, h: 10, rx: 0 }
    const result = alignShapes([a, b], ['a', 'b'], 'left', target)
    expect(result[0]).toMatchObject({ x: 0 })
    expect(result[1]).toMatchObject({ x: 0 })
  })

  it('centraliza uma forma na largura da tela', () => {
    const a: VectorShape = { ...base, id: 'a', type: 'rect', x: 10, y: 0, w: 20, h: 10, rx: 0 }
    const result = alignShapes([a], ['a'], 'centerH', target)
    expect(result[0]).toMatchObject({ x: 40 })
  })

  it('alinha embaixo e no meio da altura', () => {
    const a: VectorShape = { ...base, id: 'a', type: 'rect', x: 0, y: 10, w: 10, h: 20, rx: 0 }
    expect(alignShapes([a], ['a'], 'bottom', target)[0]).toMatchObject({ y: 80 })
    expect(alignShapes([a], ['a'], 'middleV', target)[0]).toMatchObject({ y: 40 })
  })

  it('grupo é transladado INTEIRO (offsets internos preservados)', () => {
    const a: VectorShape = {
      ...base,
      id: 'a',
      groupId: 'g',
      type: 'rect',
      x: 20,
      y: 0,
      w: 10,
      h: 10,
      rx: 0,
    }
    const b: VectorShape = {
      ...base,
      id: 'b',
      groupId: 'g',
      type: 'rect',
      x: 40,
      y: 0,
      w: 10,
      h: 10,
      rx: 0,
    }
    const result = alignShapes([a, b], ['a', 'b'], 'left', target)
    // O cluster (20..50) vai para 0: a→0, b→20 (distância interna de 20 mantida).
    expect(result[0]).toMatchObject({ x: 0 })
    expect(result[1]).toMatchObject({ x: 20 })
  })

  it('forma fora da seleção não se move', () => {
    const a: VectorShape = { ...base, id: 'a', type: 'rect', x: 10, y: 0, w: 10, h: 10, rx: 0 }
    const c: VectorShape = { ...base, id: 'c', type: 'rect', x: 70, y: 0, w: 10, h: 10, rx: 0 }
    const result = alignShapes([a, c], ['a'], 'left', target)
    expect(result[1]).toMatchObject({ x: 70 })
  })
})

describe('distributeShapes (distribuir centros)', () => {
  const box = (id: string, x: number, y: number, w = 10, h = 10): VectorShape => ({
    ...base,
    id,
    type: 'rect',
    x,
    y,
    w,
    h,
    rx: 0,
  })

  it('espaça os centros na horizontal, mantém as pontas e não mexe na altura', () => {
    const shapes = [box('a', 0, 20), box('b', 35, 40, 20), box('c', 100, 60)]
    expect(canDistributeShapes(shapes, ['c', 'a', 'b'])).toBe(true)
    const result = distributeShapes(shapes, ['c', 'a', 'b'], 'horizontal')
    expect(result.map((shape) => boundsCenter(shapeBounds(shape)).x)).toEqual([5, 55, 105])
    expect(result.map((shape) => boundsCenter(shapeBounds(shape)).y)).toEqual([25, 45, 65])
    expect(result[0]).toBe(shapes[0])
    expect(result[2]).toBe(shapes[2])
    expect(distributeShapes(result, ['a', 'b', 'c'], 'horizontal')).toBe(result)
  })

  it('espaça os centros na vertical sem mover a largura', () => {
    const shapes = [box('a', 20, 0), box('b', 40, 35, 10, 20), box('c', 60, 100)]
    const result = distributeShapes(shapes, ['a', 'b', 'c'], 'vertical')
    expect(result.map((shape) => boundsCenter(shapeBounds(shape)).y)).toEqual([5, 55, 105])
    expect(result.map((shape) => boundsCenter(shapeBounds(shape)).x)).toEqual([25, 45, 65])
    expect(result[0]).toBe(shapes[0])
    expect(result[2]).toBe(shapes[2])
  })

  it('conta o grupo como um objeto e translada seus membros juntos', () => {
    const groupA = { ...box('ga', 30, 0), groupId: 'g' }
    const groupB = { ...box('gb', 50, 0), groupId: 'g' }
    const shapes = [box('left', 0, 0), groupA, groupB, box('right', 100, 0)]
    const result = distributeShapes(
      shapes,
      shapes.map((shape) => shape.id),
      'horizontal',
    )
    expect(result[1]).toMatchObject({ x: 40 })
    expect(result[2]).toMatchObject({ x: 60 })
    expect(result[0]).toBe(shapes[0])
    expect(result[3]).toBe(shapes[3])
  })

  it('ignora grupo travado e formas não selecionadas ao medir e mover', () => {
    const lockedA = { ...box('la', 70, 0), groupId: 'locked', locked: true }
    const lockedB = { ...box('lb', 80, 0), groupId: 'locked' }
    const shapes = [
      box('a', 0, 0),
      box('b', 40, 0),
      lockedA,
      lockedB,
      box('c', 100, 0),
      box('other', 150, 0),
    ]
    const result = distributeShapes(shapes, ['a', 'b', 'la', 'lb', 'c'], 'horizontal')
    expect(result[1]).toMatchObject({ x: 50 })
    expect(result[2]).toBe(lockedA)
    expect(result[3]).toBe(lockedB)
    expect(result[5]).toBe(shapes[5])
  })

  it('não distribui com menos de três objetos livres ou grupo selecionado parcialmente', () => {
    const groupA = { ...box('ga', 40, 0), groupId: 'g' }
    const groupB = { ...box('gb', 50, 0), groupId: 'g' }
    const shapes = [box('a', 0, 0), groupA, groupB, box('c', 100, 0)]
    expect(canDistributeShapes(shapes, ['a', 'ga', 'c'])).toBe(false)
    expect(distributeShapes(shapes, ['a', 'ga', 'c'], 'horizontal')).toBe(shapes)
    expect(canDistributeShapes(shapes, ['a', 'c'])).toBe(false)
    expect(distributeShapes(shapes, ['a', 'c'], 'vertical')).toBe(shapes)
  })

  it('desempata centros iguais pela ordem do documento', () => {
    const shapes = [box('a', 0, 0), box('b', 40, 0), box('c', 40, 20), box('d', 100, 0)]
    const result = distributeShapes(shapes, ['d', 'c', 'b', 'a'], 'horizontal')
    const middleCenters = result.slice(1, 3).map((shape) => boundsCenter(shapeBounds(shape)).x)
    expect(middleCenters[0]).toBeCloseTo(5 + 100 / 3)
    expect(middleCenters[1]).toBeCloseTo(5 + 200 / 3)
  })
})

describe('caixa do texto: várias linhas e âncora', () => {
  const t = (over: Partial<Extract<VectorShape, { type: 'text' }>> = {}): VectorShape => ({
    ...base,
    type: 'text',
    x: 100,
    y: 50,
    text: 'oi',
    fontSize: 20,
    ...over,
  })

  it('uma linha em Nunito usa o fator determinístico da família e a altura das letras', () => {
    const b = shapeBounds(t({ text: 'abcd' }))
    expect(b.x).toBe(100)
    expect(b.width).toBe(4 * 20 * 0.56)
    // Topo = ascendente (0,78 em) acima da base, não um em inteiro; altura = asc + desc.
    expect(b.y).toBeCloseTo(50 - 20 * 0.78, 6)
    expect(b.height).toBeCloseTo(20 * (0.78 + 0.22), 6)
    expect(b.y).toBeGreaterThan(50 - 20)
  })

  it('a linha mais LARGA manda na largura e a altura conta o entrelinha das seguintes', () => {
    const b = shapeBounds(t({ text: 'ab\nabcdef\nabc' }))
    expect(b.width).toBe(6 * 20 * 0.56)
    expect(b.height).toBeCloseTo(20 * (0.78 + 0.22 + 2 * 1.2), 6)
  })

  it('boundsOverlap exige área em comum: encostar na borda não conta (é a régua do laço)', async () => {
    const { boundsOverlap, boundsIntersect } = await import('./geometry')
    const a = { x: 0, y: 0, width: 10, height: 10 }
    const touching = { x: 10, y: 0, width: 10, height: 10 }
    const crossing = { x: 9, y: 9, width: 10, height: 10 }
    expect(boundsIntersect(a, touching)).toBe(true)
    expect(boundsOverlap(a, touching)).toBe(false)
    expect(boundsOverlap(a, crossing)).toBe(true)
  })

  it('a âncora desloca a caixa: esquerda, meio e direita', () => {
    const largura = 4 * 20 * 0.56
    expect(shapeBounds(t({ text: 'abcd' })).x).toBe(100)
    expect(shapeBounds(t({ text: 'abcd', align: 'center' })).x).toBe(100 - largura / 2)
    expect(shapeBounds(t({ text: 'abcd', align: 'right' })).x).toBe(100 - largura)
  })

  it('famílias largas e estreitas produzem bounds diferentes', () => {
    const nunito = shapeBounds(t({ text: 'abcd', fontFamily: 'nunito' }))
    const pixel = shapeBounds(t({ text: 'abcd', fontFamily: 'press-start-2p' }))
    expect(pixel.width).toBeGreaterThan(nunito.width)
  })

  it('setTextAlign preserva a CAIXA: o bloco não pula de lugar', () => {
    const esquerda = t({ text: 'abcd' })
    const antes = shapeBounds(esquerda)
    for (const align of ['center', 'right', 'left'] as const) {
      const depois = shapeBounds(setTextAlign(esquerda, align))
      expect(depois).toEqual(antes)
    }
  })

  it("voltar para 'left' remove a chave (o padrão não se escreve)", () => {
    const centro = setTextAlign(t({ text: 'abcd' }), 'center')
    expect('align' in centro).toBe(true)
    expect('align' in setTextAlign(centro, 'left')).toBe(false)
  })

  it('espelhar um texto à DIREITA espelha a caixa, não solta o texto', async () => {
    const { flipShape } = await import('./geometry')
    const direita = t({ text: 'abcd', align: 'right' })
    const centro = { x: 200, y: 0 }
    const b = shapeBounds(direita)
    const espelhado = shapeBounds(flipShape(direita, 'h', centro))
    expect(espelhado.x).toBeCloseTo(2 * centro.x - (b.x + b.width), 6)
    expect(espelhado.width).toBe(b.width)
  })
})

describe('cantos por canto na geometria (30/09/2026)', () => {
  const mixed: VectorShape = {
    ...base,
    type: 'rect',
    x: 0,
    y: 0,
    w: 40,
    h: 40,
    rx: 8,
    corners: [8, 0, 8, 0],
  }

  it('scaleShape encolhe cada canto pelo MENOR fator e normaliza; o uniforme segue sem a chave', () => {
    const scaled = scaleShape(mixed, { x: 0, y: 0 }, 0.5, 2)
    expect(scaled).toMatchObject({ w: 20, h: 80, rx: 4, corners: [4, 0, 4, 0] })
    const uniform = scaleShape(rect, { x: 10, y: 20 }, 2, 0.5)
    expect('corners' in uniform).toBe(false)
  })

  it('flipShape troca os cantos de lado: horizontal tl↔tr e bl↔br, vertical tl↔bl e tr↔br', async () => {
    const { flipShape } = await import('./geometry')
    const one: VectorShape = { ...mixed, corners: [8, 0, 0, 0] }
    expect(flipShape(one, 'h', { x: 20, y: 20 })).toMatchObject({ corners: [0, 8, 0, 0] })
    expect(flipShape(one, 'v', { x: 20, y: 20 })).toMatchObject({ corners: [0, 0, 0, 8] })
    expect(flipShape(mixed, 'h', { x: 20, y: 20 })).toMatchObject({ corners: [0, 8, 0, 8] })
  })
})
