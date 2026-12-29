import { beforeEach, describe, expect, it } from 'bun:test'
import { COPY } from '../core/copy'
import {
  createPixelBackgroundAsset,
  createTilemapAsset,
  createTilesetAsset,
  PINTA_LIMITS,
} from '../core/project'
import { clearIdbMock, setIdbWriteGuard } from '../testing/idbMock'
import { uniqueName } from './importPlan'

const { createGalleryStore } = await import('./galleryStore')
const { setPintaStorageNamespace, listAllAssets, persistAssets } = await import('./persistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

describe('galleryStore — publicação confirmada do editor', () => {
  it('absorve o asset principal e os ligados em uma única atualização observável', () => {
    const store = createGalleryStore()
    const main = createPixelBackgroundAsset({ name: 'ceu', width: 4, height: 4 })
    const linked = createTilemapAsset({ name: 'fase', tilesetId: 'pecas', cols: 1, rows: 1 })
    let notifications = 0
    const unsubscribe = store.subscribe(() => {
      notifications += 1
    })

    store.getState().absorbMany([main, linked])

    unsubscribe()
    expect(notifications).toBe(1)
    expect(new Set(store.getState().assets.map((asset) => asset.id))).toEqual(
      new Set([main.id, linked.id]),
    )
  })
})

describe('galleryStore — modelos prontos', () => {
  it('createFromTemplate cria o sprite com o nome escolhido', async () => {
    const store = createGalleryStore()
    const asset = await store
      .getState()
      .createFromTemplate({ templateId: 'heroi', name: 'meu-heroi' })
    expect(asset?.kind).toBe('pixel-sprite')
    expect(asset?.name).toBe('meu-heroi')
    expect(store.getState().assets).toHaveLength(1)
  })

  it('modelo de MAPA entra com o tileset companheiro (2 assets, tilesetId casado)', async () => {
    const store = createGalleryStore()
    const map = await store
      .getState()
      .createFromTemplate({ templateId: 'fase-plataforma', name: 'minha-fase' })
    expect(map?.kind).toBe('tilemap')
    expect(map?.name).toBe('minha-fase')
    const assets = store.getState().assets
    expect(assets).toHaveLength(2)
    const tileset = assets.find((a) => a.kind === 'tileset')
    if (map?.kind !== 'tilemap' || !tileset) throw new Error('esperava mapa + tileset')
    expect(map.tilesetId).toBe(tileset.id)
  })

  it('projectRef do Pensa é anexado a TODOS os assets do modelo', async () => {
    const store = createGalleryStore()
    await store.getState().createFromTemplate({
      templateId: 'fase-plataforma',
      name: 'fase',
      projectRef: { id: 'p1', name: 'Meu Jogo' },
    })
    for (const a of store.getState().assets) {
      expect(a.projectRef?.id).toBe('p1')
    }
  })

  it('nome colidindo ganha sufixo (não sobrescreve)', async () => {
    const store = createGalleryStore()
    await store.getState().create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 })
    const asset = await store.getState().createFromTemplate({ templateId: 'heroi', name: 'heroi' })
    expect(asset?.name).toBe('heroi-2')
  })

  it('modelo com companheiro é atômico quando uma escrita falha', async () => {
    let writes = 0
    setIdbWriteGuard(() => {
      writes += 1
      if (writes === 2) throw new Error('disco cheio')
    })
    const store = createGalleryStore()
    const result = await store
      .getState()
      .createFromTemplate({ templateId: 'fase-plataforma', name: 'fase' })
    setIdbWriteGuard(null)

    expect(result).toBeNull()
    expect(store.getState().assets).toHaveLength(0)
    expect(await listAllAssets()).toHaveLength(0)
  })
})

describe('galleryStore — CRUD sobre o IndexedDB local', () => {
  it('create persiste, lista e devolve o asset', async () => {
    const store = createGalleryStore()
    const asset = await store
      .getState()
      .create({ kind: 'pixel-sprite', name: 'Meu Herói', frameSize: 16 })
    expect(asset).not.toBeNull()
    expect(asset?.name).toBe('meu-heroi')
    expect(store.getState().assets).toHaveLength(1)
    expect(await listAllAssets()).toHaveLength(1)
  })

  it('create com projectRef (Pensa) anexa o vínculo SANEADO e ele persiste', async () => {
    const store = createGalleryStore()
    const asset = await store.getState().create({
      kind: 'vector-sprite',
      name: 'heroi',
      frameSize: 64,
      projectRef: { id: 'pensa-1', name: 'Corrida Maluca', palette: ['#FF2121', 'lixo'] },
    })
    expect(asset?.projectRef?.name).toBe('Corrida Maluca')
    // Portão único: mesmo saneamento do load (hex minúsculo, inválido cai).
    expect(asset?.projectRef?.palette).toEqual(['#ff2121'])
    const listed = await listAllAssets()
    expect(listed[0]?.projectRef?.id).toBe('pensa-1')
  })

  it('nome inválido/duplicado → null + copy amigável', async () => {
    const store = createGalleryStore()
    expect(
      await store.getState().create({ kind: 'pixel-sprite', name: '!!!', frameSize: 16 }),
    ).toBeNull()
    expect(store.getState().mutateError).toBe(COPY.newAsset.nameInvalid)

    await store.getState().create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 })
    expect(
      await store
        .getState()
        .create({ kind: 'pixel-background', name: 'Heroi', width: 8, height: 8 }),
    ).toBeNull()
    expect(store.getState().mutateError).toBe(COPY.newAsset.nameTaken)
  })

  it('numera criações automáticas simultâneas na ordem em que são salvas', async () => {
    const store = createGalleryStore()
    const { create, createPrepared } = store.getState()
    const prepared = createPixelBackgroundAsset({ name: 'meu-desenho', width: 8, height: 8 })
    const input = { kind: 'pixel-sprite', name: 'meu-desenho', frameSize: 16 } as const
    const saved = await Promise.all([
      createPrepared(prepared),
      create(input, { autoName: true }),
      create(input, { autoName: true }),
    ])
    const names = ['meu-desenho', 'meu-desenho-2', 'meu-desenho-3']
    expect(saved.map((asset) => asset?.name)).toEqual(names)
    expect((await listAllAssets()).map((asset) => asset.name).sort()).toEqual(names)
  })

  it('continua numerando depois do sufixo 999', () => {
    const base = 'meu-personagem'
    const taken = new Set([base, ...Array.from({ length: 998 }, (_, i) => `${base}-${i + 2}`)])
    expect(uniqueName(base, taken)).toBe(`${base}-1000`)
  })

  it('rename valida unicidade e persiste', async () => {
    const store = createGalleryStore()
    const a = await store.getState().create({ kind: 'pixel-sprite', name: 'a', frameSize: 16 })
    await store.getState().create({ kind: 'pixel-sprite', name: 'b', frameSize: 16 })
    if (!a) throw new Error('asset esperado')

    expect(await store.getState().rename(a.id, 'b')).toBe(false)
    expect(store.getState().mutateError).toBe(COPY.newAsset.nameTaken)

    expect(await store.getState().rename(a.id, 'Novo Nome')).toBe(true)
    const listed = await listAllAssets()
    expect(listed.some((x) => x.name === 'novo-nome')).toBe(true)
  })

  it('duplicate cria ids NOVOS e nome com sufixo', async () => {
    const store = createGalleryStore()
    const a = await store.getState().create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 })
    if (!a) throw new Error('asset esperado')
    const copy = await store.getState().duplicate(a.id)
    expect(copy).not.toBeNull()
    expect(copy?.name).toBe('heroi-2')
    expect(copy?.id).not.toBe(a.id)
    if (copy?.kind === 'pixel-sprite' && a.kind === 'pixel-sprite') {
      expect(copy.animations[0]?.id).not.toBe(a.animations[0]?.id)
    }
    expect(store.getState().assets).toHaveLength(2)
  })

  it('duplicate reserva espaço para o sufixo em um nome de 48 caracteres', async () => {
    const store = createGalleryStore()
    const longName = 'a'.repeat(PINTA_LIMITS.maxNameChars)
    const original = await store
      .getState()
      .create({ kind: 'pixel-sprite', name: longName, frameSize: 16 })
    if (!original) throw new Error('asset esperado')

    const copy = await store.getState().duplicate(original.id)
    expect(copy?.name).toBe(`${'a'.repeat(PINTA_LIMITS.maxNameChars - 2)}-2`)
    expect(copy?.name.length).toBe(PINTA_LIMITS.maxNameChars)
  })

  it('duplicações concorrentes reservam nomes diferentes', async () => {
    const store = createGalleryStore()
    const original = await store
      .getState()
      .create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 })
    if (!original) throw new Error('asset esperado')

    const [first, second] = await Promise.all([
      store.getState().duplicate(original.id),
      store.getState().duplicate(original.id),
    ])
    expect(first).not.toBeNull()
    expect(second).not.toBeNull()
    expect(new Set(store.getState().assets.map((asset) => asset.name)).size).toBe(3)
    expect(
      store
        .getState()
        .assets.map((asset) => asset.name)
        .sort(),
    ).toEqual(['heroi', 'heroi-2', 'heroi-3'])
  })

  it('remove apaga do disco e da lista', async () => {
    const store = createGalleryStore()
    const a = await store.getState().create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 })
    if (!a) throw new Error('asset esperado')
    expect(await store.getState().remove(a.id)).toBe(true)
    expect(store.getState().assets).toHaveLength(0)
    expect(await listAllAssets()).toHaveLength(0)
  })

  it('não apaga um tileset enquanto algum mapa depende dele', async () => {
    const store = createGalleryStore()
    const tileset = await store.getState().create({ kind: 'tileset', name: 'pecas', tileSize: 16 })
    if (!tileset) throw new Error('tileset esperado')
    const map = await store.getState().create({
      kind: 'tilemap',
      name: 'fase',
      tilesetId: tileset.id,
      cols: 2,
      rows: 2,
    })
    if (!map) throw new Error('mapa esperado')

    expect(await store.getState().remove(tileset.id)).toBe(false)
    expect(
      store
        .getState()
        .assets.map((asset) => asset.id)
        .sort(),
    ).toEqual([tileset.id, map.id].sort())
    expect(await listAllAssets()).toHaveLength(2)
  })

  it('não há teto de QUANTIDADE de desenhos (como o Estúdio): 150 criações entram, e o sufixo de nome vai além de 99', async () => {
    const store = createGalleryStore()
    for (let i = 0; i < 150; i += 1) {
      await store.getState().create({ kind: 'pixel-sprite', name: `s-${i}`, frameSize: 8 })
    }
    expect(store.getState().assets).toHaveLength(150)
    expect(store.getState().mutateError).toBeNull()
    // Duplicar o mesmo desenho 120 vezes: `heroi-2` … `heroi-121` (antes o sufixo parava em 99).
    const heroi = await store
      .getState()
      .create({ kind: 'pixel-sprite', name: 'heroi', frameSize: 8 })
    if (!heroi) throw new Error('heroi esperado')
    let last: string | undefined
    for (let i = 0; i < 120; i += 1) {
      const copy = await store.getState().duplicate(heroi.id)
      last = copy?.name
    }
    expect(last).toBe('heroi-121')
  })

  it('load saneia registros corrompidos em silêncio', async () => {
    const store = createGalleryStore()
    await store.getState().create({ kind: 'pixel-sprite', name: 'bom', frameSize: 8 })
    const { idbMockDb } = await import('../testing/idbMock')
    idbMockDb('sistema-zero-pinta').set('pinta:asset:podre', { kind: 'pixel-sprite' })

    const fresh = createGalleryStore()
    await fresh.getState().load()
    expect(fresh.getState().assets).toHaveLength(1)
    expect(fresh.getState().assets[0]?.name).toBe('bom')
  })

  it('importAssets: se o persist do TILESET falhar, o mapa NÃO entra órfão', async () => {
    const { createTilesetAsset, createTilemapAsset } = await import('../core/project')
    const { setIdbWriteGuard } = await import('../testing/idbMock')
    const tileset = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const map = createTilemapAsset({ name: 'fase', tilesetId: tileset.id, cols: 2, rows: 1 })
    // Simula disco cheio SÓ no tileset (tilesets persistem antes dos mapas).
    setIdbWriteGuard((_key, value) => {
      if ((value as { kind?: string })?.kind === 'tileset') throw new Error('disco cheio')
    })
    const store = createGalleryStore()
    const res = await store.getState().importAssets([tileset, map])
    setIdbWriteGuard(null)
    // Nenhum mapa órfão: o tileset falhou → o mapa é pulado, não importado sem peças.
    expect(store.getState().assets.filter((a) => a.kind === 'tilemap')).toHaveLength(0)
    expect(res.added).toBe(0)
    expect(res.skipped).toBe(2)
  })

  it('importAssets atômico: falha de persistência não publica nenhuma metade do par', async () => {
    const store = createGalleryStore()
    const tileset = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const map = createTilemapAsset({ name: 'fase', tilesetId: tileset.id, cols: 2, rows: 1 })
    setIdbWriteGuard((_key, value) => {
      if ((value as { kind?: string })?.kind === 'tilemap') throw new Error('disco cheio')
    })

    const result = await store.getState().importAssets([tileset, map], { atomic: true })
    setIdbWriteGuard(null)

    expect(result).toEqual({ added: 0, skipped: 2 })
    expect(store.getState().mutateError).toBe(COPY.editor.saveError)
    expect(store.getState().assets).toHaveLength(0)
    expect(await listAllAssets()).toHaveLength(0)
  })

  it('importAssets religa as peças de CADA camada aos ids novos (mapa com várias peças)', async () => {
    const { addLayer } = await import('../tiles/tilemapOps')
    const { tileLayerAt } = await import('../testing/fixtures')
    const store = createGalleryStore()
    const chao = createTilesetAsset({ name: 'chao', tileSize: 16 })
    const casas = createTilesetAsset({ name: 'casas', tileSize: 16 })
    const map = addLayer(
      createTilemapAsset({ name: 'vila', tilesetId: chao.id, cols: 2, rows: 1 }),
      'Casas',
      casas.id,
    )

    const result = await store.getState().importAssets([map, casas, chao], { atomic: true })

    expect(result).toEqual({ added: 3, skipped: 0 })
    const assets = store.getState().assets
    const newChao = assets.find((a) => a.name === 'chao')
    const newCasas = assets.find((a) => a.name === 'casas')
    const newMap = assets.find((a) => a.kind === 'tilemap')
    if (newMap?.kind !== 'tilemap' || 'origin' in newMap || !newChao || !newCasas)
      throw new Error('import esperado')
    expect(newChao.id).not.toBe(chao.id)
    expect(newMap.tilesetId).toBe(newChao.id)
    expect(tileLayerAt(newMap, 1).tilesetId).toBe(newCasas.id)
    // E apagar as peças de UMA camada é recusado como as peças do mapa sempre foram.
    expect(await store.getState().remove(newCasas.id)).toBe(false)
    expect(store.getState().mutateError).toBe(COPY.gallery.tilesetInUse)
  })

  it('importAssets recusa mapa cuja biblioteca de peças não existe', async () => {
    const store = createGalleryStore()
    const map = createTilemapAsset({
      name: 'fase-solta',
      tilesetId: 'tileset-ausente',
      cols: 2,
      rows: 1,
    })

    const result = await store.getState().importAssets([map])

    expect(result).toEqual({ added: 0, skipped: 1 })
    expect(store.getState().mutateError).toBe(COPY.gallery.restoreMissingTileset)
    expect(store.getState().assets).toHaveLength(0)
  })

  it('importAssets mantém mapa solto quando as peças já estão na galeria', async () => {
    const store = createGalleryStore()
    const tileset = createTilesetAsset({ name: 'pecas-existentes', tileSize: 16 })
    store.getState().absorb(tileset)
    const map = createTilemapAsset({
      name: 'fase',
      tilesetId: tileset.id,
      cols: 2,
      rows: 1,
    })

    const result = await store.getState().importAssets([map])

    expect(result).toEqual({ added: 1, skipped: 0 })
    expect(store.getState().assets.find((asset) => asset.kind === 'tilemap')?.tilesetId).toBe(
      tileset.id,
    )
  })
})

describe('setPintaStorageNamespace — isolamento por perfil', () => {
  it('galerias de perfis diferentes não se enxergam', async () => {
    setPintaStorageNamespace('perfil-a')
    const storeA = createGalleryStore()
    await storeA.getState().create({ kind: 'pixel-sprite', name: 'do-a', frameSize: 8 })

    setPintaStorageNamespace('perfil-b')
    const storeB = createGalleryStore()
    await storeB.getState().load()
    expect(storeB.getState().assets).toHaveLength(0)

    setPintaStorageNamespace('perfil-a')
    const backA = createGalleryStore()
    await backA.getState().load()
    expect(backA.getState().assets).toHaveLength(1)
  })

  it('a fila de uma galeria continua presa ao perfil em que o store nasceu', async () => {
    const { idbMockDb, setIdbWriteGuard } = await import('../testing/idbMock')
    let releaseFirst = (): void => {}
    const blocked = new Promise<void>((resolve) => {
      releaseFirst = resolve
    })
    let writes = 0
    setIdbWriteGuard(async () => {
      writes += 1
      if (writes === 1) await blocked
    })

    setPintaStorageNamespace('perfil-a')
    const storeA = createGalleryStore()
    const first = storeA.getState().create({ kind: 'pixel-sprite', name: 'primeiro', frameSize: 8 })
    await Promise.resolve()
    const second = storeA.getState().create({ kind: 'pixel-sprite', name: 'segundo', frameSize: 8 })

    setPintaStorageNamespace('perfil-b')
    releaseFirst()
    await Promise.all([first, second])
    setIdbWriteGuard(null)

    const valuesA = [...idbMockDb('sistema-zero-pinta-perfil-a').values()] as Array<{
      name?: string
    }>
    expect(valuesA.map((asset) => asset.name).sort()).toEqual(['primeiro', 'segundo'])
    expect(idbMockDb('sistema-zero-pinta-perfil-b').size).toBe(0)
  })
})

describe('galleryStore: apagar um desenho que outro ainda usa', () => {
  async function galeria() {
    const { createPixelSpriteAsset, isObjectLayer } = await import('../core/project')
    const { createMapSet, placeMapSet } = await import('../tiles/sets')
    const { addMapObject, createMapObject } = await import('../tiles/mapObjects')
    const { addObjectLayer } = await import('../tiles/tilemapOps')
    const pecas = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const outrasPecas = createTilesetAsset({ name: 'outras', tileSize: 16 })
    const heroi = createPixelSpriteAsset({ name: 'heroi', frameSize: 16 })
    const solto = createPixelSpriteAsset({ name: 'solto', frameSize: 16 })
    const origem = createTilemapAsset({ name: 'origem', tilesetId: pecas.id, cols: 2, rows: 2 })
    const conjunto = createMapSet(origem, { col: 0, row: 0, cols: 1, rows: 1 }, 16, 'casa')
    let mapa = addObjectLayer(
      createTilemapAsset({ name: 'fase', tilesetId: pecas.id, cols: 4, rows: 4 }),
      'Coisas',
    )
    const layerId = mapa.layers.find(isObjectLayer)?.id ?? ''
    mapa = addMapObject(
      mapa,
      layerId,
      createMapObject({
        name: 'jogador',
        x: 0,
        y: 0,
        width: 16,
        height: 16,
        shape: 'art',
        art: { assetId: heroi.id },
      }),
    )
    mapa = addMapObject(
      mapa,
      layerId,
      createMapObject({
        name: 'enfeite',
        x: 16,
        y: 0,
        width: 16,
        height: 16,
        shape: 'art',
        art: { assetId: outrasPecas.id, tile: 0 },
      }),
    )
    mapa = placeMapSet(mapa, layerId, conjunto, 32, 32, 16)
    const store = createGalleryStore()
    const todos = [pecas, outrasPecas, heroi, solto, origem, conjunto, mapa]
    await persistAssets(todos)
    store.getState().absorbMany(todos)
    return { store, pecas, outrasPecas, heroi, solto, origem, conjunto, mapa }
  }

  it('🚨 peças, sprite usado como arte e conjunto com instância não saem enquanto são usados', async () => {
    const { store, pecas, outrasPecas, heroi, conjunto } = await galeria()
    const antes = store.getState().assets.length
    for (const [asset, recado] of [
      [pecas, COPY.gallery.tilesetInUse],
      // Peças usadas só como ARTE de um objeto (nenhuma camada as usa) também seguram.
      [outrasPecas, COPY.gallery.tilesetInUse],
      [heroi, COPY.gallery.drawingInUse],
      [conjunto, COPY.gallery.drawingInUse],
    ] as const) {
      expect(await store.getState().remove(asset.id), asset.name).toBe(false)
      expect(store.getState().mutateError, asset.name).toBe(recado)
    }
    expect(store.getState().assets).toHaveLength(antes)
    expect((await listAllAssets()).map((a) => a.id)).toContain(conjunto.id)
  })

  it('o que ninguém usa sai; depois de apagar quem usava, a dependência também sai', async () => {
    const { store, solto, heroi, conjunto, mapa, origem, pecas, outrasPecas } = await galeria()
    expect(await store.getState().remove(solto.id)).toBe(true)
    expect(await store.getState().remove(mapa.id)).toBe(true)
    // Sem o mapa, o sprite, o conjunto e as peças de enfeite ficam livres.
    expect(await store.getState().remove(heroi.id)).toBe(true)
    expect(await store.getState().remove(outrasPecas.id)).toBe(true)
    // As peças padrão ainda seguram: o conjunto guarda um mapa que as usa, e o mapa de origem.
    expect(await store.getState().remove(pecas.id)).toBe(false)
    expect(await store.getState().remove(conjunto.id)).toBe(true)
    expect(await store.getState().remove(pecas.id)).toBe(false)
    expect(await store.getState().remove(origem.id)).toBe(true)
    expect(await store.getState().remove(pecas.id)).toBe(true)
    expect(store.getState().assets).toEqual([])
    expect(await listAllAssets()).toEqual([])
  })
})
