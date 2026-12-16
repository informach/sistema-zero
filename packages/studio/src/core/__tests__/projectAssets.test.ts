import { describe, expect, it } from 'bun:test'
import { ASSET_LIBRARY } from '../../asset-library/catalog'
import {
  asset3DManifest,
  assetManifest,
  createEmptyProject,
  isValidAssetDataUrl,
  normalizeAssetName,
  PROJECT_ASSET_LIMITS,
  type ProjectAsset,
  sanitizeProjectAssets,
  soundManifest,
} from '../project'

const PNG = 'data:image/png;base64,AAAA'
const WEBP = 'data:image/webp;base64,BBBB'
const MP3 = 'data:audio/mpeg;base64,CCCC'

function base64DataUrl(mime: string, bytes: readonly number[]): string {
  const binary = String.fromCharCode(...bytes)
  return `data:${mime};base64,${btoa(binary)}`
}

const GLB = base64DataUrl(
  'model/gltf-binary',
  [0x67, 0x6c, 0x54, 0x46, 0x02, 0x00, 0x00, 0x00, 0x0c, 0x00, 0x00, 0x00],
)
const HDR = base64DataUrl(
  'image/vnd.radiance',
  Array.from(new TextEncoder().encode('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n')),
)

describe('normalizeAssetName', () => {
  it('kebabiza, remove acento e minúsculiza', () => {
    expect(normalizeAssetName('Herói do Mar')).toBe('heroi-do-mar')
    expect(normalizeAssetName('Hero_01')).toBe('hero-01')
    expect(normalizeAssetName('  --espaços--  ')).toBe('espacos')
  })

  it('rejeita nomes vazios ou só de símbolos', () => {
    expect(normalizeAssetName('   ')).toBeNull()
    expect(normalizeAssetName('!@#$')).toBeNull()
    expect(normalizeAssetName('---')).toBeNull()
  })

  it('rejeita nome longo demais', () => {
    expect(normalizeAssetName('a'.repeat(49))).toBeNull()
    expect(normalizeAssetName('a'.repeat(48))).toBe('a'.repeat(48))
  })
})

describe('isValidAssetDataUrl', () => {
  it('aceita data:image/ e data:audio/ dentro do teto de cada um', () => {
    expect(isValidAssetDataUrl(PNG)).toBe(true)
    expect(isValidAssetDataUrl(MP3)).toBe(true)
    expect(isValidAssetDataUrl('http://x/img.png')).toBe(false)
    expect(isValidAssetDataUrl('data:text/html;base64,AAAA')).toBe(false)
    // Estoura o teto por-imagem (dinâmico p/ sobreviver a aumentos de cota).
    expect(
      isValidAssetDataUrl(
        `data:image/png;base64,${'A'.repeat(PROJECT_ASSET_LIMITS.maxAssetDataUrlChars)}`,
      ),
    ).toBe(false)
  })

  it('o parâmetro kind exige o prefixo casado', () => {
    expect(isValidAssetDataUrl(PNG, 'image')).toBe(true)
    expect(isValidAssetDataUrl(PNG, 'audio')).toBe(false) // imagem não passa como som
    expect(isValidAssetDataUrl(MP3, 'audio')).toBe(true)
    expect(isValidAssetDataUrl(MP3, 'image')).toBe(false)
  })

  it('áudio tem teto próprio (bem maior que o de imagem)', () => {
    // Tamanho > teto de imagem mas < teto de áudio: só vale como áudio.
    const size = PROJECT_ASSET_LIMITS.maxAssetDataUrlChars + 1000
    expect(isValidAssetDataUrl(`data:audio/mpeg;base64,${'A'.repeat(size)}`, 'audio')).toBe(true)
    expect(
      isValidAssetDataUrl(
        `data:audio/mpeg;base64,${'A'.repeat(PROJECT_ASSET_LIMITS.maxAudioDataUrlChars)}`,
        'audio',
      ),
    ).toBe(false)
  })

  // ⚠️ KTX2/Draco ficaram de FORA: o transcoder é WebAssembly e a CSP do preview
  // não tem `wasm-unsafe-eval` (decisão de segurança infantil) — seriam assets que
  // VALIDAM mas nunca CARREGAM. Textura comum segue por `kind: 'image'`.
  it('valida GLB v2 e HDR por extensão, MIME e assinatura', () => {
    expect(isValidAssetDataUrl(GLB, 'model3d', 'nave.glb')).toBe(true)
    expect(isValidAssetDataUrl(HDR, 'environment3d', 'ceu.hdr')).toBe(true)

    // extensão precisa casar com o kind
    expect(isValidAssetDataUrl(GLB, 'model3d', 'nave.hdr')).toBe(false)
    expect(isValidAssetDataUrl(HDR, 'environment3d', 'ceu.glb')).toBe(false)
    // MIME precisa casar com o kind (bytes de GLB anunciados como HDR)
    expect(isValidAssetDataUrl(GLB, 'environment3d', 'ceu.hdr')).toBe(false)
    // sem nome de arquivo não dá: a extensão faz parte do contrato
    expect(isValidAssetDataUrl(GLB, 'model3d')).toBe(false)
    // glTF v1 é recusado: o three só abre v2
    expect(
      isValidAssetDataUrl(
        base64DataUrl('model/gltf-binary', [0x67, 0x6c, 0x54, 0x46, 0x01, 0, 0, 0]),
        'model3d',
        'antigo.glb',
      ),
    ).toBe(false)
    // assinatura precisa casar: .glb com bytes que não são glTF
    expect(
      isValidAssetDataUrl(
        base64DataUrl('model/gltf-binary', [1, 2, 3, 4, 5, 6, 7, 8]),
        'model3d',
        'x.glb',
      ),
    ).toBe(false)
  })

  it('3D respeita o teto próprio (bem maior que o de imagem)', () => {
    const big = `data:model/gltf-binary;base64,${'A'.repeat(PROJECT_ASSET_LIMITS.maxModel3DDataUrlChars)}`
    expect(isValidAssetDataUrl(big, 'model3d', 'grande.glb')).toBe(false)
  })
})

describe('sanitizeProjectAssets', () => {
  it('normaliza, deduplica por nome e descarta dataUrl inválido', () => {
    const out = sanitizeProjectAssets([
      { kind: 'image', name: 'Herói', dataUrl: PNG, source: 'upload' },
      { kind: 'image', name: 'herói', dataUrl: PNG }, // duplicado pós-normalização
      { kind: 'image', name: 'mau', dataUrl: 'http://evil' }, // dataUrl inválido
      {
        kind: 'image',
        name: 'mapa',
        dataUrl: WEBP,
        source: 'library',
        libId: 'lib-1',
        width: 64,
        height: 64,
      },
      { kind: 'audio', name: 'som-ruim', dataUrl: PNG }, // áudio com dataUrl de IMAGEM: prefixo errado, descartado
      { kind: 'audio', name: 'Explosão', dataUrl: MP3 }, // áudio válido: sobrevive
    ])
    expect(out.map((a) => a.name)).toEqual(['heroi', 'mapa', 'explosao'])
    const mapa = out.find((a) => a.name === 'mapa') as ProjectAsset
    expect(mapa.source).toBe('library')
    expect(mapa.libId).toBe('lib-1')
    expect(mapa.width).toBe(64)
    const som = out.find((a) => a.name === 'explosao') as ProjectAsset
    expect(som.kind).toBe('audio')
    expect(som.dataUrl).toBe(MP3)
  })

  it('preserva `libOrigin` (pinta/molda) só nos assets da biblioteca e descarta valor inválido', () => {
    const out = sanitizeProjectAssets([
      {
        kind: 'image',
        name: 'grama',
        dataUrl: PNG,
        source: 'library',
        libId: 'personal:t1',
        libOrigin: 'molda',
      },
      {
        kind: 'image',
        name: 'heroi',
        dataUrl: PNG,
        source: 'library',
        libId: 'personal:d1',
        libOrigin: 'pinta',
      },
      {
        kind: 'image',
        name: 'lixo',
        dataUrl: PNG,
        source: 'library',
        libId: 'personal:x',
        libOrigin: 'zappy',
      },
      // Upload nunca tem origem (o campo só faz sentido junto do `libId`).
      { kind: 'image', name: 'foto', dataUrl: PNG, source: 'upload', libOrigin: 'molda' },
    ])
    expect(out.map((a) => a.libOrigin)).toEqual(['molda', 'pinta', undefined, undefined])
  })

  it('preserva a origem `lesson-art` (o desenho da vaga de arte) e trata origem estranha como upload', () => {
    const out = sanitizeProjectAssets([
      { kind: 'image', name: 'minha-chave', dataUrl: PNG, source: 'lesson-art', libId: 'x' },
      { kind: 'image', name: 'outra', dataUrl: PNG, source: 'zappy' },
    ])
    expect(out.map((a) => a.source)).toEqual(['lesson-art', 'upload'])
    // O `libId` é só da biblioteca: o desenho da aula não carrega vínculo com nenhuma.
    expect(out[0]?.libId).toBeUndefined()
  })

  it('preserva a marca da fala gravada (`capture: microphone`) só nos sons', () => {
    const out = sanitizeProjectAssets([
      { kind: 'audio', name: 'oi-gato', dataUrl: MP3, source: 'upload', capture: 'microphone' },
      { kind: 'audio', name: 'pulo', dataUrl: MP3, source: 'upload', capture: 'camera' },
      { kind: 'image', name: 'gato', dataUrl: PNG, source: 'upload', capture: 'microphone' },
      { kind: 'audio', name: 'musica', dataUrl: MP3, source: 'upload' },
    ])
    expect(out.map((a) => a.capture)).toEqual(['microphone', undefined, undefined, undefined])
    expect(out.map((a) => 'capture' in a)).toEqual([true, false, false, false])
  })

  it('preserva a marca de fundo (`background`, o cenário da Cena Viva) só nas imagens', () => {
    const out = sanitizeProjectAssets([
      { kind: 'image', name: 'castelo', dataUrl: PNG, source: 'upload', background: true },
      { kind: 'image', name: 'gato', dataUrl: PNG, source: 'upload', background: 'sim' },
      { kind: 'audio', name: 'pulo', dataUrl: MP3, source: 'upload', background: true },
      { kind: 'image', name: 'peixe', dataUrl: PNG, source: 'upload' },
    ])
    expect(out.map((a) => a.background)).toEqual([true, undefined, undefined, undefined])
    expect(out.map((a) => 'background' in a)).toEqual([true, false, false, false])
  })

  it('respeita o orçamento total (descarta o que estoura)', () => {
    // Dinâmico sobre os tetos: cada imagem ~metade do limite por-imagem (válida),
    // e quantidade suficiente para a SOMA estourar o orçamento total — sem encostar
    // no teto de QUANTIDADE (senão seria esse o limitante, não o orçamento).
    const each = Math.floor(PROJECT_ASSET_LIMITS.maxAssetDataUrlChars / 2)
    const big = `data:image/png;base64,${'A'.repeat(each)}`
    const count = Math.min(
      PROJECT_ASSET_LIMITS.maxAssetsCount,
      Math.ceil(PROJECT_ASSET_LIMITS.maxAssetsTotalChars / big.length) + 4,
    )
    const many = Array.from({ length: count }, (_, i) => ({
      kind: 'image' as const,
      name: `img-${i}`,
      dataUrl: big,
    }))
    const out = sanitizeProjectAssets(many)
    // A soma estoura o orçamento → não cabem todos.
    expect(out.length).toBeLessThan(count)
    expect(out.length).toBeGreaterThan(0)
  })

  it('tolera entradas não-array/lixo', () => {
    expect(sanitizeProjectAssets(undefined)).toEqual([])
    expect(sanitizeProjectAssets('x')).toEqual([])
    expect(sanitizeProjectAssets([null, 1, 'a'])).toEqual([])
  })

  it('preserva assets 3D válidos e descarta metadados de arquivo inconsistentes', () => {
    const out = sanitizeProjectAssets([
      { kind: 'model3d', name: 'Nave', dataUrl: GLB, originalFileName: 'nave.glb' },
      { kind: 'environment3d', name: 'Céu', dataUrl: HDR, originalFileName: 'ceu.hdr' },
      { kind: 'model3d', name: 'falso', dataUrl: GLB, originalFileName: 'falso.hdr' }, // ext ≠ kind
      { kind: 'model3d', name: 'sem-nome', dataUrl: GLB }, // sem originalFileName
    ])
    expect(out.map((asset) => asset.kind)).toEqual(['model3d', 'environment3d'])
    expect(out.map((asset) => asset.originalFileName)).toEqual(['nave.glb', 'ceu.hdr'])
  })
})

describe('imagens de uma cena do Molda', () => {
  it('passam do teto das imagens soltas sem abrir esse teto para as outras imagens', () => {
    const grande = `data:image/png;base64,${'A'.repeat(PROJECT_ASSET_LIMITS.maxAssetDataUrlChars + 100)}`
    const out = sanitizeProjectAssets([
      {
        id: 'ceu',
        kind: 'image',
        name: 'ceu-360',
        dataUrl: grande,
        source: 'library',
        libId: 'cenario-recurso:abc',
      },
      { id: 'solta', kind: 'image', name: 'solta', dataUrl: grande, source: 'upload' },
      {
        id: 'outra-lib',
        kind: 'image',
        name: 'outra',
        dataUrl: grande,
        source: 'library',
        libId: 'lib-1',
      },
    ])
    expect(out.map((a) => a.name)).toEqual(['ceu-360'])
  })
})

describe('assetManifest', () => {
  it('mapeia nome → dataUrl, só imagens (ignora áudio e ausência)', () => {
    const assets = sanitizeProjectAssets([
      { kind: 'image', name: 'heroi', dataUrl: PNG },
      { kind: 'image', name: 'mapa', dataUrl: WEBP },
      { kind: 'audio', name: 'som', dataUrl: MP3 },
    ])
    expect(assetManifest(assets)).toEqual({ heroi: PNG, mapa: WEBP })
    expect(assetManifest(undefined)).toEqual({})
  })
})

describe('soundManifest', () => {
  it('mapeia nome → dataUrl, só áudio (ignora imagem e ausência)', () => {
    const assets = sanitizeProjectAssets([
      { kind: 'image', name: 'heroi', dataUrl: PNG },
      { kind: 'audio', name: 'explosao', dataUrl: MP3 },
      { kind: 'audio', name: 'moeda', dataUrl: 'data:audio/wav;base64,DDDD' },
    ])
    expect(soundManifest(assets)).toEqual({
      explosao: MP3,
      moeda: 'data:audio/wav;base64,DDDD',
    })
    expect(soundManifest(undefined)).toEqual({})
  })
})

describe('asset3DManifest', () => {
  it('separa os binários 3D com tipo e nome de arquivo confiáveis', () => {
    const assets = sanitizeProjectAssets([
      { kind: 'image', name: 'icone', dataUrl: PNG },
      { kind: 'model3d', name: 'nave', dataUrl: GLB, originalFileName: 'nave.glb' },
      { kind: 'environment3d', name: 'ceu', dataUrl: HDR, originalFileName: 'ceu.hdr' },
    ])
    expect(asset3DManifest(assets)).toEqual({
      nave: { kind: 'model3d', dataUrl: GLB, fileName: 'nave.glb' },
      ceu: { kind: 'environment3d', dataUrl: HDR, fileName: 'ceu.hdr' },
    })
    // imagem e áudio NÃO entram; ausência devolve {}
    expect(asset3DManifest(undefined)).toEqual({})
  })

  it('imagem comum não vaza para o manifesto 3D nem o 3D para o de imagem', () => {
    const assets = sanitizeProjectAssets([
      { kind: 'image', name: 'icone', dataUrl: PNG },
      { kind: 'model3d', name: 'nave', dataUrl: GLB, originalFileName: 'nave.glb' },
    ])
    expect(assetManifest(assets)).toEqual({ icone: PNG })
    expect(Object.keys(asset3DManifest(assets))).toEqual(['nave'])
  })
})

describe('createEmptyProject', () => {
  it('nasce com assets: [] (retrocompatível)', () => {
    expect(createEmptyProject('id', 'Nome').assets).toEqual([])
  })
})

describe('starter pack (asset-library)', () => {
  it('todo item é um data:image válido com nome kebab normalizado e id único', () => {
    const ids = new Set<string>()
    const names = new Set<string>()
    for (const lib of ASSET_LIBRARY) {
      expect(isValidAssetDataUrl(lib.dataUrl)).toBe(true)
      expect(normalizeAssetName(lib.name)).toBe(lib.name)
      expect(ids.has(lib.id)).toBe(false)
      expect(names.has(lib.name)).toBe(false)
      ids.add(lib.id)
      names.add(lib.name)
    }
  })

  it('o pack inteiro sobrevive ao sanitizeProjectAssets (entra no projeto sem perdas)', () => {
    const asProjectShape = ASSET_LIBRARY.map((lib) => ({
      kind: 'image' as const,
      name: lib.name,
      dataUrl: lib.dataUrl,
      source: 'library' as const,
      libId: lib.id,
      width: lib.width,
      height: lib.height,
    }))
    expect(sanitizeProjectAssets(asProjectShape)).toHaveLength(ASSET_LIBRARY.length)
  })
})
