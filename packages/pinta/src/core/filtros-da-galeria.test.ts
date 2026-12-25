import { expect, test } from 'bun:test'
import { matchesRoleFilter, matchesStyleFilter } from './filtros-da-galeria'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  createTilemapAsset,
  createTilesetAsset,
  createVectorSpriteAsset,
} from './project'

const heroi = createPixelSpriteAsset({ name: 'heroi', frameSize: 16 })
const nave = createVectorSpriteAsset({ name: 'nave', frameSize: 32 })
const ceu = createPixelBackgroundAsset({ name: 'ceu', width: 16, height: 16 })
const pecas = createTilesetAsset({ name: 'pecas', tileSize: 16 })
const mapa = createTilemapAsset({ name: 'fase', tilesetId: pecas.id, cols: 2, rows: 2 })
const todos = [heroi, nave, ceu, pecas, mapa]

test('estilo: o mapa aparece em pixel art e em vetor', () => {
  const nomes = (estilo: 'pixel' | 'vector') =>
    todos.filter((asset) => matchesStyleFilter(asset, estilo)).map(({ name }) => name)
  expect(nomes('pixel')).toEqual(['heroi', 'ceu', 'pecas', 'fase'])
  expect(nomes('vector')).toEqual(['nave', 'fase'])
})

test('tipo: cada desenho em um só', () => {
  const tipos = ['sprite', 'background', 'tileset', 'tilemap'] as const
  expect(
    tipos.map((tipo) => todos.filter((a) => matchesRoleFilter(a, tipo)).map(({ name }) => name)),
  ).toEqual([['heroi', 'nave'], ['ceu'], ['pecas'], ['fase']])
})
