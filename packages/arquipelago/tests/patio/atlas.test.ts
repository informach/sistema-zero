import { expect, test } from 'bun:test'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import { destino, sites } from '../../src/aventura/ilhas/geografia'
import { atlas, ramais } from '../../src/aventura/patio/atlas'

test('o atlas preserva os destinos e leva à frente do arco sem saltar a primeira sala', () => {
  for (const [i, locais] of sites.entries()) {
    expect(atlas.locais[i]!.slice(0, locais.length)).toEqual(locais)
    for (const j of locais.keys())
      expect(atlas.destino(i, j, 0, 1, true)).toEqual(destino(i, j, 0, 1, true))
  }
  expect(sites[0]).toHaveLength(16)
  expect(atlas.locais[1]).toBe(sites[1]!)
  expect(atlas.locais[0]).toHaveLength(18)
  expect(atlas.locais[0]![17]?.[0]).toBe('Recanto do Mirante')
  expect(sites[0]![7]!.slice(1, 3)).toEqual([...ramais[0].pontos[0]])
  const [x, z] = patio.origemGlobalXZMetros
  const arcoX = x + patio.entrada[0] * patio.unidadeMetros
  const arcoZ = z + patio.entrada[1] * patio.unidadeMetros
  const porta = atlas.destino(0, 16, 0, 1, false)!
  expect(porta.x).toBeCloseTo(arcoX)
  expect(porta.z).toBeCloseTo(arcoZ + 3)
  expect(porta.rumo).toBe(0)
  expect(destino(0, 16, 0, 1, false)).toBeUndefined()
})
