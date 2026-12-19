import { describe, expect, test } from 'bun:test'
import {
  characterPlacement,
  createPensaPintaDrawings,
  importPensaActor,
  PENSA_BOARD_IMAGE_MAX_CHARS,
  PENSA_PINTA_IMAGE_MAX_SIDE,
  pensaPintaImageSize,
} from '../src/lib/pensa-pinta-drawings'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAA'
const SVG = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
const WEBP = 'data:image/webp;base64,UklGRgAAAA'

function gallery() {
  return [
    { id: 'sol', name: 'Sol sorridente', thumbDataUrl: PNG },
    { id: 'vazio', name: 'Sem miniatura', thumbDataUrl: null },
    { id: 'barco', name: 'Meu barco', thumbDataUrl: SVG },
  ]
}

describe('"Meus desenhos" do quadro da Faísca no host', () => {
  test('lista só os desenhos com miniatura, no espaço do perfil', async () => {
    const namespaces: string[] = []
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async (namespace) => {
        namespaces.push(namespace)
        return gallery()
      },
      rasterize: async () => WEBP,
    })
    const list = await drawings.list(new AbortController().signal)
    expect(list).toEqual([
      { id: 'sol', name: 'Sol sorridente', thumb: PNG },
      { id: 'barco', name: 'Meu barco', thumb: SVG },
    ])
    expect(namespaces).toEqual(['perfil-1'])
  })

  test('o desenho que a criança tirou da galeria não aparece no quadro (19/12/2026)', async () => {
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => gallery(),
      hidden: async () => new Set(['barco']),
      rasterize: async () => WEBP,
    })
    expect((await drawings.list(new AbortController().signal)).map((d) => d.id)).toEqual(['sol'])
  })

  test('a imagem redesenha a miniatura guardada sem ler a galeria de novo', async () => {
    let reads = 0
    const asked: Array<[string, number]> = []
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => {
        reads++
        return gallery()
      },
      rasterize: async (thumb, side) => {
        asked.push([thumb, side])
        return WEBP
      },
    })
    const signal = new AbortController().signal
    await drawings.list(signal)
    expect(await drawings.image('barco', signal)).toBe(WEBP)
    expect(reads).toBe(1)
    expect(asked).toEqual([[SVG, PENSA_PINTA_IMAGE_MAX_SIDE]])
  })

  test('depois de atualizar a lista, não usa o desenho que saiu da galeria', async () => {
    let items = gallery()
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => items,
      rasterize: async () => WEBP,
    })
    const signal = new AbortController().signal
    await drawings.list(signal)
    items = []
    await drawings.list(signal)
    await expect(drawings.image('sol', signal)).rejects.toThrow(
      'Este desenho não está mais na galeria.',
    )
  })

  test('um id ainda não lido relê a galeria; o que sumiu dá a frase certa', async () => {
    let reads = 0
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => {
        reads++
        return gallery()
      },
      rasterize: async () => WEBP,
    })
    const signal = new AbortController().signal
    expect(await drawings.image('sol', signal)).toBe(WEBP)
    expect(reads).toBe(1)
    await expect(drawings.image('outro', signal)).rejects.toThrow(
      'Este desenho não está mais na galeria.',
    )
    await expect(drawings.image('vazio', signal)).rejects.toThrow(
      'Este desenho não está mais na galeria.',
    )
  })

  test('a imagem grande demais ou fora dos formatos do quadro não vai', async () => {
    const big = `data:image/webp;base64,UklGR${'A'.repeat(PENSA_BOARD_IMAGE_MAX_CHARS)}`
    for (const result of [big, SVG, 'data:image/gif;base64,R0lGOD']) {
      const drawings = createPensaPintaDrawings('perfil-1', {
        listGallery: async () => gallery(),
        rasterize: async () => result,
      })
      await expect(drawings.image('sol', new AbortController().signal)).rejects.toThrow(
        'O desenho não coube no quadro.',
      )
    }
  })

  test('a lista cancelada não responde', async () => {
    const controller = new AbortController()
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => {
        controller.abort()
        return gallery()
      },
    })
    await expect(drawings.list(controller.signal)).rejects.toBeDefined()
  })

  test('o tamanho mantém a proporção com o lado maior no teto', () => {
    expect(pensaPintaImageSize(128, 128, 256)).toEqual({ width: 256, height: 256 })
    expect(pensaPintaImageSize(128, 64, 256)).toEqual({ width: 256, height: 128 })
    expect(pensaPintaImageSize(30, 120, 256)).toEqual({ width: 64, height: 256 })
    expect(pensaPintaImageSize(0, 0, 256)).toEqual({ width: 256, height: 256 })
  })
})

describe('o personagem do Pinta nas poses do Faísca', () => {
  test('centraliza sem cortar marcas separadas, inclusive semitransparentes', () => {
    const data = new Uint8ClampedArray(10 * 10 * 4)
    data[(1 * 10 + 4) * 4 + 3] = 1
    data[(5 * 10 + 6) * 4 + 3] = 255
    const fit = characterPlacement({ width: 10, height: 10, data })
    expect(fit?.width).toBe(18)
    expect(fit?.height).toBe(18)
    expect(fit?.x).toBeCloseTo(-4.9)
    expect(fit?.y).toBeCloseTo(-1.3)
  })

  test('preserva a tela vazia e um desenho de margem a margem', () => {
    const data = new Uint8ClampedArray(10 * 10 * 4)
    expect(characterPlacement({ width: 10, height: 10, data })).toBeNull()
    data.fill(255)
    expect(characterPlacement({ width: 10, height: 10, data })).toBeNull()
  })

  test('a mesma arte pode ser personagem ou cenário', async () => {
    const uses: unknown[] = []
    const drawings = createPensaPintaDrawings('perfil-1', {
      listGallery: async () => gallery(),
      rasterize: async (_thumb, _side, _signal, use) => {
        uses.push(use)
        return WEBP
      },
    })
    const signal = new AbortController().signal
    await drawings.image('sol', signal, 'character')
    await drawings.image('sol', signal, 'scene')
    expect(uses).toEqual(['character', 'scene'])
  })
})

test('a etiqueta só liga o personagem do Pinta quando a galeria do perfil confirma a imagem', async () => {
  const saved = { id: 'sol', name: 'meu-sol', dataUrl: PNG }
  const imported: string[] = []
  const list = async () => [
    { ...saved, role: 'sprite' as const, updatedAt: 1, thumbDataUrl: SVG },
    { ...saved, id: 'fundo', role: 'background' as const, updatedAt: 1, thumbDataUrl: SVG },
  ]
  const library = {
    list,
    import: async (id: string) => {
      imported.push(id)
      return { ok: true as const, asset: saved }
    },
  }
  const read = (id: string, image: string) =>
    importPensaActor(library, id, image, async (src, _side, _signal, use) => {
      expect([src, use]).toEqual([SVG, 'character'])
      return WEBP
    })
  expect(await read('apagado', WEBP)).toBeNull()
  expect(await read('fundo', WEBP)).toBeNull()
  expect(await read('sol', PNG)).toBeNull()
  expect(await read('sol', WEBP)).toEqual(saved)
  expect(imported).toEqual(['sol'])
})
