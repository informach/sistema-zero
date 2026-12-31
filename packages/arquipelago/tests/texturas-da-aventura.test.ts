import { expect, test } from 'bun:test'
import { SRGBColorSpace } from 'three'
import { texturaDeCor } from '../src/aventura/recursos/canvas'

test('o mapa de cor do canvas informa ao renderizador que suas cores CSS são sRGB', () => {
  const tela = { width: 64, height: 64 } as HTMLCanvasElement
  const textura = texturaDeCor(tela)
  expect(textura.image).toBe(tela)
  expect(textura.colorSpace).toBe(SRGBColorSpace)
  textura.dispose()
})
