/**
 * O cenário do Molda na compilação do Jogo 3D (MP-36, 28/12/2026): o compilador real lê a cena do
 * projeto e põe a colisão dela nas regras; o que não cabe é recusado com o lugar e o que mudar.
 * Antes (lote D) todo projeto com `loadScene` era recusado no caminho `$.scene`.
 */
import { describe, expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import type { World3dMapPhoto } from '../../world-3d/multiplayerMap'
import { flatWorld3dMap } from '../__tests__/world3dMap'
import { game3dRulesScript } from '../adapters/__fixtures__/game3d/rules'
import { game3dAdvancedProjectScript } from '../adapters/__fixtures__/game3dAdvanced/rules'
import { world3dProjectScript } from '../adapters/__fixtures__/world3d/rules'
import { MOLDA_SCENE_PLATE_CELLS, moldaScenePieces, withMoldaSceneCollision } from '../moldaScene'
import { readMoldaSceneCollision } from '../moldaSceneReader'
import { compileMultiplayerProject } from './index'

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

function input(
  engineId: 'game-3d' | 'game-3d-advanced' | 'world-3d',
  script: string,
  assets: unknown[],
) {
  return {
    project: {
      formatVersion: 3,
      id: 'multiplayer-molda',
      name: 'Parque no cenário',
      createdAt: 1,
      updatedAt: 2,
      assets,
      ir: null,
      blocksState: null,
      installedExtensions: [
        { id: engineId, version: '1.0.0', installedAt: 1 },
        { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
      ],
      programmingLanguage: 'javascript',
      kind: 'classic',
      mode: 'bridge',
      runtime: {
        profileId: 'javascript-web',
        releaseId: 'adapter-game3d-1',
        manifestSha256: 'a'.repeat(64),
      },
      files: {
        'index.html': '<canvas id="palco" width="480" height="270"></canvas>',
        'style.css': '',
        'script.js': script,
      },
    },
    descriptor: {
      engineId,
      language: 'javascript' as const,
      engineVersion: '1.0.0',
      adapterVersion: '1.0.0',
      engineHash: 'c'.repeat(64),
      protocolVersion: 1 as const,
    },
    kernelHash: 'b'.repeat(64),
    minimumPlayers: 2 as const,
  }
}

const withScene = (id: string, extra = '') =>
  `${game3dRulesScript('cooperative')}
SZGame3D.runProject(function () {
  var cena = SZGame3D.createScene('palco');
  SZGame3D.loadScene(cena, ${JSON.stringify(id)});${extra}
});`

/** O Mundo 3D com o cenário: as regras da fixture e o bloco de cenário em "Ao iniciar". */
const worldWithScene = (id: string) =>
  `${world3dProjectScript('cooperative', flatWorld3dMap())}
SZWorld3D.loadScene(${JSON.stringify(id)});`

/** A foto de um mundo que abriu o cenário (sem grade; o chão do motor no centro). */
function scenePhoto(id: string): World3dMapPhoto {
  const { field: _field, ...flat } = flatWorld3dMap()
  return {
    ...flat,
    worldSize: 64,
    bounds: { minX: -30.5, maxX: 30.5, minZ: -30.5, maxZ: 30.5 },
    terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 64, sizeZ: 64 },
    scene: 'molda',
    scenes: [id],
    originGround: 0,
  }
}

describe('o cenário do Molda no Jogo 3D (MP-36)', () => {
  test('compila com o chão e as paredes do cenário nas regras, depois das regras da criança', async () => {
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    const result = await compileMultiplayerProject(
      input('game-3d', withScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    const scene = result.rules.entities.filter((e) => e.id.startsWith('cenario-molda-'))
    expect(scene.length).toBeGreaterThan(0)
    for (const definition of scene) {
      expect(definition.bodyKind).toBe('static')
      expect(definition.owner).toBe('world')
    }
    const meshes = result.rules.assets.filter((a) => a.kind === 'packed-trimesh')
    expect(meshes.length).toBeGreaterThan(0)
    // As regras da criança continuam as mesmas, na frente; o cenário vem depois.
    expect(result.declarationRules?.entities.map((e) => e.id)).toEqual(
      result.rules.entities.filter((e) => !e.id.startsWith('cenario-molda-')).map((e) => e.id),
    )
    expect(validateRules(result.rules).ok).toBe(true)
    // A mesma cena compila nos mesmos bytes (o mesmo hash das regras).
    const again = await compileMultiplayerProject(
      input('game-3d', withScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!again.ok) throw new Error('A segunda compilação falhou.')
    expect(again.manifest.rulesHash).toBe(result.manifest.rulesHash)
  }, 60_000)

  test('recusa com o lugar: cenário que não está no projeto, nome que não é fixo e dois cenários', async () => {
    const fonte = await criarTransporteDeEnsaio()
    const missing = await compileMultiplayerProject(
      input('game-3d', withScene('cenario-que-nao-existe'), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    expect(missing.ok).toBe(false)
    if (missing.ok) throw new Error('deveria recusar')
    expect(missing.diagnostics[0]?.path).toBe('$.scene')
    expect(missing.diagnostics[0]?.message).toContain('não está neste projeto')
    expect(missing.diagnostics[0]?.location).toBeDefined()

    const notFixed = await compileMultiplayerProject(
      input(
        'game-3d',
        `${game3dRulesScript('cooperative')}
SZGame3D.runProject(function () {
  var cena = SZGame3D.createScene('palco');
  var qual = 'x';
  SZGame3D.loadScene(cena, qual);
});`,
        fonte.assets,
      ),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (notFixed.ok) throw new Error('deveria recusar o nome que não é fixo')
    expect(notFixed.diagnostics[0]?.message).toContain('nome fixo')

    const two = await compileMultiplayerProject(
      input(
        'game-3d',
        withScene(fonte.assetId, `\n  SZGame3D.loadScene(cena, "outro-cenario");`),
        fonte.assets,
      ),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (two.ok) throw new Error('deveria recusar dois cenários')
    expect(two.diagnostics[0]?.message).toContain('um cenário do Molda só')
  }, 60_000)

  test('sem o leitor aprovado da cena, o cenário é recusado (falha fechada)', async () => {
    const fonte = await criarTransporteDeEnsaio()
    const result = await compileMultiplayerProject(
      input('game-3d', withScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER },
    )
    if (result.ok) throw new Error('deveria recusar sem o leitor')
    expect(result.diagnostics[0]?.path).toBe('$.scene')
    expect(result.diagnostics[0]?.message).toContain('ambiente aprovado')
  }, 60_000)

  test('MP-38: o Mundo 3D compila com o chão do cenário no mapa (as mesmas peças do Jogo 3D)', async () => {
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    let asked = 0
    const result = await compileMultiplayerProject(
      input('world-3d', worldWithScene(fonte.assetId), fonte.assets),
      {
        pythonParser: JS_ONLY_PARSER,
        readMoldaSceneCollision,
        async captureWorld3dCollisionMap() {
          asked++
          return scenePhoto(fonte.assetId)
        },
      },
    )
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    expect(asked).toBe(1)
    const map = result.world3dMap
    if (!map) throw new Error('sem o mapa publicado')
    expect(map.scene?.id).toBe(fonte.assetId)
    // O chão do mapa é o do cenário: o `terreno-<hash>` com as malhas e as placas do leitor, sem os
    // corpos `cenario-molda-` do Jogo 3D e sem as paredes dos limites.
    expect(result.rules.entities.some((e) => e.id.startsWith('cenario-molda-'))).toBe(false)
    const terrain = result.rules.entities.find((e) => e.id.startsWith('terreno-'))
    if (!terrain) throw new Error('sem o terreno do mapa')
    const read = await readMoldaSceneCollision(
      fonte.assets,
      fonte.assetId,
      new AbortController().signal,
    )
    if (!read.ok) throw new Error(read.issue.message)
    const pieces = moldaScenePieces(read.collision)
    const meshes = map.assets.filter(
      (asset) => asset.kind === 'packed-trimesh' && asset.id.startsWith('terreno-'),
    )
    expect(meshes.map(({ id: _id, kind: _kind, ...mesh }) => mesh)).toEqual(
      pieces.meshes.map((mesh) => ({ ...mesh })),
    )
    expect(map.assets.some((asset) => asset.kind === 'box')).toBe(false)
    // A água e a queda do cenário: a regra de tick e os campos no corpo dos jogadores.
    expect(result.rules.actions.some((action) => action.id === 'agua-resgate')).toBe(true)
    // A mesma compilação duas vezes dá o mesmo hash.
    const again = await compileMultiplayerProject(
      input('world-3d', worldWithScene(fonte.assetId), fonte.assets),
      {
        pythonParser: JS_ONLY_PARSER,
        readMoldaSceneCollision,
        captureWorld3dCollisionMap: async () => scenePhoto(fonte.assetId),
      },
    )
    if (!again.ok) throw new Error(JSON.stringify(again.diagnostics))
    expect(again.manifest.rulesHash).toBe(result.manifest.rulesHash)
  }, 60_000)

  test('MP-38: a foto de um mundo que não abriu o cenário pedido é recusada', async () => {
    const fonte = await criarTransporteDeEnsaio()
    const other = await compileMultiplayerProject(
      input('world-3d', worldWithScene(fonte.assetId), fonte.assets),
      {
        pythonParser: JS_ONLY_PARSER,
        readMoldaSceneCollision,
        captureWorld3dCollisionMap: async () => ({
          ...scenePhoto(fonte.assetId),
          scenes: ['outro'],
        }),
      },
    )
    if (other.ok) throw new Error('deveria recusar o cenário trocado')
    expect(other.diagnostics[0]?.message).toContain('cenário diferente')
    const closed = await compileMultiplayerProject(
      input('world-3d', worldWithScene(fonte.assetId), fonte.assets),
      {
        pythonParser: JS_ONLY_PARSER,
        readMoldaSceneCollision,
        captureWorld3dCollisionMap: async () => ({ ...scenePhoto(fonte.assetId), scene: null }),
      },
    )
    if (closed.ok) throw new Error('deveria recusar o mundo sem o cenário')
    expect(closed.diagnostics[0]?.message).toContain('não abriu o cenário do Molda')
  }, 60_000)

  test('MP-38: o cenário ausente do Mundo 3D é recusado antes da foto do mundo', async () => {
    const fonte = await criarTransporteDeEnsaio()
    let asked = false
    const result = await compileMultiplayerProject(
      input('world-3d', worldWithScene('nao-existe'), fonte.assets),
      {
        pythonParser: JS_ONLY_PARSER,
        readMoldaSceneCollision,
        async captureWorld3dCollisionMap() {
          asked = true
          return scenePhoto('nao-existe')
        },
      },
    )
    if (result.ok) throw new Error('deveria recusar')
    expect(result.diagnostics[0]?.path).toBe('$.scene')
    expect(result.diagnostics[0]?.message).toContain('não está neste projeto')
    expect(asked).toBe(false)
  }, 60_000)
})

/** O projeto do Avançado como a criança o escreve: o cenário pedido dentro da receita. */
const advancedWithScene = (id: string, extra = '') =>
  game3dAdvancedProjectScript(
    'cooperative',
    `SZGameKit3D.runProject(function () {
  var k = window.SZGameKit3D;
  k.setup({ width: 480, height: 270, world: 80 });
  k.loadScene(${JSON.stringify(id)});${extra}
  k.defineMold('heroi', { health: 3, speed: 4 }, function () {
    k.part({ shape: 'box', color: '#f97316', w: 0.8, h: 1.4, d: 0.8, x: 0, y: 0.7, z: 0 });
  });
});
SZGameKit3D.start();`,
  )

describe('o cenário do Molda no Jogo 3D Avançado (MP-37)', () => {
  test('compila com o chão e as paredes do cenário nas regras, como no Jogo 3D', async () => {
    const fonte = await criarTransporteDeEnsaio({ comRampa: true })
    const result = await compileMultiplayerProject(
      input('game-3d-advanced', advancedWithScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    const scene = result.rules.entities.filter((e) => e.id.startsWith('cenario-molda-'))
    expect(scene.length).toBeGreaterThan(0)
    for (const definition of scene) {
      expect(definition.bodyKind).toBe('static')
      expect(definition.owner).toBe('world')
    }
    expect(result.rules.assets.some((a) => a.kind === 'packed-trimesh')).toBe(true)
    // As regras da criança na frente, o cenário depois.
    expect(result.declarationRules?.entities.map((e) => e.id)).toEqual(
      result.rules.entities.filter((e) => !e.id.startsWith('cenario-molda-')).map((e) => e.id),
    )
    expect(validateRules(result.rules).ok).toBe(true)
    // O mesmo cenário, lido no Jogo 3D, põe as mesmas peças nas regras.
    const game3d = await compileMultiplayerProject(
      input('game-3d', withScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!game3d.ok) throw new Error(JSON.stringify(game3d.diagnostics))
    const pieces = (rules: typeof result.rules) =>
      rules.assets.filter((asset) => asset.id.startsWith('cenario-molda-'))
    expect(pieces(result.rules).length).toBeGreaterThan(0)
    expect(pieces(result.rules)).toEqual(pieces(game3d.rules))
    // A mesma cena compila nos mesmos bytes.
    const again = await compileMultiplayerProject(
      input('game-3d-advanced', advancedWithScene(fonte.assetId), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!again.ok) throw new Error('A segunda compilação falhou.')
    expect(again.manifest.rulesHash).toBe(result.manifest.rulesHash)
  }, 60_000)

  test('recusa com o lugar: dois cenários e o cenário que não está no projeto', async () => {
    const fonte = await criarTransporteDeEnsaio()
    const two = await compileMultiplayerProject(
      input(
        'game-3d-advanced',
        advancedWithScene(fonte.assetId, `\n  k.loadScene("outro-cenario");`),
        fonte.assets,
      ),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (two.ok) throw new Error('deveria recusar dois cenários')
    expect(two.diagnostics[0]?.path).toBe('$.scene')
    expect(two.diagnostics[0]?.message).toContain('um cenário do Molda só')
    expect(two.diagnostics[0]?.location).toBeDefined()
    const missing = await compileMultiplayerProject(
      input('game-3d-advanced', advancedWithScene('cenario-que-nao-existe'), fonte.assets),
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (missing.ok) throw new Error('deveria recusar o cenário ausente')
    expect(missing.diagnostics[0]?.message).toContain('não está neste projeto')
  }, 60_000)
})

describe('as peças do cenário (puro)', () => {
  const field = (colunas: number, linhas: number, buracos?: number[]) => ({
    origem: { x: -10, z: 4 },
    passo: 2,
    colunas,
    linhas,
    alturas: Array.from({ length: (colunas + 1) * (linhas + 1) }, (_, i) => (i % 7) * 0.25),
    ...(buracos ? { buracos } : {}),
  })

  test('o campo vira placas de até 64 células, centradas, com as alturas coluna por coluna', () => {
    const pieces = moldaScenePieces({ triangulos: [], campo: field(100, 3) })
    expect(pieces.meshes).toHaveLength(0)
    expect(pieces.plates).toHaveLength(2)
    const [a, b] = pieces.plates
    expect(a).toMatchObject({ rows: 4, columns: MOLDA_SCENE_PLATE_CELLS + 1 })
    expect(a?.scale).toEqual([128, 1, 6])
    expect(a?.position).toEqual([-10 + 64, 0, 4 + 3])
    expect(b).toMatchObject({ rows: 4, columns: 37 })
    // A primeira coluna (x = 0) vem inteira antes da segunda: z varia mais rápido.
    const heights = a!.millimetres.split(',').map(Number)
    const h = (col: number, row: number) => Math.round(((row * 101 + col) % 7) * 250)
    expect(heights.slice(0, 5)).toEqual([h(0, 0), h(0, 1), h(0, 2), h(0, 3), h(1, 0)])
  })

  test('a placa com buraco vai como malha, sem os triângulos das células do buraco', () => {
    const holes = new Array(4 * 3).fill(0)
    holes[5] = 1
    const pieces = moldaScenePieces({ triangulos: [], campo: field(4, 3, holes) })
    expect(pieces.plates).toHaveLength(0)
    expect(pieces.triangles).toBe((4 * 3 - 1) * 2)
  })

  test('a malha é repartida no teto de triângulos de um asset', () => {
    const triangles: number[] = []
    for (let i = 0; i < 9000; i++) triangles.push(i, 0, 0, i, 0, 1, i + 1, 0, 0)
    const pieces = moldaScenePieces({ triangulos: triangles, campo: null })
    // Cada triângulo traz dois vértices novos: o teto de 8.192 vértices reparte em três malhas.
    expect(pieces.meshes.length).toBe(3)
    expect(pieces.triangles).toBe(9000)
    for (const mesh of pieces.meshes) {
      expect(mesh.triangleCount).toBeLessThanOrEqual(8192)
      expect(mesh.vertexCount).toBeLessThanOrEqual(8192)
    }
  })

  test('o cenário grande demais é recusado com o quadro mais carregado', async () => {
    const triangles: number[] = []
    // 40 mil triângulos em volta de (100, 100): passa do orçamento de geometria da partida.
    for (let i = 0; i < 40_000; i++) {
      const x = 80 + (i % 200) * 0.2,
        z = 80 + Math.floor(i / 200) * 0.2
      triangles.push(x, 0, z, x, 0, z + 0.2, x + 0.2, 0, z)
    }
    const base = validateRules({
      version: 1,
      abiVersion: 1,
      protocolVersion: 1,
      limitsVersion: 1,
      compilerVersion: '1.0.0',
      dimension: '3d',
      mode: 'cooperative',
      enabledModes: ['cooperative'],
      phases: [
        {
          id: 'jogo',
          mode: 'cooperative',
          turnDurationTicks: null,
          joinPolicy: 'lobby-only',
          nextPhaseId: null,
          transition: { kind: 'literal', value: false },
        },
      ],
      initialPhaseId: 'jogo',
      entities: [],
      globals: [],
      teams: [],
      objectives: [],
      actions: [],
      initialState: { entities: [], globals: [] },
      assets: [],
    })
    if (!base.ok) throw new Error(JSON.stringify(base.diagnostics))
    const result = await withMoldaSceneCollision(
      base.value,
      { triangulos: triangles, campo: null },
      'Ilha',
    )
    if (result.ok) throw new Error('deveria recusar')
    expect(result.issue.code).toBe('SCENE_BUDGET_EXCEEDED')
    expect(result.issue.message).toContain('"Ilha"')
    expect(result.issue.message).toContain('perto de x 120, z 120')
    expect(result.issue.message).toContain('troque a colisão dos objetos pequenos por caixa')
  })
})
