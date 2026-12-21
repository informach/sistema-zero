import { describe, expect, it } from 'bun:test'
import { PINTA_CLOUD_THUMB_STEPS, pintaCloudThumb } from './cloudThumb'
import { createPixelBackgroundAsset, createTilemapAsset } from './project'

/** Canvas de mentira: o happy-dom não tem contexto 2D. `sizes` = tamanho do JPEG por degrau. */
function fakeCanvasFactory(sizes: (width: number, quality: number) => number) {
  const draws: { w: number; h: number; smooth: boolean }[] = []
  const create = (): HTMLCanvasElement => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        imageSmoothingEnabled: true,
        fillRect() {},
        putImageData() {},
        drawImage(
          this: { imageSmoothingEnabled: boolean },
          _s: unknown,
          _x: number,
          _y: number,
          w: number,
          h: number,
        ) {
          draws.push({ w, h, smooth: this.imageSmoothingEnabled })
        },
      }),
      toDataURL: (_type: string, quality: number) =>
        `data:image/jpeg;base64,${'A'.repeat(sizes(canvas.width, quality))}`,
    }
    return canvas as unknown as HTMLCanvasElement
  }
  return { create, draws }
}

const ImageDataStub = class {
  constructor(
    public data: Uint8ClampedArray,
    public width: number,
    public height: number,
  ) {}
}

describe('pintaCloudThumb', () => {
  if (typeof globalThis.ImageData === 'undefined')
    (globalThis as { ImageData?: unknown }).ImageData = ImageDataStub

  const desenho = createPixelBackgroundAsset({ name: 'ceu', width: 16, height: 16 })

  it('devolve o primeiro degrau que cabe no teto, pixel art ampliada sem suavizar', async () => {
    const { create, draws } = fakeCanvasFactory(() => 100)
    const thumb = await pintaCloudThumb(desenho, { createCanvas: create })
    expect(thumb?.startsWith('data:image/jpeg')).toBe(true)
    expect(draws).toHaveLength(1)
    // 16×16 contido em 240×150: 150×150, centrado.
    expect(draws[0]).toEqual({ w: 150, h: 150, smooth: false })
  })

  it('desce a escada até caber em 12 000 caracteres', async () => {
    const { create, draws } = fakeCanvasFactory((width, quality) =>
      width === 200 && quality === 0.55 ? 11_000 : 20_000,
    )
    const thumb = await pintaCloudThumb(desenho, { createCanvas: create })
    expect(thumb?.length).toBeLessThanOrEqual(12_000)
    expect(draws).toHaveLength(3)
  })

  it('nada cabe: sobe sem miniatura', async () => {
    const { create, draws } = fakeCanvasFactory(() => 50_000)
    expect(await pintaCloudThumb(desenho, { createCanvas: create })).toBeNull()
    expect(draws).toHaveLength(PINTA_CLOUD_THUMB_STEPS.length)
  })

  it('sem canvas (happy-dom) ou desenho sem prévia: null, sem lançar', async () => {
    expect(await pintaCloudThumb(desenho)).toBeNull()
    const mapa = createTilemapAsset({ name: 'mapa', tilesetId: 'x', cols: 4, rows: 4 })
    const { create } = fakeCanvasFactory(() => 100)
    expect(await pintaCloudThumb(mapa, { createCanvas: create })).toBeNull()
  })
})
