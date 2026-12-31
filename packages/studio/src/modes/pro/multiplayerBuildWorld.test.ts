/**
 * O Mundo 3D do Pro na partida (MP-44, 29/12/2026): a FOTO do mundo sai da árvore do Pro (a cópia
 * do motor conferida com o script da foto no fim e o `mp` local sem partida), e o jogo da partida e
 * a foto montam pela execução leve com o `three` OFICIAL da mesma versão do `package.json` (o que o
 * Clássico usa em toda prévia 3D), no navegador e no servidor sem DOM.
 *
 * Antes: o Mundo 3D do Pro era recusado (`pro-world`) e o build 3D sem o compilador, `pro-host`.
 *
 * 31/12/2026: na árvore da foto para o compilador, os scripts da foto iam no fim da cópia do motor.
 * A cópia deixava de ser a da plataforma (o sha256 dela no inventário do Core) e, com mais de 256 mil
 * caracteres, o compilador recusava o arquivo do autor grande demais: a foto do Pro com bibliotecas
 * além do `three` nunca saía do compilador. Agora os scripts vão num módulo próprio logo depois do
 * módulo da cópia, que fica intacta.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import {
  studioProBuildFileLimitError,
  verifyStudioProPlatformFiles,
} from '@sistemazero/core/studio'
import type { Project } from '#core'
import { proProject } from '../../../tests/multiplayer/proTarget'
import { worldCaptureScript } from '../../official-extensions/multiplayer/world3dCapture'
import { THREE_ADDONS_CDN, THREE_CDN } from '../../three/threeRuntimeContract'
import {
  buildProMultiplayerGame,
  buildProWorldCapture,
  forgetProMultiplayerBuilds,
  PRO_WORLD_CAPTURE_PATH,
  PRO_WORLD_CAPTURE_SDK,
  projectProWorldCaptureTree,
} from './multiplayerBuild'
import { proMultiplayerCopyPaths } from './multiplayerDescriptor'

const TOKEN = '0123456789abcdef0123456789abcdef'

async function world(): Promise<Project> {
  return (await proProject('cooperative', 'world-3d')) as unknown as Project
}

function file(project: Project, path: string): string {
  const node = project.tree?.[path]
  if (node?.kind !== 'file') throw new Error(`Sem ${path}.`)
  return node.content
}

beforeEach(() => forgetProMultiplayerBuilds())

describe('a foto do mundo do Mundo 3D do Pro (MP-44)', () => {
  test('a árvore da foto para o compilador: a cópia do motor intacta, o script da foto num módulo logo depois dela e o mp local; a árvore da criança não muda', async () => {
    const project = await world()
    const before = JSON.stringify(project)
    const { engine: enginePath, sdk: sdkPath } = proMultiplayerCopyPaths('world-3d')
    const script = worldCaptureScript(TOKEN)
    const capture = await projectProWorldCaptureTree(project, [script], { hosted: true })
    expect(JSON.stringify(project)).toBe(before)
    expect(file(capture.project, enginePath)).toBe(file(project, enginePath))
    expect(file(capture.project, PRO_WORLD_CAPTURE_PATH)).toBe(`${script}\n`)
    expect(file(capture.project, sdkPath)).toBe(PRO_WORLD_CAPTURE_SDK)
    // O módulo da foto entra logo depois da tag do módulo da cópia do motor, e só ele muda no
    // index.html.
    const tag = `\n<script type="module" src="/${PRO_WORLD_CAPTURE_PATH}"></script>`
    const captured = file(capture.project, 'index.html')
    const at = captured.indexOf(tag)
    expect(at).toBeGreaterThan(0)
    expect(captured.slice(0, at) + captured.slice(at + tag.length)).toBe(
      file(project, 'index.html'),
    )
    const antes = captured.slice(0, at)
    expect(antes.endsWith('</script>')).toBe(true)
    expect(antes.slice(antes.lastIndexOf('<script')).includes(enginePath)).toBe(true)
    // O resto da árvore fica igual, byte a byte.
    for (const [path, node] of Object.entries(project.tree ?? {}))
      if (path !== sdkPath && path !== 'index.html')
        expect(capture.project.tree?.[path]).toEqual(node)
  })

  test('a foto do laboratório com uma biblioteca além do three vai ao compilador dentro do orçamento do autor (a cópia do motor é a da plataforma)', async () => {
    const project = await world()
    const { engine: enginePath } = proMultiplayerCopyPaths('world-3d')
    const manifest = JSON.parse(file(project, 'package.json')) as {
      dependencies: Record<string, string>
    }
    manifest.dependencies.react = '19.2.0'
    const withLibrary: Project = {
      ...project,
      tree: {
        ...project.tree,
        'package.json': { kind: 'file', content: JSON.stringify(manifest, null, 2) },
      },
    }
    // O compilador do editor: o laboratório manda a árvore da foto a ele (a execução leve não
    // monta a biblioteca).
    const sent: Project[] = []
    const game = await buildProWorldCapture(withLibrary, [worldCaptureScript(TOKEN)], {
      async build({ project: built }) {
        sent.push(built)
        return {
          artifact: {
            id: 'a'.repeat(64),
            sha256: 'b'.repeat(64),
            url: `https://runtime.example.com/v1/artifacts/${'a'.repeat(64)}/index.html`,
            expiresAt: Date.now() + 60_000,
          },
        }
      },
    })
    expect(game.kind).toBe('artifact')
    expect(sent).toHaveLength(1)
    const tree = sent[0]?.tree ?? {}
    const files = Object.fromEntries(
      Object.entries(tree).flatMap(([path, node]) =>
        node.kind === 'file' ? [[path, node.content] as const] : [],
      ),
    )
    expect(files[enginePath]).toBe(file(project, enginePath))
    expect(files[PRO_WORLD_CAPTURE_PATH]).toContain(JSON.stringify(TOKEN))
    expect(
      studioProBuildFileLimitError(files, undefined, await verifyStudioProPlatformFiles(files)),
    ).toBeNull()
  })

  test('a foto monta pela execução leve com o three oficial, sem o compilador do servidor', async () => {
    const game = await buildProWorldCapture(await world(), [worldCaptureScript(TOKEN)], null)
    if (game.kind !== 'document') throw new Error('A foto deveria ser um documento.')
    // O three oficial da mesma versão do package.json no mapa de importação (como no Clássico), e a
    // política da página deixa só ele entrar.
    expect(game.html).toContain(
      `const m=${JSON.stringify({ three: THREE_CDN, 'three/addons/': THREE_ADDONS_CDN })};`,
    )
    expect(game.html).toContain(`script-src 'unsafe-inline' blob: ${new URL(THREE_CDN).origin}`)
    // O script da foto (com o token, em texto: o studio-runtime confere o nonce no documento) e o
    // mp local sem partida estão no documento.
    expect(game.html).toContain(JSON.stringify(TOKEN))
    expect(game.html).toContain(`<script type="module">${worldCaptureScript(TOKEN)}</script>`)
    expect(game.html).toContain("Object.defineProperty(window, 'mp'")
    // O script.js da criança (adiado) entra como o MESMO texto num script comum, na vez do defer.
    expect(game.html).toContain('document.createElement("script");s.textContent=')
    expect(game.html).not.toContain('src="/script.js"')
  })

  test('o jogo da partida do Mundo 3D do Pro monta pela execução leve (antes: pro-host)', async () => {
    const build = await buildProMultiplayerGame(await world(), null)
    expect(build.engineId).toBe('world-3d')
    if (build.game.kind !== 'document') throw new Error('O jogo deveria ser um documento.')
    expect(build.game.html).toContain('__szInstallMultiplayer')
    expect(build.game.html).toContain(
      `const m=${JSON.stringify({ three: THREE_CDN, 'three/addons/': THREE_ADDONS_CDN })};`,
    )
  })

  test('outra versão do three no package.json vai ao compilador (sem ele, pro-host)', async () => {
    const project = await world()
    const manifest = JSON.parse(file(project, 'package.json')) as {
      dependencies: Record<string, string>
    }
    manifest.dependencies.three = '0.170.0'
    const other: Project = {
      ...project,
      tree: {
        ...project.tree,
        'package.json': { kind: 'file', content: JSON.stringify(manifest, null, 2) },
      },
    }
    await expect(buildProMultiplayerGame(other, null)).rejects.toMatchObject({ code: 'pro-host' })
  })

  test('o Jogo 3D do Pro continua no compilador (nada muda para ele)', async () => {
    const game3d = (await proProject('cooperative', 'game-3d')) as unknown as Project
    await expect(buildProMultiplayerGame(game3d, null)).rejects.toMatchObject({
      code: 'pro-host',
    })
  })

  test('sem DOM (o serviço de salas), a foto do Pro é o mesmo documento do navegador', async () => {
    const project = await world()
    const inBrowser = await buildProWorldCapture(project, [worldCaptureScript(TOKEN)], null)
    const saved = (globalThis as { DOMParser?: unknown }).DOMParser
    Reflect.deleteProperty(globalThis, 'DOMParser')
    let onServer: Awaited<ReturnType<typeof buildProWorldCapture>>
    try {
      onServer = await buildProWorldCapture(project, [worldCaptureScript(TOKEN)], null)
    } finally {
      ;(globalThis as { DOMParser?: unknown }).DOMParser = saved
    }
    if (inBrowser.kind !== 'document' || onServer.kind !== 'document')
      throw new Error('As duas fotos deveriam ser documentos.')
    expect(onServer.html).toBe(inBrowser.html)
  })
})
