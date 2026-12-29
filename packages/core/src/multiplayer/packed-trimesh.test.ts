import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { decodePackedTrimesh, encodePackedTrimesh } from './packed-trimesh'
import { estimateRuleCost } from './rule-budget'
import { validateRules } from './rules'

// Dois triângulos de um quadrado de 2 m, um deles repetido com um vértice a menos de 0,5 mm.
const QUAD = [0, 0, 0, 0, 0, 2, 2, 0, 0, 2, 0, 0, 0, 0, 2.0004, 2, 0, 2]

describe('malha empacotada (MP-36/38)', () => {
  test('junta os vértices iguais ao milímetro e numera na ordem de uso', () => {
    const packed = encodePackedTrimesh(QUAD)
    expect(packed).toEqual({
      vertexCount: 4,
      triangleCount: 2,
      millimetres: '0,0,0,0,0,2000,2000,0,0,2000,0,2000',
      indices: '0,1,2,2,1,3',
    })
    expect(decodePackedTrimesh(packed!)).toEqual({
      vertices: [
        [0, 0, 0],
        [0, 0, 2],
        [2, 0, 0],
        [2, 0, 2],
      ],
      triangles: [
        [0, 1, 2],
        [2, 1, 3],
      ],
    })
  })

  test('tira o triângulo que fica sem área ao milímetro e o vértice que só ele usava', () => {
    const packed = encodePackedTrimesh([...QUAD.slice(0, 9), 5, 5, 5, 5.0001, 5, 5, 6, 6, 6])
    expect(packed?.triangleCount).toBe(1)
    expect(packed?.vertexCount).toBe(3)
    expect(encodePackedTrimesh([1, 1, 1, 2, 2, 2, 3, 3, 3])).toBeNull()
  })

  test('recusa o que o kernel recusa', () => {
    const ok = {
      vertexCount: 3,
      triangleCount: 1,
      millimetres: '0,0,0,0,0,1000,1000,0,0',
      indices: '0,1,2',
    }
    expect(decodePackedTrimesh(ok)).not.toBeNull()
    for (const change of [
      { indices: '0,1,3' }, // índice fora
      { indices: '0,1,1' }, // dois índices iguais
      { indices: '0,1,02' }, // forma não canônica
      { indices: '0,1,+2' },
      { indices: '0,1' }, // contagem errada
      { millimetres: '0,0,0,0,0,1000,0,0,2000' }, // sem área (os três na mesma reta)
      { millimetres: '0,0,0,0,0,1000,1000,0,-0' },
      { millimetres: '0,0,0,0,0,1000,1000,0,1000000001' },
      { vertexCount: 4, millimetres: '0,0,0,0,0,1000,1000,0,0,5,5,5' }, // vértice sem uso
      { vertexCount: limits.maxTrimeshVertices + 1 },
      { triangleCount: 0, indices: '' },
    ])
      expect(decodePackedTrimesh({ ...ok, ...change })).toBeNull()
  })

  test('nas regras: só parada no 3D, e conta a geometria', () => {
    const packed = encodePackedTrimesh(QUAD)!
    const rules = (
      dimension: '2d' | '3d',
      bodyKind: string,
      extra: Record<string, unknown> = {},
      asset: Record<string, unknown> = {},
    ) => ({
      version: 1,
      abiVersion: 1,
      protocolVersion: 1,
      limitsVersion: 1,
      compilerVersion: '1.0.0',
      dimension,
      mode: 'cooperative',
      enabledModes: ['cooperative'],
      phases: [
        {
          id: 'jogo',
          mode: 'cooperative',
          turnDurationTicks: null,
          joinPolicy: 'lobby-only',
          nextPhaseId: null,
          transition: { kind: 'literal', value: false },
        },
      ],
      initialPhaseId: 'jogo',
      entities: [
        {
          id: 'cenario',
          owner: 'world',
          bodyKind,
          controller: 'none',
          maxInstances: 1,
          fields: [],
          physics: {
            sensor: false,
            gravityScale: 0,
            friction: 0.8,
            restitution: 0,
            linearDamping: 0,
            angularDamping: 0,
            moveSpeed: 0,
            jumpSpeed: 0,
            maxSpeed: 1,
            ...extra,
          },
          colliders: [{ id: 'c', assetId: 'malha', position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
        },
      ],
      globals: [],
      teams: [],
      objectives: [],
      actions: [],
      initialState: { entities: [], globals: [] },
      assets: [{ kind: 'packed-trimesh', id: 'malha', ...packed, ...asset }],
    })
    const accepted = validateRules(rules('3d', 'static'))
    if (!accepted.ok) throw new Error(JSON.stringify(accepted.diagnostics))
    expect(estimateRuleCost(accepted.value).collisionGeometryBytes).toBe(
      limits.trimeshGeometryBaseBytes +
        4 * limits.trimeshGeometryVertexBytes +
        2 * limits.trimeshGeometryTriangleBytes,
    )
    expect(validateRules(rules('2d', 'static')).ok).toBe(false)
    expect(validateRules(rules('3d', 'dynamic')).ok).toBe(false)
    expect(validateRules(rules('3d', 'kinematic')).ok).toBe(false)
    expect(validateRules(rules('3d', 'static', { sensor: true })).ok).toBe(false)
    expect(validateRules(rules('3d', 'static', {}, { indices: '0,1,2,2,1,4' })).ok).toBe(false)
  })
})
