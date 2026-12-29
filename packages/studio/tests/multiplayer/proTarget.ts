/**
 * O alvo `pro` do harness de adaptadores (MP-44): o projeto da família convertido para o Pro pela
 * conversão REAL (`convertClassicToProTree`), com o motor e o Multiplayer copiados para a árvore.
 *
 * Antes dos cenários, o ambiente confere quatro coisas, cada uma uma checagem da evidência:
 * - `pro-descriptor`: as cópias da árvore dão o descritor do motor (`resolveProMultiplayerDescriptor`),
 *   com a versão declarada preservada e o hash igual aos bytes da cópia;
 * - `pro-altered-copy`: um byte trocado na cópia do motor é recusado, sem mudar a árvore;
 * - `pro-native-port`: a porta nativa do motor tem a variante Multiplayer exata da cópia (a troca
 *   que o host faz fora do WebContainer);
 * - `pro-rules`: as regras do servidor saem da árvore Pro, iguais às do projeto clássico.
 *
 * Os cenários rodam depois com o runtime da CÓPIA do projeto Pro (não o do Estúdio) e com as
 * regras compiladas da árvore Pro. É evidência local (`scope: 'local'`), como a do navegador.
 */
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  proMultiplayerCopyPaths,
  resolveProMultiplayerDescriptor,
} from '../../src/modes/pro/multiplayerDescriptor'
import { ADVANCED_SOLO_SCRIPT } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/project'
import { GAME_3D_SOLO_SCRIPT } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/project'
import { GAME_3D_ADVANCED_SOLO_SCRIPT } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/project'
import { photographHeadless } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/headless'
import { compileMultiplayerProject } from '../../src/official-extensions/multiplayer/compiler'
import type { MultiplayerPreviewEngine } from '../../src/official-extensions/multiplayer/preview/enginePrelude'
import { convertClassicToProTree } from '../../src/state/convertToPro'
import { type FamilyEngine, familyProject } from './fixtures'
import type { RulesVariant, TargetCheck } from './harness-core'
import { WORLD_FAMILY_SOURCE } from './world3dProject'

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

/** A parte individual que as janelas do harness rodam, para a conversão escolher a mesma variante. */
const SOLO: Readonly<Record<FamilyEngine, string>> = {
  'game-2d': '',
  'game-2d-advanced': ADVANCED_SOLO_SCRIPT,
  'game-3d': GAME_3D_SOLO_SCRIPT,
  'game-3d-advanced': GAME_3D_ADVANCED_SOLO_SCRIPT,
  'world-3d': '',
}

async function previewEngine(engine: FamilyEngine): Promise<MultiplayerPreviewEngine> {
  const preview = '../../src/official-extensions/multiplayer/preview'
  if (engine === 'game-2d') return (await import(`${preview}/game2dPrelude`)).GAME_2D_PREVIEW_ENGINE
  if (engine === 'game-2d-advanced')
    return (await import(`${preview}/gameKitPrelude`)).GAME_2D_ADVANCED_PREVIEW_ENGINE
  if (engine === 'game-3d') return (await import(`${preview}/game3dPrelude`)).GAME_3D_PREVIEW_ENGINE
  if (engine === 'game-3d-advanced')
    return (await import(`${preview}/gameKit3DPrelude`)).GAME_KIT_3D_PREVIEW_ENGINE
  return (await import(`${preview}/world3dPrelude`)).WORLD_3D_PREVIEW_ENGINE
}

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

/** O projeto clássico da variante, convertido para o Pro como a criança o faria. */
export async function proProject(variant: RulesVariant, engine: FamilyEngine) {
  const classic = familyProject(variant, engine)
  const solo = SOLO[engine]
  const files = solo
    ? { ...classic.files, 'script.js': `${classic.files['script.js']}\n${solo}` }
    : classic.files
  const tree = await convertClassicToProTree({ ...classic, files, extraFiles: [] } as never)
  return {
    ...classic,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }
}

export interface ProTargetEnvironment {
  /** O runtime individual copiado no projeto Pro: os cenários rodam com ele. */
  readonly runtime: string
  /** As regras compiladas da árvore Pro, por variante. */
  readonly rules: Readonly<Record<RulesVariant, unknown>>
  readonly checks: readonly TargetCheck[]
  readonly hashes: Readonly<Record<string, string>>
}

export async function prepareProTarget(
  engine: FamilyEngine,
  kernelHash: string,
  variants: readonly RulesVariant[],
  /** O `rulesHash` das regras do projeto clássico, por variante. */
  classicRulesHashes: Readonly<Record<RulesVariant, string>>,
): Promise<ProTargetEnvironment> {
  const checks: TargetCheck[] = []
  const check = (name: TargetCheck['name'], problem: string | null) =>
    checks.push({ name, passed: problem === null, detail: problem })
  const paths = proMultiplayerCopyPaths(engine)
  const rules = {} as Record<RulesVariant, unknown>
  const ruleProblems: string[] = []
  let runtime: string | null = null
  let sdk: string | null = null
  let descriptorHash = ''
  const descriptorProblems: string[] = []
  for (const variant of variants) {
    const project = await proProject(variant, engine)
    const copy = project.tree[paths.engine]
    const sdkCopy = project.tree[paths.sdk]
    if (copy?.kind !== 'file' || sdkCopy?.kind !== 'file') {
      descriptorProblems.push(`${variant}: a conversão não escreveu ${paths.engine} e ${paths.sdk}`)
      continue
    }
    if (runtime !== null && runtime !== copy.content)
      descriptorProblems.push(`${variant}: a cópia do motor mudou entre as variantes das regras`)
    runtime = copy.content
    sdk = sdkCopy.content
    const resolved = resolveProMultiplayerDescriptor(project.tree, project)
    if (!resolved.ok) {
      descriptorProblems.push(`${variant}: ${resolved.diagnostics.map((d) => d.message).join(' ')}`)
      continue
    }
    const expected = {
      engineId: engine,
      language: 'javascript',
      engineVersion: '1.0.0',
      engineHash: sha256(copy.content),
      protocolVersion: 1,
    }
    if (
      !Object.entries(expected).every(([key, value]) => Reflect.get(resolved.value, key) === value)
    )
      descriptorProblems.push(`${variant}: descritor ${canonicalJson(resolved.value)}`)
    descriptorHash = sha256(canonicalJson(resolved.value))
    const compiled = await compileMultiplayerProject(
      { project, descriptor: resolved.value, kernelHash, minimumPlayers: 2 },
      {
        pythonParser: JS_ONLY_PARSER,
        ...(engine === 'world-3d'
          ? { captureWorld3dCollisionMap: () => photographHeadless(WORLD_FAMILY_SOURCE) }
          : {}),
      },
    )
    if (!compiled.ok) {
      ruleProblems.push(`${variant}: ${compiled.diagnostics.map((d) => d.message).join(' ')}`)
      continue
    }
    rules[variant] = compiled.rules
    if (compiled.manifest.rulesHash !== classicRulesHashes[variant])
      ruleProblems.push(
        `${variant}: regras ${compiled.manifest.rulesHash.slice(0, 12)} no Pro e ` +
          `${classicRulesHashes[variant].slice(0, 12)} no clássico`,
      )
  }
  check('pro-descriptor', descriptorProblems.length ? descriptorProblems.join('; ') : null)
  check('pro-rules', ruleProblems.length ? ruleProblems.join('; ') : null)

  // Um byte trocado na cópia do motor: recusado, e a árvore fica como estava.
  const altered = await proProject('cooperative', engine)
  const original = altered.tree[paths.engine]
  if (original?.kind === 'file') {
    altered.tree[paths.engine] = {
      kind: 'file',
      content: `${original.content.slice(0, -1)}${original.content.endsWith('\n') ? ' ' : '\n'}`,
    }
    const before = canonicalJson(altered.tree)
    const refused = resolveProMultiplayerDescriptor(altered.tree, altered)
    check(
      'pro-altered-copy',
      refused.ok
        ? 'a cópia alterada deu um descritor'
        : canonicalJson(altered.tree) !== before
          ? 'a árvore mudou ao recusar a cópia alterada'
          : null,
    )
  } else check('pro-altered-copy', `a conversão não escreveu ${paths.engine}`)

  const port = await previewEngine(engine)
  check(
    'pro-native-port',
    runtime !== null && port.multiplayerRuntimeFor(runtime) !== null
      ? null
      : 'a porta nativa não tem a variante Multiplayer desta cópia',
  )
  if (runtime === null || sdk === null)
    throw new Error(`O projeto Pro do ${engine} não tem as cópias da plataforma.`)
  return {
    runtime,
    rules,
    checks,
    hashes: {
      'pro-engine-copy': sha256(runtime),
      'pro-sdk-copy': sha256(sdk),
      'pro-descriptor': descriptorHash,
    },
  }
}
