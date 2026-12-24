import { describe, expect, test } from 'bun:test'
import {
  expressions,
  faceField,
  faceUrl,
  newFace,
  preset,
  styles,
} from '@sistemazero/core/character-face'
import { pintaAssetFromWire, pintaAssetToWire } from '../assets/wire'
import { galleryToPintaJson, importPintaJson } from '../export/projectJson'
import { createPixelSpriteAsset, createVectorSpriteAsset } from './projectConfig'

describe('Carinhas', () => {
  for (const create of [createVectorSpriteAsset, createPixelSpriteAsset]) {
    const actor = create({ name: 'mel', frameSize: 64 })
    test(`${actor.kind} conserva rosto e desenho próprio no backup e na nuvem`, () => {
      const face = newFace()
      face.drawings.feliz = [
        {
          color: '#842812',
          points: [
            [20, 20],
            [50, 80],
            [80, 20],
          ],
        },
      ]
      const withFace = { ...actor, carinha: face }
      expect(pintaAssetFromWire(pintaAssetToWire(withFace))).toMatchObject({ carinha: face })
      expect(importPintaJson(galleryToPintaJson([withFace])).assets[0]).toMatchObject({
        carinha: face,
      })
      expect(pintaAssetFromWire(pintaAssetToWire(actor))).not.toHaveProperty('carinha')
      expect(faceUrl(face, 'feliz')).not.toBe(faceUrl(newFace(), 'feliz'))
      expect(faceUrl(face, 'bravo')).toBe(faceUrl(newFace(), 'bravo'))
    })
  }
  test('descarta estilos inválidos e limita coordenadas, tinta e tamanho dos desenhos', () => {
    expect(faceField({ carinha: { style: 'fora' } })).toEqual({})
    const line = {
      color: '<script>',
      points: [
        [NaN, 5],
        [-10, 150],
      ],
    }
    const { carinha } = faceField({
      carinha: {
        ...newFace(),
        ink: 'url(arquivo)',
        x: Infinity,
        y: -7,
        drawings: { bravo: Array(80).fill(line) },
      },
    })
    expect(carinha?.drawings.bravo).toHaveLength(40)
    expect(carinha?.drawings.bravo?.[0]?.points).toEqual([[0, 100]])
    expect(carinha?.y).toBe(0)
    expect(carinha?.ink).toBe(newFace().ink)
    expect(carinha?.drawings.bravo?.[0]?.color).toBe(newFace().ink)
  })
  test('cada estilo tem cinco expressões distintas', () => {
    for (const style of styles)
      expect(
        new Set(expressions.map((e) => faceUrl({ ...newFace(), ...preset(style) }, e))).size,
      ).toBe(5)
  })
})
