/**
 * O início oficial da partida do Mundo 3D (Etapa 3.4): o mapa publicado que chega pelos dados do
 * motor é conferido na forma e congelado, e a aparência das réplicas usa o visual do personagem da
 * criança só para os jogadores.
 */
import { describe, expect, test } from 'bun:test'
import { preparedWorld3dMap, world3dAppearance } from './world3dBootstrap'

const MAP = {
  version: 1,
  engineId: 'world-3d',
  terrainHash: 'a'.repeat(64),
  geometryHash: 'b'.repeat(64),
  worldSize: 120,
  bounds: { minX: -58, maxX: 58, minZ: -58, maxZ: 58 },
  assets: [{ kind: 'heightfield' }],
  entities: [],
  initialState: [],
  budget: { colliders: 1, entities: 1, geometryBytes: 1 },
  colliders: [{ x: 1, z: 2, r: 1, ground: 0 }],
}

describe('Mundo 3D · início da partida', () => {
  test('o mapa publicado é conferido na forma e congelado em profundidade', () => {
    const map = preparedWorld3dMap(structuredClone(MAP))
    expect(map.terrainHash).toBe(MAP.terrainHash)
    expect(Object.isFrozen(map)).toBe(true)
    expect(Object.isFrozen(map.colliders[0])).toBe(true)
    expect(Object.isFrozen(map.bounds)).toBe(true)
  })

  test('sem o mapa, ou com um mapa de outro motor ou incompleto, a partida não abre', () => {
    for (const raw of [
      undefined,
      null,
      { ...MAP, engineId: 'game-3d' },
      { ...MAP, version: 2 },
      { ...MAP, colliders: undefined },
      { ...MAP, bounds: { minX: 0 } },
      { ...MAP, terrainHash: 7 },
    ])
      expect(() => preparedWorld3dMap(raw)).toThrow('mapa publicado do Mundo 3D')
  })

  test('o jogador usa o visual do personagem da criança, com o anel e a câmera; o resto, a cor', () => {
    expect(
      world3dAppearance([
        { color: '#38bdf8', ownColor: '#facc15', followCamera: true },
        { color: '#fbbf24' },
      ]),
    ).toEqual([
      { avatar: true, marker: true, color: '#38bdf8', ownColor: '#facc15', followCamera: true },
      { color: '#fbbf24' },
    ])
  })
})
