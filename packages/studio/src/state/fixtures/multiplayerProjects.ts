import type { EngineDescriptor } from '@sistemazero/core/multiplayer'
import {
  type StudioProjectDocument,
  StudioProjectDocumentSchema,
} from '@sistemazero/core/studio/project-document'
import type {
  StudioProjectKind,
  StudioProjectLanguage,
} from '@sistemazero/core/studio/project-environment'
import type { StudioProjectMultiplayer } from '@sistemazero/core/studio/project-multiplayer'
import cooperative from '../../../../multiplayer-sim/tests/fixtures/rules/cooperative.json'
import { compiledMultiplayerRecord } from '../../core/multiplayerProject'
import { resolveProMultiplayerDescriptor } from '../../modes/pro/multiplayerDescriptor'
import { currentProMultiplayerCopies } from '../../modes/pro/proEngineCopies'
import { findExtension } from '../../official-extensions'
import {
  descriptor as javascriptDescriptor,
  fixtureSource as javascriptSource,
} from '../../official-extensions/multiplayer/__tests__/harness'
import {
  type CompileResult,
  compileMultiplayerProject,
} from '../../official-extensions/multiplayer/compiler'
import {
  descriptor as pythonDescriptor,
  pythonFixtureSource,
  pythonParser,
} from '../../python/extensions/multiplayer/__tests__/harness'
import { documentFixture } from './projectDocuments'

/**
 * Um projeto v3 com o Multiplayer e o registro de uma compilação REAL (o compilador da MP-08).
 * Os hashes do motor e do kernel são dados de teste: o inventário aprovado ainda não existe.
 */
export async function multiplayerProjectFixture(
  language: StudioProjectLanguage,
  kind: StudioProjectKind,
): Promise<{
  source: string
  /** Sem o registro. */
  plain: StudioProjectDocument
  /** Com o registro completo. */
  document: StudioProjectDocument & { multiplayer: StudioProjectMultiplayer }
  record: StudioProjectMultiplayer
  result: Extract<CompileResult, { ok: true }>
}> {
  const python = language === 'python'
  const descriptor: EngineDescriptor = python
    ? pythonDescriptor('python-pygame')
    : {
        ...javascriptDescriptor('game-2d'),
        engineVersion: findExtension('game-2d')!.manifest.version,
      }
  const source = `${python ? pythonFixtureSource(cooperative) : javascriptSource(cooperative)}\n${
    python ? '#' : '//'
  } inviteToken é só uma palavra neste código\n`
  const base = documentFixture(language, kind)
  const plain = StudioProjectDocumentSchema.parse({
    ...base,
    id: `multiplayer-${language}-${kind}`,
    assets: [],
    coverAssetName: undefined,
    installedExtensions: [
      { id: descriptor.engineId, version: descriptor.engineVersion, installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
    ],
    ...(base.kind === 'pro'
      ? {
          tree: {
            ...base.tree,
            [python ? 'src/main.py' : 'src/main.ts']: { kind: 'file', content: source },
            // MP-44: o Pro JavaScript leva as cópias do motor e do Multiplayer da conversão.
            ...(python ? {} : await currentProMultiplayerCopies('game-2d')),
          },
        }
      : { files: { ...base.files, [python ? 'main.py' : 'script.js']: source } }),
  })
  const pro =
    !python && plain.kind === 'pro' ? resolveProMultiplayerDescriptor(plain.tree, plain) : null
  if (pro && !pro.ok) throw new Error(JSON.stringify(pro.diagnostics))
  const result = await compileMultiplayerProject(
    {
      project: plain,
      descriptor: pro?.ok ? pro.value : descriptor,
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 3,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
  const record = await compiledMultiplayerRecord(result)
  return { source, plain, document: { ...plain, multiplayer: record }, record, result }
}
