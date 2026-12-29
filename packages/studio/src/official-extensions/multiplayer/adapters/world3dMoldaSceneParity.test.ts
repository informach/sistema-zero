/**
 * O cenário do Molda no Mundo 3D com o kernel qualificado (MP-38, 29/12/2026): o chão do mapa
 * publicado é o chão em que o Mundo 3D individual anda.
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm, a mesma do Jogo 3D (MP-36), do Jogo 3D Avançado (MP-37) e
 * do chão do Mundo 3D no lote D. Ela não é alargada depois da medida.
 *
 * O lado individual é o runtime REAL do Mundo 3D (o completo, o da criança que usa `loadScene`), com
 * o módulo das cenas na janela como o documento do jogo o instala: o código da criança pede o
 * cenário, o motor o abre (`importedScene`) e anda sobre a colisão dele (`importedGround` e
 * `resolveImportedMove` usam `importedScene.colisoes`, o mesmo `MundoDoTeste` medido aqui). A foto do
 * mundo é tirada com a medida do script da foto (os `loadScene` anotados, o chão do motor no centro).
 * O lado do kernel são as regras com o MAPA PUBLICADO (`withWorld3dMap` com o cenário lido pelo
 * leitor da partida: o `terreno-<hash>` e os `map-chao-…`). As sondas são as da MP-36.
 */
import { describe, expect, test } from 'bun:test'
import { resolverInicioDaCena } from '@sistemazero/molda-cenarios-motor/runtime'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { world3dPhotoMeasure } from '../../world-3d/multiplayerField'
import { type World3dMapPhoto, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { readMoldaSceneCollision } from '../moldaSceneReader'
import { measureMoldaSceneParity, type SoloSceneCollisions } from './__fixtures__/moldaSceneProbes'
import { createKitWindow, settle } from './__fixtures__/world3d/kitWindow'

const TOLERANCE = 0.01

async function measureScene(name: string, options: Parameters<typeof criarTransporteDeEnsaio>[0]) {
  const fonte = await criarTransporteDeEnsaio(options)
  let opened: { colisoes: SoloSceneCollisions } | null = null
  const scene3d = {
    carregar: async (
      id: string,
      sinal: AbortSignal,
      ajustes?: Parameters<typeof carregarCena3DDoProjeto>[3],
    ) => {
      const result = await carregarCena3DDoProjeto(id, fonte.assets, sinal, ajustes)
      opened = result as unknown as { colisoes: SoloSceneCollisions }
      return result
    },
    inicio: resolverInicioDaCena,
  }
  const source = `SZWorld3D.setup({ style: "floresta", world: 64 });
SZWorld3D.loadScene(${JSON.stringify(fonte.assetId)});
SZWorld3D.person("#f97316", "bone");`
  const window = createKitWindow({ source, scene3d })
  const measure = world3dPhotoMeasure(window.api)
  try {
    await window.run()
    await window.loaded()
    let result = window.api.exportCollisionMap()
    for (let index = 0; index < 400 && !result.ok; index++) {
      await settle(1)
      window.frame()
      result = window.api.exportCollisionMap()
    }
    if (!result.ok) throw new Error(`O mundo não ficou pronto: ${result.code}`)
    const photo = measure.finish(result.map) as World3dMapPhoto
    // O mundo abriu o cenário pedido, sem grade (o chão é o do cenário).
    expect(photo.scene).toBe('molda')
    expect(photo.scenes).toEqual([fonte.assetId])
    expect(photo.field).toBeUndefined()
    expect(typeof photo.originGround).toBe('number')
    const solo = opened as { colisoes: SoloSceneCollisions } | null
    if (!solo) throw new Error('O Mundo 3D não abriu o cenário pelo módulo das cenas.')
    const read = await readMoldaSceneCollision(
      fonte.assets,
      fonte.assetId,
      new AbortController().signal,
    )
    if (!read.ok) throw new Error(read.issue.message)
    const scene = { id: fonte.assetId, name: read.name, collision: read.collision }
    const row = await measureMoldaSceneParity(
      name,
      solo.colisoes,
      read.collision,
      read.name,
      {
        ...(options?.origem ? { origem: options.origem } : {}),
        ...(options?.colunas ? { colunas: options.colunas } : {}),
        ...(options?.passo ? { passo: options.passo } : {}),
      },
      async (rules) => {
        const merged = await withWorld3dMap(rules, photo, scene)
        if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
        const ground = merged.map.assets.filter((asset) => asset.id.startsWith('terreno-'))
        const meshes = ground.filter((asset) => asset.kind === 'packed-trimesh')
        // O mapa da tela confere o mundo pelas amostras da foto.
        expect(merged.map.terrainCheck?.heights).toEqual(photo.terrain.heights)
        return {
          rules: merged.rules,
          scene: {
            meshes: meshes.length,
            plates: ground.length - meshes.length,
            triangles: meshes.reduce(
              (sum, asset) => sum + (asset.kind === 'packed-trimesh' ? asset.triangleCount : 0),
              0,
            ),
          },
        }
      },
    )
    expect(row.sondas).toBe(row.sondasPedidas)
    expect(row.sondasPedidas).toBeGreaterThan(30)
    return row
  } finally {
    window.api.disposeAll()
  }
}

describe('o chão do mapa do Mundo 3D é o chão do cenário do Molda do jogo individual (1 cm)', () => {
  test('cenário com colinas no terreno de sempre (malha) e uma rampa', async () => {
    const row = await measureScene('mundo-colinas-malha', { comRelevo: true, comRampa: true })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo (mundos grandes): placas de heightfield', async () => {
    const row = await measureScene('mundo-colinas-campo', { comRelevo: true, relevoEmCampo: true })
    expect(row.placas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo com buraco: a placa do buraco vai como malha, sem chão no buraco', async () => {
    const row = await measureScene('mundo-campo-com-buraco', {
      comRelevo: true,
      relevoEmCampo: true,
      comBuraco: true,
    })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)
})
