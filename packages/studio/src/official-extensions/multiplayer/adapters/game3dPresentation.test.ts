import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { PresentationError } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { compileGame3dRules, game3dRules } from './__fixtures__/game3d/rules'
import {
  GAME_3D_PRESENTATION,
  game3dModelSize,
  game3dReplicaShapes,
  rotateVector,
} from './game3dPresentation'

describe('apresentação do Jogo 3D: unidades, eixos e forma pelas regras', () => {
  test('descritor: 1 bloco por unidade, y para cima, origem no centro do mundo', () => {
    expect(GAME_3D_PRESENTATION).toEqual({
      engineId: 'game-3d',
      dimension: '3d',
      unitsPerKernelUnit: 1,
      verticalAxis: 'y-up',
      origin: 'world-origin',
    })
  })

  test('o quaternion do kernel gira como o do Three (mesma mão, mesmo eixo)', () => {
    const q = [0, Math.sin(Math.PI / 6), 0, Math.cos(Math.PI / 6)] as const
    const ours = rotateVector(q, [1, 2, 3])
    const theirs = new THREE.Vector3(1, 2, 3).applyQuaternion(new THREE.Quaternion(...q))
    for (let axis = 0; axis < 3; axis++)
      expect(ours[axis]!).toBeCloseTo(theirs.getComponent(axis), 12)
  })

  test('cada definição tem a forma dos seus colliders, na ordem das regras', () => {
    const shapes = game3dReplicaShapes(game3dRules('cooperative'))
    expect(shapes.map((shape) => shape.definitionId)).toEqual([
      'hero',
      'platform',
      'coin',
      'spikes',
      'ground',
      'wall',
      'ball',
      'ramp',
    ])
    const [hero, platform, coin, , ground, , , ramp] = shapes
    // Cápsula em pé, com a altura total (0,4 + 0,35 de cada lado) e o diâmetro.
    expect(hero!.parts).toEqual([
      { primitive: 'capsule', offset: [0, 0, 0], rotation: [0, 0, 0, 1], size: [0.7, 1.5, 0.7] },
    ])
    expect(hero!.size).toEqual([0.7, 1.5, 0.7])
    expect(platform!.parts[0]!.size).toEqual([3, 0.3, 3])
    expect(coin!.parts[0]).toMatchObject({ primitive: 'sphere', size: [0.8, 0.8, 0.8] })
    expect(game3dModelSize(coin!)).toBeCloseTo(0.8, 12)
    expect(ground!.size).toEqual([24, 0.4, 24])
    // Convexo: a caixa que envolve os vértices, no centro deles (a rampa sobe de 0 a 1,6).
    expect(ramp!.parts[0]).toMatchObject({
      primitive: 'box',
      offset: [0, 0.8, 0],
      size: [4, 1.6, 4],
    })
    expect(ramp!.center).toEqual([0, 0.8, 0])
  })

  test('collider deslocado e girado entra na forma; terreno vira a placa que ele ocupa', () => {
    const quarter = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const
    const [shape, terrain] = game3dReplicaShapes({
      dimension: '3d',
      entities: [
        {
          id: 'carro',
          colliders: [
            { assetId: 'chassi', position: [0, 0.5, 0], rotation: [0, 0, 0, 1] },
            { assetId: 'roda', position: [1, 0, 0], rotation: quarter },
          ],
        },
        {
          id: 'morro',
          colliders: [{ assetId: 'chao', position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
        },
      ],
      assets: [
        { kind: 'box', id: 'chassi', halfExtents: [1, 0.25, 2] },
        { kind: 'sphere', id: 'roda', radius: 0.5 },
        {
          kind: 'heightfield',
          id: 'chao',
          rows: 2,
          columns: 2,
          heights: [0, 0.5, 0, 0],
          scale: [6, 2, 6],
        },
      ],
    })
    expect(shape!.parts).toHaveLength(2)
    expect(shape!.parts[1]).toMatchObject({ offset: [1, 0, 0], rotation: quarter })
    expect(shape!.size[0]).toBeCloseTo(2.5, 12)
    expect(shape!.size[2]).toBeCloseTo(4, 12)
    expect(terrain!.parts[0]).toMatchObject({
      primitive: 'box',
      offset: [0, 0.5, 0],
      size: [6, 1, 6],
    })
  })

  test('regras 2D, definição sem collider ou collider desconhecido não viram réplica', () => {
    const code = (rules: unknown) => {
      try {
        game3dReplicaShapes(rules)
      } catch (error) {
        return error instanceof PresentationError ? error.code : String(error)
      }
      return 'sem erro'
    }
    expect(code({ ...game3dRules('cooperative'), dimension: '2d' })).toBe('ENGINE_MISMATCH')
    expect(code({ dimension: '3d', entities: [{ id: 'x', colliders: [] }], assets: [] })).toBe(
      'PRESENTATION_INVALID',
    )
    expect(
      code({
        dimension: '3d',
        entities: [{ id: 'x', colliders: [{ assetId: 'nada' }] }],
        assets: [],
      }),
    ).toBe('PRESENTATION_INVALID')
  })

  test('MP-36: o cenário do Molda (malha) não vira peça; a malha fora do cenário é recusada', () => {
    const mesh = {
      kind: 'packed-trimesh',
      id: 'malha',
      vertexCount: 3,
      triangleCount: 1,
      millimetres: '0,0,0,0,0,1000,1000,0,0',
      indices: '0,1,2',
    }
    const shapes = game3dReplicaShapes({
      dimension: '3d',
      entities: [
        { id: 'cenario-molda-0123456789abcdef-0', colliders: [{ assetId: 'malha' }] },
        { id: 'heroi', colliders: [{ assetId: 'bola' }] },
      ],
      assets: [mesh, { kind: 'sphere', id: 'bola', radius: 0.5 }],
    })
    expect(shapes[0]).toMatchObject({ parts: [], size: [0, 0, 0] })
    expect(shapes[1]?.parts).toHaveLength(1)
    expect(() =>
      game3dReplicaShapes({
        dimension: '3d',
        entities: [{ id: 'chao', colliders: [{ assetId: 'malha' }] }],
        assets: [mesh],
      }),
    ).toThrow(PresentationError)
  })

  test('o collider é artefato das regras: compilado no manifesto, muda o hash; o modelo não entra', async () => {
    const kernel = await qualifiedKernel()
    const original = await compileGame3dRules('competitive-action', kernel.hash)
    const again = await compileGame3dRules('competitive-action', kernel.hash)
    expect(again.manifest.rulesHash).toBe(original.manifest.rulesHash)
    // A forma vem das regras COMPILADAS (as que a sala usa), igual à da fonte.
    expect(game3dReplicaShapes(original.rules)).toEqual(
      game3dReplicaShapes(game3dRules('competitive-action')),
    )
    // Nenhum nome de modelo ou imagem do projeto entra no artefato de regras.
    const text = JSON.stringify(original.rules)
    expect(text.includes('moeda')).toBe(false)
    expect(text.includes('model3d')).toBe(false)
  }, 60_000)
})
