import { describe, expect, test } from 'bun:test'
import type { Line, Mesh } from 'three'
import {
  BONECO_COLOR,
  FANTASMA_COLOR,
  FRENTE_COLOR,
  MEDIDA_COLOR,
  SceneReferenceGuide,
} from './SceneReferenceGuide'

describe('o boneco e o Medir do Construtor no palco', () => {
  test('o boneco de 2 blocos numa casa e a linha da medida, só na tela', () => {
    const guide = new SceneReferenceGuide()
    expect(guide.root.visible).toBe(false)
    guide.update({
      boneco: { min: [-1, 0, -1], max: [1, 4, 1] },
      medida: { from: [-3, 0.05, 0], to: [1, 0.05, 0] },
    })
    expect(guide.root.visible).toBe(true)
    expect(guide.root.children.map((child) => child.name)).toEqual([
      'molda-boneco-body',
      'molda-boneco-head',
      'molda-medida-line',
    ])
    const head = guide.root.children[1] as Mesh
    // A cabeça encosta no alto do espaço do boneco (2 blocos = 4 da grade).
    const radius = (head.geometry as unknown as { parameters: { radius: number } }).parameters
      .radius
    expect(head.position.y + radius).toBeCloseTo(4, 9)
    const body = guide.root.children[0] as Mesh
    expect((body.material as unknown as { color: { getHex(): number } }).color.getHex()).toBe(
      BONECO_COLOR,
    )
    const line = guide.root.children[2] as Line
    expect((line.material as unknown as { color: { getHex(): number } }).color.getHex()).toBe(
      MEDIDA_COLOR,
    )
  })

  test('o mesmo pedido não reconstrói; sem nada some e solta o que tinha', () => {
    const guide = new SceneReferenceGuide()
    const state = { boneco: { min: [-1, 0, -1], max: [1, 4, 1] }, medida: null } as const
    guide.update({
      boneco: { min: [...state.boneco.min], max: [...state.boneco.max] },
      medida: null,
    })
    const body = guide.root.children[0]
    guide.update({ boneco: { min: [-1, 0, -1], max: [1, 4, 1] }, medida: null })
    expect(guide.root.children[0]).toBe(body)
    guide.update({ boneco: null, medida: null })
    expect(guide.root.visible).toBe(false)
    expect(guide.root.children).toHaveLength(0)
    guide.update(null)
    expect(guide.root.visible).toBe(false)
    guide.dispose()
  })

  test('a setinha amarela da frente, deitada no topo da peça, apontando a direção dada', () => {
    const guide = new SceneReferenceGuide()
    guide.update({ boneco: null, medida: null, frente: { at: [0, 2, 0], dir: [1, 0], size: 2 } })
    expect(guide.root.visible).toBe(true)
    const arrow = guide.root.children[0] as Mesh
    expect(arrow.name).toBe('molda-frente-arrow')
    expect((arrow.material as unknown as { color: { getHex(): number } }).color.getHex()).toBe(
      FRENTE_COLOR,
    )
    const points = arrow.geometry.getAttribute('position')
    // A ponta vai para +x; os três cantos no topo da peça.
    expect(points.getX(0)).toBeGreaterThan(points.getX(1))
    for (let i = 0; i < 3; i++) expect(points.getY(i)).toBeCloseTo(2.02, 5)
    guide.dispose()
  })
})

describe('o referencial e o fantasma do Arquiteto no palco', () => {
  test('eixos nas direções dadas a partir da peça, e o fantasma roxo tracejado', () => {
    const guide = new SceneReferenceGuide()
    guide.update({
      boneco: null,
      medida: null,
      eixos: {
        origin: [1, 2, 0],
        size: 2,
        dirs: [
          [0, 0, -1],
          [0, 1, 0],
          [1, 0, 0],
        ],
      },
      fantasma: { min: [-1, 0, -5], max: [1, 2, -3] },
    })
    expect(guide.root.visible).toBe(true)
    const names = guide.root.children.map((child) => child.name)
    expect(names).toContain('molda-fantasma-box')
    const x = guide.root.getObjectByName('molda-eixo-x') as Line
    const ponta = x.geometry.getAttribute('position')
    // O X da peça girada ¼ de volta aponta para −Z do mundo.
    expect([ponta.getX(1), ponta.getY(1), ponta.getZ(1)]).toEqual([1, 2, -2])
    const fantasma = guide.root.getObjectByName('molda-fantasma-box') as unknown as {
      material: { color: { getHex(): number } }
    }
    expect(fantasma.material.color.getHex()).toBe(FANTASMA_COLOR)
    // Só o fantasma também acende o guia; sem nada, some.
    guide.update({ boneco: null, medida: null, fantasma: { min: [0, 0, 0], max: [1, 1, 1] } })
    expect(guide.root.visible).toBe(true)
    guide.update({ boneco: null, medida: null })
    expect(guide.root.visible).toBe(false)
    guide.dispose()
  })
})
