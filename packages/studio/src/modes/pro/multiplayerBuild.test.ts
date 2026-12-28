import { beforeEach, describe, expect, test } from 'bun:test'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  STUDIO_PRO_MULTIPLAYER_LOADERS,
  STUDIO_PRO_PLATFORM_FILES,
} from '@sistemazero/core/studio/pro-engine-copies'
import type { Project } from '#core'
import { proProject } from '../../../tests/multiplayer/proTarget'
import type { StudioProRuntimeAdapter } from '../../studio/pro-runtime'
import {
  buildProMultiplayerGame,
  forgetProMultiplayerBuilds,
  PRO_MULTIPLAYER_FRAME_NAME_PREFIX,
  ProMultiplayerRefusal,
  projectProMultiplayerTree,
  proMultiplayerRevision,
} from './multiplayerBuild'
import { ProMultiplayerBuildCache } from './multiplayerBuildCache'
import { PRO_MULTIPLAYER_ENGINE_IDS, proMultiplayerCopyPaths } from './multiplayerDescriptor'

const digest = (text: string) => sha256Hex(new TextEncoder().encode(text))

async function pro(engine: (typeof PRO_MULTIPLAYER_ENGINE_IDS)[number]): Promise<Project> {
  return (await proProject('cooperative', engine)) as unknown as Project
}

function file(project: Project, path: string): string {
  const node = project.tree?.[path]
  if (node?.kind !== 'file') throw new Error(`Sem ${path}.`)
  return node.content
}

function withFile(project: Project, path: string, content: string): Project {
  return { ...project, tree: { ...project.tree, [path]: { kind: 'file', content } } }
}

async function refusal(promise: Promise<unknown>): Promise<ProMultiplayerRefusal> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ProMultiplayerRefusal) return error
    throw error
  }
  throw new Error('A projeção deveria ter sido recusada.')
}

beforeEach(() => forgetProMultiplayerBuilds())

describe('a projeção da partida do Pro (MP-50)', () => {
  test('troca só as duas cópias da plataforma e nunca muda a árvore da criança', async () => {
    const project = await pro('game-2d')
    const before = structuredClone(project.tree)
    const projection = await projectProMultiplayerTree(project)
    expect(project.tree).toEqual(before)
    const paths = proMultiplayerCopyPaths('game-2d')
    expect([projection.enginePath, projection.sdkPath]).toEqual([paths.engine, paths.sdk])
    const projected = projection.project.tree ?? {}
    expect(Object.keys(projected).sort()).toEqual(Object.keys(before ?? {}).sort())
    for (const [path, node] of Object.entries(projected)) {
      if (path === paths.engine || path === paths.sdk) continue
      expect(node).toEqual(before?.[path] as never)
    }
    expect(file(projection.project, paths.sdk)).toBe('')
    const loader = file(projection.project, paths.engine)
    expect(loader).toBe(projection.loader)
    // O motor clássico: o início, a variante com a porta nativa e o fechamento num script só.
    expect(loader).toContain(projection.engine.bootstrapSource)
    expect(loader).toContain('prepared.finish()')
    expect(loader).toContain(PRO_MULTIPLAYER_FRAME_NAME_PREFIX)
    expect(loader).not.toContain(file(project, paths.engine))
    // A mesma revisão projetada dá a mesma impressão (o BFF da sala confere).
    expect(projection.revision).toBe(await proMultiplayerRevision(projection.project))
    expect((await projectProMultiplayerTree(project)).revision).toBe(projection.revision)
  })

  test('motor em módulo: o início roda no topo do módulo do motor, antes do corpo dele', async () => {
    const project = await pro('game-3d')
    const projection = await projectProMultiplayerTree(project)
    const loader = file(projection.project, proMultiplayerCopyPaths('game-3d').engine)
    expect(loader.startsWith('(function(){var __szName=window.name')).toBe(true)
    expect(loader).not.toContain('prepared.finish()')
    const runtime = projection.engine.multiplayerRuntimeFor(
      file(project, proMultiplayerCopyPaths('game-3d').engine),
    )
    if (runtime === null) throw new Error('A cópia 3D não tem a variante com a porta nativa.')
    expect(loader.endsWith(runtime)).toBe(true)
  })

  test('o carregador dos cinco motores é aceito fora do orçamento pelo inventário do Core', async () => {
    for (const engine of PRO_MULTIPLAYER_ENGINE_IDS) {
      const projection = await projectProMultiplayerTree(await pro(engine))
      const hash = digest(projection.loader)
      expect(STUDIO_PRO_MULTIPLAYER_LOADERS[projection.enginePath]).toContain(hash)
      expect(STUDIO_PRO_PLATFORM_FILES[projection.enginePath]).toContain(hash)
    }
  })

  test('a cópia alterada é recusada com o motivo e a árvore fica como estava', async () => {
    const project = await pro('game-2d')
    const path = proMultiplayerCopyPaths('game-2d').engine
    const changed = withFile(project, path, `${file(project, path)}\n// mexi`)
    const before = structuredClone(changed.tree)
    const error = await refusal(projectProMultiplayerTree(changed))
    expect(error.code).toBe('pro')
    expect(error.detail).toContain('foi alterada')
    expect(changed.tree).toEqual(before)
  })

  test('código da criança antes do motor recusa a partida (a regra do Clássico)', async () => {
    const project = await pro('game-2d')
    const index = file(project, 'index.html')
    const inline = withFile(
      project,
      'index.html',
      index.replace('<head>', '<head><script>window.x=1</script>'),
    )
    expect((await refusal(projectProMultiplayerTree(inline))).code).toBe('pro-page')
    const engineTag = index.indexOf('<script src="/sz-ext/game-2d.js"')
    expect(engineTag).toBeGreaterThan(0)
    const handler = withFile(
      project,
      'index.html',
      `${index.slice(0, engineTag)}<img src="x" onerror="go()">${index.slice(engineTag)}`,
    )
    expect((await refusal(projectProMultiplayerTree(handler))).code).toBe('pro-page')
    // Um atributo de evento depois do motor roda depois dele: passa, como no Clássico.
    await projectProMultiplayerTree(
      withFile(
        project,
        'index.html',
        index.replace('</body>', '<button onclick="go()">ir</button></body>'),
      ),
    )
    // Um arquivo de apoio da plataforma antes do motor passa intacto; alterado, é da criança.
    const early = index.replace('<head>', '<head><script src="/sz-input.js"></script>')
    await projectProMultiplayerTree(withFile(project, 'index.html', early))
    const support = withFile(
      withFile(project, 'index.html', early),
      'public/sz-input.js',
      `${file(project, 'public/sz-input.js')}\nwindow.y=2`,
    )
    expect((await refusal(projectProMultiplayerTree(support))).code).toBe('pro-page')
    // Depois do motor, o código da criança roda como sempre.
    const after = withFile(
      project,
      'index.html',
      index.replace('</body>', '<script>window.z=3</script></body>'),
    )
    await projectProMultiplayerTree(after)
  })

  test('motor em módulo: um script clássico sem defer roda antes do motor e recusa', async () => {
    const project = await pro('game-3d')
    const index = file(project, 'index.html')
    const parsing = withFile(
      project,
      'index.html',
      index.replace('</body>', '<script>window.z=3</script></body>'),
    )
    expect((await refusal(projectProMultiplayerTree(parsing))).code).toBe('pro-page')
    // No motor em módulo, todo atributo de evento roda antes do motor (a regra do Clássico).
    const handler = withFile(
      project,
      'index.html',
      index.replace('</body>', '<button onclick="go()">ir</button></body>'),
    )
    expect((await refusal(projectProMultiplayerTree(handler))).code).toBe('pro-page')
    await projectProMultiplayerTree(project)
  })
})

describe('o build da partida do Pro (MP-50)', () => {
  test('sem o compilador do servidor, o motor 3D (que importa o three) recusa com pro-host', async () => {
    const error = await refusal(buildProMultiplayerGame(await pro('game-3d'), null))
    expect(error.code).toBe('pro-host')
  })

  test('com o compilador, o build vai com a árvore projetada e é um só por revisão', async () => {
    const project = await pro('game-3d')
    const seen: Project[] = []
    const runtime: StudioProRuntimeAdapter = {
      async build({ project: built }) {
        seen.push(built)
        return {
          artifact: {
            id: 'a'.repeat(64),
            url: 'https://runtime.exemplo/v1/artifacts/a/index.html',
            sha256: 'b'.repeat(64),
            expiresAt: Date.now() + 3_600_000,
          },
        }
      },
    }
    const first = await buildProMultiplayerGame(project, runtime)
    const second = await buildProMultiplayerGame(project, runtime)
    expect(seen).toHaveLength(1)
    expect(second).toBe(first)
    expect(first.game).toMatchObject({
      kind: 'artifact',
      url: 'https://runtime.exemplo/v1/artifacts/a/index.html',
    })
    const paths = proMultiplayerCopyPaths('game-3d')
    expect(file(seen[0] as Project, paths.sdk)).toBe('')
    expect(file(seen[0] as Project, paths.engine)).toContain('__szInstallMultiplayer')
    // A árvore da criança não mudou.
    expect(file(project, paths.engine)).not.toContain('__szInstallMultiplayer')
  })

  test('as quatro telas recebem a mesma falha e só um novo pedido recompila', async () => {
    const cache = new ProMultiplayerBuildCache()
    let calls = 0
    const compile = async () => {
      calls++
      throw new Error('Compilador indisponível')
    }
    const screens = Array.from({ length: 4 }, () => cache.get('revisao', compile))
    expect(new Set(screens).size).toBe(1)
    expect((await Promise.allSettled(screens)).every((s) => s.status === 'rejected')).toBe(true)
    expect(calls).toBe(1)
    await expect(cache.get('revisao', compile)).rejects.toThrow('Compilador indisponível')
    expect(calls).toBe(2)
  })

  test('renova uma vez o artefato perto de vencer e recusa a prévia após a revogação', async () => {
    const project = await pro('game-3d')
    const authority = new AbortController()
    let calls = 0
    const runtime: StudioProRuntimeAdapter = {
      signal: authority.signal,
      async build() {
        calls++
        return {
          artifact: {
            id: 'a'.repeat(64),
            url: 'https://runtime.exemplo/v1/artifacts/a/index.html',
            sha256: 'b'.repeat(64),
            expiresAt: Date.now() + (calls === 1 ? 30_000 : 3_600_000),
          },
        }
      },
    }
    const open = () => buildProMultiplayerGame(project, runtime)
    await open()
    const screens = await Promise.all([open(), open(), open(), open()])
    expect(new Set(screens).size).toBe(1)
    expect(calls).toBe(2)
    authority.abort(new Error('Prévia revogada'))
    await expect(open()).rejects.toThrow('Prévia revogada')
    expect(calls).toBe(2)
  }, 15000)

  test('o Jogo 2D sem bibliotecas monta no navegador, com o carregador no lugar da cópia', async () => {
    const project = await pro('game-2d')
    const build = await buildProMultiplayerGame(project, null)
    if (build.game.kind !== 'document') throw new Error('Esperava o documento montado aqui.')
    const html = build.game.html
    const projection = await projectProMultiplayerTree(project)
    expect(html.split('__szInstallMultiplayer').length).toBeGreaterThan(1)
    expect(html).toContain(PRO_MULTIPLAYER_FRAME_NAME_PREFIX)
    // A cópia individual do motor e a do Multiplayer não vão para a partida.
    const sdk = file(project, proMultiplayerCopyPaths('game-2d').sdk)
    expect(html).not.toContain(sdk.slice(0, 400))
    expect(build.game.revision).toBe(projection.revision)
  })
})
