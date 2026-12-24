import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import type { ProjectTree } from '../../core/proProject'
import { convertClassicToProTree } from '../../state/convertToPro'
import {
  inspectProMultiplayerCopies,
  PRO_MULTIPLAYER_COPIES,
  PRO_MULTIPLAYER_ENGINE_IDS,
  type ProMultiplayerEngineId,
  type ProMultiplayerMetadata,
  proMultiplayerCopyPaths,
  resolveProMultiplayerDescriptor,
} from './multiplayerDescriptor'
import { currentProEngineVariantCopies, currentProMultiplayerInventory } from './proEngineCopies'

/**
 * MP-44: o descritor Pro do Multiplayer. Os testes negativos vêm primeiro: uma lista vazia, um
 * nome de arquivo, uma menção no código ou uma biblioteca npm nunca provam um motor íntegro.
 */

const utf8 = new TextEncoder()
const digest = (text: string) => sha256Hex(utf8.encode(text))

/** O mesmo roteiro curto de regras nos cinco motores (a conversão não executa nada). */
const SCRIPT = [
  "mp.rules.configure({ formatVersion: 1, mode: 'cooperative' })",
  "SZ.log('game-3d e SZGame3D aparecem só como texto aqui')",
].join('\n')

interface FixtureOptions {
  readonly engine?: ProMultiplayerEngineId
  /** Como a lista de extensões chega ao Pro (por padrão, a que a conversão preserva). */
  readonly installedExtensions?: ProMultiplayerMetadata['installedExtensions']
  /** Troca um byte da cópia do motor, sem mexer no nome do arquivo. */
  readonly mutateEngineBytes?: boolean
  readonly engineVersion?: string
}

const conversions = new Map<string, Promise<ProjectTree>>()
function convertedTree(engine: ProMultiplayerEngineId, version: string) {
  const key = `${engine}@${version}`
  let pending = conversions.get(key)
  if (!pending) {
    pending = convertClassicToProTree({
      id: `mp44-${engine}`,
      formatVersion: 3,
      name: 'Coleta da família',
      createdAt: 1,
      updatedAt: 2,
      mode: 'bridge',
      projectTools: [],
      programmingLanguage: 'javascript',
      files: { 'index.html': '<canvas></canvas>', 'style.css': '', 'script.js': SCRIPT },
      extraFiles: [],
      ir: null,
      blocksState: null,
      assets: [],
      installedExtensions: [
        { id: engine, version, installedAt: 1 },
        { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION, installedAt: 2 },
      ],
    } as never)
    conversions.set(key, pending)
  }
  return pending
}

/** Um projeto Pro convertido de verdade, com o motor e o Multiplayer copiados pela conversão. */
async function proFixture(options: FixtureOptions = {}) {
  const engine = options.engine ?? 'game-2d'
  const version = options.engineVersion ?? '1.0.0'
  const tree: ProjectTree = structuredClone(await convertedTree(engine, version))
  const path = proMultiplayerCopyPaths(engine).engine
  const node = tree[path]
  if (node?.kind !== 'file') throw new Error(`A conversão não escreveu ${path}.`)
  if (options.mutateEngineBytes)
    tree[path] = {
      kind: 'file',
      content: `${node.content.slice(0, -1)}${node.content.endsWith('\n') ? ' ' : '\n'}`,
    }
  const proMeta: ProMultiplayerMetadata = {
    kind: 'pro',
    programmingLanguage: 'javascript',
    installedExtensions: options.installedExtensions ?? [
      { id: engine, version },
      { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
    ],
  }
  return { tree, proMeta }
}

function failure(result: ReturnType<typeof resolveProMultiplayerDescriptor>) {
  if (result.ok) throw new Error('O descritor não deveria ter sido aceito.')
  return result.diagnostics
}

describe('o que não prova um motor íntegro (negativos primeiro)', () => {
  test('nome de arquivo ou lista vazia não prova um motor íntegro', async () => {
    const project = await proFixture({ installedExtensions: [], mutateEngineBytes: true })
    expect(resolveProMultiplayerDescriptor(project.tree, project.proMeta)).toMatchObject({
      ok: false,
    })
  })

  test('a lista vazia recusa mesmo com a cópia intacta no caminho certo', async () => {
    const project = await proFixture({ installedExtensions: [] })
    const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
    expect(diagnostics[0]).toMatchObject({ code: 'COMPOSITION_CONFLICT', path: '$.extensions' })
  })

  test('o motor declarado com um byte trocado é recusado e a árvore fica como estava', async () => {
    const project = await proFixture({ mutateEngineBytes: true })
    const before = structuredClone(project.tree)
    const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
    expect(diagnostics[0]).toMatchObject({
      code: 'ADAPTER_UNSUPPORTED',
      path: `$.tree["${proMultiplayerCopyPaths('game-2d').engine}"]`,
    })
    expect(diagnostics[0]!.message).toContain('foi alterada')
    expect(project.tree).toEqual(before)
  })

  test('o motor não é deduzido de texto no código nem do nome de outro arquivo', async () => {
    const project = await proFixture({
      engine: 'game-3d',
      installedExtensions: [{ id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION }],
    })
    // O código menciona o motor e a cópia íntegra está no caminho dele: nada disso é declaração.
    expect(JSON.stringify(project.tree)).toContain('SZGame3D')
    const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
    expect(diagnostics.map((item) => item.code)).toContain('COMPOSITION_CONFLICT')
  })

  test('a cópia de outro motor no caminho do motor declarado não vale', async () => {
    const project = await proFixture({ engine: 'game-2d' })
    const other = await proFixture({ engine: 'game-2d-advanced' })
    project.tree[proMultiplayerCopyPaths('game-2d').engine] =
      other.tree[proMultiplayerCopyPaths('game-2d-advanced').engine]!
    const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
    expect(diagnostics[0]!.message).toContain('outro motor')
  })

  test('a variante com cenário é da plataforma, mas não abre a partida', async () => {
    const project = await proFixture({ engine: 'game-2d' })
    const variants = await currentProEngineVariantCopies('game-2d')
    const withScene = variants.find((variant) => variant.variant === 'completo')
    if (!withScene) throw new Error('A variante completa do Jogo 2D sumiu.')
    project.tree[proMultiplayerCopyPaths('game-2d').engine] = {
      kind: 'file',
      content: withScene.content,
    }
    const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
    expect(diagnostics[0]!.message).toContain('cenário')
  })

  test('uma cópia publicada antes, ainda intacta, pede o "Atualizar o motor"', async () => {
    const project = await proFixture({ engine: 'game-2d' })
    const path = proMultiplayerCopyPaths('game-2d').engine
    // Uma cópia que o Estúdio publicou antes (no inventário do Core), sem a porta nativa de agora.
    const older = `/* motor publicado antes */\n${(project.tree[path] as { content: string }).content}`
    project.tree[path] = { kind: 'file', content: older }
    const published = {
      'game-2d': { completo: [], 'sem-cenario-pinta': [digest(older)] },
      'game-2d-advanced': { completo: [], 'sem-cenario-pinta': [] },
    }
    const result = inspectProMultiplayerCopies(project.tree, project.proMeta, { published })
    if (result.ok) throw new Error('A cópia antiga não deveria abrir a partida.')
    expect(result.diagnostics[0]!.message).toContain('Atualizar o motor')
    // Sem esse registro, a mesma cópia é só uma cópia alterada.
    const plain = inspectProMultiplayerCopies(project.tree, project.proMeta)
    if (plain.ok) throw new Error('A cópia alterada não deveria abrir a partida.')
    expect(plain.diagnostics[0]!.message).toContain('foi alterada')
  })

  test('sem a cópia do Multiplayer, ou com ela alterada, o descritor não sai', async () => {
    for (const change of ['remove', 'alter'] as const) {
      const project = await proFixture({ engine: 'world-3d' })
      const sdk = proMultiplayerCopyPaths('world-3d').sdk
      if (change === 'remove') delete project.tree[sdk]
      else
        project.tree[sdk] = {
          kind: 'file',
          content: `${(project.tree[sdk] as { content: string }).content}\nwindow.mp = {}`,
        }
      const diagnostics = failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))
      expect(diagnostics[0]!.path).toBe(`$.tree["${sdk}"]`)
    }
  })

  test('uma pasta no caminho do motor não é uma cópia', async () => {
    const project = await proFixture({ engine: 'game-3d-advanced' })
    project.tree[proMultiplayerCopyPaths('game-3d-advanced').engine] = { kind: 'dir' }
    expect(
      failure(resolveProMultiplayerDescriptor(project.tree, project.proMeta))[0]!.message,
    ).toContain('não está no projeto')
  })

  test('duas extensões principais, Python, Clássico ou outra versão do Multiplayer recusam', async () => {
    const project = await proFixture()
    const cases: ProMultiplayerMetadata[] = [
      {
        ...project.proMeta,
        installedExtensions: [
          { id: 'game-2d', version: '1.0.0' },
          { id: 'game-3d', version: '1.0.0' },
          { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
        ],
      },
      { ...project.proMeta, programmingLanguage: 'python' },
      { ...project.proMeta, kind: 'classic' },
      {
        ...project.proMeta,
        installedExtensions: [
          { id: 'game-2d', version: '1.0.0' },
          { id: 'multiplayer', version: '9.9.9' },
        ],
      },
      {
        ...project.proMeta,
        installedExtensions: [
          { id: 'python-turtle', version: '1.0.0' },
          { id: 'multiplayer', version: MULTIPLAYER_AUTHORING_VERSION },
        ],
      },
    ]
    for (const metadata of cases)
      expect(resolveProMultiplayerDescriptor(project.tree, metadata).ok).toBe(false)
  })
})

describe('o descritor dos cinco motores JavaScript', () => {
  test('a cópia escrita pela conversão dá o descritor, com a versão preservada', async () => {
    for (const engine of PRO_MULTIPLAYER_ENGINE_IDS) {
      const project = await proFixture({ engine, engineVersion: '1.2.3' })
      const before = structuredClone(project.tree)
      const result = resolveProMultiplayerDescriptor(Object.freeze(project.tree), project.proMeta)
      if (!result.ok) throw new Error(`${engine}: ${JSON.stringify(result.diagnostics)}`)
      const copy = project.tree[proMultiplayerCopyPaths(engine).engine] as { content: string }
      expect(result.value).toEqual({
        engineId: engine,
        language: 'javascript',
        engineVersion: '1.2.3',
        adapterVersion: MULTIPLAYER_AUTHORING_VERSION,
        engineHash: digest(copy.content),
        protocolVersion: 1,
      })
      expect(project.tree).toEqual(before)
    }
  })

  test('bibliotecas npm legítimas não contam como segunda extensão', async () => {
    const project = await proFixture({ engine: 'game-3d' })
    const pkg = project.tree['package.json'] as { content: string }
    const manifest = JSON.parse(pkg.content)
    manifest.dependencies = { ...manifest.dependencies, lodash: '4.17.21', 'game-2d': '1.0.0' }
    project.tree['package.json'] = { kind: 'file', content: JSON.stringify(manifest) }
    project.tree['src/extra.ts'] = { kind: 'file', content: "import _ from 'lodash'\n" }
    expect(resolveProMultiplayerDescriptor(project.tree, project.proMeta).ok).toBe(true)
  })

  test('a inspeção aponta só os dois arquivos da plataforma conferidos pelos bytes', async () => {
    const project = await proFixture({ engine: 'game-2d-advanced' })
    const result = inspectProMultiplayerCopies(project.tree, project.proMeta)
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    expect(result.platformPaths).toEqual([
      proMultiplayerCopyPaths('game-2d-advanced').engine,
      proMultiplayerCopyPaths('game-2d-advanced').sdk,
    ])
    expect(result.variant).toBe('sem-cenario-pinta')
  })
})

test('a tabela gerada é a do motor de agora (rode gen:pro-engine-copies)', async () => {
  // Quando falha, um motor ou o Multiplayer mudou: a cópia que a conversão escreve hoje e a porta
  // nativa da partida precisam ser conferidas de novo antes de abrir uma partida no Pro.
  expect(await currentProMultiplayerInventory()).toEqual(PRO_MULTIPLAYER_COPIES)
  for (const engine of PRO_MULTIPLAYER_ENGINE_IDS)
    expect(PRO_MULTIPLAYER_COPIES.engines[engine].qualified.length).toBeGreaterThan(0)
})

test('a declaração de attachRun mantém o reconhecimento da cópia anterior intacta', async () => {
  const { tree } = await proFixture({ engine: 'world-3d' })
  const path = proMultiplayerCopyPaths('world-3d').sdk
  const file = tree[path]
  if (file?.kind !== 'file') throw Error('Falta o Multiplayer')
  const previous = file.content.replace('    /** @param {unknown} context */\n', '')
  expect(previous).not.toBe(file.content)
  expect(PRO_MULTIPLAYER_COPIES.sdk).toContain(digest(previous))
  expect(PRO_MULTIPLAYER_COPIES.sdk).not.toContain(digest(`${previous} `))
})

test('o Multiplayer convertido para o Pro passa no checkJs estrito da imagem', async () => {
  const ts = await import('typescript')
  const { tree } = await proFixture({ engine: 'world-3d' })
  const path = proMultiplayerCopyPaths('world-3d').sdk
  const file = tree[path]
  if (file?.kind !== 'file') throw Error('Falta o Multiplayer')
  const options = {
    strict: true,
    allowJs: true,
    checkJs: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
    target: ts.ScriptTarget.ESNext,
  }
  const host = ts.createCompilerHost(options)
  const read = host.readFile
  host.readFile = (name) => (name === path ? file.content : read(name))
  const program = ts.createProgram([path], options, host)
  const source = program.getSourceFile(path)
  expect(source?.text).toBe(file.content)
  expect(program.getSemanticDiagnostics(source).map((d) => d.messageText)).toEqual([])
}, 20000)
