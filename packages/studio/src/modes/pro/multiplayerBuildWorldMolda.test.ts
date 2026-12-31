/**
 * MP-44 (31/12/2026): o Mundo 3D do Pro com o cenário do Molda entra na partida, como o Clássico
 * desde a MP-38 e o Jogo 3D do Pro desde a MP-50.
 *
 * Antes, a tabela das cópias do Pro só qualificava a variante SEM o cenário do Mundo 3D
 * (`world3DMultiplayerRuntimeWithoutSceneFor`): a cópia `completo` que a conversão escreve para o
 * código com `loadScene` era recusada ("leva o cenário do Molda"), porque a foto do mundo do Pro não
 * levava o carregador do cenário. Agora a foto e o jogo da partida desse projeto vão ao compilador
 * (a execução leve não monta o cenário): a árvore do Pro com o carregador do cenário intacto, a
 * cópia do motor intacta, o script da foto num módulo próprio e os arquivos do cenário como
 * materiais (o studio-runtime troca os derivados pelos da imagem).
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import {
  studioProBuildFileLimitError,
  verifyStudioProPlatformFiles,
} from '@sistemazero/core/studio'
import { isStudioProScene3DFile } from '@sistemazero/core/studio/pro-scene3d'
import type { Project } from '#core'
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { labSupport } from '../../official-extensions/multiplayer/editorHost/labInputs'
import { buildWorld3dCaptureDocument } from '../../official-extensions/multiplayer/server/world3dCaptureDocument'
import { convertClassicToProTree } from '../../state/convertToPro'
import { criarTransporteDeEnsaio } from '../../testing/scene3dTransportFixture'
import {
  buildProMultiplayerGame,
  forgetProMultiplayerBuilds,
  PRO_WORLD_CAPTURE_PATH,
  projectProMultiplayerTree,
} from './multiplayerBuild'
import { inspectProMultiplayerCopies } from './multiplayerDescriptor'

const SCENE_MODULE = 'src/converted/sz-ext/molda-cenarios.js'
const ENGINE = 'src/converted/sz-ext/world-3d.js'
const NONCE = '0123456789abcdef0123456789abcdef'

/** O Mundo 3D da família com o cenário do Molda, convertido para o Pro pela conversão REAL. */
async function mundoComCenarioPro(): Promise<Project> {
  const fonte = await criarTransporteDeEnsaio({ comRampa: true })
  const classic = familyProject('cooperative', 'world-3d')
  const withScene = {
    ...classic,
    assets: fonte.assets,
    ir: null,
    blocksState: null,
    extraFiles: [],
    files: {
      ...classic.files,
      'script.js': `${classic.files['script.js']}\nSZWorld3D.loadScene(${JSON.stringify(fonte.assetId)});\n`,
    },
  }
  const tree = await convertClassicToProTree(withScene as never)
  return {
    ...withScene,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
  } as unknown as Project
}

function file(project: Project, path: string): string {
  const node = project.tree?.[path]
  if (node?.kind !== 'file') throw new Error(`Sem ${path}.`)
  return node.content
}

beforeEach(() => forgetProMultiplayerBuilds())

describe('o cenário do Molda no Mundo 3D do Pro (MP-44)', () => {
  test('a cópia completa do motor (a do código com loadScene) dá o descritor e a projeção', async () => {
    const project = await mundoComCenarioPro()
    file(project, SCENE_MODULE)
    const inspection = inspectProMultiplayerCopies(project.tree ?? {}, project)
    if (!inspection.ok) throw new Error(JSON.stringify(inspection.diagnostics))
    expect(inspection.descriptor.engineId).toBe('world-3d')
    expect(inspection.variant).toBe('completo')
    expect(labSupport(project)).toMatchObject({ ok: true, engineId: 'world-3d' })
    const projection = await projectProMultiplayerTree(project)
    expect(projection.engineId).toBe('world-3d')
    // O carregador do cenário fica como está na projeção.
    expect(file(projection.project, SCENE_MODULE)).toBe(file(project, SCENE_MODULE))
  }, 120_000)

  test('o jogo da partida e a foto do mundo vão ao compilador, com o cenário', async () => {
    const project = await mundoComCenarioPro()
    // Sem compilador, a execução leve não monta o cenário.
    await expect(buildProMultiplayerGame(project, null)).rejects.toMatchObject({
      code: 'pro-host',
    })
    // A foto do serviço de salas: a árvore do Pro da foto para o Vite do studio-runtime.
    const built = await buildWorld3dCaptureDocument(project, NONCE)
    expect(built.document).toBeUndefined()
    if (built.proBuild === undefined) throw new Error('O cenário vai ao compilador.')
    const sent = JSON.parse(built.proBuild) as {
      files: Record<string, string>
      binaries?: Record<string, { base64: string; sha256: string }>
    }
    expect(sent.files[SCENE_MODULE]).toBe(file(project, SCENE_MODULE))
    expect(sent.files[ENGINE]).toBe(file(project, ENGINE))
    expect(sent.files[PRO_WORLD_CAPTURE_PATH]).toContain(JSON.stringify(NONCE))
    expect(Object.keys(sent.binaries ?? {}).some(isStudioProScene3DFile)).toBe(true)
    // A cópia do motor e o carregador do cenário são da plataforma: o resto cabe no orçamento.
    expect(
      studioProBuildFileLimitError(
        sent.files,
        undefined,
        await verifyStudioProPlatformFiles(sent.files),
      ),
    ).toBeNull()
  }, 120_000)
})
