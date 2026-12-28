/**
 * MP-50 com o MP-36: o Jogo 3D do Pro com o cenário do Molda entra na partida. A conversão escreve
 * o carregador do cenário antes do motor e a variante `completo` do motor; a projeção troca a
 * cópia pela variante com a porta nativa e a regra da página aceita o carregador intacto. O
 * compilador lê a colisão do cenário da árvore Pro com o descritor das cópias.
 */
import { describe, expect, test } from 'bun:test'
import {
  studioProBuildFileLimitError,
  verifyStudioProPlatformFiles,
} from '@sistemazero/core/studio'
import type { Project } from '#core'
import { game3dProjectScript } from '../../official-extensions/multiplayer/adapters/__fixtures__/game3d/rules'
import { compileMultiplayerProject } from '../../official-extensions/multiplayer/compiler'
import { readMoldaSceneCollision } from '../../official-extensions/multiplayer/moldaSceneReader'
import { convertClassicToProTree } from '../../state/convertToPro'
import { criarTransporteDeEnsaio } from '../../testing/scene3dTransportFixture'
import { ProMultiplayerRefusal, projectProMultiplayerTree } from './multiplayerBuild'
import { resolveProMultiplayerDescriptor } from './multiplayerDescriptor'

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}
const SCENE_MODULE = 'src/converted/sz-ext/molda-cenarios.js'

async function moldaPro(): Promise<Project> {
  const fonte = await criarTransporteDeEnsaio({ comRampa: true })
  const classic = {
    formatVersion: 3,
    id: 'multiplayer-molda-pro',
    name: 'Parque no cenário',
    createdAt: 1,
    updatedAt: 2,
    assets: fonte.assets,
    ir: null,
    blocksState: null,
    installedExtensions: [
      { id: 'game-3d', version: '1.0.0', installedAt: 1 },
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
      'script.js': `${game3dProjectScript('cooperative')}
SZGame3D.runProject(function () {
  var cena = SZGame3D.createScene('palco');
  SZGame3D.loadScene(cena, ${JSON.stringify(fonte.assetId)});
});`,
    },
    extraFiles: [],
  }
  const tree = await convertClassicToProTree(classic as never)
  return {
    ...classic,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
  } as unknown as Project
}

describe('o cenário do Molda no Jogo 3D do Pro (MP-50 e MP-36)', () => {
  test('o orçamento do compilador aceita só o carregador intacto, no caminho da conversão', async () => {
    const original = await moldaPro()
    for (const project of [original, (await projectProMultiplayerTree(original)).project]) {
      const files: Record<string, string> = {}
      for (const [path, node] of Object.entries(project.tree ?? {}))
        if (node.kind === 'file') files[path] = node.content
      const loader = files[SCENE_MODULE]
      if (!loader) throw new Error('Faltou o carregador do cenário')
      const limit = async (code: Record<string, string>) =>
        studioProBuildFileLimitError(code, undefined, await verifyStudioProPlatformFiles(code))
      expect(await limit(files)).toBeNull()
      expect(await limit({ ...files, [SCENE_MODULE]: `${loader} ` })).toBe('FILE_TOO_LARGE')
      expect(await limit({ ...files, 'src/copia.js': loader })).toBe('FILE_TOO_LARGE')
    }
  })
  test('a projeção aceita o carregador do cenário e as regras levam o chão do cenário', async () => {
    const project = await moldaPro()
    expect(project.tree?.[SCENE_MODULE]?.kind).toBe('file')
    const projection = await projectProMultiplayerTree(project)
    expect(projection.engineId).toBe('game-3d')
    // O carregador do cenário fica como está na projeção.
    expect(projection.project.tree?.[SCENE_MODULE]).toEqual(project.tree?.[SCENE_MODULE] as never)
    const descriptor = resolveProMultiplayerDescriptor(project.tree, project)
    if (!descriptor.ok) throw new Error(JSON.stringify(descriptor.diagnostics))
    const compiled = await compileMultiplayerProject(
      { project, descriptor: descriptor.value, kernelHash: 'b'.repeat(64), minimumPlayers: 2 },
      { pythonParser: JS_ONLY_PARSER, readMoldaSceneCollision },
    )
    if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
    expect(compiled.rules.entities.some((e) => e.id.startsWith('cenario-molda-'))).toBe(true)
  }, 120_000)

  test('o carregador do cenário alterado roda antes do motor e recusa a partida', async () => {
    const project = await moldaPro()
    const node = project.tree?.[SCENE_MODULE]
    if (node?.kind !== 'file') throw new Error('Sem o carregador do cenário.')
    const altered = {
      ...project,
      tree: {
        ...project.tree,
        [SCENE_MODULE]: { kind: 'file' as const, content: `${node.content}\n` },
      },
    }
    let code = ''
    try {
      await projectProMultiplayerTree(altered)
    } catch (error) {
      if (error instanceof ProMultiplayerRefusal) code = error.code
      else throw error
    }
    expect(code).toBe('pro-page')
  }, 120_000)
})
