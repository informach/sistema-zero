import { describe, expect, test } from 'bun:test'
import { makeModel } from '../testing/fixtures'
import { sceneBounds } from './bounds'
import { addScenePrimitive, transformSceneNodes } from './commands'
import type { MoldaSceneDocument } from './document'
import { indexSceneDocument } from './documentIndex'
import { identityMatrix } from './matrix'
import { migrateLegacyModel } from './migrateLegacy'
import { sceneGeometryMesh } from './parametricGeometry'
import {
  addScenePrimitiveStacked,
  duplicateSceneNodesSettled,
  SCENE_ROOF,
  SCENE_STACK_STEP,
  scaleSceneNodesOnBase,
  sceneSettleOffset,
  settleSceneNodes,
} from './placement'
import { primitiveTriangleCount } from './primitiveDetail'

const empty = () => migrateLegacyModel({ ...makeModel(), parts: [] }).document
const bounds = (doc: MoldaSceneDocument, id: string) =>
  sceneBounds(indexSceneDocument(doc), { nodeIds: new Set([id]), includeMirrors: false })!
const last = (doc: MoldaSceneDocument) => doc.nodes.at(-1)!.id
const centerX = (b: ReturnType<typeof bounds>) => (b.min[0] + b.max[0]) / 2
const centerZ = (b: ReturnType<typeof bounds>) => (b.min[2] + b.max[2]) / 2
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9)

describe('Faísca: pôr a peça na mesa sem flutuar', () => {
  test('sem nada escolhido, a primeira peça nasce no chão, no centro da mesa', () => {
    const next = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const box = bounds(next, last(next))
    close(box.min[1], 0)
    close(centerX(box), 0)
    close(centerZ(box), 0)
  })

  test('sem escolha, a peça seguinte vai para a casa livre mais perto do centro, no chão', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const first = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [])
    const ball = bounds(doc, last(doc))
    close(ball.min[1], 0)
    // Uma casa (um bloco) ao lado, sem entrar no bloco do centro.
    expect(Math.hypot(centerX(ball), centerZ(ball))).toBeCloseTo(SCENE_STACK_STEP, 9)
    const box = bounds(doc, first)
    const overlapX = ball.min[0] < box.max[0] && ball.max[0] > box.min[0]
    const overlapZ = ball.min[2] < box.max[2] && ball.max[2] > box.min[2]
    expect(overlapX && overlapZ).toBe(false)
  })

  for (const [support, kind] of [
    ['box', 'sphere'],
    ['sphere', 'cone'],
    ['cone', 'box'],
    ['roof', 'cylinder'],
    ['box', 'roof'],
  ] as const) {
    test(`em cima de ${support}: ${kind} pousa no topo, centrada`, () => {
      let doc = addScenePrimitiveStacked(empty(), support, 'Apoio', [])
      const base = last(doc)
      // Um apoio afastado do centro e já erguido: a peça nova o acompanha.
      const delta = identityMatrix()
      delta[12] = 4
      delta[13] = 2
      delta[14] = -2
      doc = transformSceneNodes(doc, [base], delta)
      doc = addScenePrimitiveStacked(doc, kind, 'Nova', [base])
      const top = bounds(doc, base)
      const own = bounds(doc, last(doc))
      close(own.min[1], top.max[1])
      close(centerX(own), centerX(top))
      close(centerZ(own), centerZ(top))
    })
  }

  test('nada flutua: toda peça nova encosta no chão ou no topo do apoio', () => {
    let doc = empty()
    const ids: string[] = []
    for (const [kind, on] of [
      ['box', null],
      ['box', 0],
      ['roof', 1],
      ['sphere', null],
      ['cylinder', 3],
      ['cone', null],
    ] as const) {
      doc = addScenePrimitiveStacked(doc, kind, 'Peça', on === null ? [] : [ids[on]!])
      ids.push(last(doc))
      const own = bounds(doc, last(doc))
      const tops = [0, ...ids.slice(0, -1).map((id) => bounds(doc, id).max[1])]
      expect(tops.some((top) => Math.abs(top - own.min[1]) < 1e-9)).toBe(true)
    }
  })

  test('o telhado é o cone de quatro lados girado 45°: base quadrada do tamanho do bloco', () => {
    const doc = addScenePrimitiveStacked(empty(), 'roof', 'Telhado', [])
    const node = doc.nodes.at(-1)!
    expect(node.kind).toBe('mesh')
    if (node.kind !== 'mesh' || node.transform.kind !== 'trs') throw new Error('roof')
    const geometry = doc.geometries.find((entry) => entry.id === node.geometryId)!
    expect(geometry.kind).toBe('cone')
    if (geometry.kind !== 'cone') throw new Error('roof')
    expect(geometry.tessellation).toEqual({ around: 4 })
    expect(primitiveTriangleCount(geometry)).toBe(8)
    expect(node.transform.rotation).toEqual([...SCENE_ROOF.rotation])
    // Os quatro cantos da base, no mundo, ficam em (±1, 0, ±1): o mesmo quadrado do bloco.
    const world = indexSceneDocument(doc).scene.worldMatrices.get(node.id)!
    const mesh = sceneGeometryMesh(geometry)
    const corners = Object.entries(mesh.vertices)
      .filter(([id]) => id.startsWith('ring:bottom'))
      .map(([, [x, y, z]]) => [
        world[0] * x + world[4] * y + world[8] * z + world[12],
        world[1] * x + world[5] * y + world[9] * z + world[13],
        world[2] * x + world[6] * y + world[10] * z + world[14],
      ])
    expect(corners).toHaveLength(4)
    for (const [x, y, z] of corners) {
      close(Math.abs(x!), 1)
      close(y!, 0)
      close(Math.abs(z!), 1)
    }
  })

  test('um comando só: o documento de antes não muda', () => {
    const source = addScenePrimitive(empty(), 'box', 'Corpo')
    const before = JSON.stringify(source.nodes)
    addScenePrimitiveStacked(source, 'sphere', 'Cabeça', [last(source)])
    expect(JSON.stringify(source.nodes)).toBe(before)
  })
})

describe('Faísca: Maior e Menor com a base no lugar', () => {
  test('×1,25 e ÷1,25 mantêm a base e o meio da peça', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const base = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [base])
    const ball = last(doc)
    const before = bounds(doc, ball)
    const bigger = scaleSceneNodesOnBase(doc, [ball], 1.25)
    const after = bounds(bigger, ball)
    close(after.min[1], before.min[1])
    close(centerX(after), centerX(before))
    close(centerZ(after), centerZ(before))
    close(after.max[0] - after.min[0], (before.max[0] - before.min[0]) * 1.25)
    const back = bounds(scaleSceneNodesOnBase(bigger, [ball], 1 / 1.25), ball)
    for (const axis of [0, 1, 2] as const) {
      close(back.min[axis], before.min[axis])
      close(back.max[axis], before.max[axis])
    }
  })

  test('tamanho zero ou negativo é recusado', () => {
    const doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    expect(() => scaleSceneNodesOnBase(doc, [last(doc)], 0)).toThrow()
    expect(() => scaleSceneNodesOnBase(doc, [last(doc)], -1)).toThrow()
  })
})

const shift = (doc: MoldaSceneDocument, id: string, x: number, z = 0) => {
  const delta = identityMatrix()
  delta[12] = x
  delta[14] = z
  return transformSceneNodes(doc, [id], delta)
}

describe('Faísca: nada flutua depois de levar ou copiar (assentar)', () => {
  test('a cópia de uma peça empilhada cai ao lado, no chão, nunca no ar', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const block = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [block])
    const ball = last(doc)
    expect(bounds(doc, ball).min[1]).toBeCloseTo(2, 9)
    const next = duplicateSceneNodesSettled(doc, [ball])
    const copy = last(next)
    expect(copy === ball).toBe(false)
    const own = bounds(next, copy)
    // Ao lado do bloco (sem nada embaixo): no chão.
    close(own.min[1], 0)
    expect(own.min[0]).toBeGreaterThanOrEqual(bounds(next, block).max[0])
    // A original não se mexeu.
    close(bounds(next, ball).min[1], 2)
  })

  test('a cópia que cai sobre outra peça fica em cima dela', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const block = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [block])
    const ball = last(doc)
    // Um bloco no chão exatamente onde a cópia da bola vai cair (à direita do bloco do meio).
    doc = addScenePrimitiveStacked(doc, 'box', 'Vizinho', [])
    const neighbor = last(doc)
    doc = shift(doc, neighbor, 3 - centerX(bounds(doc, neighbor)), -centerZ(bounds(doc, neighbor)))
    const next = duplicateSceneNodesSettled(doc, [ball])
    const own = bounds(next, last(next))
    const tops = [0, bounds(next, block).max[1], bounds(next, neighbor).max[1]]
    expect(tops.some((top) => Math.abs(top - own.min[1]) < 1e-9)).toBe(true)
  })

  test('a seta tira a peça de cima do apoio: ela desce até o chão', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const block = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [block])
    const ball = last(doc)
    doc = shift(doc, ball, SCENE_STACK_STEP)
    close(bounds(doc, ball).min[1], 2)
    expect(sceneSettleOffset(doc, [ball])).toBeCloseTo(-2, 9)
    const settled = settleSceneNodes(doc, [ball])
    close(bounds(settled, ball).min[1], 0)
    close(centerX(bounds(settled, ball)), SCENE_STACK_STEP)
  })

  test('a seta leva a peça para dentro de outra: ela sobe e fica em cima', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Bloco', [])
    const first = last(doc)
    doc = addScenePrimitiveStacked(doc, 'box', 'Outro', [])
    const second = last(doc)
    close(bounds(doc, second).min[1], 0)
    const target = bounds(doc, first)
    doc = shift(
      doc,
      second,
      centerX(target) - centerX(bounds(doc, second)),
      centerZ(target) - centerZ(bounds(doc, second)),
    )
    const settled = settleSceneNodes(doc, [second])
    close(bounds(settled, second).min[1], target.max[1])
  })

  test('em cima de uma torre, a peça vai para o topo da mais alta; já assentada, nada muda', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Base', [])
    const base = last(doc)
    doc = addScenePrimitiveStacked(doc, 'box', 'Meio', [base])
    const middle = last(doc)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [])
    const ball = last(doc)
    expect(settleSceneNodes(doc, [ball])).toBe(doc)
    doc = shift(doc, ball, -centerX(bounds(doc, ball)), -centerZ(bounds(doc, ball)))
    const settled = settleSceneNodes(doc, [ball])
    close(bounds(settled, ball).min[1], bounds(settled, middle).max[1])
  })

  test('levar o corpo não o põe em cima da própria cabeça', () => {
    let doc = addScenePrimitiveStacked(empty(), 'box', 'Corpo', [])
    const body = last(doc)
    doc = scaleSceneNodesOnBase(doc, [body], 1.25)
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Cabeça', [body])
    doc = shift(doc, body, SCENE_STACK_STEP)
    expect(sceneSettleOffset(doc, [body])).toBe(0)
  })

  test('o telhado ocupa a base de verdade (±1): o bloco do lado encosta, sem vão', () => {
    let doc = addScenePrimitiveStacked(empty(), 'roof', 'Telhado', [])
    const roof = last(doc)
    const own = bounds(doc, roof)
    // A conta genérica do from/to girado dá ±2; a base real é ±1.
    close(own.max[0], 2)
    doc = addScenePrimitiveStacked(doc, 'box', 'Bloco', [])
    const box = bounds(doc, last(doc))
    expect(Math.hypot(centerX(box), centerZ(box))).toBeCloseTo(SCENE_STACK_STEP, 9)
    // Em cima do telhado, a peça pousa na ponta dele, centrada.
    doc = addScenePrimitiveStacked(doc, 'sphere', 'Bola', [roof])
    close(bounds(doc, last(doc)).min[1], 2)
    close(centerX(bounds(doc, last(doc))), 0)
  })
})
