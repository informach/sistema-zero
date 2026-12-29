import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { decodePackedMillimetres, encodePackedMillimetres } from './packed-heightfield'
import { estimateRuleCost } from './rule-budget'
import { validateRules } from './rules'

describe('heightfield empacotado (lote D)', () => {
  test('ida e volta ao milímetro, na forma canônica', () => {
    const text = encodePackedMillimetres([0, -0.0004, 1.2345, -2.5, 12.0006])
    expect(text).toBe('0,0,1235,-2500,12001')
    expect(decodePackedMillimetres(text, 5)).toEqual([0, 0, 1.235, -2.5, 12.001])
  })

  test('recusa o que o kernel recusa: forma não canônica, contagem errada, valor grande', () => {
    for (const [text, count] of [
      ['1,2', 3],
      ['+1,2', 2],
      ['01,2', 2],
      ['-0,2', 2],
      ['1.5,2', 2],
      ['1,,2', 3],
      [' 1,2', 2],
      ['1000000001,0', 2],
      ['', 0],
    ] as const)
      expect(decodePackedMillimetres(text, count)).toBeNull()
    expect(decodePackedMillimetres('1000000000,-1000000000', 2)).toEqual([1_000_000, -1_000_000])
  })

  test('nas regras: o validador do Core aceita a placa no 3D, recusa no 2D e conta a geometria', () => {
    const rules = (dimension: '2d' | '3d', millimetres: string) => ({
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
          id: 'chao',
          owner: 'world',
          bodyKind: 'static',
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
          },
          colliders: [{ id: 'c', assetId: 'placa', position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
        },
      ],
      globals: [],
      teams: [],
      objectives: [],
      actions: [],
      initialState: { entities: [], globals: [] },
      assets: [
        {
          kind: 'packed-heightfield',
          id: 'placa',
          rows: 2,
          columns: 3,
          scale: [4, 1, 6],
          millimetres,
        },
      ],
    })
    const accepted = validateRules(rules('3d', '0,10,20,30,40,-50'))
    if (!accepted.ok) throw new Error(JSON.stringify(accepted.diagnostics))
    expect(estimateRuleCost(accepted.value).collisionGeometryBytes).toBe(
      limits.heightfieldGeometryBaseBytes + 6 * limits.heightfieldGeometrySampleBytes,
    )
    expect(validateRules(rules('2d', '0,10,20,30,40,-50')).ok).toBe(false)
    expect(validateRules(rules('3d', '0,10,20,30,40')).ok).toBe(false)
    expect(validateRules(rules('3d', '0,10,20,30,40,+5')).ok).toBe(false)
  })
})
