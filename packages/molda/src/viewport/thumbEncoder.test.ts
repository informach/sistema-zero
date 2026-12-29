import { describe, expect, test } from 'bun:test'
import { MOLDA_LIMITS } from '../core/limits'
import { encodeThumb, MOLDA_THUMB_STEPS } from './thumbEncoder'

interface FakeCanvas {
  width: number
  height: number
  put: Uint8ClampedArray | null
  draws: [number, number][]
  calls: string[]
  getContext(kind: string): unknown
  toDataURL(type?: string, quality?: number): string
}

/** Canvas de mentira: o happy-dom não tem 2D. O tamanho do JPEG vem de `size`. */
function fakeFactory(
  size: (width: number, height: number, quality: number) => number,
  options: { noContext?: boolean; png?: string } = {},
) {
  const made: FakeCanvas[] = []
  const create = (): HTMLCanvasElement => {
    const canvas: FakeCanvas = {
      width: 0,
      height: 0,
      put: null,
      draws: [],
      calls: [],
      getContext() {
        if (options.noContext) return null
        return {
          imageSmoothingEnabled: false,
          imageSmoothingQuality: 'low',
          createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (image: { data: Uint8ClampedArray }) => {
            canvas.put = image.data
          },
          drawImage: (_source: unknown, _x: number, _y: number, w: number, h: number) => {
            canvas.draws.push([w, h])
          },
        }
      },
      toDataURL(type = 'image/png', quality = 0.92) {
        canvas.calls.push(`${type}:${canvas.width}x${canvas.height}:${quality}`)
        if (type === 'image/png') return options.png ?? 'data:image/png;base64,AAAA'
        const prefix = 'data:image/jpeg;base64,'
        return (
          prefix +
          'A'.repeat(Math.max(0, size(canvas.width, canvas.height, quality) - prefix.length))
        )
      },
    }
    made.push(canvas)
    return canvas as unknown as HTMLCanvasElement
  }
  return { create, made }
}

const pixels = (width: number, height: number) => new Uint8Array(width * height * 4)

describe('encodeThumb', () => {
  test('o primeiro degrau que cabe vale, sem reduzir a foto', () => {
    const { create, made } = fakeFactory(() => 5_000)
    const url = encodeThumb(pixels(256, 160), 256, 160, false, create)
    expect(url?.startsWith('data:image/jpeg')).toBe(true)
    expect(url?.length).toBe(5_000)
    expect(made).toHaveLength(1)
    expect(made[0]?.calls).toEqual([`image/jpeg:256x160:${MOLDA_THUMB_STEPS[0]?.[2]}`])
  })

  test('desce a escada até caber no teto persistido', () => {
    // Só cabe a partir de 192×120.
    const { create, made } = fakeFactory((w) => (w > 192 ? MOLDA_LIMITS.maxThumbChars + 1 : 9_000))
    const url = encodeThumb(pixels(256, 160), 256, 160, false, create)
    expect(url?.length).toBe(9_000)
    expect(made).toHaveLength(2)
    expect(made[0]?.calls).toEqual(['image/jpeg:256x160:0.7', 'image/jpeg:256x160:0.55'])
    expect(made[1]?.calls).toEqual(['image/jpeg:224x140:0.55', 'image/jpeg:192x120:0.55'])
    expect(made[1]?.draws).toEqual([
      [224, 140],
      [192, 120],
    ])
  })

  test('nada cabe: null, nunca uma foto acima do teto', () => {
    const { create, made } = fakeFactory(() => MOLDA_LIMITS.maxThumbChars + 1)
    expect(encodeThumb(pixels(256, 160), 256, 160, false, create)).toBeNull()
    const tried = made.flatMap((canvas) => canvas.calls)
    expect(tried).toHaveLength(MOLDA_THUMB_STEPS.length)
  })

  test('mantém a proporção de uma foto quadrada antiga', () => {
    const { create, made } = fakeFactory((_w, _h, quality) =>
      quality > 0.45 ? MOLDA_LIMITS.maxThumbChars + 1 : 3_000,
    )
    const url = encodeThumb(pixels(96, 96), 96, 96, false, create)
    expect(url?.length).toBe(3_000)
    // 96 cabe inteiro nos degraus maiores; o único que encolhe é o 128×80 (96 → 80).
    expect(made[1]?.draws).toEqual([[80, 80]])
  })

  test('sem contexto 2D: null', () => {
    const { create } = fakeFactory(() => 100, { noContext: true })
    expect(encodeThumb(pixels(4, 4), 4, 4, false, create)).toBeNull()
  })

  test('PNG sai inteiro, sem a escada', () => {
    const { create, made } = fakeFactory(() => 100)
    expect(encodeThumb(pixels(4, 4), 4, 4, true, create)).toBe('data:image/png;base64,AAAA')
    expect(made[0]?.calls).toEqual(['image/png:4x4:0.92'])
  })

  test('PNG que não é PNG: null', () => {
    const { create } = fakeFactory(() => 100, { png: 'data:,' })
    expect(encodeThumb(pixels(4, 4), 4, 4, true, create)).toBeNull()
  })

  test('desvira as linhas do WebGL', () => {
    const { create, made } = fakeFactory(() => 100)
    const source = new Uint8Array(2 * 3 * 4)
    // Linha 0 do WebGL (embaixo) = 1, linha 2 (em cima) = 3.
    for (let y = 0; y < 3; y += 1) source.fill(y + 1, y * 8, y * 8 + 8)
    encodeThumb(source, 2, 3, false, create)
    const put = made[0]?.put
    expect(put?.[0]).toBe(3)
    expect(put?.[8]).toBe(2)
    expect(put?.[16]).toBe(1)
  })
})
