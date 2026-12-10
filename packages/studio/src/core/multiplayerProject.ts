import {
  canonicalRulesBytes,
  type EngineSelection,
  MULTIPLAYER_AUTHORING_VERSION,
  MULTIPLAYER_ENGINE_LANGUAGES,
  type MultiplayerCompileResult,
  parseMultiplayerManifest,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  type StudioProjectMultiplayer,
  StudioProjectMultiplayerSchema,
} from '@sistemazero/core/studio/project-multiplayer'
import { multiplayerEngineDimension } from '../official-extensions/multiplayer/engineDimension'
import { type EditableStudioProject, isPythonProject } from './editableProject'
import type { Project } from './project'
import {
  assertProjectMultiplayerFormat,
  copyProjectJson,
  ProjectDocumentError,
  projectFormatVersion,
  SUPPORTED_PROJECT_FORMAT_VERSION,
} from './projectDocumentGuards'
import type { PythonProjectDocument } from './pythonProject'

/**
 * O registro Multiplayer do projeto (MP-31, parte local): a conferência completa, a situação e as
 * mudanças. Carregado sob demanda, só para projeto que tem o registro.
 *
 * ⚠️ Um registro válido é COERENTE, e só. A fonte das regras é o código, e quem autoriza uma
 * publicação é o servidor, que recompila o documento.
 *
 * ⚠️ A leitura da versão 1 precisa continuar estável: apertar `validateRules` ou os limites sem
 * uma versão nova faria projetos já salvos pararem de abrir.
 */

function refuse(path: string): never {
  throw new ProjectDocumentError(
    'invalid-document',
    'Os dados do Multiplayer guardados neste projeto não conferem. O original foi preservado.',
    `$.multiplayer${path}`,
  )
}

async function rulesHashOf(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Estrutura, limites globais, hash das regras e coerência do manifesto. Não altera o registro. */
export async function assertMultiplayerRecord(input: unknown): Promise<StudioProjectMultiplayer> {
  const captured = copyProjectJson(input)
  assertProjectMultiplayerFormat({ multiplayer: captured })
  const parsed = StudioProjectMultiplayerSchema.safeParse(captured)
  if (!parsed.success)
    return refuse(parsed.error.issues[0]?.path.map((part) => `.${String(part)}`).join('') ?? '')
  const record = parsed.data
  if (record.rules === undefined) return record

  // `validateRules` aplica os limites globais (MULTIPLAYER_LIMITS_V1) e recusa campo desconhecido.
  const rules = validateRules(record.rules)
  if (!rules.ok) return refuse(`.rules${rules.diagnostics[0]?.path.slice(1) ?? ''}`)
  if ((await rulesHashOf(canonicalRulesBytes(rules.value))) !== record.rulesHash)
    return refuse('.rulesHash')

  if (record.manifest) {
    const manifest = parseMultiplayerManifest(record.manifest)
    if (!manifest.ok) return refuse('.manifest')
    const modes = (value: readonly string[]) => [...value].sort().join()
    if (
      manifest.value.mode !== rules.value.mode ||
      modes(manifest.value.enabledModes) !== modes(rules.value.enabledModes)
    )
      return refuse('.manifest.mode')
    if (multiplayerEngineDimension(record.engine.engineId) !== rules.value.dimension)
      return refuse('.rules.dimension')
  }
  return record
}

/**
 * A situação do registro no projeto aberto. Nenhuma impede abrir ou editar: trocar o motor, o
 * código ou a extensão nunca pode inutilizar o projeto. Não existe "pronto para publicar".
 */
export type MultiplayerProjectStatus =
  | 'absent'
  | 'extension-unavailable'
  | 'engine-changed'
  | 'configuration-only'
  | 'server-check-required'

export function multiplayerProjectStatus(project: EditableStudioProject): MultiplayerProjectStatus {
  const record = project.multiplayer
  if (!record) return 'absent'
  const extensions = project.installedExtensions
  if (
    !extensions.some(
      (item) => item.id === 'multiplayer' && item.version === MULTIPLAYER_AUTHORING_VERSION,
    )
  )
    return 'extension-unavailable'
  const engines = extensions.filter((item) => Object.hasOwn(MULTIPLAYER_ENGINE_LANGUAGES, item.id))
  const language = isPythonProject(project) ? 'python' : 'javascript'
  // Um Pro pode usar o motor sem declará-lo como extensão; o servidor confere o inventário.
  const sameEngine =
    engines.length === 0
      ? project.kind === 'pro'
      : engines.length === 1 &&
        engines[0]!.id === record.engine.engineId &&
        engines[0]!.version === record.engine.engineVersion
  if (!sameEngine || record.engine.language !== language) return 'engine-changed'
  return record.rules ? 'server-check-required' : 'configuration-only'
}

/**
 * A escolha de quem cria. Não compila nem inventa hash. Se o mínimo de jogadores ou o motor muda,
 * o manifesto antigo deixa de valer e sai; a cópia das regras fica.
 */
export function multiplayerConfiguration(
  current: StudioProjectMultiplayer | undefined,
  configuration: { minimumPlayers: 2 | 3 | 4; engine: EngineSelection },
): StudioProjectMultiplayer {
  const { engineId, language, engineVersion } = configuration.engine
  const { manifest, ...kept } = current ?? {}
  const unchanged =
    current !== undefined &&
    current.minimumPlayers === configuration.minimumPlayers &&
    current.engine.engineId === engineId &&
    current.engine.language === language &&
    current.engine.engineVersion === engineVersion
  return StudioProjectMultiplayerSchema.parse({
    ...kept,
    version: 1,
    minimumPlayers: configuration.minimumPlayers,
    engine: { engineId, language, engineVersion },
    ...(unchanged && manifest ? { manifest } : {}),
  })
}

/**
 * A cópia de uma compilação do servidor. O formato do objeto não prova de onde ele veio: o
 * resultado passa pela mesma conferência de um arquivo importado. A evidência não é guardada,
 * porque o `projectHash` cobre o documento inteiro e muda quando esta cópia entra.
 */
export async function compiledMultiplayerRecord(
  result: MultiplayerCompileResult,
): Promise<StudioProjectMultiplayer> {
  if (!result.ok)
    throw new ProjectDocumentError(
      'invalid-document',
      'Corrija as regras do Multiplayer antes de guardar o resultado.',
      '$.multiplayer',
    )
  const { engineId, language, engineVersion } = result.manifest.engine
  return assertMultiplayerRecord({
    version: 1,
    minimumPlayers: result.manifest.minimumPlayers,
    engine: { engineId, language, engineVersion },
    rules: result.rules,
    rulesHash: result.manifest.rulesHash,
    manifest: result.manifest,
  })
}

/** Guarda ou apaga (`null`) um registro já conferido. Só o formato 3 tem lugar para ele. */
export function projectWithMultiplayer(
  project: Project,
  record: StudioProjectMultiplayer | null,
): Project
export function projectWithMultiplayer(
  project: PythonProjectDocument,
  record: StudioProjectMultiplayer | null,
): PythonProjectDocument
export function projectWithMultiplayer(
  project: EditableStudioProject,
  record: StudioProjectMultiplayer | null,
): EditableStudioProject {
  if (projectFormatVersion(project) !== SUPPORTED_PROJECT_FORMAT_VERSION)
    throw new ProjectDocumentError(
      'migration-required',
      'Este projeto precisa ser convertido antes de guardar o Multiplayer.',
    )
  if (record) return { ...project, multiplayer: record }
  if (isPythonProject(project)) {
    if (project.kind === 'classic') {
      const { multiplayer: _multiplayer, ...rest } = project
      return rest
    }
    const { multiplayer: _multiplayer, ...rest } = project
    return rest
  }
  const { multiplayer: _multiplayer, ...rest } = project
  return rest
}
